<?php
// ── backend/api/settings/index.php ───────────────────────────────────────────
// POST — save business profile (name, email, phone, address, logo)
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

// ── Read form fields (multipart/form-data) ────────────────────────────────────
$businessName = trim($_POST['business_name'] ?? '');
$email        = trim($_POST['email']         ?? '');
$phone        = trim($_POST['phone']         ?? '');
$address      = trim($_POST['address']       ?? '');

if ($businessName === '' || $email === '') {
    respond(['error' => 'Business name and email are required.'], 422);
}

// ── Handle logo upload ────────────────────────────────────────────────────────
$logoUrl = null;

if (!empty($_FILES['logo']['tmp_name'])) {
    $file     = $_FILES['logo'];
    $allowed  = ['image/jpeg', 'image/png', 'image/gif'];
    $mimeType = mime_content_type($file['tmp_name']);

    if (!in_array($mimeType, $allowed)) {
        respond(['error' => 'Logo must be a PNG, JPG, or GIF image.'], 422);
    }

    if ($file['size'] > 2 * 1024 * 1024) {
        respond(['error' => 'Logo must be under 2 MB.'], 422);
    }

    // Save to uploads folder
    $uploadDir = __DIR__ . '/../../../uploads/logos/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $ext      = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = 'logo_' . $userId . '_' . time() . '.' . $ext;
    $destPath = $uploadDir . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        respond(['error' => 'Failed to save logo file.'], 500);
    }

    // Public URL to access the logo
    $logoUrl = '/invoice-portal/uploads/logos/' . $filename;
}

// ── Update user record ────────────────────────────────────────────────────────
try {
    if ($logoUrl !== null) {
        // Update with new logo
        $stmt = $db->prepare(
            'UPDATE users
             SET business_name = ?, email = ?, phone = ?, address = ?, logo_url = ?
             WHERE id = ?'
        );
        $stmt->execute([$businessName, $email, $phone, $address, $logoUrl, $userId]);
    } else {
        // Update without changing logo
        $stmt = $db->prepare(
            'UPDATE users
             SET business_name = ?, email = ?, phone = ?, address = ?
             WHERE id = ?'
        );
        $stmt->execute([$businessName, $email, $phone, $address, $userId]);
    }

    // Return updated user data
    $stmt = $db->prepare(
        'SELECT id, business_name, email, phone, address, logo_url
         FROM users WHERE id = ?'
    );
    $stmt->execute([$userId]);
    $user = $stmt->fetch();

    respond(['message' => 'Profile saved successfully.', 'user' => $user]);

} catch (Exception $e) {
    respond(['error' => 'Failed to save profile: ' . $e->getMessage()], 500);
}