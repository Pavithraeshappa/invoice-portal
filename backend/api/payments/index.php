<?php
// ── backend/api/payments/index.php ───────────────────────────────────────────
// POST /api/payments/  — record a payment against an invoice
// Body: { invoice_id, amount, payment_date, method?, note? }
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

$b           = jsonBody();
$invoiceId   = (int) ($b['invoice_id']    ?? 0);
$amount      = (float) ($b['amount']      ?? 0);
$paymentDate = $b['payment_date']          ?? date('Y-m-d');
$method      = trim($b['method']           ?? '');
$note        = trim($b['note']             ?? '');

// Validate
if ($invoiceId <= 0)  respond(['error' => 'Invoice ID required.'],   422);
if ($amount   <= 0)   respond(['error' => 'Amount must be positive.'], 422);

// Load invoice (ensure ownership)
$stmt = $db->prepare(
    'SELECT id, total_amount, amount_paid, status
     FROM   invoices
     WHERE  id = ? AND user_id = ?'
);
$stmt->execute([$invoiceId, $userId]);
$invoice = $stmt->fetch();
if (!$invoice) respond(['error' => 'Invoice not found.'], 404);

if ($invoice['status'] === 'paid') {
    respond(['error' => 'This invoice is already fully paid.'], 409);
}

$balance = (float) $invoice['total_amount'] - (float) $invoice['amount_paid'];
if ($amount > $balance + 0.001) {
    respond(['error' => sprintf('Payment exceeds balance due (%.2f).', $balance)], 422);
}

$db->beginTransaction();
try {
    // Insert payment record
    $stmt = $db->prepare(
        'INSERT INTO payments (invoice_id, user_id, amount, payment_date, method, note)
         VALUES (?,?,?,?,?,?)'
    );
    $stmt->execute([
        $invoiceId, $userId, $amount,
        $paymentDate,
        $method ?: null,
        $note   ?: null,
    ]);

    // Update invoice amount_paid and status
    $newPaid   = round((float) $invoice['amount_paid'] + $amount, 2);
    $newStatus = ($newPaid >= (float) $invoice['total_amount'] - 0.001)
                 ? 'paid'
                 : 'partial';

    $db->prepare(
        'UPDATE invoices SET amount_paid = ?, status = ? WHERE id = ?'
    )->execute([$newPaid, $newStatus, $invoiceId]);

    $db->commit();

    respond([
        'message'    => 'Payment recorded.',
        'new_status' => $newStatus,
        'amount_paid'=> $newPaid,
    ]);
} catch (Exception $e) {
    $db->rollBack();
    respond(['error' => 'Failed to record payment: ' . $e->getMessage()], 500);
}
