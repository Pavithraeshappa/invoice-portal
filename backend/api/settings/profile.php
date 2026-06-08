<?php
// ── backend/api/settings/profile.php ─────────────────────────────────────────
// GET — return current logged-in user's profile including logo_url
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();

$stmt = $db->prepare(
    'SELECT id, business_name, email, phone, address, logo_url
     FROM users WHERE id = ?'
);
$stmt->execute([$userId]);
$user = $stmt->fetch();

if (!$user) respond(['error' => 'User not found.'], 404);

respond(['user' => $user]);