<?php
// ── backend/config/cors.php ───────────────────────────────────────────────────
// Apply CORS headers + start session. Include at the top of every API endpoint.
// ─────────────────────────────────────────────────────────────────────────────

// Allow Vite dev server (port 5173) and any local origin.
// In production, replace * with your actual frontend domain.
$allowed_origins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowed_origins, true)) {
    header("Access-Control-Allow-Origin: $origin");
} else {
    header('Access-Control-Allow-Origin: http://localhost:5173');
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=UTF-8');

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Start session for auth
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── Helper: require authenticated session ────────────────────────────────────
function requireAuth(): int
{
    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized. Please log in.']);
        exit;
    }
    return (int) $_SESSION['user_id'];
}

// ── Helper: read JSON request body ───────────────────────────────────────────
function jsonBody(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

// ── Helper: send JSON response ───────────────────────────────────────────────
function respond(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}
