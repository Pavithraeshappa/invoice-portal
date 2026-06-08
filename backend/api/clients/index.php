<?php
// ── backend/api/clients/index.php ────────────────────────────────────────────
// GET    /api/clients/         — list all clients for logged-in user
// POST   /api/clients/         — create a new client
// DELETE /api/clients/?id=N    — delete client
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';
require_once __DIR__ . '/../../config/database.php';

$userId = requireAuth();
$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// ── GET — list clients ────────────────────────────────────────────────────────
if ($method === 'GET') {
    $businessId = (int)($_GET['business_id'] ?? 0);

    if ($businessId > 0) {
        $stmt = $db->prepare(
            'SELECT id, name, email, phone, address, created_at
             FROM   clients
             WHERE  user_id = ? AND business_id = ?
             ORDER  BY name ASC'
        );
        $stmt->execute([$userId, $businessId]);
    } else {
        $stmt = $db->prepare(
            'SELECT id, name, email, phone, address, created_at
             FROM   clients
             WHERE  user_id = ?
             ORDER  BY name ASC'
        );
        $stmt->execute([$userId]);
    }

    respond(['clients' => $stmt->fetchAll()]);
}

// ── POST — create client ─────────────────────────────────────────────────────
if ($method === 'POST') {
    $body       = jsonBody();
    $name       = trim($body['name']        ?? '');
    $email      = trim($body['email']       ?? '');
    $phone      = trim($body['phone']       ?? '');
    $address    = trim($body['address']     ?? '');
    $businessId = (int)($body['business_id'] ?? 0);

    if ($name === '') respond(['error' => 'Client name is required.'], 422);

    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['error' => 'Invalid email format.'], 422);
    }

    $stmt = $db->prepare(
        'INSERT INTO clients (user_id, business_id, name, email, phone, address)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $userId,
        $businessId > 0 ? $businessId : null,
        $name,
        $email   ?: null,
        $phone   ?: null,
        $address ?: null,
    ]);

    $newId = (int)$db->lastInsertId();

    respond([
        'message' => 'Client created.',
        'client'  => [
            'id'          => $newId,
            'name'        => $name,
            'email'       => $email,
            'phone'       => $phone,
            'address'     => $address,
            'business_id' => $businessId ?: null,
            'created_at'  => date('Y-m-d H:i:s'),
        ],
    ], 201);
}

// ── DELETE — remove client ───────────────────────────────────────────────────
if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respond(['error' => 'Client ID required.'], 422);

    $stmt = $db->prepare('SELECT id FROM clients WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    if (!$stmt->fetch()) respond(['error' => 'Client not found.'], 404);

    $stmt = $db->prepare('SELECT COUNT(*) as cnt FROM invoices WHERE client_id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    if ($row['cnt'] > 0) {
        respond(['error' => 'Cannot delete client with existing invoices.'], 409);
    }

    $db->prepare('DELETE FROM clients WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
    respond(['message' => 'Client deleted.']);
}

respond(['error' => 'Method not allowed'], 405);