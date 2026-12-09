<?php

$cli = defined('WP_CLI') && WP_CLI;
$playground = defined('SIQO_PLAYGROUND_SEED') && SIQO_PLAYGROUND_SEED;
if ((!$cli && !$playground) || !class_exists('WC_Product_Simple')) {
    return;
}

$fail = static function (string $message) use ($cli): void {
    if ($cli) {
        WP_CLI::error($message);
    }
    throw new RuntimeException($message);
};

if (!$playground && !in_array(wp_get_environment_type(), ['local', 'development', 'staging'], true)) {
    $fail('Set WP_ENVIRONMENT_TYPE on the designated test site before loading fixtures.');
}

require_once ABSPATH . 'wp-admin/includes/image.php';

$products = json_decode(file_get_contents(__DIR__ . '/products.json'), true, 512, JSON_THROW_ON_ERROR);
$operation = $args[0] ?? 'seed';
$images = $playground ? get_stylesheet_directory() . '/assets/images' : dirname(__DIR__) . '/theme/assets/images';

if (!in_array($operation, ['seed', 'remove'], true)) {
    $fail('Use seed or remove.');
}

foreach ($products as $fixture) {
    $sku = $fixture['sku'];
    $productId = wc_get_product_id_by_sku($sku);
    if (!$productId) {
        $trashed = get_posts([
            'post_type' => 'product',
            'post_status' => 'trash',
            'meta_key' => '_siqo_demo_sku',
            'meta_value' => $sku,
            'fields' => 'ids',
            'posts_per_page' => 1,
        ]);
        $productId = $trashed[0] ?? 0;
    }

    $product = $productId ? wc_get_product($productId) : new WC_Product_Simple();
    if (!$product instanceof WC_Product_Simple || ($productId && $product->get_meta('_siqo_demo_sku') !== $sku)) {
        $fail("SKU belongs to a non-fixture product: $sku");
    }

    if ($operation === 'remove') {
        if ($productId && get_post_status($productId) !== 'trash' && !wp_trash_post($productId)) {
            $fail("Could not trash fixture: $sku");
        }
        continue;
    }

    if (!$product->get_image_id()) {
        $mediaPath = $images . '/' . $fixture['image'];
        if (!is_readable($mediaPath)) {
            $fail("Missing fixture image: $mediaPath");
        }
        $upload = wp_upload_bits($fixture['image'], null, file_get_contents($mediaPath));
        if ($upload['error']) {
            $fail($upload['error']);
        }
        $imageId = wp_insert_attachment([
            'post_title' => $fixture['name'],
            'post_mime_type' => 'image/webp',
        ], $upload['file'], 0, true);
        if (is_wp_error($imageId)) {
            $fail($imageId->get_error_message());
        }
        wp_update_attachment_metadata($imageId, wp_generate_attachment_metadata($imageId, $upload['file']));
        update_post_meta($imageId, '_wp_attachment_image_alt', $fixture['alt']);
        $product->set_image_id($imageId);
    }

    if ($productId && get_post_status($productId) === 'trash' && !wp_untrash_post($productId)) {
        $fail("Could not restore fixture: $sku");
    }
    $product->set_sku($sku);
    $product->set_slug($fixture['handle']);
    $product->set_name($fixture['name']);
    $product->set_description($fixture['description']);
    $product->set_regular_price($fixture['price']);
    $product->set_manage_stock(false);
    $product->set_stock_status('instock');
    $product->set_virtual(false);
    $product->set_status('publish');
    $product->update_meta_data('_siqo_demo_sku', $sku);
    $product->save();
    if ($cli) {
        WP_CLI::log("$sku " . $product->get_id());
    }
}

if ($cli) {
    WP_CLI::success($operation === 'seed' ? 'SIQO fixtures ready.' : 'SIQO fixtures removed from the catalog.');
}
