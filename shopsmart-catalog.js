/**
 * ============================================================================
 * ShopSmart Catalog Importer  (amazon_products_clean.json -> ShopSmart schema)
 * ============================================================================
 * The Amazon marketplace scrape holds ~3,000 raw listings in the form:
 *
 *   { asin, url, title, price, brand, rating, details: [], image }
 *
 * This module converts every listing into the product object ShopSmart renders
 * everywhere (index, categories, deals, compare and the Express API):
 *
 *   { id, name, brand, category, artwork, image, color, popularity,
 *     ecoFriendly, ecoNote, specs, details, priceHistory, stores, reviews,
 *     rating, asin, url }
 *
 * Every listing is assigned a search category by keyword (CATEGORY_RULES), so
 * the category pills, department cards, brand filters and text search all work.
 *
 * Browser usage (any page that loads shopsmart-catalog.js + shopsmart-shared.js):
 *
 *   ShopSmartCatalog.loadInto([SHOP_PRODUCTS, sharedState.products])
 *     .then(added => { ...re-render the grid... });
 *
 * Node usage (server.js):
 *
 *   const { normalizeProducts } = require('./shopsmart-catalog');
 *   const amazonCatalog = normalizeProducts(require('./amazon_products_clean.json'));
 * ============================================================================
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ShopSmartCatalog = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Currency of the scrape is PKR; ShopSmart displays USD.
  const PKR_PER_USD = 278;

  const CATALOG_URL = 'amazon_products_clean.json';
  const ID_PREFIX = 'amz-';

  // ---------------------------------------------------------------------------
  // 0. MULTI-STORE ALLOCATION
  // Every marketplace listing is distributed across these six stores (500 each
  // for the 3,000-listing catalog). Each product also carries 5 competing store
  // offers so the best deal can be compared before clicking "Go to Store".
  // ---------------------------------------------------------------------------
  const STORES = [
    { name: 'Amazon', slug: 'amazon' },
    { name: 'Daraz', slug: 'daraz' },
    { name: 'eBay', slug: 'ebay' },
    { name: 'OLX', slug: 'olx' },
    { name: 'Etsy', slug: 'etsy' },
    { name: 'General Store', slug: 'general' }
  ];
  const STORE_NAMES = STORES.map(function (store) { return store.name; });
  const OFFERS_PER_PRODUCT = 5;

  function storeSearchUrl(storeName, productTitle) {
    const q = encodeURIComponent(String(productTitle || '').trim());
    switch (storeName) {
      case 'Amazon': return 'https://www.amazon.com/s?k=' + q;
      case 'Daraz': return 'https://www.daraz.pk/catalog/?q=' + q;
      case 'eBay': return 'https://www.ebay.com/sch/i.html?_nkw=' + q;
      case 'OLX': return 'https://www.olx.com.pk/items/q-' + q;
      case 'Etsy': return 'https://www.etsy.com/search?q=' + q;
      case 'General Store': return 'https://www.google.com/search?tbm=shop&q=' + q;
      default: return 'https://www.google.com/search?q=' + q;
    }
  }

  // Build 5 deterministic store offers starting from the product's assigned store.
  // Prices vary by store so a real "best deal" always exists to compare.
  function buildStoreListings(primaryIndex, basePrice, seed, productTitle) {
    const offers = [];
    for (let k = 0; k < OFFERS_PER_PRODUCT; k += 1) {
      const store = STORES[(primaryIndex + k) % STORES.length];
      const storeHash = hashCode(seed + '|' + store.name);
      let offerPrice = basePrice;
      let shipping = 0;
      if (k > 0) {
        const percent = 84 + (storeHash % 37); // 84% .. 120% of base price
        offerPrice = Math.max(1, Math.round(basePrice * percent / 100));
        shipping = storeHash % 3 === 0 ? 0 : 3 + (storeHash % 12);
      }
      offers.push({
        name: store.name,
        price: offerPrice,
        shipping: shipping,
        inStock: true,
        niche: false,
        url: storeSearchUrl(store.name, productTitle)
      });
    }
    return offers;
  }

  // ---------------------------------------------------------------------------
  // 1. CATEGORY RULES — most specific rules first, generic fallbacks last
  // ---------------------------------------------------------------------------
  const CATEGORY_RULES = [
    {
      category: 'Phone & Tablet Accessories',
      keywords: ['phone case', 'phone cases', 'tablet case', 'ipad case', 'airpods case', 'screen protector', 'screen protectors', 'tempered glass', 'phone holder', 'phone mount', 'car mount', 'charging cable', 'charging cables', 'usb c cable', 'lightning cable', 'charger', 'chargers', 'power bank', 'powerbank', 'wireless charger', 'phone ring', 'phone stand', 'tablet stand', 'stylus', 'magsafe', 'otg', 'selfie stick']
    },
    {
      category: 'Smartphones',
      keywords: ['smartphone', 'smartphones', 'cell phone', 'cell phones', 'mobile phone', 'unlocked phone', 'iphone', 'android', 'pixel', 'galaxy', 'oneplus', 'xiaomi', 'redmi', 'realme', 'oppo', 'vivo', 'tablet', 'tablets', 'ipad', 'e-reader', 'ereader', 'kindle']
    },
    {
      category: 'Wearables',
      keywords: ['smartwatch', 'smart watch', 'fitness tracker', 'activity tracker', 'apple watch', 'galaxy watch', 'watch band', 'watch bands', 'watch strap', 'garmin', 'fitbit', 'heart rate monitor', 'pedometer', 'wearable']
    },
    {
      category: 'Audio',
      keywords: ['headphone', 'headphones', 'earbud', 'earbuds', 'earphone', 'earphones', 'headset', 'headsets', 'speaker', 'speakers', 'soundbar', 'sound bar', 'subwoofer', 'amplifier', 'turntable', 'record player', 'microphone', 'microphones', 'party speaker', 'boombox', 'audio interface', 'bookshelf speaker']
    },
    {
      category: 'Cameras',
      keywords: ['camera', 'cameras', 'dslr', 'mirrorless', 'camcorder', 'lens', 'lenses', 'tripod', 'gimbal', 'gopro', 'action cam', 'camera bag', 'photography', 'security camera', 'dash cam', 'webcam', 'ring light', 'photo studio']
    },
    {
      category: 'Laptops',
      keywords: ['laptop', 'laptops', 'macbook', 'chromebook', 'notebook computer', 'computer', 'computers', 'desktop', 'all-in-one', 'monitor', 'monitors', 'keyboard', 'keyboards', 'mouse', 'mousepad', 'printer', 'printers', 'scanner', 'hard drive', 'ssd', 'hdd', 'memory card', 'usb hub', 'docking station', 'router', 'wifi', 'modem', 'ethernet', 'graphics card', 'motherboard', 'processor', 'cpu', 'gpu', 'power supply', 'thermal paste', 'laptop stand', 'laptop sleeve', 'keyboard cover']
    },
    {
      category: 'TV & Home Theater',
      keywords: ['television', 'televisions', 'smart tv', 'oled', 'qled', 'projector', 'projectors', 'projector screen', 'streaming stick', 'roku', 'fire tv', 'apple tv', 'hdmi', 'home theater', 'antenna', 'sound base']
    },
    {
      category: 'Gaming',
      keywords: ['gaming', 'video game', 'video games', 'playstation', 'xbox', 'nintendo', 'controller', 'controllers', 'gamepad', 'joystick', 'vr headset', 'game console', 'steam deck', 'arcade', 'gamer']
    },
    {
      category: 'Electronics',
      keywords: ['battery', 'batteries', 'rechargeable', 'power strip', 'surge protector', 'extension cord', 'adapter', 'adaptor', 'cable', 'cables', 'drone', 'gps', 'smart home', 'smart plug', 'smart bulb', 'led strip', 'solar panel', 'inverter', 'generator', 'multimeter', 'soldering', 'raspberry pi', 'arduino', 'sensor', 'relay', 'transistor', 'electronic', 'electronics', 'charger station', 'label printer']
    },
    {
      category: 'Home & Eco',
      keywords: ['eco friendly', 'eco-friendly', 'sustainable', 'recycled', 'biodegradable', 'compostable', 'solar power', 'solar charger', 'energy star', 'bpa free', 'bpa-free', 'reusable', 'zero waste', 'air purifier', 'solar generator']
    },
    {
      category: 'Jewelry & Watches',
      keywords: ['jewelry', 'jewellery', 'necklace', 'necklaces', 'bracelet', 'bracelets', 'earring', 'earrings', 'rings', 'pendant', 'charm', 'anklet', 'cufflink', 'brooch', 'watch', 'watches', 'wristwatch', 'watch box', 'jewelry box', 'signet ring', 'wedding band']
    },
    {
      category: 'Beauty & Personal Care',
      keywords: ['makeup', 'make up', 'lipstick', 'lip gloss', 'mascara', 'eyeliner', 'eyeshadow', 'foundation', 'concealer', 'blush', 'nail polish', 'nail art', 'shampoo', 'conditioner', 'body wash', 'body lotion', 'lotion', 'moisturizer', 'moisturiser', 'serum', 'skincare', 'skin care', 'sunscreen', 'cleanser', 'face wash', 'toner', 'face mask', 'perfume', 'cologne', 'fragrance', 'deodorant', 'antiperspirant', 'razor', 'razors', 'shaving', 'beard trimmer', 'hair dryer', 'hair straightener', 'flat iron', 'curling iron', 'hair oil', 'hair mask', 'toothbrush', 'toothpaste', 'mouthwash', 'dental floss', 'tweezers', 'nail clipper', 'cosmetic', 'cosmetics', 'beauty', 'personal care', 'wig', 'hair extensions', 'bath bomb', 'essential oil', 'eye cream', 'lip balm']
    },
    {
      category: 'Health & Household',
      keywords: ['vitamin', 'vitamins', 'supplement', 'supplements', 'protein powder', 'collagen', 'probiotic', 'omega', 'creatine', 'multivitamin', 'medicine', 'medication', 'pain relief', 'pain reliever', 'ibuprofen', 'aspirin', 'bandage', 'bandages', 'gauze', 'first aid', 'thermometer', 'blood pressure', 'glucose', 'oximeter', 'sanitizer', 'hand sanitizer', 'disinfectant', 'surgical mask', 'knee brace', 'ankle support', 'heating pad', 'ice pack', 'cold pack', 'massage gun', 'massager', 'tens unit', 'pregnancy test', 'capsules', 'immune support', 'allergy', 'melatonin', 'zinc', 'magnesium', 'biotin', 'sleep aid', 'eye drops', 'nasal spray', 'ointment', 'hand soap', 'toilet paper', 'paper towel', 'trash bag', 'detergent', 'fabric softener', 'dish soap', 'bleach', 'cleaning spray', 'air freshener', 'protein bar']
    },
    {
      category: 'Baby',
      keywords: ['baby', 'babies', 'infant', 'newborn', 'toddler', 'diapers', 'diaper', 'stroller', 'car seat', 'crib', 'nursery', 'pacifier', 'baby bottle', 'bottle warmer', 'baby monitor', 'baby wipes', 'bibs', 'onesie', 'onesies', 'swaddle', 'teether', 'baby carrier', 'high chair', 'potty']
    },
    {
      category: 'Toys & Games',
      keywords: ['toy', 'toys', 'lego', 'building block', 'building blocks', 'puzzle', 'puzzles', 'doll', 'dolls', 'action figure', 'action figures', 'board game', 'board games', 'card game', 'plush', 'stuffed animal', 'stuffed animals', 'rc car', 'remote control car', 'train set', 'play set', 'playset', 'kids', 'magnetic tiles', 'playdough', 'play-doh', 'slime', 'figurine', 'kite', 'nerf', 'barbie', 'hot wheels', 'pokemon']
    },
    {
      category: 'Sports & Outdoors',
      keywords: ['yoga mat', 'dumbbell', 'dumbbells', 'barbell', 'kettlebell', 'weights', 'treadmill', 'elliptical', 'exercise bike', 'stationary bike', 'resistance band', 'resistance bands', 'foam roller', 'jump rope', 'pull up bar', 'bench press', 'camping', 'tent', 'tents', 'sleeping bag', 'sleeping pad', 'backpacking', 'fishing', 'tackle', 'hiking', 'trekking', 'bicycle', 'cycling', 'helmet', 'skateboard', 'scooter', 'golf', 'tennis', 'pickleball', 'badminton', 'basketball', 'football', 'soccer', 'baseball', 'softball', 'volleyball', 'hockey', 'boxing', 'punching bag', 'martial arts', 'swimming', 'goggles', 'snorkel', 'kayak', 'paddle board', 'surfboard', 'ski', 'snowboard', 'hunting', 'archery', 'climbing', 'carabiner', 'hydration pack']
    },
    {
      category: 'Clothing',
      keywords: ['shirt', 'shirts', 't-shirt', 't-shirts', 'tshirt', 'tee', 'tees', 'polo', 'dress', 'dresses', 'jeans', 'pants', 'trousers', 'shorts', 'skirt', 'jacket', 'jackets', 'coat', 'hoodie', 'hoodies', 'sweatshirt', 'sweater', 'sweaters', 'cardigan', 'vest', 'blouse', 'tank top', 'crop top', 'leggings', 'tights', 'sock', 'socks', 'underwear', 'boxer', 'boxers', 'briefs', 'bra', 'bras', 'lingerie', 'pajama', 'pajamas', 'nightgown', 'swimsuit', 'swimwear', 'bikini', 'swim trunks', 'suit', 'blazer', 'uniform', 'scarf', 'hat', 'hats', 'beanie', 'cap', 'caps', 'gloves', 'mittens', 'belt', 'necktie', 'clothing', 'apparel', 'activewear', 'raincoat', 'poncho', 'shawl', 'kimono', 'sarong', 'abaya']
    },
    {
      category: 'Shoes',
      keywords: ['shoe', 'shoes', 'sneaker', 'sneakers', 'boot', 'boots', 'sandal', 'sandals', 'slipper', 'slippers', 'loafer', 'loafers', 'heel', 'heels', 'footwear', 'cleats', 'flip flop', 'flip flops', 'moccasin', 'athletic shoes']
    },
    {
      category: 'Bags & Luggage',
      keywords: ['backpack', 'backpacks', 'luggage', 'suitcase', 'suitcases', 'duffel', 'duffle', 'handbag', 'purse', 'wallet', 'tote bag', 'carry-on', 'messenger bag', 'laptop bag', 'gym bag', 'travel bag', 'fanny pack', 'waist pack', 'diaper bag', 'cosmetic bag', 'toiletry bag']
    },
    {
      category: 'Tools & Home Improvement',
      keywords: ['drill', 'drills', 'screwdriver', 'screwdrivers', 'wrench', 'wrenches', 'pliers', 'hammer', 'saw', 'saws', 'toolbox', 'tool box', 'tool set', 'tools', 'hardware', 'faucet', 'shower head', 'showerhead', 'toilet', 'sink', 'vanity', 'paint brush', 'paintbrush', 'ladder', 'flashlight', 'headlamp', 'tape measure', 'sandpaper', 'caulk', 'plumbing', 'pipe', 'valve', 'hinge', 'screws', 'nails', 'bolts', 'anchors', 'door lock', 'deadbolt', 'padlock', 'tarp', 'workbench', 'clamp', 'vise', 'chisel', 'grinder', 'sander', 'jigsaw', 'power tool', 'duct tape', 'adhesive', 'sealant', 'weatherstrip', 'drywall', 'caulking', 'paint roller', 'paint tray', 'home improvement']
    },
    {
      category: 'Garden & Outdoor',
      keywords: ['garden', 'gardening', 'plant', 'plants', 'seed', 'seeds', 'planter', 'planters', 'flower pot', 'hose', 'lawn', 'patio', 'fertilizer', 'compost', 'pruner', 'pruning', 'weed', 'sprinkler', 'irrigation', 'bird feeder', 'bird bath', 'greenhouse', 'mulch', 'soil', 'trellis', 'fence', 'gazebo', 'garden tool', 'shears', 'hedge trimmer', 'chainsaw', 'outdoor string lights']
    },
    {
      category: 'Kitchen & Dining',
      keywords: ['kitchen', 'cookware', 'pot', 'pots', 'pan', 'pans', 'skillet', 'saucepan', 'dutch oven', 'casserole', 'bakeware', 'baking', 'cake pan', 'muffin pan', 'cookie sheet', 'blender', 'mixer', 'food processor', 'air fryer', 'fryer', 'coffee maker', 'coffee machine', 'espresso', 'coffee grinder', 'coffee', 'tea kettle', 'kettle', 'toaster', 'oven', 'microwave', 'refrigerator', 'dishwasher', 'dinnerware', 'dinner set', 'plates', 'bowls', 'mug', 'mugs', 'cup', 'cups', 'glassware', 'wine glass', 'cutlery', 'flatware', 'silverware', 'utensils', 'utensil', 'knife', 'knives', 'cutting board', 'chopping board', 'food storage', 'storage container', 'tupperware', 'lunch box', 'bento', 'spice', 'spices', 'seasoning', 'pepper grinder', 'oil dispenser', 'water bottle', 'thermos', 'tumbler', 'travel mug', 'straws', 'dish rack', 'colander', 'grater', 'peeler', 'whisk', 'spatula', 'tongs', 'ladle', 'measuring cups', 'apron', 'food scale', 'kitchen scale', 'grill', 'griddle', 'smoker', 'bbq', 'barbecue', 'pizza stone', 'juicer', 'can opener', 'bottle opener', 'corkscrew', 'wok', 'steamer', 'rice cooker', 'slow cooker', 'pressure cooker', 'bread maker', 'dehydrator', 'milk frother', 'ice maker', 'cooler', 'picnic basket']
    },
    {
      category: 'Furniture',
      keywords: ['furniture', 'chair', 'chairs', 'office chair', 'desk', 'desks', 'table', 'tables', 'dining table', 'coffee table', 'side table', 'end table', 'sofa', 'couch', 'loveseat', 'sectional', 'recliner', 'ottoman', 'stool', 'stools', 'bench', 'bookshelf', 'bookcase', 'shelf', 'shelves', 'shelving', 'cabinet', 'cabinets', 'dresser', 'wardrobe', 'closet', 'armoire', 'nightstand', 'bed frame', 'bedframe', 'headboard', 'bunk bed', 'tv stand', 'filing cabinet', 'futon', 'rocking chair', 'shoe rack', 'room divider']
    },
    {
      category: 'Bedding & Bath',
      keywords: ['bedding', 'bed sheet', 'bed sheets', 'sheets set', 'sheet set', 'comforter', 'duvet', 'quilt', 'bedspread', 'pillow', 'pillows', 'pillowcase', 'pillow case', 'sham', 'mattress', 'mattress protector', 'mattress pad', 'blanket', 'blankets', 'throw blanket', 'weighted blanket', 'bed skirt', 'towel', 'towels', 'bath towel', 'bath mat', 'shower curtain', 'bathrobe', 'loofah', 'shower caddy', 'soap dispenser', 'bath pillow', 'toothbrush holder']
    },
    {
      category: 'Home Décor & Cleaning',
      keywords: ['decor', 'home decor', 'wall art', 'poster', 'picture frame', 'photo frame', 'mirror', 'mirrors', 'curtain', 'curtains', 'drapes', 'blinds', 'rug', 'rugs', 'carpet', 'doormat', 'lamp', 'lamps', 'table lamp', 'floor lamp', 'light bulb', 'light bulbs', 'led bulb', 'chandelier', 'pendant light', 'string lights', 'wall sconce', 'night light', 'candle', 'candles', 'candle holder', 'incense', 'vase', 'vases', 'wall clock', 'ornament', 'wreath', 'basket', 'storage bin', 'storage bins', 'organizer', 'organizers', 'hangers', 'hanger', 'laundry basket', 'laundry hamper', 'ironing board', 'vacuum', 'vacuum cleaner', 'robot vacuum', 'mop', 'broom', 'dustpan', 'bucket', 'plunger', 'trash can', 'garbage can', 'waste bin', 'humidifier', 'dehumidifier', 'tower fan', 'ceiling fan', 'air conditioner', 'space heater', 'fireplace', 'aroma diffuser', 'room spray', 'dryer sheets']
    },
    {
      category: 'Pet Supplies',
      keywords: ['pet', 'pets', 'dog', 'dogs', 'puppy', 'cat', 'cats', 'kitten', 'dog food', 'cat food', 'leash', 'collar', 'harness', 'pet bed', 'litter box', 'cat litter', 'scratching post', 'cat tree', 'aquarium', 'fish tank', 'bird cage', 'dog crate', 'muzzle', 'chew toy', 'pet carrier', 'grooming brush', 'pet shampoo', 'dog treats']
    },
    {
      category: 'Office & Stationery',
      keywords: ['office', 'stationery', 'pen', 'pens', 'pencil', 'pencils', 'notebook', 'notebooks', 'notepads', 'printer paper', 'stapler', 'staples', 'paper clip', 'paper clips', 'binder', 'clipboard', 'file folder', 'folders', 'envelope', 'envelopes', 'labels', 'tape dispenser', 'sharpener', 'eraser', 'highlighter', 'highlighters', 'marker', 'markers', 'whiteboard', 'cork board', 'calculator', 'letter tray', 'planner', 'calendar', 'journal', 'post it', 'sticky notes', 'business card', 'name tag', 'shredder', 'laminator', 'ink cartridge', 'toner']
    },
    {
      category: 'Arts, Crafts & Sewing',
      keywords: ['craft', 'crafts', 'yarn', 'crochet', 'knitting', 'sewing', 'fabric', 'embroidery', 'cross stitch', 'quilt kit', 'paint set', 'acrylic paint', 'watercolor', 'canvas panel', 'sketchbook', 'art supply', 'art supplies', 'drawing', 'colored pencils', 'crayons', 'clay', 'polymer clay', 'resin', 'beads', 'jewelry making', 'ribbon', 'felt', 'stencil', 'glue gun', 'scrapbook', 'calligraphy', 'easel']
    },
    {
      category: 'Books',
      keywords: ['book', 'books', 'paperback', 'hardcover', 'novel', 'novels', 'cookbook', 'coloring book', 'workbook', 'textbook', 'audiobook', 'magazine', 'dvd', 'blu ray', 'blu-ray', 'cd', 'board book', 'isbn']
    },
    {
      category: 'Grocery',
      keywords: ['grocery', 'gourmet', 'snack', 'snacks', 'cereal', 'granola', 'oatmeal', 'olive oil', 'vinegar', 'sauce', 'salsa', 'ketchup', 'mustard', 'mayonnaise', 'honey', 'syrup', 'jam', 'peanut butter', 'chocolate', 'candy', 'gummies', 'cookies', 'crackers', 'pasta', 'noodles', 'flour', 'sugar', 'tea bags', 'tea', 'energy bar', 'drink mix', 'juice', 'soda', 'hot sauce', 'canned', 'soup', 'broth', 'bread', 'coffee beans']
    },
    {
      category: 'Automotive',
      keywords: ['automotive', 'truck', 'suv', 'motorcycle', 'tire', 'tires', 'wheel', 'wheels', 'engine oil', 'motor oil', 'brake', 'brakes', 'windshield', 'wiper', 'wiper blades', 'car cover', 'floor mats', 'seat cover', 'steering wheel', 'jumper cable', 'tire inflator', 'air compressor', 'car vacuum', 'headlight', 'taillight', 'led headlight', 'trailer', 'atv', 'license plate', 'mud flap', 'car wash']
    },
    {
      category: 'Musical Instruments',
      keywords: ['guitar', 'guitars', 'acoustic guitar', 'electric guitar', 'bass guitar', 'piano', 'digital piano', 'synthesizer', 'ukulele', 'violin', 'viola', 'cello', 'drum', 'drums', 'drum set', 'cajon', 'flute', 'saxophone', 'trumpet', 'trombone', 'clarinet', 'harmonica', 'banjo', 'mandolin', 'metronome', 'guitar strings', 'guitar strap', 'guitar pick', 'music stand', 'midi']
    },
    {
      category: 'Industrial & Scientific',
      keywords: ['industrial', 'scientific', 'laboratory', 'lab', '3d printer', '3d printing', 'filament', 'cnc', 'welding', 'hydraulic', 'pneumatic', 'bearing', 'fastener', 'caliper', 'micrometer', 'safety glasses', 'work gloves', 'respirator', 'shop vac', 'test tube', 'beaker', 'microscope', 'telescope']
    }
  ];

  // Fallback bucket for listings that match no rule
  const FALLBACK_CATEGORY = 'General';

  // ---------------------------------------------------------------------------
  // 2. PRESENTATION METADATA PER CATEGORY
  // ---------------------------------------------------------------------------
  const CATEGORY_VISUALS = {
    'Audio': { artwork: 'headphones', color: '#4f46e5' },
    'Cameras': { artwork: 'camera', color: '#dc2626' },
    'Laptops': { artwork: 'laptop', color: '#0f172a' },
    'Smartphones': { artwork: 'phone', color: '#2563eb' },
    'Phone & Tablet Accessories': { artwork: 'phone', color: '#0284c7' },
    'Wearables': { artwork: 'watch', color: '#059669' },
    'TV & Home Theater': { artwork: 'speaker', color: '#7c3aed' },
    'Gaming': { artwork: 'home', color: '#9333ea' },
    'Electronics': { artwork: 'home', color: '#0891b2' },
    'Home & Eco': { artwork: 'eco', color: '#10b981' },
    'Clothing': { artwork: 'home', color: '#db2777' },
    'Shoes': { artwork: 'home', color: '#ea580c' },
    'Bags & Luggage': { artwork: 'home', color: '#a16207' },
    'Jewelry & Watches': { artwork: 'watch', color: '#b45309' },
    'Beauty & Personal Care': { artwork: 'home', color: '#e11d48' },
    'Health & Household': { artwork: 'home', color: '#16a34a' },
    'Baby': { artwork: 'home', color: '#f59e0b' },
    'Toys & Games': { artwork: 'home', color: '#f97316' },
    'Sports & Outdoors': { artwork: 'home', color: '#15803d' },
    'Tools & Home Improvement': { artwork: 'home', color: '#475569' },
    'Garden & Outdoor': { artwork: 'eco', color: '#65a30d' },
    'Kitchen & Dining': { artwork: 'home', color: '#b91c1c' },
    'Furniture': { artwork: 'home', color: '#78350f' },
    'Bedding & Bath': { artwork: 'home', color: '#64748b' },
    'Home Décor & Cleaning': { artwork: 'home', color: '#0d9488' },
    'Pet Supplies': { artwork: 'home', color: '#ca8a04' },
    'Office & Stationery': { artwork: 'home', color: '#475569' },
    'Arts, Crafts & Sewing': { artwork: 'home', color: '#c026d3' },
    'Books': { artwork: 'home', color: '#1d4ed8' },
    'Grocery': { artwork: 'home', color: '#65a30d' },
    'Automotive': { artwork: 'home', color: '#334155' },
    'Musical Instruments': { artwork: 'speaker', color: '#7e22ce' },
    'Industrial & Scientific': { artwork: 'home', color: '#0f766e' },
    'General': { artwork: 'home', color: '#4f46e5' }
  };

  // Typical price window (USD) used only when the listing has no price on Amazon
  const CATEGORY_PRICE_RANGE = {
    'Audio': [25, 320],
    'Cameras': [90, 1400],
    'Laptops': [180, 1900],
    'Smartphones': [120, 1200],
    'Phone & Tablet Accessories': [8, 70],
    'Wearables': [35, 700],
    'TV & Home Theater': [120, 1800],
    'Gaming': [25, 500],
    'Electronics': [10, 250],
    'Home & Eco': [20, 400],
    'Clothing': [10, 90],
    'Shoes': [20, 160],
    'Bags & Luggage': [15, 180],
    'Jewelry & Watches': [12, 400],
    'Beauty & Personal Care': [6, 90],
    'Health & Household': [8, 70],
    'Baby': [8, 120],
    'Toys & Games': [8, 120],
    'Sports & Outdoors': [12, 400],
    'Tools & Home Improvement': [10, 350],
    'Garden & Outdoor': [10, 300],
    'Kitchen & Dining': [12, 350],
    'Furniture': [35, 800],
    'Bedding & Bath': [12, 200],
    'Home Décor & Cleaning': [8, 250],
    'Pet Supplies': [8, 140],
    'Office & Stationery': [5, 120],
    'Arts, Crafts & Sewing': [6, 150],
    'Books': [5, 45],
    'Grocery': [4, 60],
    'Automotive': [8, 300],
    'Musical Instruments': [25, 900],
    'Industrial & Scientific': [12, 600],
    'General': [8, 150]
  };

  const ECO_KEYWORDS = /\b(eco[- ]?friendly|organic|recycled|reusable|biodegradable|compostable|solar|sustainable|bpa[- ]?free|energy star|zero waste)\b/i;

  // ---------------------------------------------------------------------------
  // 3. HELPERS
  // ---------------------------------------------------------------------------
  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const COMPILED_RULES = CATEGORY_RULES.map(function (rule) {
    return {
      category: rule.category,
      regex: new RegExp('\\b(?:' + rule.keywords.map(escapeRegExp).join('|') + ')\\b', 'i')
    };
  });

  function hashCode(value) {
    let hash = 0;
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }

  // "Brand: Amazon" | "Visit the Nike Store" -> "Nike"
  function parseBrand(rawBrand, title, asin) {
    let brand = String(rawBrand || '').replace(/\s+/g, ' ').trim();
    brand = brand.replace(/^brand:\s*/i, '');
    const visited = brand.match(/^visit the (.+?) store\.?$/i);
    if (visited) {
      brand = visited[1];
    }
    brand = brand.replace(/\s+store\.?$/i, '').trim();
    if (!brand || /^amazon$/i.test(brand)) {
      const firstWord = String(title || '').trim().split(/\s+/)[0];
      brand = firstWord && firstWord.length > 1 ? firstWord.replace(/[^A-Za-z0-9&'-]/g, '') : '';
    }
    if (!brand) {
      brand = 'ASIN ' + String(asin || '').toUpperCase();
    }
    return brand;
  }

  // "4.6 out of 5 stars" -> 4.6
  function parseRating(rawRating) {
    const match = String(rawRating || '').match(/(\d+(?:\.\d+)?)\s*out of\s*5/i);
    if (match) {
      return Math.min(5, Math.max(0, Number(match[1])));
    }
    const plain = Number(String(rawRating || '').replace(/[^0-9.]/g, ''));
    return isFinite(plain) && plain > 0 ? Math.min(5, plain) : 0;
  }

  // "PKR38,977" -> 140 (USD) ; "" -> null
  function parsePrice(rawPrice) {
    const text = String(rawPrice == null ? '' : rawPrice).trim();
    if (!text) return null;
    const numeric = Number(text.replace(/[^0-9.]/g, ''));
    if (!numeric || !isFinite(numeric)) return null;
    const isRupee = /pkr|rs\.?|₨|inr|₹/i.test(text);
    const usd = isRupee ? numeric / PKR_PER_USD : numeric;
    return Math.max(1, Math.round(usd));
  }

  function estimatePrice(category, asin) {
    const range = CATEGORY_PRICE_RANGE[category] || CATEGORY_PRICE_RANGE['General'];
    const span = range[1] - range[0];
    return Math.round(range[0] + (hashCode(asin) % (span + 1)));
  }

  function classifyTitle(title) {
    const text = String(title || '');
    for (let i = 0; i < COMPILED_RULES.length; i += 1) {
      if (COMPILED_RULES[i].regex.test(text)) {
        return COMPILED_RULES[i].category;
      }
    }
    return FALLBACK_CATEGORY;
  }

  // ---------------------------------------------------------------------------
  // 4. NORMALIZATION
  // ---------------------------------------------------------------------------
  function normalizeProduct(raw, index, allocationIndex) {
    const asin = String((raw && raw.asin) || '').trim();
    const title = String((raw && raw.title) || '').replace(/\s+/g, ' ').trim();
    if (!title) return null;

    const id = ID_PREFIX + (asin ? asin.toLowerCase() : 'listing-' + index);
    const storeIndex = Math.abs(Number.isFinite(allocationIndex) ? allocationIndex : index) % STORES.length;
    const primaryStore = STORES[storeIndex];
    const category = classifyTitle(title);
    const visuals = CATEGORY_VISUALS[category] || CATEGORY_VISUALS['General'];
    const rating = parseRating(raw && raw.rating);
    const rawPrice = String((raw && raw.price) || '').trim();
    const parsedPrice = parsePrice(rawPrice);
    const priceEstimated = parsedPrice === null;
    const price = priceEstimated ? estimatePrice(category, asin || title) : parsedPrice;
    const details = Array.isArray(raw && raw.details)
      ? raw.details.map(function (line) { return String(line).replace(/\s+/g, ' ').trim(); }).filter(Boolean)
      : [];
    const ecoFriendly = ECO_KEYWORDS.test(title);

    const product = {
      id: id,
      asin: asin || id,
      name: title,
      brand: parseBrand(raw && raw.brand, title, asin),
      category: category,
      artwork: visuals.artwork,
      color: visuals.color,
      image: String((raw && raw.image) || '').trim(),
      popularity: Math.min(100, Math.round(50 + rating * 9 + (hashCode(asin || title) % 6))),
      ecoFriendly: ecoFriendly,
      ecoNote: ecoFriendly ? 'Marketplace listing tagged sustainable / eco-friendly.' : '',
      rating: rating,
      sourceStore: primaryStore.name,
      specs: {
        Brand: parseBrand(raw && raw.brand, title, asin),
        Store: primaryStore.name,
        'Customer Rating': rating ? rating + ' / 5' : 'Not rated',
        'Listed Price': rawPrice || (priceEstimated ? '~$' + price + ' (estimate)' : '$' + price),
        ASIN: asin || 'n/a'
      },
      details: details,
      priceHistory: buildPriceHistory(price, asin || title),
      stores: buildStoreListings(storeIndex, price, asin || title, title),
      reviews: []
    };

    return product;
  }

  // Six-point trend ending at the current price (index 0 = peak, last = now)
  function buildPriceHistory(price, seed) {
    const jitter = hashCode(seed) % 5;
    const factors = [1.12, 1.09, 1.06 + jitter / 100, 1.03, 1.01, 1];
    return factors.map(function (factor) {
      return Math.max(1, Math.round(price * factor));
    });
  }

  /**
   * Normalize a raw Amazon scrape array into ShopSmart products.
   * Duplicate ASINs are skipped so ids stay unique.
   */
  function normalizeProducts(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const products = [];

    rawList.forEach(function (raw, index) {
      // Allocation uses the accepted-product count so every store gets an equal
      // share (500 each for 3,000 listings) even after duplicate removal.
      const product = normalizeProduct(raw, index, products.length);
      if (!product || seen.has(product.id)) return;
      seen.add(product.id);
      products.push(product);
    });

    return products;
  }

  // ---------------------------------------------------------------------------
  // 5. BROWSER LOADER
  // ---------------------------------------------------------------------------
  let rawCatalogPromise = null;

  function fetchRawCatalog() {
    if (!rawCatalogPromise) {
      rawCatalogPromise = fetch(CATALOG_URL, { cache: 'force-cache' })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .catch(function (error) {
          console.warn('[ShopSmart] Amazon catalog could not be loaded:', error);
          return [];
        });
    }
    return rawCatalogPromise;
  }

  /** Resolves with the normalized Amazon catalog (cached after first call). */
  function loadCatalog() {
    return fetchRawCatalog().then(normalizeProducts);
  }

  // ---------------------------------------------------------------------------
  // ADMIN OVERRIDES (edits / deletes / added products saved by the admin panel)
  // ---------------------------------------------------------------------------
  const API_BASE = (typeof window !== 'undefined' && window.location && window.location.protocol !== 'file:')
    ? '/api'
    : 'http://localhost:5000/api';
  let overridesPromise = null;

  function fetchOverrides() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return Promise.resolve(null);
    if (!overridesPromise) {
      overridesPromise = fetch(API_BASE + '/catalog-changes', { cache: 'no-store' })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (out) { return out && out.data ? out.data : null; })
        .catch(function () { return null; });
    }
    return overridesPromise;
  }

  function applyOverrides(lists, overrides) {
    if (!overrides) return;
    const deleted = new Set(Array.isArray(overrides.deleted) ? overrides.deleted : []);
    const edits = overrides.edits && typeof overrides.edits === 'object' ? overrides.edits : {};
    const added = Array.isArray(overrides.added) ? overrides.added : [];

    lists.forEach(function (list) {
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i] && deleted.has(list[i].id)) list.splice(i, 1);
      }
      for (let i = 0; i < list.length; i++) {
        const patch = edits[list[i].id];
        if (patch && typeof patch === 'object') {
          list[i] = Object.assign({}, list[i], patch, { id: list[i].id });
        }
      }
    });

    added.forEach(function (product) {
      if (!product || !product.id || deleted.has(product.id)) return;
      let exists = false;
      lists.forEach(function (list) {
        if (list.some(function (item) { return item.id === product.id; })) exists = true;
      });
      if (exists) return;
      lists.forEach(function (list) { list.unshift(Object.assign({}, product)); });
    });
  }

  /**
   * Load the catalog and append the products to one or more arrays that
   * already hold ShopSmart products (duplicates are skipped). Admin overrides
   * (edits, deletes, added products) are applied to every list when available.
   */
  function loadInto(targets) {
    const lists = (Array.isArray(targets) ? targets : [targets]).filter(Array.isArray);
    return Promise.all([loadCatalog(), fetchOverrides()]).then(function (results) {
      const products = results[0];
      const overrides = results[1];
      let added = [];
      if (products.length && lists.length) {
        const existing = new Set();
        lists.forEach(function (list) {
          list.forEach(function (product) { existing.add(product.id); });
        });
        added = products.filter(function (product) { return !existing.has(product.id); });
        lists.forEach(function (list) { list.push.apply(list, added); });
      }
      if (lists.length) applyOverrides(lists, overrides);
      return added;
    });
  }

  return {
    PKR_PER_USD: PKR_PER_USD,
    CATALOG_URL: CATALOG_URL,
    STORES: STORES,
    STORE_NAMES: STORE_NAMES,
    OFFERS_PER_PRODUCT: OFFERS_PER_PRODUCT,
    storeSearchUrl: storeSearchUrl,
    CATEGORY_RULES: CATEGORY_RULES,
    CATEGORY_VISUALS: CATEGORY_VISUALS,
    CATEGORY_PRICE_RANGE: CATEGORY_PRICE_RANGE,
    classifyTitle: classifyTitle,
    normalizeProduct: normalizeProduct,
    normalizeProducts: normalizeProducts,
    loadCatalog: loadCatalog,
    loadInto: loadInto
  };
});
