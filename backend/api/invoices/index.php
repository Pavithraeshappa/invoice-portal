<?php
// ── backend/api/invoices/index.php ───────────────────────────────────────────
// GET  /api/invoices/   — list all invoices (with client name)
// POST /api/invoices/   — create new invoice with line items
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ── Auto-update overdue statuses before listing ───────────────────────────────
$db->prepare(
    "UPDATE invoices
     SET    status = 'overdue'
     WHERE  user_id  = ?
       AND  due_date < CURDATE()
       AND  status   NOT IN ('paid')"
)->execute([$userId]);

// ── GET — list ────────────────────────────────────────────────────────────────
if ($method === 'GET') {
    $businessId = (int)($_GET['business_id'] ?? 0);

    if ($businessId > 0) {
        $stmt = $db->prepare(
            'SELECT i.id, i.invoice_number, i.issue_date, i.due_date,
                    i.total_amount, i.amount_paid, i.status, i.notes,
                    i.tax_rate, i.tax_amount, i.subtotal, i.created_at,
                    i.business_id,
                    c.name AS client_name, c.email AS client_email
             FROM   invoices i
             JOIN   clients  c ON c.id = i.client_id
             WHERE  i.user_id = ? AND i.business_id = ?
             ORDER  BY i.created_at DESC'
        );
        $stmt->execute([$userId, $businessId]);
    } else {
        $stmt = $db->prepare(
            'SELECT i.id, i.invoice_number, i.issue_date, i.due_date,
                    i.total_amount, i.amount_paid, i.status, i.notes,
                    i.tax_rate, i.tax_amount, i.subtotal, i.created_at,
                    i.business_id,
                    c.name AS client_name, c.email AS client_email
             FROM   invoices i
             JOIN   clients  c ON c.id = i.client_id
             WHERE  i.user_id = ?
             ORDER  BY i.created_at DESC'
        );
        $stmt->execute([$userId]);
    }

    respond(['invoices' => $stmt->fetchAll()]);
}

// ── POST — create ─────────────────────────────────────────────────────────────
if ($method === 'POST') {
    $b = jsonBody();

    $clientId   = (int)($b['client_id']   ?? 0);
    $businessId = (int)($b['business_id'] ?? 0);
    $issueDate  = $b['issue_date']         ?? date('Y-m-d');
    $dueDate    = $b['due_date']           ?? '';
    $taxRate    = (float)($b['tax_rate']   ?? 0);
    $notes      = trim($b['notes']         ?? '');
    $items      = $b['items']              ?? [];

    // ── Auto-generate invoice number using business prefix ────────────────────
    if ($businessId > 0) {
        // Get business prefix
        $prefixStmt = $db->prepare('SELECT invoice_prefix FROM businesses WHERE id = ? AND user_id = ?');
        $prefixStmt->execute([$businessId, $userId]);
        $biz    = $prefixStmt->fetch();
        $prefix = $biz['invoice_prefix'] ?? 'INV';

        // Get max number for THIS business
        $stmt2 = $db->prepare(
            "SELECT MAX(CAST(SUBSTRING_INDEX(invoice_number, '-', -1) AS UNSIGNED)) as maxn
             FROM   invoices
             WHERE  business_id = ? AND user_id = ?"
        );
        $stmt2->execute([$businessId, $userId]);
        $row  = $stmt2->fetch();
        $next = ($row['maxn'] ?? 0) + 1;
        $invoiceNumber = $prefix . '-' . str_pad($next, 3, '0', STR_PAD_LEFT);
    } else {
        // No business — fallback to old INV- series
        $stmt2 = $db->prepare(
            "SELECT MAX(CAST(SUBSTRING(invoice_number, 5) AS UNSIGNED))
             FROM   invoices
             WHERE  user_id = ?
               AND  invoice_number REGEXP '^INV-[0-9]+$'"
        );
        $stmt2->execute([$userId]);
        $maxNum        = (int)$stmt2->fetchColumn();
        $invoiceNumber = 'INV-' . str_pad($maxNum + 1, 3, '0', STR_PAD_LEFT);
    }

    // Validate
    $errors = [];
    if ($clientId <= 0) $errors[] = 'A client must be selected.';
    if ($dueDate === '') $errors[] = 'Due date is required.';
    if (empty($items))   $errors[] = 'At least one line item is required.';
    if ($errors) respond(['errors' => $errors], 422);

    // Verify client ownership
    $stmt = $db->prepare('SELECT id FROM clients WHERE id = ? AND user_id = ?');
    $stmt->execute([$clientId, $userId]);
    if (!$stmt->fetch()) respond(['error' => 'Client not found.'], 404);

    // Calculate totals
    $subtotal  = 0;
    $lineItems = [];
    foreach ($items as $item) {
        $desc      = trim($item['description'] ?? '');
        $qty       = (float)($item['quantity']   ?? 1);
        $price     = (float)($item['unit_price'] ?? 0);
        $lineTotal = round($qty * $price, 2);
        $subtotal += $lineTotal;
        if ($desc !== '') {
            $lineItems[] = compact('desc', 'qty', 'price', 'lineTotal');
        }
    }
    $subtotal    = round($subtotal, 2);
    $taxAmount   = round($subtotal * $taxRate / 100, 2);
    $totalAmount = round($subtotal + $taxAmount, 2);

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO invoices
               (user_id, client_id, business_id, invoice_number, issue_date, due_date,
                subtotal, tax_rate, tax_amount, total_amount, notes, status)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $status = (strtotime($dueDate) < time()) ? 'overdue' : 'sent';
        $stmt->execute([
            $userId, $clientId, $businessId > 0 ? $businessId : null,
            $invoiceNumber, $issueDate, $dueDate,
            $subtotal, $taxRate, $taxAmount, $totalAmount,
            $notes ?: null,
            $status,
        ]);
        $invoiceId = (int)$db->lastInsertId();

        $itemStmt = $db->prepare(
            'INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, line_total)
             VALUES (?,?,?,?,?)'
        );
        foreach ($lineItems as $li) {
            $itemStmt->execute([
                $invoiceId, $li['desc'], $li['qty'], $li['price'], $li['lineTotal'],
            ]);
        }

        $db->commit();
        respond(['message' => 'Invoice created.', 'invoice_id' => $invoiceId], 201);
    } catch (Exception $e) {
        $db->rollBack();
        respond(['error' => 'Failed to create invoice: ' . $e->getMessage()], 500);
    }
}

respond(['error' => 'Method not allowed'], 405);