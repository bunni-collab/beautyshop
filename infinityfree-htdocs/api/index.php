<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/bootstrap.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$requestUri = (string)($_SERVER['REQUEST_URI'] ?? '/api');
$path = (string)(parse_url($requestUri, PHP_URL_PATH) ?: '/api');
$path = '/' . trim($path, '/');

// Data mappers
function mapCategory(array $r): array {
    return [
        'id' => $r['id'],
        'name' => $r['name'],
        'slug' => $r['slug'],
        'description' => (string)($r['description'] ?? ''),
        'image' => (string)($r['image'] ?? ''),
        'active' => (bool)$r['active'],
        'sortOrder' => (int)$r['sort_order'],
    ];
}

function mapSubcategory(array $r): array {
    return [
        'id' => $r['id'],
        'categoryId' => $r['category_id'],
        'name' => $r['name'],
        'slug' => $r['slug'],
        'active' => (bool)$r['active'],
    ];
}

function mapProduct(array $r): array {
    return [
        'id' => $r['id'],
        'sku' => $r['sku'],
        'name' => $r['name'],
        'slug' => $r['slug'],
        'categoryId' => $r['category_id'],
        'subcategory' => (string)($r['subcategory'] ?? ''),
        'image' => (string)($r['image'] ?? ''),
        'gallery' => json_decode((string)($r['gallery_json'] ?? '[]'), true) ?: [],
        'originalPrice' => (float)$r['original_price'],
        'discountedPrice' => (float)$r['discounted_price'],
        'shortDescription' => (string)($r['short_description'] ?? ''),
        'description' => (string)($r['description'] ?? ''),
        'benefits' => json_decode((string)($r['benefits_json'] ?? '[]'), true) ?: [],
        'ingredients' => (string)($r['ingredients'] ?? ''),
        'howToUse' => (string)($r['how_to_use'] ?? ''),
        'sizes' => json_decode((string)($r['sizes_json'] ?? '[]'), true) ?: [],
        'shades' => json_decode((string)($r['shades_json'] ?? '[]'), true) ?: [],
        'stock' => (int)$r['stock'],
        'active' => (bool)$r['active'],
        'featured' => (bool)$r['featured'],
        'bestSeller' => (bool)$r['best_seller'],
        'newArrival' => (bool)$r['new_arrival'],
        'trending' => (bool)$r['trending'],
        'isSample' => (bool)$r['is_sample'],
        'imageTone' => $r['image_tone'] ?: 'default',
        'createdAt' => $r['created_at'],
        'updatedAt' => $r['updated_at'],
    ];
}

function mapBanner(array $r): array {
    return [
        'id' => $r['id'],
        'headline' => $r['headline'],
        'subline' => (string)($r['subline'] ?? ''),
        'ctaLabel' => (string)($r['cta_label'] ?? 'Shop Now'),
        'ctaTarget' => (string)($r['cta_target'] ?? 'all'),
        'image' => (string)($r['image'] ?? ''),
        'active' => (bool)$r['active'],
        'sortOrder' => (int)$r['sort_order'],
    ];
}

function mapReview(array $r): array {
    return [
        'id' => $r['id'],
        'productId' => $r['product_id'],
        'authorName' => $r['author_name'],
        'rating' => (int)$r['rating'],
        'comment' => $r['comment'],
        'status' => $r['status'],
        'adminReply' => (string)($r['admin_reply'] ?? ''),
        'createdAt' => $r['created_at'],
    ];
}

function mapCoupon(array $r): array {
    return [
        'id' => $r['id'],
        'code' => $r['code'],
        'type' => $r['type'],
        'value' => (float)$r['value'],
        'minOrderAmount' => (float)$r['min_order_amount'],
        'usageLimit' => (int)$r['usage_limit'],
        'usedCount' => (int)$r['used_count'],
        'expiresAt' => $r['expires_at'] ?: null,
        'active' => (bool)$r['active'],
    ];
}

function loadOrderByRow(PDO $pdo, array $r): array {
    $itStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');
    $itStmt->execute([$r['id']]);
    $items = array_map(fn($i) => [
        'productId' => $i['product_id'],
        'sku' => $i['sku'],
        'name' => $i['name'],
        'image' => (string)($i['image'] ?? ''),
        'selectedShade' => $i['selected_shade'] ?: null,
        'selectedSize' => $i['selected_size'] ?: null,
        'unitPrice' => (float)$i['unit_price'],
        'quantity' => (int)$i['quantity'],
        'lineTotal' => (float)$i['line_total'],
    ], $itStmt->fetchAll());

    $hStmt = $pdo->prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC');
    $hStmt->execute([$r['id']]);
    $history = array_map(fn($h) => [
        'id' => $h['id'],
        'status' => $h['status'],
        'note' => (string)($h['note'] ?? ''),
        'actor' => $h['actor'],
        'createdAt' => $h['created_at'],
    ], $hStmt->fetchAll());

    return [
        'id' => $r['id'],
        'orderNumber' => $r['order_number'],
        'trackingId' => $r['tracking_id'],
        'trackingToken' => (string)($r['tracking_token'] ?? ''),
        'customerId' => $r['customer_id'] ?: null,
        'customerName' => $r['customer_name'],
        'mobile' => $r['mobile'],
        'whatsapp' => (string)($r['whatsapp'] ?? ''),
        'email' => (string)($r['email'] ?? ''),
        'city' => $r['city'],
        'province' => (string)($r['province'] ?? ''),
        'address' => $r['address'],
        'landmark' => (string)($r['landmark'] ?? ''),
        'postalCode' => (string)($r['postal_code'] ?? ''),
        'notes' => (string)($r['notes'] ?? ''),
        'paymentMethod' => $r['payment_method'],
        'paymentStatus' => $r['payment_status'],
        'orderStatus' => $r['order_status'],
        'transactionId' => (string)($r['transaction_id'] ?? ''),
        'paymentProofFile' => (string)($r['payment_proof_file'] ?? ''),
        'items' => $items,
        'subtotal' => (float)$r['subtotal'],
        'deliveryFee' => (float)$r['delivery_fee'],
        'discountAmount' => (float)$r['discount_amount'],
        'couponCode' => (string)($r['coupon_code'] ?? ''),
        'totalAmount' => (float)$r['total_amount'],
        'courier' => (string)($r['courier'] ?? ''),
        'trackingNumber' => (string)($r['tracking_number'] ?? ''),
        'courierTrackingUrl' => (string)($r['courier_tracking_url'] ?? ''),
        'estimatedDeliveryDate' => (string)($r['estimated_delivery_date'] ?? ''),
        'deliveryNotes' => (string)($r['delivery_notes'] ?? ''),
        'adminNotes' => (string)($r['admin_notes'] ?? ''),
        'statusHistory' => $history,
        'createdAt' => $r['created_at'],
        'updatedAt' => $r['updated_at'],
    ];
}

function publicCustomer(PDO $pdo, array $c): array {
    $aStmt = $pdo->prepare('SELECT * FROM customer_addresses WHERE customer_id = ?');
    $aStmt->execute([$c['id']]);
    $addresses = array_map(fn($a) => [
        'id' => $a['id'],
        'label' => $a['label'],
        'city' => $a['city'],
        'province' => $a['province'],
        'address' => $a['address'],
        'landmark' => (string)($a['landmark'] ?? ''),
        'postalCode' => (string)($a['postal_code'] ?? ''),
        'isDefault' => (bool)$a['is_default'],
    ], $aStmt->fetchAll());
    return [
        'id' => $c['id'],
        'name' => $c['name'],
        'email' => $c['email'],
        'phone' => (string)($c['phone'] ?? ''),
        'city' => (string)($c['city'] ?? ''),
        'status' => $c['status'],
        'wishlist' => json_decode((string)($c['wishlist_json'] ?? '[]'), true) ?: [],
        'addresses' => $addresses,
        'createdAt' => $c['created_at'],
        'lastLoginAt' => $c['last_login_at'],
    ];
}

function loadTicketByRow(PDO $pdo, array $t, bool $includeToken = false): array {
    $mStmt = $pdo->prepare('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC');
    $mStmt->execute([$t['id']]);
    $messages = array_map(fn($m) => [
        'id' => $m['id'],
        'senderRole' => $m['sender_role'],
        'senderName' => $m['sender_name'],
        'body' => $m['body'],
        'createdAt' => $m['created_at'],
    ], $mStmt->fetchAll());
    $out = [
        'id' => $t['id'],
        'ticketNumber' => $t['ticket_number'],
        'customerId' => $t['customer_id'] ?: null,
        'customerName' => $t['customer_name'],
        'email' => (string)($t['email'] ?? ''),
        'phone' => (string)($t['phone'] ?? ''),
        'orderRef' => (string)($t['order_ref'] ?? ''),
        'subject' => $t['subject'],
        'status' => $t['status'],
        'messages' => $messages,
        'createdAt' => $t['created_at'],
        'updatedAt' => $t['updated_at'],
    ];
    if ($includeToken) {
        $out['accessToken'] = $t['access_token'];
    }
    return $out;
}

function requireAdmin(PDO $pdo, bool $requireReady = true): array {
    ['token' => $tok, 'viaCookie' => $viaCookie] = extractToken(ADMIN_COOKIE);
    if (!$tok) sendJson(['error' => 'Administrator authentication required.'], 401);
    if ($viaCookie && !verifyCsrfForCookieMutation()) sendJson(['error' => 'Request origin check failed.'], 403);
    $sess = getDbSession($pdo, $tok);
    if (!$sess || $sess['role'] !== 'admin') sendJson(['error' => 'Session expired. Please sign in again.'], 401);
    if ($requireReady) {
        $stmt = $pdo->prepare('SELECT must_change_password FROM admin_accounts WHERE username = ? LIMIT 1');
        $stmt->execute([$sess['subject']]);
        if ((int)$stmt->fetchColumn() === 1) {
            sendJson(['error' => 'Please change your initial password first.', 'mustChangePassword' => true], 403);
        }
    }
    return $sess;
}

function requireCustomer(PDO $pdo): array {
    ['token' => $tok, 'viaCookie' => $viaCookie] = extractToken(CUSTOMER_COOKIE);
    if (!$tok) sendJson(['error' => 'Please sign in to your account.'], 401);
    if ($viaCookie && !verifyCsrfForCookieMutation()) sendJson(['error' => 'Request origin check failed.'], 403);
    $sess = getDbSession($pdo, $tok);
    if (!$sess || $sess['role'] !== 'customer') sendJson(['error' => 'Session expired. Please sign in again.'], 401);
    return $sess;
}

// Health check
if ($method === 'GET' && $path === '/api/health') {
    $pdo = getDb();
    $tables = (int)$pdo->query("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()")->fetchColumn();
    sendJson([
        'ok' => true,
        'database' => 'mysql',
        'tables' => $tables,
        'products' => (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn(),
        'categories' => (int)$pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn(),
        'orders' => (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn(),
        'customers' => (int)$pdo->query('SELECT COUNT(*) FROM customers')->fetchColumn(),
        'timestamp' => nowIso(),
    ]);
}

$pdo = getDb();

// Public catalog endpoints
if ($method === 'GET' && $path === '/api/products') {
    $rows = $pdo->query('SELECT * FROM products WHERE active = 1 ORDER BY created_at DESC')->fetchAll();
    sendJson(['products' => array_map('mapProduct', $rows)]);
}

if ($method === 'GET' && $path === '/api/categories') {
    $rows = $pdo->query('SELECT * FROM categories WHERE active = 1 ORDER BY sort_order ASC')->fetchAll();
    sendJson(['categories' => array_map('mapCategory', $rows)]);
}

if ($method === 'GET' && $path === '/api/store/bootstrap') {
    $cats = array_map('mapCategory', $pdo->query('SELECT * FROM categories WHERE active = 1 ORDER BY sort_order ASC')->fetchAll());
    $subs = array_map('mapSubcategory', $pdo->query('SELECT * FROM subcategories WHERE active = 1')->fetchAll());
    $prods = array_map('mapProduct', $pdo->query('SELECT * FROM products WHERE active = 1 ORDER BY created_at DESC')->fetchAll());
    $banners = array_map('mapBanner', $pdo->query('SELECT * FROM banners WHERE active = 1 ORDER BY sort_order ASC')->fetchAll());
    $reviews = array_map('mapReview', $pdo->query("SELECT * FROM reviews WHERE status = 'Approved' ORDER BY created_at DESC")->fetchAll());
    $pay = getSetting($pdo, 'paymentSettings', []);
    sendJson([
        'categories' => $cats,
        'subcategories' => $subs,
        'products' => $prods,
        'banners' => $banners,
        'reviews' => $reviews,
        'flashSale' => getSetting($pdo, 'flashSale', ['active' => false, 'title' => '', 'subtitle' => '', 'endsAt' => nowIso()]),
        'paymentSettings' => $pay,
        'deliverySettings' => getSetting($pdo, 'deliverySettings', ['standardFee' => 250, 'freeShippingMin' => 4500, 'estimatedDays' => '2-5 working days', 'expressCities' => 'Lahore, Karachi, Islamabad', 'returnDays' => 7, 'returnPolicyNote' => '']),
        'websiteSettings' => getSetting($pdo, 'websiteSettings', ['brandName' => 'ORIFLAME', 'whatsappNumber' => '923068439298']),
    ]);
}

// Coupon validation
if ($method === 'POST' && $path === '/api/coupons/validate') {
    $body = getJsonBody();
    $code = strtoupper(trim((string)($body['code'] ?? '')));
    $subtotal = (float)($body['subtotal'] ?? 0);
    $stmt = $pdo->prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1 LIMIT 1');
    $stmt->execute([$code]);
    $c = $stmt->fetch();
    if (!$c) sendJson(['error' => 'Invalid or inactive coupon code.'], 404);
    if ((int)$c['used_count'] >= (int)$c['usage_limit']) sendJson(['error' => 'Coupon usage limit reached.'], 400);
    if ($subtotal < (float)$c['min_order_amount']) sendJson(['error' => 'Minimum order amount not met for this coupon.'], 400);
    $discount = $c['type'] === 'percentage' ? round($subtotal * ((float)$c['value'] / 100)) : (float)$c['value'];
    $discount = min($discount, $subtotal);
    sendJson(['coupon' => mapCoupon($c), 'discountAmount' => $discount]);
}

// Place order (4-field simplified COD, server-side pricing, inventory safe, idempotent)
if ($method === 'POST' && $path === '/api/orders') {
    if (isRateLimited($pdo, 'order:' . getClientIp(), 20, 600)) {
        sendJson(['error' => 'Too many order attempts. Please wait a few minutes.'], 429);
    }
    $body = getJsonBody();
    $idemKey = trim((string)($body['idempotencyKey'] ?? ''));
    if ($idemKey !== '') {
        $ex = $pdo->prepare('SELECT * FROM orders WHERE idempotency_key = ? LIMIT 1');
        $ex->execute([$idemKey]);
        $existingOrder = $ex->fetch();
        if ($existingOrder) {
            sendJson(['order' => loadOrderByRow($pdo, $existingOrder)], 200);
        }
    }

    $name = trim((string)($body['customerName'] ?? ''));
    $mobile = trim((string)($body['mobile'] ?? ''));
    $city = trim((string)($body['city'] ?? ''));
    $address = trim((string)($body['address'] ?? ''));
    $reqItems = $body['items'] ?? [];
    if (mb_strlen($name) < 2) sendJson(['error' => 'Please enter your full name.'], 400);
    if (!validatePakistanMobile($mobile)) sendJson(['error' => 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).'], 400);
    if (mb_strlen($city) < 2) sendJson(['error' => 'Please enter your city.'], 400);
    if (mb_strlen($address) < 6) sendJson(['error' => 'Please enter your complete delivery address.'], 400);
    if (!is_array($reqItems) || count($reqItems) === 0) sendJson(['error' => 'Your shopping bag is empty.'], 400);

    $custSess = null;
    ['token' => $cTok] = extractToken(CUSTOMER_COOKIE);
    if ($cTok) {
        $s = getDbSession($pdo, $cTok);
        if ($s && $s['role'] === 'customer') $custSess = $s;
    }

    $delivery = getSetting($pdo, 'deliverySettings', ['standardFee' => 250, 'freeShippingMin' => 4500]);
    $pdo->beginTransaction();
    try {
        $orderItems = [];
        $subtotal = 0.0;
        foreach ($reqItems as $ri) {
            $pid = (string)($ri['productId'] ?? '');
            $qty = max(1, (int)($ri['quantity'] ?? 1));
            $ps = $pdo->prepare('SELECT * FROM products WHERE id = ? AND active = 1 FOR UPDATE');
            $ps->execute([$pid]);
            $prod = $ps->fetch();
            if (!$prod) throw new RuntimeException('Selected product is no longer available.');
            if ((int)$prod['stock'] < $qty) throw new RuntimeException("Insufficient stock for {$prod['name']}.");
            $unit = ((float)$prod['discounted_price'] > 0) ? (float)$prod['discounted_price'] : (float)$prod['original_price'];
            $line = $unit * $qty;
            $subtotal += $line;
            $pdo->prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?')->execute([$qty, nowIso(), $pid]);
            $pdo->prepare('INSERT INTO inventory_transactions (id, product_id, product_name, change_qty, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([uuidV4('inv'), $pid, $prod['name'], -$qty, 'Order placed', nowIso()]);
            $orderItems[] = [
                'productId' => $pid,
                'sku' => $prod['sku'],
                'name' => $prod['name'],
                'image' => $prod['image'],
                'selectedShade' => $ri['selectedShade'] ?? null,
                'selectedSize' => $ri['selectedSize'] ?? null,
                'unitPrice' => $unit,
                'quantity' => $qty,
                'lineTotal' => $line,
            ];
        }

        $deliveryFee = $subtotal >= (float)($delivery['freeShippingMin'] ?? 4500) ? 0.0 : (float)($delivery['standardFee'] ?? 250);
        $discount = 0.0;
        $couponCode = strtoupper(trim((string)($body['couponCode'] ?? '')));
        if ($couponCode !== '') {
            $cs = $pdo->prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1 LIMIT 1 FOR UPDATE');
            $cs->execute([$couponCode]);
            $cpn = $cs->fetch();
            if ($cpn && (int)$cpn['used_count'] < (int)$cpn['usage_limit'] && $subtotal >= (float)$cpn['min_order_amount']) {
                $discount = $cpn['type'] === 'percentage' ? round($subtotal * ((float)$cpn['value'] / 100)) : (float)$cpn['value'];
                $discount = min($discount, $subtotal);
                $pdo->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?')->execute([$cpn['id']]);
            }
        }
        $total = max(0.0, $subtotal + $deliveryFee - $discount);

        $meta = getSetting($pdo, 'meta', ['orderCounter' => 1001]);
        $counter = max(1001, (int)($meta['orderCounter'] ?? 1001));
        $orderNumber = 'ORI-' . $counter;
        $meta['orderCounter'] = $counter + 1;
        setSetting($pdo, 'meta', $meta);

        $orderId = uuidV4('ord');
        $trackingId = generateTrackingId();
        $trackingToken = bin2hex(random_bytes(16));
        $now = nowIso();
        $paymentMethod = in_array(($body['paymentMethod'] ?? 'COD'), ['COD', 'Easypaisa', 'JazzCash', 'Bank Transfer'], true)
            ? (string)$body['paymentMethod']
            : 'COD';
        $paymentStatus = $paymentMethod === 'COD' ? 'Unpaid' : 'Pending Verification';

        $pdo->prepare('INSERT INTO orders (id, order_number, tracking_id, tracking_token, idempotency_key, customer_id, customer_name, mobile, city, address, payment_method, payment_status, order_status, subtotal, delivery_fee, discount_amount, coupon_code, total_amount, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$orderId, $orderNumber, $trackingId, $trackingToken, $idemKey !== '' ? $idemKey : null, $custSess['subject'] ?? null, $name, $mobile, $city, $address, $paymentMethod, $paymentStatus, 'Pending', $subtotal, $deliveryFee, $discount, $couponCode, $total, $now, $now]);

        $insItem = $pdo->prepare('INSERT INTO order_items (order_id, product_id, sku, name, image, selected_shade, selected_size, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($orderItems as $oi) {
            $insItem->execute([$orderId, $oi['productId'], $oi['sku'], $oi['name'], $oi['image'], $oi['selectedShade'], $oi['selectedSize'], $oi['unitPrice'], $oi['quantity'], $oi['lineTotal']]);
        }

        $pdo->prepare('INSERT INTO order_status_history (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([uuidV4('hist'), $orderId, 'Pending', 'Order placed successfully.', 'Customer', $now]);

        pushNotification($pdo, 'order', "New Order {$orderNumber}", "{$name} ({$city}) — Rs. " . number_format($total));
        $pdo->commit();

        $ordStmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $ordStmt->execute([$orderId]);
        sendJson(['order' => loadOrderByRow($pdo, $ordStmt->fetch())], 201);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        sendJson(['error' => $e->getMessage()], 400);
    }
}

// Public Order Tracking (tracking-number-only, zero PII)
if ($method === 'GET' && $path === '/api/orders/track') {
    $trackingId = strtoupper(trim((string)($_GET['trackingId'] ?? '')));
    if ($trackingId === '' || !preg_match('/^ORF-[A-Z0-9-]+$/', $trackingId)) {
        sendJson(['error' => 'Please enter a valid tracking number (starts with ORF-).'], 400);
    }
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE UPPER(tracking_id) = ? LIMIT 1');
    $stmt->execute([$trackingId]);
    $row = $stmt->fetch();
    if (!$row) sendJson(['error' => 'No order found for this tracking number.'], 404);
    $full = loadOrderByRow($pdo, $row);
    sendJson(['order' => [
        'orderNumber' => $full['orderNumber'],
        'trackingId' => $full['trackingId'],
        'orderStatus' => $full['orderStatus'],
        'paymentMethod' => $full['paymentMethod'],
        'paymentStatus' => $full['paymentStatus'],
        'city' => $full['city'],
        'items' => $full['items'],
        'subtotal' => $full['subtotal'],
        'deliveryFee' => $full['deliveryFee'],
        'discountAmount' => $full['discountAmount'],
        'totalAmount' => $full['totalAmount'],
        'courier' => $full['courier'],
        'trackingNumber' => $full['trackingNumber'],
        'courierTrackingUrl' => $full['courierTrackingUrl'],
        'estimatedDeliveryDate' => $full['estimatedDeliveryDate'],
        'deliveryNotes' => $full['deliveryNotes'],
        'statusHistory' => $full['statusHistory'],
        'createdAt' => $full['createdAt'],
        'updatedAt' => $full['updatedAt'],
    ]]);
}

// Reviews, Newsletter, Contact
if ($method === 'POST' && $path === '/api/reviews') {
    $b = getJsonBody();
    $pid = trim((string)($b['productId'] ?? ''));
    $author = trim((string)($b['authorName'] ?? ''));
    $rating = max(1, min(5, (int)($b['rating'] ?? 5)));
    $comment = trim((string)($b['comment'] ?? ''));
    if ($pid === '' || mb_strlen($author) < 2 || mb_strlen($comment) < 5) {
        sendJson(['error' => 'Please provide your name and review comment.'], 400);
    }
    $pdo->prepare('INSERT INTO reviews (id, product_id, author_name, rating, comment, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('rev'), $pid, $author, $rating, $comment, 'Pending', nowIso()]);
    sendJson(['message' => 'Review submitted and awaiting approval.'], 201);
}

if ($method === 'POST' && $path === '/api/newsletter') {
    $b = getJsonBody();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) sendJson(['error' => 'Please enter a valid email address.'], 400);
    $pdo->prepare('INSERT IGNORE INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)')
        ->execute([uuidV4('sub'), $email, nowIso()]);
    sendJson(['message' => 'Thank you for subscribing!']);
}

if ($method === 'POST' && $path === '/api/contact') {
    $b = getJsonBody();
    $name = trim((string)($b['name'] ?? ''));
    $msg = trim((string)($b['message'] ?? ''));
    if ($name === '' || $msg === '') sendJson(['error' => 'Name and message are required.'], 400);
    $pdo->prepare('INSERT INTO contact_messages (id, name, email, phone, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('msg'), $name, trim((string)($b['email'] ?? '')), trim((string)($b['phone'] ?? '')), $msg, 'New', nowIso()]);
    sendJson(['message' => 'Message sent successfully.'], 201);
}

// Support Tickets
if ($method === 'POST' && $path === '/api/support/tickets') {
    $b = getJsonBody();
    $name = trim((string)($b['name'] ?? ''));
    $subject = trim((string)($b['subject'] ?? 'General Support'));
    $message = trim((string)($b['message'] ?? ''));
    if (mb_strlen($name) < 2 || mb_strlen($message) < 4) sendJson(['error' => 'Please provide your name and message.'], 400);
    ['token' => $cTok] = extractToken(CUSTOMER_COOKIE);
    $cust = $cTok ? getDbSession($pdo, $cTok) : null;
    $tid = uuidV4('tkt');
    $tnum = 'SUP-' . date('Y') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
    $access = bin2hex(random_bytes(16));
    $now = nowIso();
    $pdo->prepare('INSERT INTO support_tickets (id, ticket_number, access_token, customer_id, customer_name, email, phone, order_ref, subject, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$tid, $tnum, $access, ($cust && $cust['role'] === 'customer') ? $cust['subject'] : null, $name, trim((string)($b['email'] ?? '')), trim((string)($b['phone'] ?? '')), trim((string)($b['orderRef'] ?? '')), $subject, 'New', $now, $now]);
    $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('smsg'), $tid, 'customer', $name, $message, $now]);
    pushNotification($pdo, 'support', "Support Ticket {$tnum}", "{$name}: {$subject}");
    $stmt = $pdo->prepare('SELECT * FROM support_tickets WHERE id = ?');
    $stmt->execute([$tid]);
    sendJson(['ticket' => loadTicketByRow($pdo, $stmt->fetch(), true)], 201);
}

if ($method === 'GET' && $path === '/api/support/tickets/lookup') {
    $num = strtoupper(trim((string)($_GET['ticketNumber'] ?? '')));
    $tok = trim((string)($_GET['token'] ?? ''));
    $stmt = $pdo->prepare('SELECT * FROM support_tickets WHERE UPPER(ticket_number) = ? AND access_token = ? LIMIT 1');
    $stmt->execute([$num, $tok]);
    $t = $stmt->fetch();
    if (!$t) sendJson(['error' => 'Ticket not found or invalid access token.'], 404);
    sendJson(['ticket' => loadTicketByRow($pdo, $t)]);
}

if ($method === 'POST' && $path === '/api/support/tickets/reply') {
    $b = getJsonBody();
    $num = strtoupper(trim((string)($b['ticketNumber'] ?? '')));
    $tok = trim((string)($b['token'] ?? ''));
    $msg = trim((string)($b['message'] ?? ''));
    $stmt = $pdo->prepare('SELECT * FROM support_tickets WHERE UPPER(ticket_number) = ? AND access_token = ? LIMIT 1');
    $stmt->execute([$num, $tok]);
    $t = $stmt->fetch();
    if (!$t || $msg === '') sendJson(['error' => 'Invalid ticket reference or empty message.'], 400);
    $now = nowIso();
    $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('smsg'), $t['id'], 'customer', $t['customer_name'], $msg, $now]);
    $pdo->prepare("UPDATE support_tickets SET status = 'New', updated_at = ? WHERE id = ?")->execute([$now, $t['id']]);
    $stmt->execute([$num, $tok]);
    sendJson(['ticket' => loadTicketByRow($pdo, $stmt->fetch())]);
}

// Customer Auth
if ($method === 'POST' && $path === '/api/auth/register') {
    if (isRateLimited($pdo, 'reg:' . getClientIp(), 15, 900)) sendJson(['error' => 'Too many requests.'], 429);
    $b = getJsonBody();
    $name = trim((string)($b['name'] ?? ''));
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $phone = trim((string)($b['phone'] ?? ''));
    $city = trim((string)($b['city'] ?? ''));
    $pass = (string)($b['password'] ?? '');
    if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pass) < 8) {
        sendJson(['error' => 'Provide valid name, email, and password (min 8 chars).'], 400);
    }
    $ex = $pdo->prepare('SELECT COUNT(*) FROM customers WHERE email = ?');
    $ex->execute([$email]);
    if ((int)$ex->fetchColumn() > 0) sendJson(['error' => 'An account with this email already exists.'], 409);
    $cid = uuidV4('cust');
    $now = nowIso();
    $hash = password_hash($pass, PASSWORD_DEFAULT);
    $pdo->prepare('INSERT INTO customers (id, name, email, phone, city, password_hash, status, wishlist_json, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$cid, $name, $email, $phone, $city, $hash, 'Active', '[]', $now, $now, $now]);
    $pdo->prepare('INSERT INTO customer_profiles (customer_id, city, updated_at) VALUES (?, ?, ?)')->execute([$cid, $city, $now]);
    $tok = createDbSession($pdo, 'customer', $cid, true);
    setSessionCookie(CUSTOMER_COOKIE, $tok, true);
    $row = $pdo->query("SELECT * FROM customers WHERE id = " . $pdo->quote($cid))->fetch();
    sendJson(['customer' => publicCustomer($pdo, $row)], 201);
}

if ($method === 'POST' && $path === '/api/auth/login') {
    if (isRateLimited($pdo, 'clogin:' . getClientIp(), 20, 600)) sendJson(['error' => 'Too many login attempts.'], 429);
    $b = getJsonBody();
    $ident = strtolower(trim((string)($b['identifier'] ?? '')));
    $pass = (string)($b['password'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM customers WHERE LOWER(email) = ? OR phone = ? LIMIT 1');
    $stmt->execute([$ident, $ident]);
    $c = $stmt->fetch();
    if (!$c || !password_verify($pass, (string)$c['password_hash'])) sendJson(['error' => 'Invalid email/phone or password.'], 401);
    if ($c['status'] === 'Blocked') sendJson(['error' => 'Your account has been suspended. Please contact support.'], 403);
    $pdo->prepare('UPDATE customers SET last_login_at = ? WHERE id = ?')->execute([nowIso(), $c['id']]);
    $pdo->prepare('INSERT INTO customer_login_history (id, customer_id, ip_address, user_agent, status, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('lh'), $c['id'], getClientIp(), substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 240), 'Success', nowIso()]);
    $tok = createDbSession($pdo, 'customer', $c['id'], !empty($b['rememberMe']));
    setSessionCookie(CUSTOMER_COOKIE, $tok, !empty($b['rememberMe']));
    sendJson(['customer' => publicCustomer($pdo, $c)]);
}

if ($method === 'POST' && $path === '/api/auth/forgot-password') {
    sendJson(['message' => 'For your security, please contact our Customer Support team to verify your account and reset your password.']);
}

if ($method === 'POST' && $path === '/api/auth/logout') {
    ['token' => $tok] = extractToken(CUSTOMER_COOKIE);
    deleteDbSession($pdo, $tok);
    clearSessionCookie(CUSTOMER_COOKIE);
    sendJson(['ok' => true]);
}

if ($method === 'GET' && $path === '/api/auth/me') {
    $sess = requireCustomer($pdo);
    $cs = $pdo->prepare('SELECT * FROM customers WHERE id = ? LIMIT 1');
    $cs->execute([$sess['subject']]);
    $c = $cs->fetch();
    if (!$c) sendJson(['error' => 'Account not found.'], 401);
    $os = $pdo->prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC');
    $os->execute([$c['id']]);
    $orders = array_map(fn($r) => loadOrderByRow($pdo, $r), $os->fetchAll());
    $ts = $pdo->prepare('SELECT * FROM support_tickets WHERE customer_id = ? ORDER BY updated_at DESC');
    $ts->execute([$c['id']]);
    $tickets = array_map(fn($r) => loadTicketByRow($pdo, $r), $ts->fetchAll());
    $stats = [
        'totalOrders' => count($orders),
        'pendingOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Pending')),
        'processingOrders' => count(array_filter($orders, fn($o) => in_array($o['orderStatus'], ['Confirmed', 'Processing', 'Packed'], true))),
        'shippedOrders' => count(array_filter($orders, fn($o) => in_array($o['orderStatus'], ['Shipped', 'Out for Delivery'], true))),
        'deliveredOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Delivered')),
        'cancelledOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Cancelled')),
        'totalSpending' => array_sum(array_map(fn($o) => $o['orderStatus'] === 'Cancelled' ? 0 : $o['totalAmount'], $orders)),
    ];
    sendJson(['customer' => publicCustomer($pdo, $c), 'orders' => $orders, 'tickets' => $tickets, 'stats' => $stats]);
}

if ($method === 'PUT' && $path === '/api/auth/profile') {
    $sess = requireCustomer($pdo);
    $b = getJsonBody();
    $cid = $sess['subject'];
    if (isset($b['name']) || isset($b['phone']) || isset($b['city'])) {
        $cs = $pdo->prepare('SELECT * FROM customers WHERE id = ?');
        $cs->execute([$cid]);
        $curr = $cs->fetch();
        $pdo->prepare('UPDATE customers SET name = ?, phone = ?, city = ?, updated_at = ? WHERE id = ?')
            ->execute([trim((string)($b['name'] ?? $curr['name'])), trim((string)($b['phone'] ?? $curr['phone'])), trim((string)($b['city'] ?? $curr['city'])), nowIso(), $cid]);
    }
    if (isset($b['wishlist']) && is_array($b['wishlist'])) {
        $pdo->prepare('UPDATE customers SET wishlist_json = ?, updated_at = ? WHERE id = ?')
            ->execute([json_encode(array_values($b['wishlist'])), nowIso(), $cid]);
    }
    if (isset($b['addresses']) && is_array($b['addresses'])) {
        $pdo->prepare('DELETE FROM customer_addresses WHERE customer_id = ?')->execute([$cid]);
        $ins = $pdo->prepare('INSERT INTO customer_addresses (id, customer_id, label, city, province, address, landmark, postal_code, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($b['addresses'] as $a) {
            $ins->execute([(string)($a['id'] ?? uuidV4('addr')), $cid, (string)($a['label'] ?? 'Home'), (string)($a['city'] ?? ''), (string)($a['province'] ?? 'Punjab'), (string)($a['address'] ?? ''), (string)($a['landmark'] ?? ''), (string)($a['postalCode'] ?? ''), !empty($a['isDefault']) ? 1 : 0]);
        }
    }
    $cs = $pdo->prepare('SELECT * FROM customers WHERE id = ?');
    $cs->execute([$cid]);
    sendJson(['customer' => publicCustomer($pdo, $cs->fetch())]);
}

if ($method === 'POST' && $path === '/api/auth/change-password') {
    $sess = requireCustomer($pdo);
    $b = getJsonBody();
    $cs = $pdo->prepare('SELECT * FROM customers WHERE id = ?');
    $cs->execute([$sess['subject']]);
    $c = $cs->fetch();
    if (!$c || !password_verify((string)($b['currentPassword'] ?? ''), (string)$c['password_hash'])) {
        sendJson(['error' => 'Current password is incorrect.'], 400);
    }
    $newPass = (string)($b['newPassword'] ?? '');
    if (strlen($newPass) < 8) sendJson(['error' => 'New password must be at least 8 characters.'], 400);
    $pdo->prepare('UPDATE customers SET password_hash = ?, updated_at = ? WHERE id = ?')
        ->execute([password_hash($newPass, PASSWORD_DEFAULT), nowIso(), $c['id']]);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && preg_match('#^/api/auth/orders/([^/]+)/cancel$#', $path, $m)) {
    $sess = requireCustomer($pdo);
    $oid = $m[1];
    $os = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND customer_id = ? LIMIT 1');
    $os->execute([$oid, $sess['subject']]);
    $o = $os->fetch();
    if (!$o) sendJson(['error' => 'Order not found.'], 404);
    if ($o['order_status'] !== 'Pending') sendJson(['error' => 'Only pending orders can be cancelled.'], 400);
    $now = nowIso();
    $pdo->prepare("UPDATE orders SET order_status = 'Cancelled', updated_at = ? WHERE id = ?")->execute([$now, $oid]);
    $pdo->prepare('INSERT INTO order_status_history (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('hist'), $oid, 'Cancelled', 'Cancelled by customer.', 'Customer', $now]);
    $os->execute([$oid, $sess['subject']]);
    sendJson(['order' => loadOrderByRow($pdo, $os->fetch())]);
}

if ($method === 'GET' && $path === '/api/auth/tickets') {
    $sess = requireCustomer($pdo);
    $ts = $pdo->prepare('SELECT * FROM support_tickets WHERE customer_id = ? ORDER BY updated_at DESC');
    $ts->execute([$sess['subject']]);
    sendJson(['tickets' => array_map(fn($r) => loadTicketByRow($pdo, $r), $ts->fetchAll())]);
}

if ($method === 'POST' && preg_match('#^/api/auth/tickets/([^/]+)/reply$#', $path, $m)) {
    $sess = requireCustomer($pdo);
    $tid = $m[1];
    $b = getJsonBody();
    $msg = trim((string)($b['message'] ?? ''));
    $ts = $pdo->prepare('SELECT * FROM support_tickets WHERE id = ? AND customer_id = ? LIMIT 1');
    $ts->execute([$tid, $sess['subject']]);
    $t = $ts->fetch();
    if (!$t || $msg === '') sendJson(['error' => 'Ticket not found or empty reply.'], 404);
    $now = nowIso();
    $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('smsg'), $tid, 'customer', $t['customer_name'], $msg, $now]);
    $pdo->prepare("UPDATE support_tickets SET status = 'New', updated_at = ? WHERE id = ?")->execute([$now, $tid]);
    $ts->execute([$tid, $sess['subject']]);
    sendJson(['ticket' => loadTicketByRow($pdo, $ts->fetch())]);
}

// Admin Auth & Status
if ($method === 'GET' && $path === '/api/admin/status') {
    $hasAdmin = ((int)$pdo->query('SELECT COUNT(*) FROM admin_accounts')->fetchColumn()) > 0;
    ['token' => $tok] = extractToken(ADMIN_COOKIE);
    $sess = $tok ? getDbSession($pdo, $tok) : null;
    $authed = $sess && $sess['role'] === 'admin';
    $mustChange = false;
    if ($authed) {
        $st = $pdo->prepare('SELECT must_change_password FROM admin_accounts WHERE username = ? LIMIT 1');
        $st->execute([$sess['subject']]);
        $mustChange = (int)$st->fetchColumn() === 1;
    }
    sendJson([
        'needsSetup' => !$hasAdmin,
        'authenticated' => $authed,
        'mustChangePassword' => $mustChange,
        'defaultUsername' => 'jiaadmin',
    ]);
}

if ($method === 'POST' && $path === '/api/admin/bootstrap') {
    if (((int)$pdo->query('SELECT COUNT(*) FROM admin_accounts')->fetchColumn()) > 0) {
        sendJson(['error' => 'Administrator account is already configured.'], 409);
    }
    $b = getJsonBody();
    $user = trim((string)($b['username'] ?? 'jiaadmin'));
    $email = trim((string)($b['email'] ?? 'admin@example.com'));
    $pass = (string)($b['password'] ?? '');
    if ($user === '' || strlen($pass) < 8) sendJson(['error' => 'Username and 8+ character password are required.'], 400);
    $now = nowIso();
    $pdo->prepare('INSERT INTO admin_accounts (id, username, email, display_name, password_hash, must_change_password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
        ->execute([uuidV4('admin'), $user, $email, 'Store Administrator', password_hash($pass, PASSWORD_DEFAULT), $now, $now]);
    $tok = createDbSession($pdo, 'admin', $user, true);
    setSessionCookie(ADMIN_COOKIE, $tok, true);
    sendJson(['token' => $tok], 201);
}

if ($method === 'POST' && $path === '/api/admin/login') {
    if (isRateLimited($pdo, 'alogin:' . getClientIp(), 15, 600)) sendJson(['error' => 'Too many login attempts.'], 429);
    $b = getJsonBody();
    $user = trim((string)($b['username'] ?? ''));
    $pass = (string)($b['password'] ?? '');
    $stmt = $pdo->prepare('SELECT * FROM admin_accounts WHERE username = ? LIMIT 1');
    $stmt->execute([$user]);
    $adm = $stmt->fetch();
    if (!$adm || !password_verify($pass, (string)$adm['password_hash'])) {
        sendJson(['error' => 'Incorrect username or password.'], 401);
    }
    $tok = createDbSession($pdo, 'admin', $adm['username'], !empty($b['rememberMe']));
    setSessionCookie(ADMIN_COOKIE, $tok, !empty($b['rememberMe']));
    logActivity($pdo, $adm['username'], 'login', 'Administrator signed in');
    sendJson(['token' => $tok, 'mustChangePassword' => (bool)$adm['must_change_password']]);
}

if ($method === 'POST' && $path === '/api/admin/logout') {
    ['token' => $tok] = extractToken(ADMIN_COOKIE);
    deleteDbSession($pdo, $tok);
    clearSessionCookie(ADMIN_COOKIE);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && $path === '/api/admin/change-password') {
    $sess = requireAdmin($pdo, false);
    $b = getJsonBody();
    $stmt = $pdo->prepare('SELECT * FROM admin_accounts WHERE username = ? LIMIT 1');
    $stmt->execute([$sess['subject']]);
    $adm = $stmt->fetch();
    if (!$adm || !password_verify((string)($b['currentPassword'] ?? ''), (string)$adm['password_hash'])) {
        sendJson(['error' => 'Current password is incorrect.'], 400);
    }
    $np = (string)($b['newPassword'] ?? '');
    if (strlen($np) < 8) sendJson(['error' => 'New password must be at least 8 characters.'], 400);
    $pdo->prepare('UPDATE admin_accounts SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?')
        ->execute([password_hash($np, PASSWORD_DEFAULT), nowIso(), $adm['id']]);
    logActivity($pdo, $adm['username'], 'password_change', 'Administrator password updated');
    sendJson(['ok' => true]);
}

// Graceful SSE endpoint on shared hosting (prevents infinite EventSource 404 console spam)
if ($method === 'GET' && $path === '/api/admin/events') {
    requireAdmin($pdo, true);
    header('Content-Type: text/event-stream');
    header('Cache-Control: no-cache');
    echo "event: connected\ndata: {}\n\n";
    exit;
}

// Admin Overview
if ($method === 'GET' && $path === '/api/admin/overview') {
    $sess = requireAdmin($pdo, true);
    $prods = array_map('mapProduct', $pdo->query('SELECT * FROM products ORDER BY created_at DESC')->fetchAll());
    $cats = array_map('mapCategory', $pdo->query('SELECT * FROM categories ORDER BY sort_order ASC')->fetchAll());
    $subs = array_map('mapSubcategory', $pdo->query('SELECT * FROM subcategories')->fetchAll());
    $ordRows = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC')->fetchAll();
    $orders = array_map(fn($r) => loadOrderByRow($pdo, $r), $ordRows);
    $custRows = $pdo->query('SELECT * FROM customers ORDER BY created_at DESC')->fetchAll();
    $customers = array_map(function ($c) use ($orders) {
        $myOrders = array_values(array_filter($orders, fn($o) => $o['customerId'] === $c['id']));
        return [
            'id' => $c['id'],
            'accountType' => 'Registered',
            'name' => $c['name'],
            'email' => $c['email'],
            'phone' => (string)($c['phone'] ?? ''),
            'city' => (string)($c['city'] ?? ''),
            'status' => $c['status'],
            'orderCount' => count($myOrders),
            'totalSpent' => array_sum(array_map(fn($o) => $o['orderStatus'] === 'Cancelled' ? 0 : $o['totalAmount'], $myOrders)),
            'createdAt' => $c['created_at'],
            'lastLoginAt' => $c['last_login_at'],
        ];
    }, $custRows);
    $tickets = array_map(fn($t) => loadTicketByRow($pdo, $t), $pdo->query('SELECT * FROM support_tickets ORDER BY updated_at DESC')->fetchAll());
    $reviews = array_map('mapReview', $pdo->query('SELECT * FROM reviews ORDER BY created_at DESC')->fetchAll());
    $banners = array_map('mapBanner', $pdo->query('SELECT * FROM banners ORDER BY sort_order ASC')->fetchAll());
    $coupons = array_map('mapCoupon', $pdo->query('SELECT * FROM coupons')->fetchAll());
    $notifs = array_map(fn($n) => ['id' => $n['id'], 'type' => $n['type'], 'title' => $n['title'], 'message' => $n['message'], 'read' => (bool)$n['is_read'], 'createdAt' => $n['created_at']], $pdo->query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 80')->fetchAll());
    $logs = array_map(fn($l) => ['id' => $l['id'], 'actor' => $l['actor'], 'action' => $l['action'], 'summary' => $l['summary'], 'createdAt' => $l['created_at']], $pdo->query('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 80')->fetchAll());
    $inv = array_map(fn($i) => ['id' => $i['id'], 'productId' => $i['product_id'], 'productName' => $i['product_name'], 'change' => (int)$i['change_qty'], 'reason' => $i['reason'], 'createdAt' => $i['created_at']], $pdo->query('SELECT * FROM inventory_transactions ORDER BY created_at DESC LIMIT 80')->fetchAll());
    $msgs = array_map(fn($m) => ['id' => $m['id'], 'name' => $m['name'], 'email' => $m['email'], 'phone' => $m['phone'], 'message' => $m['message'], 'status' => $m['status'], 'createdAt' => $m['created_at']], $pdo->query('SELECT * FROM contact_messages ORDER BY created_at DESC')->fetchAll());
    $news = array_map(fn($n) => ['id' => $n['id'], 'email' => $n['email'], 'createdAt' => $n['created_at']], $pdo->query('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC')->fetchAll());

    $todayPrefix = gmdate('Y-m-d');
    $monthPrefix = gmdate('Y-m');
    $revTotal = 0.0; $revToday = 0.0; $revMonth = 0.0; $ordersToday = 0;
    foreach ($orders as $o) {
        if ($o['orderStatus'] === 'Cancelled') continue;
        $revTotal += $o['totalAmount'];
        if (str_starts_with($o['createdAt'], $todayPrefix)) { $revToday += $o['totalAmount']; $ordersToday++; }
        if (str_starts_with($o['createdAt'], $monthPrefix)) { $revMonth += $o['totalAmount']; }
    }
    $admStmt = $pdo->prepare('SELECT username, email, display_name FROM admin_accounts WHERE username = ? LIMIT 1');
    $admStmt->execute([$sess['subject']]);
    $adm = $admStmt->fetch() ?: ['username' => $sess['subject'], 'email' => '', 'display_name' => 'Admin'];

    sendJson([
        'stats' => [
            'totalProducts' => count($prods),
            'activeProducts' => count(array_filter($prods, fn($p) => $p['active'])),
            'lowStockCount' => count(array_filter($prods, fn($p) => $p['stock'] > 0 && $p['stock'] <= 5)),
            'outOfStockCount' => count(array_filter($prods, fn($p) => $p['stock'] <= 0)),
            'totalOrders' => count($orders),
            'todayOrders' => $ordersToday,
            'pendingOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Pending')),
            'processingOrders' => count(array_filter($orders, fn($o) => in_array($o['orderStatus'], ['Confirmed', 'Processing', 'Packed'], true))),
            'shippedOrders' => count(array_filter($orders, fn($o) => in_array($o['orderStatus'], ['Shipped', 'Out for Delivery'], true))),
            'deliveredOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Delivered')),
            'cancelledOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Cancelled')),
            'pendingPayments' => count(array_filter($orders, fn($o) => $o['paymentStatus'] === 'Pending Verification')),
            'totalRevenue' => $revTotal,
            'todayRevenue' => $revToday,
            'monthlyRevenue' => $revMonth,
            'totalCustomers' => count($customers),
            'unreadNotifications' => count(array_filter($notifs, fn($n) => !$n['read'])),
            'openSupportTickets' => count(array_filter($tickets, fn($t) => in_array($t['status'], ['New', 'Read'], true))),
            'dailySales' => [],
            'statusBreakdown' => [],
        ],
        'products' => $prods,
        'categories' => $cats,
        'subcategories' => $subs,
        'orders' => $orders,
        'customers' => $customers,
        'supportTickets' => $tickets,
        'reviews' => $reviews,
        'banners' => $banners,
        'coupons' => $coupons,
        'flashSale' => getSetting($pdo, 'flashSale', ['active' => false, 'title' => '', 'subtitle' => '', 'endsAt' => nowIso()]),
        'paymentSettings' => getSetting($pdo, 'paymentSettings', []),
        'deliverySettings' => getSetting($pdo, 'deliverySettings', []),
        'websiteSettings' => getSetting($pdo, 'websiteSettings', []),
        'contactMessages' => $msgs,
        'newsletterSubscribers' => $news,
        'notifications' => $notifs,
        'activityLogs' => $logs,
        'inventoryTransactions' => $inv,
        'adminProfile' => ['username' => $adm['username'], 'email' => $adm['email'], 'displayName' => $adm['display_name']],
    ]);
}

// Image Upload & Private Proofs
if ($method === 'POST' && $path === '/api/admin/upload-image') {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $saved = sanitizeImageUpload((string)($b['dataUrl'] ?? ''), UPLOADS_DIR);
    sendJson(['url' => '/uploads/' . $saved['filename']]);
}

if ($method === 'GET' && preg_match('#^/api/admin/proofs/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $safe = basename($m[1]);
    $full = PRIVATE_PROOFS_DIR . '/' . $safe;
    if (!is_file($full)) sendJson(['error' => 'Proof not found.'], 404);
    header('Content-Type: ' . (mime_content_type($full) ?: 'application/octet-stream'));
    readfile($full);
    exit;
}

// Admin Products CRUD
if ($method === 'POST' && $path === '/api/admin/products') {
    $sess = requireAdmin($pdo, true);
    $b = getJsonBody();
    $pid = uuidV4('prod');
    $name = trim((string)($b['name'] ?? ''));
    $sku = trim((string)($b['sku'] ?? 'SKU-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6))));
    $slug = trim((string)($b['slug'] ?? strtolower(preg_replace('/[^a-z0-9]+/i', '-', $name) . '-' . substr(bin2hex(random_bytes(2)), 0, 4))));
    $now = nowIso();
    $pdo->prepare('INSERT INTO products (id, sku, name, slug, category_id, subcategory, image, gallery_json, original_price, discounted_price, short_description, description, benefits_json, ingredients, how_to_use, sizes_json, shades_json, stock, active, featured, best_seller, new_arrival, trending, is_sample, image_tone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)')
        ->execute([$pid, $sku, $name, $slug, (string)($b['categoryId'] ?? 'cat-skincare'), (string)($b['subcategory'] ?? ''), (string)($b['image'] ?? ''), json_encode($b['gallery'] ?? []), (float)($b['originalPrice'] ?? 0), (float)($b['discountedPrice'] ?? 0), (string)($b['shortDescription'] ?? ''), (string)($b['description'] ?? ''), json_encode($b['benefits'] ?? []), (string)($b['ingredients'] ?? ''), (string)($b['howToUse'] ?? ''), json_encode($b['sizes'] ?? []), json_encode($b['shades'] ?? []), max(0, (int)($b['stock'] ?? 0)), !empty($b['active']) ? 1 : 0, !empty($b['featured']) ? 1 : 0, !empty($b['bestSeller']) ? 1 : 0, !empty($b['newArrival']) ? 1 : 0, !empty($b['trending']) ? 1 : 0, (string)($b['imageTone'] ?? 'default'), $now, $now]);
    logActivity($pdo, $sess['subject'], 'product_create', "Created product {$name}");
    sendJson(['id' => $pid], 201);
}

if ($method === 'PUT' && preg_match('#^/api/admin/products/([^/]+)$#', $path, $m)) {
    $sess = requireAdmin($pdo, true);
    $pid = $m[1];
    $b = getJsonBody();
    $st = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
    $st->execute([$pid]);
    $curr = $st->fetch();
    if (!$curr) sendJson(['error' => 'Product not found.'], 404);
    $newStock = isset($b['stock']) ? max(0, (int)$b['stock']) : (int)$curr['stock'];
    $pdo->prepare('UPDATE products SET sku=?, name=?, category_id=?, subcategory=?, image=?, gallery_json=?, original_price=?, discounted_price=?, short_description=?, description=?, benefits_json=?, ingredients=?, how_to_use=?, sizes_json=?, shades_json=?, stock=?, active=?, featured=?, best_seller=?, new_arrival=?, trending=?, updated_at=? WHERE id=?')
        ->execute([(string)($b['sku'] ?? $curr['sku']), (string)($b['name'] ?? $curr['name']), (string)($b['categoryId'] ?? $curr['category_id']), (string)($b['subcategory'] ?? $curr['subcategory']), (string)($b['image'] ?? $curr['image']), json_encode($b['gallery'] ?? (json_decode((string)$curr['gallery_json'], true) ?: [])), (float)($b['originalPrice'] ?? $curr['original_price']), (float)($b['discountedPrice'] ?? $curr['discounted_price']), (string)($b['shortDescription'] ?? $curr['short_description']), (string)($b['description'] ?? $curr['description']), json_encode($b['benefits'] ?? (json_decode((string)$curr['benefits_json'], true) ?: [])), (string)($b['ingredients'] ?? $curr['ingredients']), (string)($b['howToUse'] ?? $curr['how_to_use']), json_encode($b['sizes'] ?? (json_decode((string)$curr['sizes_json'], true) ?: [])), json_encode($b['shades'] ?? (json_decode((string)$curr['shades_json'], true) ?: [])), $newStock, isset($b['active']) ? ($b['active'] ? 1 : 0) : $curr['active'], isset($b['featured']) ? ($b['featured'] ? 1 : 0) : $curr['featured'], isset($b['bestSeller']) ? ($b['bestSeller'] ? 1 : 0) : $curr['best_seller'], isset($b['newArrival']) ? ($b['newArrival'] ? 1 : 0) : $curr['new_arrival'], isset($b['trending']) ? ($b['trending'] ? 1 : 0) : $curr['trending'], nowIso(), $pid]);
    if ($newStock !== (int)$curr['stock']) {
        $pdo->prepare('INSERT INTO inventory_transactions (id, product_id, product_name, change_qty, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([uuidV4('inv'), $pid, (string)($b['name'] ?? $curr['name']), $newStock - (int)$curr['stock'], 'Admin adjustment', nowIso()]);
    }
    sendJson(['ok' => true]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/products/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pid = $m[1];
    $linked = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = ?');
    $linked->execute([$pid]);
    if ((int)$linked->fetchColumn() > 0) {
        $pdo->prepare('UPDATE products SET active = 0 WHERE id = ?')->execute([$pid]);
        sendJson(['archived' => true]);
    }
    $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$pid]);
    sendJson(['deleted' => true]);
}

if ($method === 'POST' && $path === '/api/admin/products/clear-samples') {
    requireAdmin($pdo, true);
    $removed = $pdo->exec('DELETE FROM products WHERE is_sample = 1');
    sendJson(['removed' => (int)$removed]);
}

// Admin Categories & Subcategories
if ($method === 'POST' && $path === '/api/admin/categories') {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $name = trim((string)($b['name'] ?? ''));
    if ($name === '') sendJson(['error' => 'Category name required.'], 400);
    $id = uuidV4('cat');
    $slug = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
    $pdo->prepare('INSERT INTO categories (id, name, slug, description, image, active, sort_order) VALUES (?, ?, ?, ?, ?, 1, 99)')
        ->execute([$id, $name, $slug, trim((string)($b['description'] ?? '')), '']);
    sendJson(['id' => $id], 201);
}

if ($method === 'PUT' && preg_match('#^/api/admin/categories/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE categories SET active = ? WHERE id = ?')->execute([!empty($b['active']) ? 1 : 0, $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/categories/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pdo->prepare('DELETE FROM categories WHERE id = ?')->execute([$m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && $path === '/api/admin/subcategories') {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $name = trim((string)($b['name'] ?? ''));
    $slug = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', $name), '-'));
    $id = uuidV4('sub');
    $pdo->prepare('INSERT INTO subcategories (id, category_id, name, slug, active) VALUES (?, ?, ?, ?, 1)')
        ->execute([$id, (string)($b['categoryId'] ?? ''), $name, $slug]);
    sendJson(['id' => $id], 201);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/subcategories/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pdo->prepare('DELETE FROM subcategories WHERE id = ?')->execute([$m[1]]);
    sendJson(['ok' => true]);
}

// Admin Orders Update
if ($method === 'PUT' && preg_match('#^/api/admin/orders/([^/]+)$#', $path, $m)) {
    $sess = requireAdmin($pdo, true);
    $oid = $m[1];
    $b = getJsonBody();
    $st = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
    $st->execute([$oid]);
    $curr = $st->fetch();
    if (!$curr) sendJson(['error' => 'Order not found.'], 404);
    $nextStatus = (string)($b['orderStatus'] ?? $curr['order_status']);
    $url = trim((string)($b['courierTrackingUrl'] ?? $curr['courier_tracking_url'] ?? ''));
    if (!isSafeUrl($url)) sendJson(['error' => 'Courier tracking URL must start with http:// or https://'], 400);
    $now = nowIso();
    $pdo->prepare('UPDATE orders SET order_status=?, payment_status=?, courier=?, tracking_number=?, courier_tracking_url=?, estimated_delivery_date=?, delivery_notes=?, admin_notes=?, updated_at=? WHERE id=?')
        ->execute([$nextStatus, (string)($b['paymentStatus'] ?? $curr['payment_status']), (string)($b['courier'] ?? $curr['courier']), (string)($b['trackingNumber'] ?? $curr['tracking_number']), $url, (string)($b['estimatedDeliveryDate'] ?? $curr['estimated_delivery_date']), (string)($b['deliveryNotes'] ?? $curr['delivery_notes']), (string)($b['adminNotes'] ?? $curr['admin_notes']), $now, $oid]);
    if ($nextStatus !== $curr['order_status'] || !empty($b['statusNote'])) {
        $pdo->prepare('INSERT INTO order_status_history (id, order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([uuidV4('hist'), $oid, $nextStatus, (string)($b['statusNote'] ?? "Status updated to {$nextStatus}"), $sess['subject'], $now]);
    }
    $st->execute([$oid]);
    sendJson(['order' => loadOrderByRow($pdo, $st->fetch())]);
}

// Admin Settings, Banners, Coupons, Reviews, Customers, Support, Notifications, CSV
if ($method === 'PUT' && $path === '/api/admin/settings') {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    foreach (['websiteSettings', 'paymentSettings', 'deliverySettings', 'flashSale'] as $k) {
        if (isset($b[$k]) && is_array($b[$k])) {
            setSetting($pdo, $k, $b[$k]);
        }
    }
    sendJson(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/banners/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE banners SET headline=?, subline=?, cta_label=?, cta_target=?, image=?, active=? WHERE id=?')
        ->execute([(string)($b['headline'] ?? ''), (string)($b['subline'] ?? ''), (string)($b['ctaLabel'] ?? 'Shop Now'), (string)($b['ctaTarget'] ?? 'all'), (string)($b['image'] ?? ''), isset($b['active']) ? ($b['active'] ? 1 : 0) : 1, $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && $path === '/api/admin/coupons') {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $code = strtoupper(trim((string)($b['code'] ?? '')));
    if ($code === '') sendJson(['error' => 'Coupon code required.'], 400);
    $pdo->prepare('INSERT INTO coupons (id, code, type, value, min_order_amount, usage_limit, used_count, active) VALUES (?, ?, ?, ?, ?, ?, 0, 1)')
        ->execute([uuidV4('cpn'), $code, ($b['type'] ?? 'percentage') === 'fixed' ? 'fixed' : 'percentage', (float)($b['value'] ?? 10), (float)($b['minOrderAmount'] ?? 0), 100]);
    sendJson(['ok' => true], 201);
}

if ($method === 'PUT' && preg_match('#^/api/admin/coupons/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE coupons SET active=? WHERE id=?')->execute([!empty($b['active']) ? 1 : 0, $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/coupons/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pdo->prepare('DELETE FROM coupons WHERE id=?')->execute([$m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/reviews/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE reviews SET status=?, admin_reply=COALESCE(?, admin_reply) WHERE id=?')
        ->execute([(string)($b['status'] ?? 'Approved'), $b['adminReply'] ?? null, $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'DELETE' && preg_match('#^/api/admin/reviews/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pdo->prepare('DELETE FROM reviews WHERE id=?')->execute([$m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && $path === '/api/admin/notifications/read-all') {
    requireAdmin($pdo, true);
    $pdo->exec('UPDATE notifications SET is_read = 1');
    sendJson(['ok' => true]);
}

if ($method === 'POST' && preg_match('#^/api/admin/notifications/([^/]+)/read$#', $path, $m)) {
    requireAdmin($pdo, true);
    $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ?')->execute([$m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'GET' && preg_match('#^/api/admin/customers/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $st = $pdo->prepare('SELECT * FROM customers WHERE id = ? LIMIT 1');
    $st->execute([$m[1]]);
    $c = $st->fetch();
    if (!$c) sendJson(['error' => 'Customer not found.'], 404);
    $os = $pdo->prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC');
    $os->execute([$c['id']]);
    $orders = array_map(fn($r) => loadOrderByRow($pdo, $r), $os->fetchAll());
    $ts = $pdo->prepare('SELECT * FROM support_tickets WHERE customer_id = ? ORDER BY updated_at DESC');
    $ts->execute([$c['id']]);
    $tickets = array_map(fn($r) => loadTicketByRow($pdo, $r), $ts->fetchAll());
    $ls = $pdo->prepare('SELECT * FROM customer_login_history WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20');
    $ls->execute([$c['id']]);
    $logins = array_map(fn($l) => ['id' => $l['id'], 'ipAddress' => $l['ip_address'], 'userAgent' => $l['user_agent'], 'status' => $l['status'], 'createdAt' => $l['created_at']], $ls->fetchAll());
    sendJson([
        'customer' => array_merge(publicCustomer($pdo, $c), [
            'accountType' => 'Registered',
            'orderCount' => count($orders),
            'totalSpent' => array_sum(array_map(fn($o) => $o['orderStatus'] === 'Cancelled' ? 0 : $o['totalAmount'], $orders)),
            'pendingOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Pending')),
            'deliveredOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Delivered')),
            'cancelledOrders' => count(array_filter($orders, fn($o) => $o['orderStatus'] === 'Cancelled')),
            'loginHistory' => $logins,
        ]),
        'orders' => $orders,
        'tickets' => $tickets,
    ]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/customers/([^/]+)/status$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $status = ($b['status'] ?? '') === 'Blocked' ? 'Blocked' : 'Active';
    $pdo->prepare('UPDATE customers SET status = ?, updated_at = ? WHERE id = ?')->execute([$status, nowIso(), $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'POST' && preg_match('#^/api/admin/support/([^/]+)/reply$#', $path, $m)) {
    $sess = requireAdmin($pdo, true);
    $b = getJsonBody();
    $msg = trim((string)($b['message'] ?? ''));
    if ($msg === '') sendJson(['error' => 'Reply message required.'], 400);
    $now = nowIso();
    $pdo->prepare('INSERT INTO support_messages (id, ticket_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([uuidV4('smsg'), $m[1], 'admin', $sess['subject'], $msg, $now]);
    $pdo->prepare("UPDATE support_tickets SET status = 'Replied', updated_at = ? WHERE id = ?")->execute([$now, $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/support/([^/]+)/status$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?')
        ->execute([(string)($b['status'] ?? 'Resolved'), nowIso(), $m[1]]);
    sendJson(['ok' => true]);
}

if ($method === 'PUT' && preg_match('#^/api/admin/messages/([^/]+)$#', $path, $m)) {
    requireAdmin($pdo, true);
    $b = getJsonBody();
    $pdo->prepare('UPDATE contact_messages SET status = ? WHERE id = ?')
        ->execute([(string)($b['status'] ?? 'Read'), $m[1]]);
    sendJson(['ok' => true]);
}

// CSV Exports
if ($method === 'GET' && preg_match('#^/api/admin/export/(orders|products|customers)\.csv$#', $path, $m)) {
    requireAdmin($pdo, true);
    $type = $m[1];
    header('Content-Type: text/csv; charset=utf-8');
    header("Content-Disposition: attachment; filename=\"oriflame-{$type}.csv\"");
    $out = fopen('php://output', 'w');
    if ($type === 'orders') {
        fputcsv($out, ['Order Number', 'Tracking Number', 'Customer', 'Phone', 'City', 'Address', 'Status', 'Payment', 'Total', 'Created At']);
        foreach ($pdo->query('SELECT * FROM orders ORDER BY created_at DESC') as $r) {
            fputcsv($out, array_map('sanitizeCsvCell', [$r['order_number'], $r['tracking_id'], $r['customer_name'], $r['mobile'], $r['city'], $r['address'], $r['order_status'], $r['payment_method'], $r['total_amount'], $r['created_at']]));
        }
    } elseif ($type === 'products') {
        fputcsv($out, ['SKU', 'Name', 'Category', 'Original Price', 'Discounted Price', 'Stock', 'Active']);
        foreach ($pdo->query('SELECT * FROM products ORDER BY name ASC') as $r) {
            fputcsv($out, array_map('sanitizeCsvCell', [$r['sku'], $r['name'], $r['category_id'], $r['original_price'], $r['discounted_price'], $r['stock'], $r['active'] ? 'Yes' : 'No']));
        }
    } else {
        fputcsv($out, ['Name', 'Email', 'Phone', 'City', 'Status', 'Joined']);
        foreach ($pdo->query('SELECT * FROM customers ORDER BY created_at DESC') as $r) {
            fputcsv($out, array_map('sanitizeCsvCell', [$r['name'], $r['email'], $r['phone'], $r['city'], $r['status'], $r['created_at']]));
        }
    }
    fclose($out);
    exit;
}

sendJson(['error' => "API endpoint not found: {$method} {$path}"], 404);
