-- ============================================================================
-- ShopSmart Intelligent Price Comparison & Smart Shopping Platform
-- Normalized Relational Database DDL Schema & Complete Seed Catalog
-- Compatible with MySQL 5.7+, MySQL 8.0+, MariaDB 10.2+ (XAMPP / phpMyAdmin)
-- Architecture: Option B Relational Schema (SQL ERD)
-- Total Products: 60 (10 per category across all 6 core categories)
-- ============================================================================

-- 1. Database Initialization
CREATE DATABASE IF NOT EXISTS `shopsmart_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `shopsmart_db`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `price_alerts`;
DROP TABLE IF EXISTS `shopping_lists`;
DROP TABLE IF EXISTS `reviews`;
DROP TABLE IF EXISTS `store_listings`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- TABLE: users
-- Core registered users with hashed passwords and preferred categories
-- ============================================================================
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) UNIQUE NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `preferred_categories` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: products
-- Catalog items with specifications, eco credentials, and popularity score
-- ============================================================================
CREATE TABLE `products` (
  `id` VARCHAR(36) PRIMARY KEY,
  `name` VARCHAR(200) NOT NULL,
  `brand` VARCHAR(80) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `artwork` VARCHAR(50) DEFAULT 'product',
  `image` VARCHAR(500) DEFAULT NULL,
  `color` VARCHAR(20) DEFAULT '#4f46e5',
  `popularity` INT DEFAULT 80,
  `eco_friendly` BOOLEAN DEFAULT FALSE,
  `eco_note` VARCHAR(255) DEFAULT NULL,
  `specs` JSON DEFAULT NULL,
  `price_history` JSON DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_product_category` (`category`),
  INDEX `idx_product_brand` (`brand`),
  INDEX `idx_product_eco` (`eco_friendly`),
  INDEX `idx_product_popularity` (`popularity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: store_listings
-- Live multi-vendor price comparison records (Amazon, BestBuy, Daraz, Niche stores)
-- ============================================================================
CREATE TABLE `store_listings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `product_id` VARCHAR(36) NOT NULL,
  `store_name` VARCHAR(100) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  `shipping` DECIMAL(10,2) DEFAULT 0.00,
  `in_stock` BOOLEAN DEFAULT TRUE,
  `is_niche_store` BOOLEAN DEFAULT FALSE,
  `vendor_url` VARCHAR(500) NOT NULL,
  `last_synced` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  INDEX `idx_listing_product` (`product_id`),
  INDEX `idx_listing_price` (`price`),
  INDEX `idx_listing_stock` (`in_stock`),
  INDEX `idx_listing_niche` (`is_niche_store`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: reviews
-- Verified user product reviews, star ratings, and comments
-- ============================================================================
CREATE TABLE `reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `product_id` VARCHAR(36) NOT NULL,
  `user_id` INT DEFAULT NULL,
  `author_name` VARCHAR(100) NOT NULL,
  `rating` DECIMAL(2,1) NOT NULL,
  `verified_purchase` BOOLEAN DEFAULT TRUE,
  `comment` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_review_product` (`product_id`),
  INDEX `idx_review_rating` (`rating`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: shopping_lists
-- User custom shopping baskets for bundled price comparison
-- ============================================================================
CREATE TABLE `shopping_lists` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `list_name` VARCHAR(100) NOT NULL,
  `items` JSON NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_list_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- TABLE: price_alerts
-- Real-time price drop notification triggers
-- ============================================================================
CREATE TABLE `price_alerts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `product_id` VARCHAR(36) NOT NULL,
  `target_price` DECIMAL(10,2) NOT NULL,
  `triggered` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  INDEX `idx_alert_user` (`user_id`),
  INDEX `idx_alert_product` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA: users
-- ============================================================================
INSERT INTO `users` (`id`, `full_name` , `email`, `password_hash`, `preferred_categories`) VALUES
(1, 'Ali Hassan', 'ali@university.edu.pk', '$2b$10$w09d7GqQd1w9E0g1A7qH1.H2aI8iK1L2m3N4o5P6q7R8s9T0u1V2W', JSON_ARRAY('Laptops', 'Audio', 'Home & Eco')),
(2, 'Sara Ahmed', 'sara.ahmed@example.com', '$2b$10$w09d7GqQd1w9E0g1A7qH1.H2aI8iK1L2m3N4o5P6q7R8s9T0u1V2W', JSON_ARRAY('Smartphones', 'Wearables')),
(3, 'Usman Tariq', 'usman.t@example.com', '$2b$10$w09d7GqQd1w9E0g1A7qH1.H2aI8iK1L2m3N4o5P6q7R8s9T0u1V2W', JSON_ARRAY('Cameras', 'Laptops')),
(4, 'Zainab Noor', 'zainab.noor@example.com', '$2b$10$w09d7GqQd1w9E0g1A7qH1.H2aI8iK1L2m3N4o5P6q7R8s9T0u1V2W', JSON_ARRAY('Wearables', 'Home & Eco')),
(5, 'Hamza Malik', 'hamza.malik@example.com', '$2b$10$w09d7GqQd1w9E0g1A7qH1.H2aI8iK1L2m3N4o5P6q7R8s9T0u1V2W', JSON_ARRAY('Audio', 'Smartphones'));

-- ============================================================================
-- SEED DATA: products (60 Products - 10 Per Category)
-- ============================================================================
INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p1',
  'Sony WH-1000XM5 Wireless ANC Headphones',
  'Sony',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80',
  '#4f46e5',
  98,
  1,
  'Made with recycled automotive plastics & plastic-free packaging',
  '{"Battery":"30 Hours","Connectivity":"Bluetooth 5.2 / Multipoint","Weight":"250g","Warranty":"1 Year"}',
  '[399,385,379,368,349,329]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p9',
  'Sonos Era 100 Smart Wireless Speaker',
  'Sonos',
  'Audio',
  'speaker',
  'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=700&auto=format&fit=crop&q=80',
  '#ea580c',
  85,
  1,
  'Post-consumer recycled plastic & low idle power draw',
  '{"Audio":"Dual-Tweeter Stereo","Connectivity":"Wi-Fi 6, Bluetooth, AirPlay 2","Voice":"Alexa & Sonos Voice","Tuning":"Trueplay"}',
  '[249,249,229,219,199,199]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p13',
  'Apple AirPods Pro (2nd Generation, USB-C)',
  'Apple',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=700&auto=format&fit=crop&q=80',
  '#3b82f6',
  97,
  1,
  '100% recycled gold in plating & rare earth elements',
  '{"Chip":"Apple H2","ANC":"2x Active Noise Cancellation","Battery":"6h earbud / 30h case","Charging":"USB-C / MagSafe"}',
  '[249,249,239,219,199,189]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p14',
  'Bose QuietComfort Ultra Wireless Headphones',
  'Bose',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=700&auto=format&fit=crop&q=80',
  '#1e293b',
  93,
  0,
  'Standard consumer electronics packaging',
  '{"Audio":"Bose Immersive Spatial Audio","Battery":"24 Hours","Microphones":"Custom ANC Array","Weight":"253g"}',
  '[429,429,399,389,379,379]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p15',
  'Sennheiser Momentum 4 Wireless ANC',
  'Sennheiser',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=700&auto=format&fit=crop&q=80',
  '#0284c7',
  89,
  0,
  'FSC-certified paper packaging',
  '{"Battery":"60 Hours Incredible Lifespan","Codecs":"aptX Adaptive, AAC, SBC","Drivers":"42mm Audiophile-grade","FastCharge":"10 min for 6 hours"}',
  '[379,359,339,319,299,289]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p16',
  'JBL Flip 6 Waterproof Portable Bluetooth Speaker',
  'JBL',
  'Audio',
  'speaker',
  'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700&auto=format&fit=crop&q=80',
  '#ef4444',
  92,
  1,
  'Recycled fabric grill & eco-friendly soy ink packaging',
  '{"Waterproof":"IP67 Dust & Water","Battery":"12 Hours","Power":"30W RMS","Weight":"550g"}',
  '[129,119,109,99,99,89]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p17',
  'Sony WF-1000XM5 True Wireless Earbuds',
  'Sony',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=700&auto=format&fit=crop&q=80',
  '#64748b',
  91,
  1,
  'Original Blended Material packaging (bamboo, sugarcane fibers)',
  '{"Drivers":"8.4mm Dynamic Driver X","NoiseCancellation":"Dual Processor V2","Battery":"8h + 16h with case","Mic":"Bone Conduction Sensor"}',
  '[299,289,279,259,249,248]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p18',
  'Marshall Stanmore III Bluetooth Home Speaker',
  'Marshall',
  'Audio',
  'speaker',
  'https://images.unsplash.com/photo-1543512214-318c7553f230?w=700&auto=format&fit=crop&q=80',
  '#78350f',
  88,
  1,
  'PVC-free build with 70% post-consumer recycled plastic',
  '{"Power":"80W Class D Amplifiers","Frequency":"45–20,000 Hz","Inputs":"Bluetooth 5.2, RCA, 3.5mm Aux","Design":"Vintage Brass Trim"}',
  '[379,379,369,359,349,349]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p19',
  'Anker Soundcore Space One Active Noise Cancelling',
  'Anker',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1545127398-14699f92334b?w=700&auto=format&fit=crop&q=80',
  '#06b6d4',
  90,
  0,
  'Standard retail box with minimal single-use wrap',
  '{"Drivers":"40mm Customized Dynamic","NoiseReduction":"98% Voice Reduction","Battery":"40h ANC on / 55h ANC off","Audio":"Hi-Res Wireless LDAC"}',
  '[99,99,89,79,79,75]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p20',
  'Audio-Technica ATH-M50x Professional Studio Monitor',
  'Audio-Technica',
  'Audio',
  'headphones',
  'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=700&auto=format&fit=crop&q=80',
  '#334155',
  94,
  0,
  'Commercial studio grade packaging',
  '{"Drivers":"45mm Large Aperture Neodymium","Tuning":"Flat Studio Reference Curve","Swivel":"90-Degree Earcups","Cables":"3 Detachable Cables Included"}',
  '[169,159,149,149,139,139]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p2',
  'MacBook Air 13" M3 (16GB RAM, 512GB SSD)',
  'Apple',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&auto=format&fit=crop&q=80',
  '#0f172a',
  99,
  1,
  '100% recycled aluminum enclosure & carbon-neutral shipping',
  '{"Processor":"Apple M3 8-Core","Memory":"16GB Unified","Storage":"512GB SSD","Battery":"18 Hours"}',
  '[1299,1299,1249,1199,1179,1149]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p5',
  'Dell XPS 14 OLED Creator Laptop (16GB, 1TB)',
  'Dell',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=700&auto=format&fit=crop&q=80',
  '#475569',
  88,
  1,
  'EPEAT Gold certified with low-emissions recycled aluminum',
  '{"Display":"14.5\\" 3.2K OLED","Processor":"Intel Core Ultra 7","Storage":"1TB NVMe","Weight":"1.68kg"}',
  '[1699,1649,1599,1549,1499,1479]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p21',
  'Lenovo ThinkPad X1 Carbon Gen 12 (32GB, 1TB)',
  'Lenovo',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=700&auto=format&fit=crop&q=80',
  '#1e293b',
  93,
  1,
  'Recycled carbon fiber chassis & 100% plastic-free packaging',
  '{"Processor":"Intel Core Ultra 7 155H","Memory":"32GB LPDDR5X","Display":"14\\" 2.8K 120Hz OLED","Weight":"1.09kg Ultralight"}',
  '[1799,1749,1699,1629,1549,1499]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p22',
  'ASUS ROG Zephyrus G14 Gaming Laptop (RTX 4070)',
  'ASUS',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=700&auto=format&fit=crop&q=80',
  '#991b1b',
  95,
  0,
  'CNC aluminum unibody with gaming thermal management',
  '{"GPU":"NVIDIA RTX 4070 8GB","CPU":"AMD Ryzen 9 8945HS","Display":"14\\" 3K 120Hz ROG Nebula OLED","Memory":"32GB LPDDR5X"}',
  '[1699,1649,1599,1529,1449,1399]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p23',
  'HP Spectre x360 14 2-in-1 Touchscreen Laptop',
  'HP',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=700&auto=format&fit=crop&q=80',
  '#065f46',
  87,
  1,
  'Ocean-bound plastic in speaker enclosure & aluminum chassis',
  '{"Display":"14\\" 2.8K OLED Touch with Tilt Pen","CPU":"Intel Core Ultra 5","Memory":"16GB RAM","Battery":"Up to 15 Hours"}',
  '[1449,1399,1349,1299,1269,1249]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p24',
  'Apple MacBook Pro 14" M3 Pro (18GB, 512GB)',
  'Apple',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&auto=format&fit=crop&q=80',
  '#020617',
  96,
  1,
  'Space Black anodization reduces fingerprints; 100% recycled gold & tin',
  '{"Chip":"Apple M3 Pro 11-Core CPU, 14-Core GPU","Display":"Liquid Retina XDR ProMotion 120Hz","Memory":"18GB Unified","Ports":"HDMI, SDXC, MagSafe 3"}',
  '[1999,1949,1899,1849,1799,1799]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p25',
  'Acer Swift Go 14 AI OLED Thin & Light',
  'Acer',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=700&auto=format&fit=crop&q=80',
  '#4338ca',
  84,
  0,
  'Standard retail packaging',
  '{"Display":"14\\" 2.8K 90Hz OLED","Processor":"Intel Core Ultra 5 125H","Memory":"16GB LPDDR5X","Weight":"1.32kg"}',
  '[899,849,829,799,769,749]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p26',
  'Microsoft Surface Laptop 7 Copilot+ PC (Snapdragon X Elite)',
  'Microsoft',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=700&auto=format&fit=crop&q=80',
  '#0891b2',
  90,
  1,
  'Energy Star certified with high recycled material ratio',
  '{"Processor":"Snapdragon X Elite 12-Core","NPU":"45 TOPS AI Copilot+","Battery":"Up to 20 Hours Video Playback","Weight":"1.34kg"}',
  '[1199,1149,1099,1049,999,999]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p27',
  'Framework Laptop 13 Modular Upgradeable (AMD Ryzen 7)',
  'Framework',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=700&auto=format&fit=crop&q=80',
  '#15803d',
  86,
  1,
  'Right to repair leader: 100% modular, repairable & upgradeable components',
  '{"CPU":"AMD Ryzen 7 7840U","Ports":"4 Modular Expansion Cards","Screwdriver":"Included in Box","Screen":"13.5\\" 2256x1504 3:2 Ratio"}',
  '[1199,1179,1149,1099,1049,1049]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p28',
  'Lenovo IdeaPad Slim 3 Everyday Laptop (16GB, 512GB)',
  'Lenovo',
  'Laptops',
  'laptop',
  'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=700&auto=format&fit=crop&q=80',
  '#475569',
  85,
  0,
  'Standard retail packaging',
  '{"CPU":"AMD Ryzen 5 7520U","Display":"15.6\\" FHD IPS Anti-Glare","Storage":"512GB NVMe SSD","Battery":"Rapid Charge Boost"}',
  '[549,519,489,459,439,429]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p3',
  'Samsung Galaxy S25 5G (256GB)',
  'Samsung',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=700&auto=format&fit=crop&q=80',
  '#2563eb',
  95,
  1,
  'Recycled ocean-bound plastics & 7 years of OS updates',
  '{"Display":"6.2\\" 120Hz AMOLED","Camera":"50MP Triple AI","Storage":"256GB","Battery":"4000mAh"}',
  '[859,849,829,799,789,769]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p11',
  'Google Pixel 9 Pro (256GB Unlocked)',
  'Google',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=700&auto=format&fit=crop&q=80',
  '#0d9488',
  90,
  1,
  '100% recycled aluminum frame & plastic-free box',
  '{"Display":"6.3\\" Super Actua","Camera":"50MP + 48MP Telephoto","Chip":"Google Tensor G4","Updates":"7 Years OS"}',
  '[1099,1049,999,949,919,899]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p29',
  'Apple iPhone 16 Pro (128GB Desert Titanium)',
  'Apple',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=700&auto=format&fit=crop&q=80',
  '#b45309',
  98,
  1,
  'Grade 5 Titanium frame with 100% recycled aluminum substructure',
  '{"Chip":"Apple A18 Pro","Camera":"48MP Fusion + 5x Telephoto","Display":"6.3\\" Super Retina XDR 120Hz","Button":"Camera Control Button"}',
  '[999,999,999,979,959,949]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p30',
  'OnePlus 12 5G (256GB, 16GB RAM)',
  'OnePlus',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1567581935884-3349723552ca?w=700&auto=format&fit=crop&q=80',
  '#059669',
  89,
  0,
  'Includes high-speed charging brick in box',
  '{"Charging":"80W SUPERVOOC Fast Charge","Battery":"5400mAh Massive","Display":"6.82\\" 2K 120Hz ProXDR","Chip":"Snapdragon 8 Gen 3"}',
  '[799,799,769,739,719,699]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p31',
  'Samsung Galaxy Z Flip 6 Foldable (256GB)',
  'Samsung',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1574944985070-8f3ebc6b79d2?w=700&auto=format&fit=crop&q=80',
  '#6366f1',
  91,
  1,
  'Enhanced recycled plastic in hinge & packaging',
  '{"Design":"Compact Clamshell Foldable","FlexWindow":"3.4\\" Super AMOLED Cover","MainScreen":"6.7\\" Dynamic AMOLED 2X","Durability":"IP48 Water Resistance"}',
  '[1099,1049,999,949,919,899]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p32',
  'Google Pixel 8a Budget AI Flagship (128GB)',
  'Google',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=700&auto=format&fit=crop&q=80',
  '#0284c7',
  92,
  1,
  'Back cover made with 76% recycled plastic',
  '{"Chip":"Google Tensor G3","Display":"6.1\\" Actua 120Hz OLED","Updates":"7 Years OS Support","Camera":"64MP Main with Best Take AI"}',
  '[499,499,479,459,449,449]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p33',
  'Motorola Edge 50 Ultra (512GB, Real Wood Back)',
  'Motorola',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=700&auto=format&fit=crop&q=80',
  '#78350f',
  83,
  1,
  'FSC-certified natural wood finish & plastic-free soy packaging',
  '{"Charging":"125W TurboPower + 50W Wireless","Camera":"Pantone Validated Colors 50MP Periscope","Display":"6.7\\" 144Hz pOLED Curved","WaterRating":"IP68"}',
  '[949,919,889,869,849,849]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p34',
  'Apple iPhone 15 (128GB USB-C Dynamic Island)',
  'Apple',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=700&auto=format&fit=crop&q=80',
  '#ec4899',
  93,
  1,
  '75% recycled aluminum enclosure & 100% recycled cobalt',
  '{"Port":"Universal USB-C","Display":"Dynamic Island OLED","Camera":"48MP Main with 2x Telephoto Sensor","Chip":"A16 Bionic"}',
  '[799,799,749,729,699,699]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p35',
  'Nothing Phone (2) Transparent LED Glyph (256GB)',
  'Nothing',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=700&auto=format&fit=crop&q=80',
  '#09090b',
  88,
  1,
  '100% recycled aluminum mid-frame & 80% recycled steel parts',
  '{"Interface":"Glyph LED Light Notifications","OS":"Nothing OS 2.5 Clean","Chip":"Snapdragon 8+ Gen 1","Display":"6.7\\" Flexible LTPO AMOLED 120Hz"}',
  '[649,629,599,579,549,549]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p36',
  'Xiaomi 14 Ultra Leica Quad-Camera Flagship (512GB)',
  'Xiaomi',
  'Smartphones',
  'phone',
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700&auto=format&fit=crop&q=80',
  '#1c1917',
  87,
  0,
  'Heavy ceramic / vegan leather construction',
  '{"Optics":"Leica Quad 50MP Cameras with 1-Inch Sensor","Display":"6.73\\" WQHD+ 120Hz LTPO AMOLED","Charging":"90W HyperCharge + 80W Wireless","Chip":"Snapdragon 8 Gen 3"}',
  '[1299,1249,1199,1149,1099,1099]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p4',
  'Garmin Forerunner 265 GPS Running Watch',
  'Garmin',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
  '#059669',
  86,
  0,
  'Standard retail packaging',
  '{"Display":"1.3\\" AMOLED","GPS":"Multi-Band GNSS","Battery":"13 Days","WaterRating":"5 ATM"}',
  '[449,449,439,429,399,389]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p8',
  'Apple Watch Series 10 GPS (42mm)',
  'Apple',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=700&auto=format&fit=crop&q=80',
  '#7c3aed',
  94,
  1,
  'Carbon Neutral certified with 100% recycled cobalt battery',
  '{"Display":"Wide-Angle OLED","Sensors":"ECG, Sleep Apnea, Temp","WaterRating":"50m Swimproof","Charging":"Fast Charge 30m"}',
  '[399,399,389,379,359,349]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p37',
  'Samsung Galaxy Watch 7 (44mm Bluetooth)',
  'Samsung',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1510017803434-a899398421b3?w=700&auto=format&fit=crop&q=80',
  '#2563eb',
  90,
  1,
  'Band made from recycled marine plastics',
  '{"Processor":"3nm Exynos W1000","Sensor":"BioActive Bio-impedance & ECG","AI":"Energy Score & Wellness Tips","Display":"Sapphire Crystal AMOLED"}',
  '[329,319,299,289,279,269]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p38',
  'Oura Ring Gen 3 Smart Health Tracker Ring',
  'Oura',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=700&auto=format&fit=crop&q=80',
  '#d97706',
  92,
  0,
  'Titanium durability with non-allergenic medical inner molding',
  '{"Sensors":"Research-grade Sleep, Readiness & HRV","Battery":"Up to 7 Days","Waterproof":"100m Submersible","Weight":"4 to 6 grams"}',
  '[349,349,329,319,299,299]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p39',
  'Apple Watch Ultra 2 Rugged Titanium (49mm)',
  'Apple',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1544117519-31a4b719223d?w=700&auto=format&fit=crop&q=80',
  '#ea580c',
  95,
  1,
  '95% recycled titanium case & carbon neutral combinations',
  '{"Brightness":"3000 Nits Outdoor Display","Battery":"Up to 72 Hours in Low Power","Diving":"EN13319 40m Depth Gauge","GPS":"Precision Dual-Frequency"}',
  '[799,799,779,769,749,749]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p40',
  'Garmin Fenix 7 Pro Solar Sapphire Multisport',
  'Garmin',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=700&auto=format&fit=crop&q=80',
  '#0f172a',
  88,
  1,
  'Power Glass solar charging extends battery life sustainably',
  '{"Solar":"Solar Charging Lens","Battery":"Up to 22 Days Smartwatch Mode","Flashlight":"Built-in LED Multi-Color","Maps":"TopoActive Preloaded"}',
  '[799,779,749,729,699,699]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p41',
  'Fitbit Charge 6 Fitness & Heart Rate Tracker',
  'Fitbit',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=700&auto=format&fit=crop&q=80',
  '#0284c7',
  87,
  0,
  'Compact recyclable paper sleeve',
  '{"GoogleIntegration":"Google Maps & Google Wallet Built-in","Battery":"Up to 7 Days","Sensors":"ECG app & EDA Stress Scanner","WaterRating":"50m"}',
  '[159,149,139,139,129,129]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p42',
  'WHOOP 4.0 Activity & Sleep Recovery Strap',
  'WHOOP',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?w=700&auto=format&fit=crop&q=80',
  '#09090b',
  84,
  0,
  'Fabric band with waterproof on-the-go wireless battery pack',
  '{"Design":"Screen-free Distractionless","Metrics":"Strain, Recovery, Sleep Coaching","Waterproof":"IP68 Wireless Charging on Wrist","Wearable":"Anywhere Tech"}',
  '[279,269,259,249,239,239]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p43',
  'Amazfit GTR 4 Classic Smartwatch (14-Day Battery)',
  'Amazfit',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=700&auto=format&fit=crop&q=80',
  '#475569',
  83,
  0,
  'Standard consumer electronics packaging',
  '{"Battery":"14 Days Regular Usage","GPS":"Dual-Band Circular Polarized","Screen":"1.43\\" HD AMOLED","Sports":"150+ Sports Modes"}',
  '[199,189,179,169,169,159]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p44',
  'Google Pixel Watch 3 (45mm Actua AMOLED)',
  'Google',
  'Wearables',
  'watch',
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=700&auto=format&fit=crop&q=80',
  '#0d9488',
  89,
  1,
  '100% recycled aluminum case & plastic-free packaging',
  '{"Screen":"45mm Actua Display (2,000 Nits)","OS":"Wear OS 5 with Gemini AI","Fitness":"Fitbit Deep Integration","Battery":"Up to 36 Hours in Saver Mode"}',
  '[399,399,379,369,349,349]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p6',
  'EcoFlow Smart Air Purifier HEPA-13',
  'EcoFlow',
  'Home & Eco',
  'eco',
  'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=700&auto=format&fit=crop&q=80',
  '#10b981',
  84,
  1,
  'Energy Star Ultra-Low Wattage + Biodegradable Filter Frame',
  '{"Coverage":"650 sq ft","Noise":"22dB Sleep Mode","Filter":"True HEPA-13","Power":"18W Eco"}',
  '[249,239,229,219,199,189]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p10',
  'Breville Barista Express Espresso Machine',
  'Breville',
  'Home & Eco',
  'home',
  'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=700&auto=format&fit=crop&q=80',
  '#b45309',
  91,
  0,
  'Durable stainless steel design built for 10+ year lifespan',
  '{"Grinder":"Built-in Conical Burr","Pressure":"15-Bar Italian Pump","Heating":"PID Temp Control","Tank":"2L Removable"}',
  '[749,749,699,679,649,629]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p12',
  'EcoWatt Solar Portable Power Station 500Wh',
  'EcoFlow',
  'Home & Eco',
  'eco',
  'https://images.unsplash.com/photo-1620714223084-8fcacc6dfd8d?w=700&auto=format&fit=crop&q=80',
  '#16a34a',
  87,
  1,
  'Solar-ready LiFePO4 battery (3,000+ cycles) for clean backup power',
  '{"Capacity":"512Wh LiFePO4","Output":"600W AC Pure Sine","ChargeTime":"60 Min Fast Charge","Weight":"6.1kg"}',
  '[499,479,449,429,399,379]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p45',
  'Dyson V15 Detect Cordless Vacuum Cleaner',
  'Dyson',
  'Home & Eco',
  'home',
  'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=700&auto=format&fit=crop&q=80',
  '#d97706',
  93,
  1,
  'Washable lifetime HEPA filter eliminates disposable bag waste',
  '{"Suction":"240 AW Powerful","Laser":"Green Fluffy Optic Illumination","RunTime":"60 Minutes","Sensor":"Piezo Dust Particle Counter"}',
  '[749,749,699,679,649,599]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p46',
  'Philips Hue Smart LED Starter Kit (4 Bulbs + Bridge)',
  'Philips',
  'Home & Eco',
  'eco',
  'https://images.unsplash.com/photo-1550985616-10810253b84d?w=700&auto=format&fit=crop&q=80',
  '#8b5cf6',
  88,
  1,
  'Energy-saving 9.5W A19 LED bulbs with 25,000 hour lifespan',
  '{"Colors":"16 Million White & Color Ambiance","Protocol":"Zigbee & Matter Compatible","Lifespan":"25,000 Hours","App":"Automations & Geofencing"}',
  '[199,199,189,179,169,159]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p47',
  'Ecobee Smart Thermostat Premium with Sensor',
  'Ecobee',
  'Home & Eco',
  'eco',
  'https://images.unsplash.com/photo-1563770660941-20978e870e26?w=700&auto=format&fit=crop&q=80',
  '#059669',
  90,
  1,
  'ENERGY STAR certified; saves up to 26% on heating & cooling costs',
  '{"Display":"Zinc Faceplate Touchscreen","Sensor":"Remote SmartSensor Room Occupancy","AirQuality":"Built-in VOC & Humidity Monitor","Voice":"Siri & Alexa Built-in"}',
  '[249,249,239,229,219,219]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p48',
  'Instant Pot Duo Crisp 11-in-1 Air Fryer & Pressure Cooker',
  'Instant Pot',
  'Home & Eco',
  'home',
  'https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=700&auto=format&fit=crop&q=80',
  '#dc2626',
  92,
  1,
  'Pressure cooking reduces kitchen cooking energy consumption by up to 70%',
  '{"Capacity":"8 Quart Large Family","Functions":"Pressure Cook, Air Fry, Roast, Dehydrate","Lid":"2 Removable Lids Included","Safety":"10+ Proven Safety Mechanisms"}',
  '[199,189,179,169,159,149]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p49',
  'Roborock S8 Pro Ultra Robot Vacuum & Mop (Self-Drying)',
  'Roborock',
  'Home & Eco',
  'home',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?w=700&auto=format&fit=crop&q=80',
  '#1e293b',
  91,
  1,
  'Automatic warm-air mop drying prevents mildew without chemical detergents',
  '{"Dock":"RockDock Ultra (Empty, Wash, Refill, Dry)","Suction":"6,000 Pa HyperForce","Mopping":"VibraRise 2.0 Dual Sonic Scrubbing","Navigation":"Reactive 3D Obstacle Avoidance"}',
  '[1499,1399,1349,1299,1249,1199]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p50',
  'Ninja Air Fryer Pro XL 6-in-1 (5.5 Qt)',
  'Ninja',
  'Home & Eco',
  'home',
  'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=700&auto=format&fit=crop&q=80',
  '#09090b',
  89,
  0,
  'PTFE ceramic non-stick basket',
  '{"Capacity":"5.5 Qt (Up to 5 lbs Fries)","TempRange":"105°F to 450°F Max Crisp","Programs":"Air Fry, Roast, Reheat, Dehydrate","Cleaning":"Dishwasher Safe Basket"}',
  '[159,149,139,129,119,119]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p51',
  'AeroGarden Harvest Indoor Hydroponic Herb Garden',
  'AeroGarden',
  'Home & Eco',
  'eco',
  'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=700&auto=format&fit=crop&q=80',
  '#15803d',
  85,
  1,
  'Grow organic fresh herbs year-round with zero pesticides and 95% less water',
  '{"Plants":"6-Pod Gourmet Herb Seed Kit Included","Lighting":"20W Full Spectrum LED Grow Lights","Timer":"Automated Light & Water Reminder","Dimensions":"Compact Countertop Fit"}',
  '[139,129,119,109,99,89]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p7',
  'Fujifilm X-S20 Mirrorless Camera Kit (18-55mm)',
  'Fujifilm',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
  '#dc2626',
  82,
  0,
  'Standard manufacturer packaging',
  '{"Sensor":"26.1MP X-Trans 4","Video":"6.2K/30p Open Gate","IBIS":"7-Stop Stabilization","Weight":"491g"}',
  '[1399,1399,1349,1329,1299,1269]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p52',
  'Sony Alpha A7 IV Full-Frame Mirrorless (Body Only)',
  'Sony',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=700&auto=format&fit=crop&q=80',
  '#ea580c',
  96,
  1,
  'SORPLAS recycled plastics used in camera body construction',
  '{"Sensor":"33MP Full-Frame Exmor R CMOS","Video":"4K 60p 10-bit 4:2:2","Autofocus":"Real-time Eye AF Human/Animal/Bird","Stabilization":"5.5-Stop In-body Image Stabilization"}',
  '[2499,2449,2399,2299,2249,2198]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p53',
  'Canon EOS R6 Mark II Mirrorless Body',
  'Canon',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?w=700&auto=format&fit=crop&q=80',
  '#991b1b',
  92,
  0,
  'Recyclable cardboard inner trays',
  '{"Sensor":"24.2MP Dual Pixel CMOS AF II","Burst":"40 fps Electronic Shutter","Video":"6K Oversampled 4K 60p Uncropped","IBIS":"Up to 8-Stops Coordinated Control"}',
  '[2499,2399,2349,2299,2249,2199]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p54',
  'GoPro HERO 13 Black 5.3K Action Camera',
  'GoPro',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=700&auto=format&fit=crop&q=80',
  '#0284c7',
  94,
  1,
  'Reusable travel zipper case included instead of throwaway packaging',
  '{"Video":"5.3K 60fps & 4K 120fps Slow-mo","Stabilization":"HyperSmooth 6.0 + 360° Horizon Lock","Waterproof":"10m (33ft) Without Housing","Battery":"Enduro Cold-Weather Included"}',
  '[399,399,389,379,359,349]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p55',
  'DJI Mini 4 Pro Drone with RC-N2 Remote',
  'DJI',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=700&auto=format&fit=crop&q=80',
  '#64748b',
  95,
  0,
  'Standard retail box with foam interior cushioning',
  '{"Weight":"Under 249g (No FAA Registration Required)","Video":"4K/60fps HDR True Vertical Shooting","Sensing":"Omnidirectional Active Obstacle Sensing","Transmission":"20km FHD Video Transmission"}',
  '[849,819,799,779,759,759]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p56',
  'Nikon Z f Retro Full-Frame Mirrorless (Body Only)',
  'Nikon',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
  '#171717',
  90,
  0,
  'Precision carved brass control dials for lifetime durability',
  '{"Aesthetics":"Classic Film Camera Magnesium Dials","Sensor":"24.5MP BSI Full-Frame","Processor":"EXPEED 7 AI Powered","Mode":"Dedicated Black & White Monocrome Switch"}',
  '[1999,1949,1899,1849,1799,1799]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p57',
  'Panasonic Lumix S5 II Hybrid Full-Frame Kit',
  'Panasonic',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=700&auto=format&fit=crop&q=80',
  '#0369a1',
  88,
  0,
  'Industrial grade weather-sealed chassis',
  '{"Autofocus":"Phase Hybrid AF (779 Focus Points)","Video":"6K 30p 10-bit 4:2:0 Unlimited Recording","Cooling":"Built-in Fan Thermal Cooling","Lens":"20-60mm F3.5-5.6 Kit Included"}',
  '[2199,2099,2049,1999,1949,1899]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p58',
  'Insta360 X4 8K 360-Degree Pocket Action Camera',
  'Insta360',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=700&auto=format&fit=crop&q=80',
  '#475569',
  91,
  0,
  'Standard consumer electronics retail box',
  '{"Video":"8K 30fps 360° Capture & 4K 100fps Flat","InvisibleSelfie":"Automatic Invisible Selfie Stick Algorithm","LensGuards":"Removable Heavy-Duty Lens Guards","Screen":"2.5\\" Corning Gorilla Touchscreen"}',
  '[499,499,479,469,449,449]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p59',
  'Sony ZV-E10 Vlogging Camera Kit (16-50mm)',
  'Sony',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&auto=format&fit=crop&q=80',
  '#4338ca',
  89,
  1,
  'Windscreen deadcat made from recycled fiber material',
  '{"Sensor":"24.2MP APS-C Exmor CMOS","Audio":"Directional 3-Capsule Mic with Windscreen","Screen":"Vari-angle Flip LCD Touchscreen","Feature":"Product Showcase Setting Autofocus"}',
  '[749,729,699,679,649,648]'
);

INSERT INTO `products` (`id`, `name`, `brand`, `category`, `artwork`, `image`, `color`, `popularity`, `eco_friendly`, `eco_note`, `specs`, `price_history`) VALUES (
  'p60',
  'Canon PowerShot V10 Pocket Vlogging Camera',
  'Canon',
  'Cameras',
  'camera',
  'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?w=700&auto=format&fit=crop&q=80',
  '#047857',
  81,
  0,
  'Ultra-compact paper packaging',
  '{"FormFactor":"Vertical Smartphone Style Pocket Fit","Sensor":"1.0-inch High Sensitivity CMOS","Lens":"19mm Wide-angle Vlog Lens","Stand":"Built-in Multi-position Kickstand"}',
  '[429,419,399,389,379,379]'
);

-- ============================================================================
-- SEED DATA: store_listings (Multi-retailer price comparison records)
-- ============================================================================
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p1',
  'Amazon',
  348.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p1',
  'BestBuy',
  349.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p1',
  'SoundCraft Local',
  329.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p1',
  'Walmart',
  359.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p1',
  'Daraz Mall',
  365.00,
  5.00,
  0,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p9',
  'BestBuy',
  219.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p9',
  'SoundCraft Local',
  199.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p9',
  'Amazon',
  219.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p9',
  'Target',
  249.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p13',
  'Amazon',
  189.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p13',
  'Apple Store',
  249.00,
  0.00,
  1,
  0,
  'https://apple.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p13',
  'BestBuy',
  199.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p13',
  'Target',
  199.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p14',
  'BestBuy',
  379.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p14',
  'Amazon',
  389.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p14',
  'SoundCraft Local',
  375.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p14',
  'Walmart',
  429.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p15',
  'Amazon',
  289.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p15',
  'BestBuy',
  299.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p15',
  'SoundCraft Local',
  285.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p16',
  'Walmart',
  89.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p16',
  'Amazon',
  99.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p16',
  'BestBuy',
  99.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p16',
  'Target',
  109.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p17',
  'Amazon',
  248.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p17',
  'BestBuy',
  249.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p17',
  'Daraz Mall',
  265.00,
  6.00,
  1,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p18',
  'BestBuy',
  349.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p18',
  'Amazon',
  359.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p18',
  'SoundCraft Local',
  339.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p19',
  'Amazon',
  75.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p19',
  'Walmart',
  79.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p19',
  'Target',
  89.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p20',
  'Amazon',
  139.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p20',
  'BestBuy',
  149.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p20',
  'SoundCraft Local',
  135.00,
  0.00,
  1,
  1,
  'https://soundcraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p2',
  'Apple Store',
  1299.00,
  0.00,
  1,
  0,
  'https://apple.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p2',
  'BestBuy',
  1149.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p2',
  'Amazon',
  1169.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p2',
  'TechBazaar Indie',
  1185.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p5',
  'Dell Official',
  1599.00,
  0.00,
  1,
  0,
  'https://dell.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p5',
  'BestBuy',
  1499.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p5',
  'Amazon',
  1479.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p5',
  'TechBazaar Indie',
  1510.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p21',
  'BestBuy',
  1499.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p21',
  'Amazon',
  1549.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p21',
  'TechBazaar Indie',
  1520.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p22',
  'BestBuy',
  1399.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p22',
  'Amazon',
  1449.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p22',
  'Walmart',
  1499.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p23',
  'BestBuy',
  1249.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p23',
  'Amazon',
  1279.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p23',
  'HP Direct',
  1349.00,
  0.00,
  1,
  0,
  'https://hp.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p24',
  'Amazon',
  1799.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p24',
  'BestBuy',
  1849.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p24',
  'Apple Store',
  1999.00,
  0.00,
  1,
  0,
  'https://apple.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p25',
  'Amazon',
  749.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p25',
  'BestBuy',
  779.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p25',
  'Walmart',
  799.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p26',
  'BestBuy',
  999.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p26',
  'Amazon',
  1049.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p26',
  'Target',
  1099.00,
  0.00,
  0,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p27',
  'TechBazaar Indie',
  1049.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p27',
  'Amazon',
  1099.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p28',
  'Walmart',
  429.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p28',
  'Amazon',
  449.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p28',
  'BestBuy',
  469.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p28',
  'Daraz Mall',
  459.00,
  10.00,
  1,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p3',
  'Samsung Direct',
  859.00,
  0.00,
  1,
  0,
  'https://samsung.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p3',
  'Amazon',
  789.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p3',
  'Daraz Mall',
  769.00,
  8.00,
  1,
  0,
  'https://daraz.pk'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p3',
  'BestBuy',
  799.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p11',
  'Google Store',
  999.00,
  0.00,
  1,
  0,
  'https://store.google.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p11',
  'BestBuy',
  899.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p11',
  'Amazon',
  919.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p11',
  'Daraz Mall',
  945.00,
  5.00,
  1,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p29',
  'BestBuy',
  949.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p29',
  'Apple Store',
  999.00,
  0.00,
  1,
  0,
  'https://apple.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p29',
  'Amazon',
  969.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p29',
  'Walmart',
  979.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p30',
  'Amazon',
  699.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p30',
  'BestBuy',
  719.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p30',
  'Daraz Mall',
  729.00,
  8.00,
  1,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p31',
  'BestBuy',
  899.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p31',
  'Samsung Direct',
  999.00,
  0.00,
  1,
  0,
  'https://samsung.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p31',
  'Amazon',
  929.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p32',
  'Amazon',
  449.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p32',
  'BestBuy',
  449.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p32',
  'Target',
  479.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p33',
  'Amazon',
  849.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p33',
  'BestBuy',
  879.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p34',
  'Walmart',
  699.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p34',
  'Amazon',
  719.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p34',
  'Apple Store',
  799.00,
  0.00,
  1,
  0,
  'https://apple.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p35',
  'Amazon',
  549.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p35',
  'TechBazaar Indie',
  565.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p36',
  'Daraz Mall',
  1099.00,
  10.00,
  1,
  0,
  'https://daraz.pk'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p36',
  'Amazon',
  1149.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p36',
  'TechBazaar Indie',
  1120.00,
  0.00,
  1,
  1,
  'https://techbazaar.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p4',
  'Amazon',
  419.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p4',
  'RunGear Niche',
  389.00,
  0.00,
  1,
  1,
  'https://rungear.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p4',
  'Target',
  449.00,
  0.00,
  1,
  0,
  'https://target.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p4',
  'Walmart',
  425.00,
  0.00,
  0,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p8',
  'Apple Store',
  399.00,
  0.00,
  1,
  0,
  'https://apple.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p8',
  'Walmart',
  349.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p8',
  'Amazon',
  359.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p8',
  'Target',
  369.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p37',
  'Amazon',
  269.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p37',
  'BestBuy',
  279.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p37',
  'Samsung Direct',
  329.00,
  0.00,
  1,
  0,
  'https://samsung.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p38',
  'BestBuy',
  299.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p38',
  'Amazon',
  319.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p38',
  'RunGear Niche',
  295.00,
  0.00,
  1,
  1,
  'https://rungear.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p39',
  'BestBuy',
  749.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p39',
  'Amazon',
  759.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p39',
  'Apple Store',
  799.00,
  0.00,
  1,
  0,
  'https://apple.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p40',
  'Amazon',
  699.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p40',
  'RunGear Niche',
  689.00,
  0.00,
  1,
  1,
  'https://rungear.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p40',
  'Target',
  749.00,
  0.00,
  0,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p41',
  'Walmart',
  129.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p41',
  'Amazon',
  139.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p41',
  'BestBuy',
  139.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p41',
  'Target',
  149.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p42',
  'Amazon',
  239.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p42',
  'RunGear Niche',
  235.00,
  0.00,
  1,
  1,
  'https://rungear.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p42',
  'BestBuy',
  249.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p43',
  'Amazon',
  159.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p43',
  'Daraz Mall',
  169.00,
  5.00,
  1,
  0,
  'https://daraz.pk'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p43',
  'Walmart',
  179.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p44',
  'Google Store',
  399.00,
  0.00,
  1,
  0,
  'https://store.google.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p44',
  'BestBuy',
  349.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p44',
  'Amazon',
  359.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p6',
  'GreenHome Co-op',
  189.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p6',
  'Amazon',
  215.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p6',
  'Target',
  229.00,
  0.00,
  1,
  0,
  'https://target.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p6',
  'Walmart',
  219.00,
  6.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p10',
  'Amazon',
  649.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p10',
  'Target',
  699.00,
  0.00,
  1,
  0,
  'https://target.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p10',
  'RoastHouse Niche',
  629.00,
  0.00,
  1,
  1,
  'https://roasthouse.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p10',
  'Walmart',
  679.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p12',
  'GreenHome Co-op',
  379.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p12',
  'Amazon',
  399.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p12',
  'Walmart',
  429.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p12',
  'Daraz Mall',
  415.00,
  10.00,
  1,
  0,
  'https://daraz.pk'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p45',
  'Amazon',
  599.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p45',
  'BestBuy',
  649.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p45',
  'Target',
  679.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p46',
  'BestBuy',
  159.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p46',
  'Amazon',
  169.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p46',
  'GreenHome Co-op',
  155.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p47',
  'Amazon',
  219.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p47',
  'GreenHome Co-op',
  215.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p47',
  'BestBuy',
  229.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p48',
  'Walmart',
  149.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p48',
  'Target',
  169.00,
  0.00,
  1,
  0,
  'https://target.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p48',
  'Amazon',
  159.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p49',
  'Amazon',
  1199.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p49',
  'BestBuy',
  1249.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p49',
  'GreenHome Co-op',
  1180.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p50',
  'Walmart',
  119.00,
  0.00,
  1,
  0,
  'https://walmart.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p50',
  'Target',
  129.00,
  0.00,
  1,
  0,
  'https://target.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p50',
  'Amazon',
  129.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p50',
  'BestBuy',
  139.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p51',
  'Amazon',
  89.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p51',
  'GreenHome Co-op',
  85.00,
  0.00,
  1,
  1,
  'https://greenhome.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p51',
  'Target',
  99.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p7',
  'Amazon',
  1349.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p7',
  'LensCraft Local',
  1269.00,
  0.00,
  1,
  1,
  'https://lenscraft.example.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p7',
  'BestBuy',
  1399.00,
  0.00,
  0,
  0,
  'https://bestbuy.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p52',
  'BestBuy',
  2198.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p52',
  'Amazon',
  2248.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p52',
  'LensCraft Local',
  2180.00,
  0.00,
  1,
  1,
  'https://lenscraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p53',
  'Amazon',
  2199.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p53',
  'BestBuy',
  2299.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p53',
  'LensCraft Local',
  2175.00,
  0.00,
  1,
  1,
  'https://lenscraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p54',
  'BestBuy',
  349.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p54',
  'Amazon',
  369.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p54',
  'Target',
  379.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p55',
  'Amazon',
  759.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p55',
  'BestBuy',
  779.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p55',
  'DroneZone Indie',
  749.00,
  0.00,
  1,
  1,
  'https://dronezone.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p56',
  'BestBuy',
  1799.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p56',
  'Amazon',
  1849.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p56',
  'LensCraft Local',
  1780.00,
  0.00,
  1,
  1,
  'https://lenscraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p57',
  'Amazon',
  1899.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p57',
  'BestBuy',
  1949.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p57',
  'LensCraft Local',
  1880.00,
  0.00,
  1,
  1,
  'https://lenscraft.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p58',
  'Amazon',
  449.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p58',
  'BestBuy',
  469.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p58',
  'DroneZone Indie',
  445.00,
  0.00,
  1,
  1,
  'https://dronezone.example.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p59',
  'Amazon',
  648.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p59',
  'BestBuy',
  679.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p59',
  'Target',
  699.00,
  0.00,
  1,
  0,
  'https://target.com'
);

INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p60',
  'Amazon',
  379.00,
  0.00,
  1,
  0,
  'https://amazon.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p60',
  'BestBuy',
  399.00,
  0.00,
  1,
  0,
  'https://bestbuy.com'
);
INSERT INTO `store_listings` (`product_id`, `store_name`, `price`, `shipping`, `in_stock`, `is_niche_store`, `vendor_url`) VALUES (
  'p60',
  'Walmart',
  419.00,
  0.00,
  0,
  0,
  'https://walmart.com'
);

-- ============================================================================
-- SEED DATA: reviews (Verified customer reviews & star ratings)
-- ============================================================================
INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p1',
  1,
  'Ayesha K.',
  5.0,
  1,
  'Best noise cancellation for studying and flights. Found it $20 cheaper at SoundCraft Local via ShopSmart!'
);
INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p1',
  1,
  'Bilal M.',
  4.5,
  1,
  'Super comfortable for 8-hour coding sessions. Call quality is crystal clear.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p9',
  1,
  'Tariq W.',
  4.5,
  1,
  'Rich room-filling sound for its compact footprint.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p13',
  1,
  'Danish M.',
  5.0,
  1,
  'Adaptive Audio and Transparency mode are unbeatable for commuting.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p14',
  1,
  'Zehra B.',
  4.5,
  1,
  'Unmatched comfort. Bose clamping force is super gentle on glasses.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p15',
  1,
  'Farhan Y.',
  5.0,
  1,
  '60-hour battery life is real! I charge them once every 3 weeks.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p16',
  1,
  'Sana V.',
  4.5,
  1,
  'Punchy bass and fits right into bicycle water bottle holders.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p17',
  1,
  'Adeel C.',
  4.5,
  1,
  'Significant size reduction compared to XM4, fits snugly and great sound.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p18',
  1,
  'Hassan N.',
  5.0,
  1,
  'Iconic vintage aesthetics and room-shaking audio clarity.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p19',
  1,
  'Iqra F.',
  4.5,
  1,
  'Best budget ANC headphones under $100. LDAC sound quality is shocking for the price.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p20',
  1,
  'Kashif L.',
  5.0,
  1,
  'The gold standard for podcasting, music production, and critical listening.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p2',
  1,
  'Usman T.',
  5.0,
  1,
  'Silent, fast, and saved $150 instantly by comparing BestBuy against the official store.'
);
INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p2',
  1,
  'Sara R.',
  5.0,
  1,
  'Handles full-stack development and Figma smoothly without heating up.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p5',
  1,
  'Kamran S.',
  4.5,
  1,
  'Stunning OLED screen for video editing and UI design.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p21',
  1,
  'Muneeb J.',
  5.0,
  1,
  'The best engineering keyboard on any portable laptop. Ultra lightweight.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p22',
  1,
  'Waleed G.',
  5.0,
  1,
  'Runs Cyberpunk at ultra settings while fitting into a regular backpack.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p23',
  1,
  'Hoorain T.',
  4.5,
  1,
  'The stylus experience for digital note-taking and sketches is magnificent.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p24',
  1,
  'Zubair K.',
  5.0,
  1,
  'Compiles large Docker containers and Android Studio projects in seconds.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p25',
  1,
  'Sohail P.',
  4.5,
  1,
  'Exceptional OLED screen at this price point. Great student laptop.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p26',
  1,
  'Noman A.',
  4.5,
  1,
  'Battery life easily lasts 2 full working days on Wi-Fi without needing a charger.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p27',
  1,
  'Junaid E.',
  5.0,
  1,
  'Upgraded the battery and RAM myself in 5 minutes with one screwdriver.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p28',
  1,
  'Mehak Z.',
  4.5,
  1,
  'Solid build for online classes and budget office tasks.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p3',
  1,
  'Hamza A.',
  4.5,
  1,
  'Compact flagship with an awesome camera. Price comparison saved me almost $80.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p11',
  1,
  'Salman H.',
  4.5,
  1,
  'Unmatched still photography and clean Android experience.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p29',
  1,
  'Rehan M.',
  5.0,
  1,
  'Camera Control button makes shooting 4K 120fps video super intuitive.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p30',
  1,
  'Danyal S.',
  4.5,
  1,
  'Battery lasts nearly two days and charges 0 to 100% in 28 minutes.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p31',
  1,
  'Sonia B.',
  4.5,
  1,
  'Fits in tiny pockets and hands-free selfie mode is brilliant.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p32',
  1,
  'Atif R.',
  5.0,
  1,
  'Best smartphone value on the market under $500 with 7 years of software updates.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p33',
  1,
  'Taha B.',
  4.5,
  1,
  'The real wood finish feels organic and unique compared to standard glass slabs.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p34',
  1,
  'Rabia N.',
  5.0,
  1,
  'USB-C switch means one cable charges my laptop and my phone!'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p35',
  1,
  'Faizan D.',
  4.5,
  1,
  'Glyph timer and countdown light features are actually useful and distinctive.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p36',
  1,
  'Arsalan M.',
  5.0,
  1,
  'The variable aperture camera feels like shooting with a real DSLR.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p4',
  1,
  'Zainab N.',
  5.0,
  1,
  'Incredibly accurate GPS and training readiness stats. RunGear Niche had the best deal.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p8',
  1,
  'Fatima Z.',
  4.5,
  1,
  'Thinner design feels great all day. Fast charging is a huge upgrade.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p37',
  1,
  'Haris Q.',
  4.5,
  1,
  'The new 3nm chip makes scrolling and heart-rate updates instantaneously fast.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p38',
  1,
  'Amna G.',
  5.0,
  1,
  'Much more comfortable to sleep with than any smartwatch.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p39',
  1,
  'Shahid W.',
  5.0,
  1,
  'Battery lasts entire hiking weekends with full GPS tracking active.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p40',
  1,
  'Irfan J.',
  5.0,
  1,
  'Indestructible titanium sapphire construction. The built-in flashlight is surprisingly handy.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p41',
  1,
  'Nida M.',
  4.5,
  1,
  'Slim, lightweight, and heart rate readings sync directly into gym treadmill screens.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p42',
  1,
  'Basit A.',
  4.5,
  1,
  'Screen-free design helps reduce digital distraction. Daily recovery score guides workout intensity.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p43',
  1,
  'Sohail K.',
  4.5,
  1,
  'Crazy 2-week battery life for half the price of Apple and Samsung watches.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p44',
  1,
  'Yahya V.',
  4.5,
  1,
  'The larger 45mm size was desperately needed. Super smooth UI.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p6',
  1,
  'Hina F.',
  5.0,
  1,
  'Quiet and eco-friendly. Noticeable air quality improvement in my apartment.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p10',
  1,
  'Nadia P.',
  5.0,
  1,
  'Cafe-grade lattes at home every morning. Saved $120 off MSRP!'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p12',
  1,
  'Jamil X.',
  4.5,
  1,
  'Powers my laptop and Wi-Fi router during load-shedding with zero noise.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p45',
  1,
  'Saima H.',
  5.0,
  1,
  'The green laser reveals dust on hard floors you never even knew was there.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p46',
  1,
  'Waqas T.',
  4.5,
  1,
  'Matter integration with Apple Home and Google Home is rock solid.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p47',
  1,
  'Yasir G.',
  5.0,
  1,
  'Trimmed $35 off my monthly electricity bill with smart schedule setbacks.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p48',
  1,
  'Tahira U.',
  5.0,
  1,
  'Replaced both my slow cooker and separate air fryer. Fantastic crispy wings.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p49',
  1,
  'Bilawal R.',
  5.0,
  1,
  'Zero maintenance robot cleaning. The self-washing dock is worth every penny.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p50',
  1,
  'Bushra S.',
  4.5,
  1,
  'Crispy meals in 15 minutes with 75% less oil than deep frying.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p51',
  1,
  'Lubna Z.',
  5.0,
  1,
  'Fresh basil, parsley, and mint right on my kitchen counter all winter long.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p7',
  1,
  'Omar D.',
  5.0,
  1,
  'Film simulations are gorgeous straight out of camera. Saved $130 with LensCraft Local.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p52',
  1,
  'Farid M.',
  5.0,
  1,
  'The hybrid king for wedding videography and commercial portraits.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p53',
  1,
  'Adnan V.',
  5.0,
  1,
  '40fps burst tracking captures birds in flight effortlessly.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p54',
  1,
  'Khurram T.',
  4.5,
  1,
  'HyperSmooth stabilization makes mountain biking footage look like a gimbal on tracks.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p55',
  1,
  'Shehroz N.',
  5.0,
  1,
  'Sub-249g weight means zero regulatory headaches when travelling abroad.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p56',
  1,
  'Daud H.',
  5.0,
  1,
  'Tactile brass dials make adjusting shutter speed and ISO feel magical again.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p57',
  1,
  'Hassan J.',
  4.5,
  1,
  'Unlimited recording without overheating thanks to the stealth fan vent.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p58',
  1,
  'Zaki F.',
  5.0,
  1,
  'Shoot first, reframe later. Never miss a single angle during snowboarding.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p59',
  1,
  'Mariah B.',
  4.5,
  1,
  'The product showcase mode instantly snaps focus to whatever you hold up to the lens.'
);

INSERT INTO `reviews` (`product_id`, `user_id`, `author_name`, `rating`, `verified_purchase`, `comment`) VALUES (
  'p60',
  1,
  'Eman W.',
  4.5,
  1,
  'The built-in kickstand means I do not need a mini tripod to vlog at cafes.'
);

-- ============================================================================
-- SEED DATA: shopping_lists
-- ============================================================================
INSERT INTO `shopping_lists` (`user_id`, `list_name`, `items`) VALUES
(1, 'University Setup', JSON_ARRAY(
  JSON_OBJECT('productId', 'p2', 'checked', false),
  JSON_OBJECT('productId', 'p1', 'checked', true)
)),
(1, 'Smart Workspace Upgrades', JSON_ARRAY(
  JSON_OBJECT('productId', 'p46', 'checked', true),
  JSON_OBJECT('productId', 'p6', 'checked', false)
)),
(2, 'Fitness & Health Kit', JSON_ARRAY(
  JSON_OBJECT('productId', 'p8', 'checked', true),
  JSON_OBJECT('productId', 'p38', 'checked', false)
)),
(3, 'Creative Photography Gear', JSON_ARRAY(
  JSON_OBJECT('productId', 'p7', 'checked', false),
  JSON_OBJECT('productId', 'p55', 'checked', true)
));

-- ============================================================================
-- SEED DATA: price_alerts
-- ============================================================================
INSERT INTO `price_alerts` (`user_id`, `product_id`, `target_price`, `triggered`) VALUES
(1, 'p1', 330.00, 1),
(1, 'p2', 1100.00, 0),
(2, 'p3', 750.00, 0),
(3, 'p7', 1250.00, 0),
(4, 'p8', 340.00, 0);

-- Verification Query for phpMyAdmin / MySQL CLI
SELECT
  p.category,
  COUNT(DISTINCT p.id) AS total_products,
  COUNT(s.id) AS total_store_listings,
  MIN(s.price) AS lowest_price,
  MAX(s.price) AS highest_price
FROM `products` p
LEFT JOIN `store_listings` s ON p.id = s.product_id
GROUP BY p.category
ORDER BY p.category ASC;
