<?php
// ── backend/api/auth/register.php ────────────────────────────────────────────
// POST  /api/auth/register
// Body: { business_name, email, password, phone?, address? }
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

$body = jsonBody();

$business_name = trim($body['business_name'] ?? '');
$email         = trim($body['email']         ?? '');
$password      = $body['password']            ?? '';
$phone         = trim($body['phone']          ?? '');
$address       = trim($body['address']        ?? '');

// ── Validate ─────────────────────────────────────────────────────────────────
$errors = [];
if ($business_name === '') $errors[] = 'Business name is required.';
if ($email === '')         $errors[] = 'Email is required.';
elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Invalid email format.';
if (strlen($password) < 6) $errors[] = 'Password must be at least 6 characters.';

if ($errors) respond(['errors' => $errors], 422);

$db = getDB();

// Check duplicate email
$stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    respond(['error' => 'An account with this email already exists.'], 409);
}

// Hash and insert
$hash = password_hash($password, PASSWORD_BCRYPT);

$stmt = $db->prepare(
    'INSERT INTO users (business_name, email, password_hash, phone, address)
     VALUES (?, ?, ?, ?, ?)'
);
$stmt->execute([$business_name, $email, $hash, $phone ?: null, $address ?: null]);

$userId = (int) $db->lastInsertId();

// Auto-login after register
$_SESSION['user_id']       = $userId;
$_SESSION['business_name'] = $business_name;
$_SESSION['email']         = $email;

respond([
    'message' => 'Account created successfully.',
    'user'    => [
        'id'            => $userId,
        'business_name' => $business_name,
        'email'         => $email,
    ],
], 201);
