<?php
declare(strict_types=1);

$root = __DIR__;
$lockFile = $root . '/config/install.lock';
$configFile = $root . '/config/database.php';

if (is_file($lockFile)) {
    http_response_code(403);
    echo '<!doctype html><html><head><meta charset="utf-8"><title>Already Installed</title></head><body style="font-family:sans-serif;max-width:560px;margin:48px auto;padding:24px;background:#FFFBF7;color:#2A0E12;border:1px solid #E2D3C4;"><h2>ORIFLAME Setup Complete</h2><p>Installation is already locked. Please <strong>delete install.php</strong> from your hosting File Manager for security.</p><p><a href="/">Open Website</a> · <a href="/admin">Open Admin Panel</a></p></body></html>';
    exit;
}

$error = '';
$done = false;

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $host = trim((string)($_POST['host'] ?? ''));
    $port = max(1, (int)($_POST['port'] ?? 3306));
    $dbname = trim((string)($_POST['dbname'] ?? ''));
    $username = trim((string)($_POST['username'] ?? ''));
    $password = (string)($_POST['password'] ?? '');
    $adminUser = trim((string)($_POST['admin_user'] ?? 'jiaadmin'));
    $adminEmail = trim((string)($_POST['admin_email'] ?? 'admin@example.com'));
    $adminPass = (string)($_POST['admin_pass'] ?? '');

    if ($host === '' || $dbname === '' || $username === '') {
        $error = 'Please fill in MySQL Host, Database Name, and Username.';
    } elseif ($adminUser === '' || strlen($adminPass) < 8) {
        $error = 'Admin username is required and password must be at least 8 characters.';
    } else {
        try {
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $dbname);
            $pdo = new PDO($dsn, $username, $password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);

            foreach (['schema.sql', 'seed.sql'] as $sqlFile) {
                $path = $root . '/database/' . $sqlFile;
                if (!is_file($path)) {
                    throw new RuntimeException("Missing database/{$sqlFile}");
                }
                $sql = (string)file_get_contents($path);
                $statements = preg_split('/;\s*(?:\r?\n|$)/', $sql) ?: [];
                foreach ($statements as $stmt) {
                    $clean = trim(preg_replace('/^--.*$/m', '', $stmt) ?? '');
                    if ($clean !== '') {
                        $pdo->exec($clean);
                    }
                }
            }

            $existing = $pdo->prepare('SELECT COUNT(*) FROM admin_accounts WHERE username = ?');
            $existing->execute([$adminUser]);
            if ((int)$existing->fetchColumn() === 0) {
                $now = gmdate('Y-m-d\TH:i:s.000\Z');
                $hash = password_hash($adminPass, PASSWORD_DEFAULT);
                $id = 'admin-' . bin2hex(random_bytes(8));
                $pdo->prepare('INSERT INTO admin_accounts (id, username, email, display_name, password_hash, must_change_password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
                    ->execute([$id, $adminUser, $adminEmail, 'Store Administrator', $hash, $now, $now]);
            }

            $cfgExport = "<?php\nreturn " . var_export([
                'host' => $host,
                'port' => $port,
                'dbname' => $dbname,
                'username' => $username,
                'password' => $password,
                'charset' => 'utf8mb4',
            ], true) . ";\n";

            if (!is_dir($root . '/config')) {
                mkdir($root . '/config', 0755, true);
            }
            file_put_contents($configFile, $cfgExport);
            file_put_contents($lockFile, 'installed:' . gmdate('c'));
            $done = true;
        } catch (Throwable $e) {
            $error = 'Setup failed: ' . htmlspecialchars($e->getMessage(), ENT_QUOTES, 'UTF-8');
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>ORIFLAME — InfinityFree MySQL Installer</title>
<style>
  body { font-family: Arial, sans-serif; background: #F7EFE6; color: #2A0E12; margin: 0; padding: 32px 16px; }
  .card { max-width: 520px; margin: 0 auto; background: #FFFBF7; border: 1px solid #E2D3C4; padding: 28px; }
  h1 { margin: 0 0 6px; font-family: Georgia, serif; letter-spacing: 0.08em; font-size: 24px; }
  label { display: block; font-size: 12px; font-weight: bold; margin: 12px 0 4px; color: #6C4D52; text-transform: uppercase; }
  input { width: 100%; box-sizing: border-box; padding: 10px; border: 1px solid #E2D3C4; font-size: 14px; }
  button { margin-top: 20px; width: 100%; padding: 12px; background: #4A0F16; color: #F7EFE6; border: 0; font-size: 13px; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; }
  .err { background: #FFF0F4; border: 1px solid #B4234E; color: #B4234E; padding: 10px; font-size: 13px; margin: 12px 0; }
  .ok { background: #F4FBF8; border: 1px solid #014D40; color: #014D40; padding: 14px; font-size: 14px; }
</style>
</head>
<body>
<div class="card">
  <h1>ORIFLAME MySQL Setup</h1>
  <p style="font-size:13px;color:#6C4D52;">One-time InfinityFree installer. Creates tables, loads 30 products, and configures your admin login.</p>
  <?php if ($done): ?>
    <div class="ok">
      <strong>Installation Complete!</strong><br /><br />
      Database tables, catalog products, and your admin account have been created.
      For security, please <strong>delete <code>install.php</code></strong> from your File Manager now.<br /><br />
      <a href="/" style="color:#4A0F16;font-weight:bold;">Open Website</a> &nbsp;|&nbsp;
      <a href="/admin" style="color:#014D40;font-weight:bold;">Open Admin Panel</a>
    </div>
  <?php else: ?>
    <?php if ($error !== ''): ?><div class="err"><?= $error ?></div><?php endif; ?>
    <form method="post">
      <label>MySQL Hostname</label>
      <input name="host" required placeholder="sqlXXX.infinityfree.com" />
      <label>MySQL Port</label>
      <input name="port" type="number" value="3306" required />
      <label>Database Name</label>
      <input name="dbname" required placeholder="if0_XXXXXXXX_oriflame" />
      <label>MySQL Username</label>
      <input name="username" required placeholder="if0_XXXXXXXX" />
      <label>MySQL Password</label>
      <input name="password" type="password" />
      <hr style="border:0;border-top:1px solid #E2D3C4;margin:20px 0 8px;" />
      <label>Admin Username</label>
      <input name="admin_user" value="jiaadmin" required />
      <label>Admin Email</label>
      <input name="admin_email" type="email" placeholder="admin@example.com" required />
      <label>Admin Password (min 8 chars)</label>
      <input name="admin_pass" type="password" minlength="8" required />
      <button type="submit">Install Database &amp; Create Admin</button>
    </form>
  <?php endif; ?>
</div>
</body>
</html>
