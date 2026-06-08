<?php
// backend/api/businesses/logo.php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(['error' => 'Method not allowed.'], 405);

$businessId = (int)($_POST['business_id'] ?? 0);
if (!$businessId) respond(['error' => 'Business ID required.'], 422);

// Verify ownership
$stmt = $db->prepare('SELECT id FROM businesses WHERE id = ? AND user_id = ?');
$stmt->execute([$businessId, $userId]);
if (!$stmt->fetch()) respond(['error' => 'Not found.'], 404);

if (!isset($_FILES['logo']) || $_FILES['logo']['error'] !== UPLOAD_ERR_OK) {
    respond(['error' => 'No file uploaded.'], 422);
}

$file    = $_FILES['logo'];
$ext     = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];

if (!in_array($ext, $allowed)) {
    respond(['error' => 'Invalid file type. Use JPG, PNG, GIF, WEBP or SVG.'], 422);
}

// Absolute path — works reliably on XAMPP Windows
$uploadDir = 'C:/xampp/htdocs/invoice-portal/uploads/logos/';

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$filename = 'biz_' . $businessId . '_' . time() . '.' . $ext;
$destPath = $uploadDir . $filename;
$logoUrl  = '/invoice-portal/uploads/logos/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    respond(['error' => 'Failed to save file. Check uploads/logos/ folder exists and is writable.'], 500);
}

$db->prepare('UPDATE businesses SET logo_url = ? WHERE id = ?')->execute([$logoUrl, $businessId]);

respond(['logo_url' => $logoUrl]);