<?php
// ── backend/api/invoices/single.php ─────────────────────────────────────────
// GET    /api/invoices/single.php?id=N  — full invoice with items & payments
// DELETE /api/invoices/single.php?id=N  — delete invoice
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();
$id     = (int) ($_GET['id'] ?? 0);

if ($id <= 0) respond(['error' => 'Invoice ID required.'], 422);

$method = $_SERVER['REQUEST_METHOD'];

// ── GET ───────────────────────────────────────────────────────────────────────
if ($method === 'GET') {
    $stmt = $db->prepare(
        'SELECT i.*, c.name AS client_name, c.email AS client_email,
                c.phone AS client_phone, c.address AS client_address,
                u.business_name, u.email AS owner_email, u.phone AS owner_phone,
                u.address AS owner_address, u.logo_url
         FROM   invoices i
         JOIN   clients  c ON c.id = i.client_id
         JOIN   users    u ON u.id = i.user_id
         WHERE  i.id = ? AND i.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $invoice = $stmt->fetch();
    if (!$invoice) respond(['error' => 'Invoice not found.'], 404);

    $stmt = $db->prepare(
        'SELECT id, description, quantity, unit_price, line_total
         FROM   invoice_items WHERE invoice_id = ? ORDER BY id'
    );
    $stmt->execute([$id]);
    $invoice['items'] = $stmt->fetchAll();

    $stmt = $db->prepare(
        'SELECT id, amount, payment_date, method, note, created_at
         FROM   payments WHERE invoice_id = ? ORDER BY payment_date DESC'
    );
    $stmt->execute([$id]);
    $invoice['payments'] = $stmt->fetchAll();

    respond(['invoice' => $invoice]);
}

// ── DELETE ────────────────────────────────────────────────────────────────────
if ($method === 'DELETE') {
    $stmt = $db->prepare('SELECT id FROM invoices WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    if (!$stmt->fetch()) respond(['error' => 'Invoice not found.'], 404);

    $db->prepare('DELETE FROM invoices WHERE id = ?')->execute([$id]);
    respond(['message' => 'Invoice deleted.']);
}

respond(['error' => 'Method not allowed'], 405);