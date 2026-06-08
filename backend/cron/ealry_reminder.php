<?php
// backend/cron/early_reminder.php
// Sends a reminder email 3 days BEFORE the due date
// Run daily via Windows Task Scheduler:
//   C:\xampp\php\php.exe C:\xampp\htdocs\invoice-portal\backend\cron\early_reminder.php

require_once __DIR__ . '/../config/database.php';

$now = new DateTime();
echo "[" . $now->format('Y-m-d H:i:s') . "] Early reminder script started.\n";

// ── EmailJS credentials (same as frontend) ──────────────────────────────────
define('EMAILJS_SERVICE_ID',  'service_mbfgb94');
define('EMAILJS_TEMPLATE_ID', 'template_pjl42n9');
define('EMAILJS_PUBLIC_KEY',  'hgQ8-Ix1oanr0erT7');

// ── DB connection ─────────────────────────────────────────────────────────────
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=utf8",
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $e) {
    echo "[ERROR] DB connection failed: " . $e->getMessage() . "\n";
    exit(1);
}

// ── Find invoices due in exactly 3 days that are not yet paid ─────────────────
$targetDate = (new DateTime('+3 days'))->format('Y-m-d');

$stmt = $pdo->prepare("
    SELECT
        i.id,
        i.invoice_number,
        i.due_date,
        i.total_amount,
        i.amount_paid,
        i.status,
        c.name  AS client_name,
        c.email AS client_email,
        u.business_name
    FROM invoices i
    JOIN clients  c ON c.id = i.client_id
    JOIN users    u ON u.id = i.user_id
    WHERE i.due_date = :target
      AND i.status NOT IN ('paid')
      AND c.email IS NOT NULL
      AND c.email != ''
");
$stmt->execute([':target' => $targetDate]);
$invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($invoices)) {
    echo "[" . date('Y-m-d H:i:s') . "] No invoices due in 3 days. Nothing to do.\n";
    exit(0);
}

echo "[" . date('Y-m-d H:i:s') . "] Found " . count($invoices) . " invoice(s) due on $targetDate.\n";

// ── Format currency ──────────────────────────────────────────────────────────
function fmtINR($amount) {
    return '₹' . number_format((float)$amount, 2);
}

// ── Send email via EmailJS REST API ──────────────────────────────────────────
function sendEmail($templateParams) {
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
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'origin: http://localhost',
        ],
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr  = curl_error($ch);
    curl_close($ch);

    if ($curlErr) return ['ok' => false, 'msg' => 'CURL Error: ' . $curlErr];
    if ($httpCode === 200) return ['ok' => true,  'msg' => 'OK'];
    return ['ok' => false, 'msg' => "HTTP $httpCode: $response"];
}

// ── Process each invoice ──────────────────────────────────────────────────────
$sent   = 0;
$failed = 0;

foreach ($invoices as $inv) {
    $balance = (float)$inv['total_amount'] - (float)$inv['amount_paid'];

    $result = sendEmail([
        'client_name'    => $inv['client_name'],
        'client_email'   => $inv['client_email'],
        'invoice_number' => $inv['invoice_number'],
        'amount'         => fmtINR($inv['total_amount']),
        'amount_paid'    => fmtINR($inv['amount_paid']),
        'balance'        => fmtINR($balance),
        'due_date'       => $inv['due_date'],
        'business_name'  => $inv['business_name'],
    ]);

    $ts = date('Y-m-d H:i:s');
    if ($result['ok']) {
        echo "[$ts] ✅ Early reminder sent → {$inv['invoice_number']} to {$inv['client_email']}\n";
        $sent++;
    } else {
        echo "[$ts] ❌ Failed → {$inv['invoice_number']}: {$result['msg']}\n";
        $failed++;
    }
}

echo "[" . date('Y-m-d H:i:s') . "] Done. Sent: $sent | Failed: $failed\n";