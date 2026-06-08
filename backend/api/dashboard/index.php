<?php
// ── backend/api/dashboard/index.php ─────────────────────────────────────────
// GET /api/dashboard/  — real-time business stats for the logged-in user
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId     = requireAuth();
$db         = getDB();
$businessId = (int)($_GET['business_id'] ?? 0);

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    respond(['error' => 'Method not allowed'], 405);
}

// Auto-mark overdue
$db->prepare(
    "UPDATE invoices SET status = 'overdue'
     WHERE  user_id  = ?
       AND  due_date < CURDATE()
       AND  status   NOT IN ('paid')"
)->execute([$userId]);

// ── Build WHERE clause based on business filter ───────────────────────────────
$bizWhere  = $businessId > 0 ? 'AND i.business_id = :biz' : '';
$bizClient = $businessId > 0 ? 'AND business_id = :biz'   : '';
$bizPay    = $businessId > 0 ? 'AND p.business_id = :biz' : '';

// ── Aggregate stats ───────────────────────────────────────────────────────────
$sql = "SELECT
        COUNT(*)                                            AS total_invoices,
        COALESCE(SUM(total_amount), 0)                      AS total_billed,
        COALESCE(SUM(amount_paid),  0)                      AS total_collected,
        COALESCE(SUM(CASE WHEN status NOT IN ('paid') THEN total_amount - amount_paid ELSE 0 END), 0) AS total_outstanding,
        COALESCE(SUM(CASE WHEN status = 'overdue'  THEN total_amount - amount_paid ELSE 0 END), 0) AS overdue_amount,
        COUNT(CASE WHEN status = 'paid'    THEN 1 END)      AS paid_count,
        COUNT(CASE WHEN status = 'overdue' THEN 1 END)      AS overdue_count,
        COUNT(CASE WHEN status IN ('sent','partial') THEN 1 END) AS pending_count
     FROM invoices i
     WHERE user_id = :uid $bizWhere";

$stmt = $db->prepare($sql);
$stmt->bindValue(':uid', $userId);
if ($businessId > 0) $stmt->bindValue(':biz', $businessId);
$stmt->execute();
$stats = $stmt->fetch();

// ── Total clients for this business ──────────────────────────────────────────
$clientSql = "SELECT COUNT(*) AS total_clients FROM clients WHERE user_id = :uid $bizClient";
$stmt      = $db->prepare($clientSql);
$stmt->bindValue(':uid', $userId);
if ($businessId > 0) $stmt->bindValue(':biz', $businessId);
$stmt->execute();
$clientRow              = $stmt->fetch();
$stats['total_clients'] = $clientRow['total_clients'];

// ── Recent invoices (last 5) ──────────────────────────────────────────────────
$recentSql = "SELECT i.id, i.invoice_number, i.due_date, i.total_amount, i.amount_paid, i.status,
                     c.name AS client_name
              FROM   invoices i
              JOIN   clients  c ON c.id = i.client_id
              WHERE  i.user_id = :uid $bizWhere
              ORDER  BY i.created_at DESC
              LIMIT  5";
$stmt = $db->prepare($recentSql);
$stmt->bindValue(':uid', $userId);
if ($businessId > 0) $stmt->bindValue(':biz', $businessId);
$stmt->execute();
$recentInvoices = $stmt->fetchAll();

// ── Monthly revenue (last 12 months) ─────────────────────────────────────────
// Join payments → invoices to filter by business
$revSql = "SELECT DATE_FORMAT(p.payment_date, '%Y-%m') AS month,
                  SUM(p.amount)                        AS revenue
           FROM   payments p
           JOIN   invoices i ON i.id = p.invoice_id
           WHERE  p.user_id    = :uid
             AND  p.payment_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
             " . ($businessId > 0 ? 'AND i.business_id = :biz' : '') . "
           GROUP  BY month
           ORDER  BY month ASC";
$stmt = $db->prepare($revSql);
$stmt->bindValue(':uid', $userId);
if ($businessId > 0) $stmt->bindValue(':biz', $businessId);
$stmt->execute();
$monthlyRevenue = $stmt->fetchAll();

respond([
    'stats'           => $stats,
    'recent_invoices' => $recentInvoices,
    'monthly_revenue' => $monthlyRevenue,
]);