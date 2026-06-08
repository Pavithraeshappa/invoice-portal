<?php
// ── backend/api/settings/password.php ────────────────────────────────────────
// POST — change user password
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

$b               = jsonBody();
$currentPassword = trim($b['current_password'] ?? '');
$newPassword     = trim($b['new_password']     ?? '');

// Validate
if ($currentPassword === '' || $newPassword === '') {
    respond(['error' => 'Both current and new password are required.'], 422);
}
if (strlen($newPassword) < 6) {
    respond(['error' => 'New password must be at least 6 characters.'], 422);
}

// Fetch current hashed password
$stmt = $db->prepare('SELECT password FROM users WHERE id = ?');
$stmt->execute([$userId]);
$user = $stmt->fetch();

if (!$user) {
    respond(['error' => 'User not found.'], 404);
}

// Verify current password
if (!password_verify($currentPassword, $user['password'])) {
    respond(['error' => 'Current password is incorrect.'], 401);
}

// Update to new hashed password
$hashed = password_hash($newPassword, PASSWORD_DEFAULT);
$stmt   = $db->prepare('UPDATE users SET password = ? WHERE id = ?');
$stmt->execute([$hashed, $userId]);

respond(['message' => 'Password changed successfully.']);