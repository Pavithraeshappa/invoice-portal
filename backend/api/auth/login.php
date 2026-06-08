<?php
// ── backend/api/auth/login.php ───────────────────────────────────────────────
// POST  /api/auth/login
// Body: { email, password }
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

$body     = jsonBody();
$email    = trim($body['email']    ?? '');
$password = $body['password']       ?? '';

if ($email === '' || $password === '') {
    respond(['error' => 'Email and password are required.'], 422);
}

$db   = getDB();
$stmt = $db->prepare('SELECT id, business_name, email, password_hash FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    respond(['error' => 'Invalid email or password.'], 401);
}

$_SESSION['user_id']       = $user['id'];
$_SESSION['business_name'] = $user['business_name'];
$_SESSION['email']         = $user['email'];

respond([
    'message' => 'Login successful.',
    'user'    => [
        'id'            => (int) $user['id'],
        'business_name' => $user['business_name'],
        'email'         => $user['email'],
    ],
]);
