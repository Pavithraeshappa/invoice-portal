<?php
// backend/api/businesses/index.php
require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ── GET — list all businesses for this user ───────────────────────────────
if ($method === 'GET') {
    $stmt = $db->prepare('SELECT * FROM businesses WHERE user_id = ? ORDER BY created_at ASC');
    $stmt->execute([$userId]);
    respond(['businesses' => $stmt->fetchAll()]);
}

// ── POST — create new business ────────────────────────────────────────────
if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    $name   = trim($data['name']   ?? '');
    $email  = trim($data['email']  ?? '');
    $phone  = trim($data['phone']  ?? '');
    $address= trim($data['address']?? '');
    $prefix = strtoupper(trim($data['invoice_prefix'] ?? 'INV'));

    if (!$name) respond(['error' => 'Business name is required.'], 422);
    if (!$prefix) $prefix = 'INV';

    $stmt = $db->prepare(
        'INSERT INTO businesses (user_id, name, email, phone, address, invoice_prefix)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $name, $email, $phone, $address, $prefix]);
    $id = $db->lastInsertId();

    $stmt = $db->prepare('SELECT * FROM businesses WHERE id = ?');
    $stmt->execute([$id]);
    respond(['business' => $stmt->fetch()], 201);
}

// ── PUT — update business ─────────────────────────────────────────────────
if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id   = (int)($data['id'] ?? 0);

    if (!$id) respond(['error' => 'Business ID required.'], 422);

    // Verify ownership
    $stmt = $db->prepare('SELECT id FROM businesses WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    if (!$stmt->fetch()) respond(['error' => 'Not found.'], 404);

    $name    = trim($data['name']           ?? '');
    $email   = trim($data['email']          ?? '');
    $phone   = trim($data['phone']          ?? '');
    $address = trim($data['address']        ?? '');
    $prefix  = strtoupper(trim($data['invoice_prefix'] ?? 'INV'));

    if (!$name) respond(['error' => 'Business name is required.'], 422);

    $stmt = $db->prepare(
        'UPDATE businesses SET name=?, email=?, phone=?, address=?, invoice_prefix=? WHERE id=?'
    );
    $stmt->execute([$name, $email, $phone, $address, $prefix, $id]);

    $stmt = $db->prepare('SELECT * FROM businesses WHERE id = ?');
    $stmt->execute([$id]);
    respond(['business' => $stmt->fetch()]);
}

// ── DELETE — delete business ──────────────────────────────────────────────
if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) respond(['error' => 'Business ID required.'], 422);

    $stmt = $db->prepare('SELECT id FROM businesses WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    if (!$stmt->fetch()) respond(['error' => 'Not found.'], 404);

    $db->prepare('DELETE FROM businesses WHERE id = ?')->execute([$id]);
    respond(['message' => 'Business deleted.']);
}

respond(['error' => 'Method not allowed.'], 405);