<?php
// ── backend/cron/overdue_reminder.php ────────────────────────────────────────
// Run this script daily to:
//  1. Mark unpaid/partial invoices past due date as 'overdue'
//  2. Send reminder emails via EmailJS API for newly overdue invoices
//
// HOW TO RUN (Windows XAMPP Task Scheduler):
//   Program : C:\xampp\php\php.exe
//   Arguments: C:\xampp\htdocs\invoice-portal\backend\cron\overdue_reminder.php
//   Schedule : Daily at 8:00 AM
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../config/database.php';

// ── EmailJS config (same as frontend) ────────────────────────────────────────
define('EMAILJS_SERVICE_ID',  'service_mbfgb94');
define('EMAILJS_TEMPLATE_ID', 'template_pjl42n9');
define('EMAILJS_PUBLIC_KEY',  'hgQ8-Ix1oanr0erT7');

$db = getDB();

// ── Step 1: Find all invoices that are overdue but not yet marked ─────────────
$stmt = $db->prepare(
    "SELECT i.id, i.invoice_number, i.due_date,
            i.total_amount, i.amount_paid, i.status,
            i.subtotal, i.tax_rate, i.tax_amount,
            c.name  AS client_name,
            c.email AS client_email,
            u.business_name,
            u.email AS owner_email
     FROM   invoices i
     JOIN   clients  c ON c.id = i.client_id
     JOIN   users    u ON u.id = i.user_id
     WHERE  i.due_date < CURDATE()
       AND  i.status NOT IN ('paid')
       AND  c.email IS NOT NULL
       AND  c.email != ''"
);
$stmt->execute();
$overdueInvoices = $stmt->fetchAll();

if (empty($overdueInvoices)) {
    echo "[" . date('Y-m-d H:i:s') . "] No overdue invoices found.\n";
    exit;
}

echo "[" . date('Y-m-d H:i:s') . "] Found " . count($overdueInvoices) . " overdue invoice(s).\n";

// ── Step 2: Mark them all as overdue in DB ────────────────────────────────────
$db->prepare(
    "UPDATE invoices
     SET    status = 'overdue'
     WHERE  due_date < CURDATE()
       AND  status NOT IN ('paid')"
)->execute();

echo "[" . date('Y-m-d H:i:s') . "] Marked all as overdue in database.\n";

function fmtInr($n) { return chr(0xe2).chr(0x82).chr(0xb9) . number_format((float)$n, 2); }

// ── Step 3: Send reminder email for each via EmailJS ─────────────────────────
foreach ($overdueInvoices as $inv) {
    $balance    = round((float)$inv['total_amount'] - (float)$inv['amount_paid'], 2);
    $clientEmail = $inv['client_email'];

    // Format amounts as INR
 '₹' . number_format((float)$n, 2); }

    $templateParams = [
        'client_name'    => $inv['client_name'],
        'client_email'   => $clientEmail,
        'invoice_number' => $inv['invoice_number'],
        'amount'         => fmtInr($inv['total_amount']),
        'amount_paid'    => fmtInr($inv['amount_paid']),
        'balance'        => fmtInr($balance),
        'due_date'       => $inv['due_date'],
        'business_name'  => $inv['business_name'],
    ];

    $payload = json_encode([
        'service_id'  => EMAILJS_SERVICE_ID,
        'template_id' => EMAILJS_TEMPLATE_ID,
        'user_id'     => EMAILJS_PUBLIC_KEY,
        'template_params' => $templateParams,
    ]);

    $ch = curl_init('https://api.emailjs.com/api/v1.0/email/send');
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'origin: http://localhost',
        ],
    ]);
    $response = curl_exec($ch);
    $curlError = curl_error($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($curlError) {
        echo "[" . date('Y-m-d H:i:s') . "] ❌ CURL Error → {$inv['invoice_number']}: {$curlError}\n";
    } elseif ($httpCode === 200) {
        echo "[" . date('Y-m-d H:i:s') . "] ✅ Reminder sent → {$inv['invoice_number']} to {$clientEmail}\n";
    } else {
        echo "[" . date('Y-m-d H:i:s') . "] ❌ Failed   → {$inv['invoice_number']} to {$clientEmail} (HTTP {$httpCode}: {$response})\n";
    }

echo "[" . date('Y-m-d H:i:s') . "] Done.\n";