<?php
// ── backend/api/auth/logout.php ──────────────────────────────────────────────
// POST /api/auth/logout   — destroy session
// GET  /api/auth/logout   — check session (used on app load)
// ─────────────────────────────────────────────────────────────────────────────

require_once __DIR__ . '/../../config/cors.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Return current session info (used by React AuthContext on page load)
    if (!empty($_SESSION['user_id'])) {
        respond([
            'authenticated' => true,
            'user' => [
                'id'            => (int) $_SESSION['user_id'],
                'business_name' => $_SESSION['business_name'],
                'email'         => $_SESSION['email'],
            ],
        ]);
    }
    respond(['authenticated' => false]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    session_unset();
    session_destroy();
    respond(['message' => 'Logged out successfully.']);
}

respond(['error' => 'Method not allowed'], 405);
