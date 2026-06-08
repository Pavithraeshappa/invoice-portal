<?php
// ── backend/config/database.php ──────────────────────────────────────────────
// PDO connection singleton.
// Edit the four constants below to match your XAMPP / MySQL setup.
// ─────────────────────────────────────────────────────────────────────────────

define('DB_HOST', 'localhost:3307');
define('DB_NAME', 'invoice_portal');
define('DB_USER', 'root');          // default XAMPP user
define('DB_PASS', '');              // default XAMPP password (empty)
define('DB_CHARSET', 'utf8mb4');

function getDB(): PDO
{
    static $pdo = null;

    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=%s',
            DB_HOST,
            DB_NAME,
            DB_CHARSET
        );

        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];

        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
            exit;
        }
    }

    return $pdo;
}
