import type {
  Banner,
  Category,
  Coupon,
  DeliverySettings,
  FlashSale,
  PaymentSettings,
  Product,
  Review,
  Subcategory,
  WebsiteSettings,
} from '../types.ts';

const IMG_HERO = '/src/assets/images/hero_crimson_ritual_1798095316902.jpg';
const IMG_SERUM = '/src/assets/images/product_lumen_serum_1798095319655.jpg';
const IMG_CREME = '/src/assets/images/product_velvet_creme_1798095318003.jpg';
const IMG_COMPACT = '/src/assets/images/product_halo_compact_1798095319983.jpg';
const IMG_BANNER = '/src/assets/images/banner_after_dark_1798095320484.jpg';
const IMG_LIPSTICK = '/src/assets/images/product_crimson_lipstick_1798095318203.jpg';

export const SEED_CATEGORIES: Category[] = [
  { id: 'cat-skincare', name: 'Skincare', slug: 'skincare', description: 'Botanical serums, barrier creams, cleansers, and luminous daily rituals.', image: IMG_SERUM, active: true, sortOrder: 1 },
  { id: 'cat-makeup', name: 'Makeup', slug: 'makeup', description: 'Velvet lip colors, sunlit compacts, silky foundations, and finishing touches.', image: IMG_COMPACT, active: true, sortOrder: 2 },
  { id: 'cat-fragrances', name: 'Fragrances', slug: 'fragrances', description: 'Fine Swedish-inspired eau de parfum, warm florals, and enduring evening blends.', image: IMG_CREME, active: true, sortOrder: 3 },
  { id: 'cat-haircare', name: 'Hair Care', slug: 'hair-care', description: 'Nourishing shampoos, conditioning masks, and weightless finishing oils.', image: IMG_SERUM, active: true, sortOrder: 4 },
  { id: 'cat-bath-body', name: 'Bath & Body', slug: 'bath-body', description: 'Silky body creams, gentle washes, and moisture-rich daily care.', image: IMG_CREME, active: true, sortOrder: 5 },
  { id: 'cat-personal-care', name: 'Personal Care', slug: 'personal-care', description: 'Everyday essentials crafted for gentle comfort and lasting freshness.', image: IMG_COMPACT, active: true, sortOrder: 6 },
  { id: 'cat-wellness', name: 'Wellness', slug: 'wellness', description: 'Balanced beauty-from-within rituals and botanical infusions.', image: IMG_SERUM, active: true, sortOrder: 7 },
  { id: 'cat-mens', name: "Men's Collection", slug: 'mens-collection', description: 'Crisp fragrances, soothing cleansers, and refined grooming essentials.', image: IMG_CREME, active: true, sortOrder: 8 },
  { id: 'cat-accessories', name: 'Accessories', slug: 'accessories', description: 'Brushed gold applicators, compact mirrors, and travel pouches.', image: IMG_COMPACT, active: true, sortOrder: 9 },
  { id: 'cat-gift-sets', name: 'Gift Sets', slug: 'gift-sets', description: 'Curated seasonal duos and boxed beauty rituals for every celebration.', image: IMG_LIPSTICK, active: true, sortOrder: 10 },
  { id: 'cat-offers', name: 'Special Offers', slug: 'special-offers', description: 'Limited-time value pairings and curated seasonal savings.', image: IMG_LIPSTICK, active: true, sortOrder: 11 },
  { id: 'cat-new', name: 'New Arrivals', slug: 'new-arrivals', description: 'Our latest seasonal releases and newly arrived beauty favorites.', image: IMG_SERUM, active: true, sortOrder: 12 },
];

export const SEED_SUBCATEGORIES: Subcategory[] = [
  { id: 'sub-face-wash', categoryId: 'cat-skincare', name: 'Face Wash', slug: 'face-wash', active: true },
  { id: 'sub-cleansers', categoryId: 'cat-skincare', name: 'Cleansers', slug: 'cleansers', active: true },
  { id: 'sub-toners', categoryId: 'cat-skincare', name: 'Toners', slug: 'toners', active: true },
  { id: 'sub-serums', categoryId: 'cat-skincare', name: 'Serums', slug: 'serums', active: true },
  { id: 'sub-moisturizers', categoryId: 'cat-skincare', name: 'Moisturizers', slug: 'moisturizers', active: true },
  { id: 'sub-sunscreens', categoryId: 'cat-skincare', name: 'Sunscreens', slug: 'sunscreens', active: true },
  { id: 'sub-night-creams', categoryId: 'cat-skincare', name: 'Night Creams', slug: 'night-creams', active: true },
  { id: 'sub-eye-creams', categoryId: 'cat-skincare', name: 'Eye Creams', slug: 'eye-creams', active: true },
  { id: 'sub-face-masks', categoryId: 'cat-skincare', name: 'Face Masks', slug: 'face-masks', active: true },
  { id: 'sub-lipsticks', categoryId: 'cat-makeup', name: 'Lipsticks', slug: 'lipsticks', active: true },
  { id: 'sub-foundations', categoryId: 'cat-makeup', name: 'Foundations', slug: 'foundations', active: true },
  { id: 'sub-concealers', categoryId: 'cat-makeup', name: 'Concealers', slug: 'concealers', active: true },
  { id: 'sub-mascara', categoryId: 'cat-makeup', name: 'Mascara', slug: 'mascara', active: true },
  { id: 'sub-eyeliners', categoryId: 'cat-makeup', name: 'Eyeliners', slug: 'eyeliners', active: true },
  { id: 'sub-blush', categoryId: 'cat-makeup', name: 'Blush', slug: 'blush', active: true },
  { id: 'sub-compact', categoryId: 'cat-makeup', name: 'Compact Powder', slug: 'compact-powder', active: true },
  { id: 'sub-nail-polish', categoryId: 'cat-makeup', name: 'Nail Polish', slug: 'nail-polish', active: true },
  { id: 'sub-womens-perfume', categoryId: 'cat-fragrances', name: "Women's Perfumes", slug: 'womens-perfumes', active: true },
  { id: 'sub-mens-perfume', categoryId: 'cat-fragrances', name: "Men's Perfumes", slug: 'mens-perfumes', active: true },
  { id: 'sub-body-spray', categoryId: 'cat-fragrances', name: 'Body Sprays', slug: 'body-sprays', active: true },
  { id: 'sub-deodorants', categoryId: 'cat-fragrances', name: 'Deodorants', slug: 'deodorants', active: true },
  { id: 'sub-shampoo', categoryId: 'cat-haircare', name: 'Shampoo', slug: 'shampoo', active: true },
  { id: 'sub-conditioner', categoryId: 'cat-haircare', name: 'Conditioner', slug: 'conditioner', active: true },
  { id: 'sub-hair-oil', categoryId: 'cat-haircare', name: 'Hair Oil', slug: 'hair-oil', active: true },
  { id: 'sub-hair-masks', categoryId: 'cat-haircare', name: 'Hair Masks', slug: 'hair-masks', active: true },
  { id: 'sub-hair-serum', categoryId: 'cat-haircare', name: 'Hair Serum', slug: 'hair-serum', active: true },
];

const now = new Date().toISOString();

const makeProduct = (
  idx: number,
  sku: string,
  name: string,
  categoryId: string,
  subcategory: string,
  image: string,
  originalPrice: number,
  discountedPrice: number,
  shortDescription: string,
  sizes: string[],
  shades: { name: string; hex: string }[],
  stock: number,
  flags: { featured?: boolean; bestSeller?: boolean; newArrival?: boolean; trending?: boolean } = {},
  imageTone: Product['imageTone'] = 'default'
): Product => ({
  id: `prod-${idx}`,
  sku,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  categoryId,
  subcategory,
  image,
  gallery: [image, image === IMG_SERUM ? IMG_CREME : IMG_SERUM, IMG_COMPACT],
  originalPrice,
  discountedPrice,
  shortDescription,
  description: `${shortDescription} Carefully formulated for Pakistan's varied climate to layer seamlessly into your morning and evening routine. Sample catalog item — editable or removable from your Admin Dashboard.`,
  benefits: [
    'Weightless, breathable texture suited for daily wear',
    'Balances hydration and luminous skin finish',
    'Thoughtfully packaged in travel-ready luxury vessels',
  ],
  ingredients: 'Aqua, Glycerin, Niacinamide, Botanical Extracts, Tocopherol (Vitamin E), Panthenol, Gentle Emollients. (Replace with official packaging ingredient list before publishing.)',
  howToUse: 'Apply cleanly onto prepared skin or desired area morning and evening. Patch test prior to first use.',
  sizes,
  shades,
  stock,
  rating: 0,
  reviewCount: 0,
  active: true,
  featured: !!flags.featured,
  bestSeller: !!flags.bestSeller,
  newArrival: !!flags.newArrival,
  trending: !!flags.trending,
  isSample: true,
  imageTone,
  createdAt: new Date(Date.now() - idx * 86400000).toISOString(),
});

export const SEED_PRODUCTS: Product[] = [
  makeProduct(1, 'ORI-1001', 'Lumen Radiance Serum', 'cat-skincare', 'Serums', IMG_SERUM, 5400, 4250, 'Concentrated brightening serum with silky botanical absorption for luminous glass skin.', ['30 ml', '50 ml'], [], 24, { featured: true, bestSeller: true, trending: true }),
  makeProduct(2, 'ORI-1002', 'Velvet Nocturne Creme', 'cat-skincare', 'Night Creams', IMG_CREME, 4900, 3890, 'Rich overnight barrier cream that cushions dry skin and restores morning softness.', ['50 ml'], [], 18, { featured: true, bestSeller: true }),
  makeProduct(3, 'ORI-1003', 'Halo Sunburst Compact', 'cat-makeup', 'Compact Powder', IMG_COMPACT, 3600, 2950, 'Finely milled champagne highlighter and finishing compact with soft-focus pearl sheen.', ['10 g'], [{ name: 'Champagne Pearl', hex: '#E3C7A8' }, { name: 'Rose Veil', hex: '#D8A7A0' }, { name: 'Warm Bronze', hex: '#B98A65' }], 30, { featured: true, bestSeller: true, trending: true }),
  makeProduct(4, 'ORI-1004', 'Crimson Veil Matte Lipstick', 'cat-makeup', 'Lipsticks', IMG_LIPSTICK, 2400, 1850, 'Plush velvet-matte lip color delivering single-stroke pigment without drying lips.', ['3.8 g'], [{ name: 'Velvet Crimson', hex: '#6F111E' }, { name: 'Rosewood', hex: '#A35A5B' }, { name: 'Warm Nude', hex: '#B88473' }, { name: 'Deep Plum', hex: '#4F1B2B' }], 42, { featured: true, bestSeller: true, newArrival: true, trending: true }),
  makeProduct(5, 'ORI-1005', 'Hydra Calm Face Wash', 'cat-skincare', 'Face Wash', IMG_SERUM, 1850, 1490, 'Gentle gel-to-milk facial wash that removes impurities while respecting natural moisture.', ['150 ml'], [], 36, { newArrival: true }, 'warm'),
  makeProduct(6, 'ORI-1006', 'Pure Dew Balancing Toner', 'cat-skincare', 'Toners', IMG_SERUM, 2200, 1790, 'Alcohol-free botanical mist toner crafted to refine pores and prep skin for serums.', ['200 ml'], [], 28, {}, 'rose'),
  makeProduct(7, 'ORI-1007', 'Silk Shield SPF 50', 'cat-skincare', 'Sunscreens', IMG_CREME, 3200, 2650, 'Sheer invisible daily sunscreen with zero white cast for humid Pakistani summers.', ['50 ml'], [], 31, { bestSeller: true, trending: true }, 'warm'),
  makeProduct(8, 'ORI-1008', 'First Light Day Moisturizer', 'cat-skincare', 'Moisturizers', IMG_CREME, 3400, 2850, 'Airy satin moisturizer formulated for balanced hydration beneath makeup.', ['50 ml'], [], 22, { featured: true, newArrival: true }, 'warm'),
  makeProduct(9, 'ORI-1009', 'Revive Eye Contour Cream', 'cat-skincare', 'Eye Creams', IMG_CREME, 2900, 2390, 'Cooling peptide eye cream designed to smooth fine lines and brighten tired mornings.', ['15 ml'], [], 19, {}, 'rose'),
  makeProduct(10, 'ORI-1010', 'Rose Clay Renewal Mask', 'cat-skincare', 'Face Masks', IMG_CREME, 2600, 2150, 'Creamy mineral mask that softly detoxifies while keeping skin supple.', ['75 ml'], [], 14, { newArrival: true }, 'plum'),
  makeProduct(11, 'ORI-1011', 'Gentle Micellar Cleanser', 'cat-skincare', 'Cleansers', IMG_SERUM, 1950, 1590, 'Soothing one-step cleansing elixir that lifts stubborn makeup cleanly.', ['200 ml'], [], 26, {}, 'default'),
  makeProduct(12, 'ORI-1012', 'Luminous Silk Foundation', 'cat-makeup', 'Foundations', IMG_SERUM, 4400, 3690, 'Medium-buildable radiant foundation offering natural second-skin coverage.', ['30 ml'], [{ name: 'Ivory Silk', hex: '#EED4BD' }, { name: 'Warm Beige', hex: '#D9B291' }, { name: 'Honey Sand', hex: '#C6956E' }, { name: 'Golden Almond', hex: '#AD7B56' }], 20, { bestSeller: true }, 'warm'),
  makeProduct(13, 'ORI-1013', 'Soft Focus Concealer', 'cat-makeup', 'Concealers', IMG_LIPSTICK, 2100, 1690, 'Creaseless brightening concealer tailored for seamless under-eye blending.', ['6 ml'], [{ name: 'Fair Rose', hex: '#EED2C0' }, { name: 'Light Warm', hex: '#DFB695' }, { name: 'Medium Olive', hex: '#C79C75' }], 27, {}, 'warm'),
  makeProduct(14, 'ORI-1014', 'Sculpted Volume Mascara', 'cat-makeup', 'Mascara', IMG_LIPSTICK, 2300, 1890, 'Smudge-resistant lifting mascara that fans and lengthens every lash cleanly.', ['8 ml'], [{ name: 'Obsidian Black', hex: '#1B1718' }], 34, { bestSeller: true }, 'plum'),
  makeProduct(15, 'ORI-1015', 'Precision Kohl Eyeliner', 'cat-makeup', 'Eyeliners', IMG_LIPSTICK, 1450, 1150, 'Ultra-creamy matte kohl pencil built for sharp wings and lasting waterline wear.', ['1.2 g'], [{ name: 'Deep Charcoal', hex: '#222222' }, { name: 'Espresso Brown', hex: '#4A2C23' }], 40, {}, 'default'),
  makeProduct(16, 'ORI-1016', 'Petal Flush Cream Blush', 'cat-makeup', 'Blush', IMG_COMPACT, 2500, 1990, 'Dewy silk blush compact that melts effortlessly onto cheeks for a natural bloom.', ['7 g'], [{ name: 'Dusty Rose', hex: '#C67B7E' }, { name: 'Terracotta Peach', hex: '#C9856B' }], 25, { trending: true }, 'rose'),
  makeProduct(17, 'ORI-1017', 'Mirror Gloss Nail Lacquer', 'cat-makeup', 'Nail Polish', IMG_LIPSTICK, 1150, 890, 'High-shine chip-resistant nail enamel with wide-sweep salon brush.', ['8 ml'], [{ name: 'Royal Crimson', hex: '#5D101B' }, { name: 'Blush Quartz', hex: '#D8B3AE' }, { name: 'Champagne Gold', hex: '#C7A66B' }], 50, {}, 'rose'),
  makeProduct(18, 'ORI-1018', 'Amber Velvet Eau de Parfum', 'cat-fragrances', "Women's Perfumes", IMG_SERUM, 7900, 6450, 'Warm nocturnal blend of crushed berry, damask rose, and sunlit sandalwood.', ['50 ml', '100 ml'], [], 16, { featured: true, bestSeller: true, trending: true }, 'plum'),
  makeProduct(19, 'ORI-1019', 'Nordic Rose Eau de Toilette', 'cat-fragrances', "Women's Perfumes", IMG_SERUM, 6200, 4950, 'Airy floral signature opening with crisp pear, peony petals, and white musk.', ['50 ml'], [], 21, { newArrival: true }, 'rose'),
  makeProduct(20, 'ORI-1020', 'Cedar Ember Men Parfum', 'cat-fragrances', "Men's Perfumes", IMG_CREME, 6900, 5650, 'Refined woody aromatic scent combining bergamot, black pepper, and smoked cedar.', ['75 ml'], [], 15, { bestSeller: true }, 'amber'),
  makeProduct(21, 'ORI-1021', 'Rose Silk Perfumed Mist', 'cat-fragrances', 'Body Sprays', IMG_SERUM, 1750, 1390, 'Refreshing fine body mist with delicate rosewater and amber softness.', ['150 ml'], [], 45, {}, 'rose'),
  makeProduct(22, 'ORI-1022', 'Pure Cotton Roll-On Deo', 'cat-fragrances', 'Deodorants', IMG_CREME, 950, 790, 'Gentle 48-hour freshness roll-on enriched with soothing botanical extracts.', ['50 ml'], [], 55, {}, 'warm'),
  makeProduct(23, 'ORI-1023', 'Botanical Gloss Shampoo', 'cat-haircare', 'Shampoo', IMG_SERUM, 2400, 1950, 'Sulfate-gentle cleansing shampoo crafted for mirror shine and scalp comfort.', ['250 ml'], [], 29, {}, 'amber'),
  makeProduct(24, 'ORI-1024', 'Silken Repair Conditioner', 'cat-haircare', 'Conditioner', IMG_CREME, 2400, 1950, 'Detangling nourishing conditioner that softens dry lengths without heaviness.', ['250 ml'], [], 27, {}, 'warm'),
  makeProduct(25, 'ORI-1025', 'Golden Argan Hair Elixir', 'cat-haircare', 'Hair Oil', IMG_SERUM, 3200, 2690, 'Multi-use botanical hair oil that tames frizz and seals radiant ends.', ['50 ml'], [], 19, { trending: true }, 'amber'),
  makeProduct(26, 'ORI-1026', 'Deep Velvet Hair Mask', 'cat-haircare', 'Hair Masks', IMG_CREME, 2850, 2290, 'Weekly restorative cream mask designed to replenish dull, heat-styled hair.', ['200 ml'], [], 12, {}, 'plum'),
  makeProduct(27, 'ORI-1027', 'Milk & Honey Body Cream', 'cat-bath-body', 'Bath & Body', IMG_CREME, 2650, 2190, 'Whipped luxury body butter that envelops skin in lasting velvety comfort.', ['250 ml'], [], 24, { bestSeller: true }, 'warm'),
  makeProduct(28, 'ORI-1028', 'Nordic Grooming Face Gel', 'cat-mens', "Men's Collection", IMG_CREME, 2300, 1890, 'Cooling post-shave hydration gel tailored for everyday men’s skincare.', ['50 ml'], [], 16, {}, 'amber'),
  makeProduct(29, 'ORI-1029', 'Champagne Vanity Brush Set', 'cat-accessories', 'Accessories', IMG_COMPACT, 3100, 2490, 'Curated quartet of soft synthetic brushes with brushed champagne-gold handles.', ['4-Piece Set'], [], 11, { newArrival: true }, 'warm'),
  makeProduct(30, 'ORI-1030', 'The Ritual Gift Trio', 'cat-gift-sets', 'Gift Sets', IMG_HERO, 10900, 8650, 'Signature presentation box pairing Lumen Serum, Velvet Creme, and Halo Compact.', ['Full Size Trio'], [], 9, { featured: true, bestSeller: true, trending: true }),
];

export const SEED_BANNERS: Banner[] = [
  {
    id: 'ban-1',
    kicker: 'Autumn / Winter Edit',
    headline: 'The Ritual of Radiance',
    subline: 'Light, layered with intention. Curated skincare and velvet color delivered across Pakistan.',
    ctaLabel: 'Enter The Collection',
    ctaTarget: '/shop',
    secondaryLabel: 'Explore Skincare',
    secondaryTarget: '/category/skincare',
    image: IMG_HERO,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'ban-2',
    kicker: 'Evening Skincare',
    headline: 'After Dark, In Bloom',
    subline: 'Velvet barrier creams and concentrated botanical serums crafted for overnight renewal.',
    ctaLabel: 'Shop Skincare',
    ctaTarget: '/category/skincare',
    secondaryLabel: 'View Gift Sets',
    secondaryTarget: '/category/gift-sets',
    image: IMG_BANNER,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'ban-3',
    kicker: 'Velvet Color',
    headline: 'Crimson, Refined',
    subline: 'Single-stroke matte lipsticks and sunlit champagne compacts built for effortless elegance.',
    ctaLabel: 'Shop Makeup',
    ctaTarget: '/category/makeup',
    secondaryLabel: 'Best Sellers',
    secondaryTarget: '/best-sellers',
    image: IMG_HERO,
    active: true,
    sortOrder: 3,
  },
  {
    id: 'ban-4',
    kicker: 'Limited Pairing',
    headline: 'Gifting, Elevated',
    subline: 'Discover boxed trios and seasonal duos with complimentary gift wrapping on orders over Rs. 4,500.',
    ctaLabel: 'Explore Gift Sets',
    ctaTarget: '/category/gift-sets',
    secondaryLabel: 'Special Offers',
    secondaryTarget: '/offers',
    image: IMG_BANNER,
    active: true,
    sortOrder: 4,
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    id: 'cpn-1',
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderAmount: 2500,
    usageLimit: 200,
    usedCount: 0,
    expiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
    active: true,
  },
  {
    id: 'cpn-2',
    code: 'GLOW500',
    type: 'fixed',
    value: 500,
    minOrderAmount: 5000,
    usageLimit: 100,
    usedCount: 0,
    expiresAt: new Date(Date.now() + 60 * 86400000).toISOString(),
    active: true,
  },
];

export const SEED_FLASH_SALE: FlashSale = {
  active: true,
  title: 'Seasonal Ritual Edit',
  subtitle: 'Save up to 20% on curated skincare duos and signature compacts while stocks last.',
  endsAt: new Date(Date.now() + 3 * 86400000 + 6 * 3600000).toISOString(),
  discountPercent: 20,
  ctaTarget: '/offers',
};

export const SEED_PAYMENT_SETTINGS: PaymentSettings = {
  COD: {
    enabled: true,
    label: 'Cash on Delivery',
    accountName: 'Pay at Doorstep',
    accountNumber: '',
    instructions: 'Pay safely in cash to the courier upon receiving your parcel anywhere in Pakistan.',
  },
  Easypaisa: {
    enabled: true,
    label: 'Easypaisa Transfer',
    accountName: 'Update in Admin Payment Settings',
    accountNumber: '03XX-XXXXXXX',
    instructions: 'Transfer the exact grand total via Easypaisa, then enter your Transaction ID and upload a screenshot for manual verification.',
  },
  JazzCash: {
    enabled: true,
    label: 'JazzCash Transfer',
    accountName: 'Update in Admin Payment Settings',
    accountNumber: '03XX-XXXXXXX',
    instructions: 'Send the payable total to the JazzCash wallet above and share your Transaction ID and screenshot below.',
  },
  'Bank Transfer': {
    enabled: true,
    label: 'Bank Transfer (IBFT)',
    accountName: 'Update in Admin Payment Settings',
    accountNumber: 'PK00 XXXX 0000 0000 0000 0000',
    bankName: 'Configure Bank Name in Admin',
    instructions: 'Transfer via online banking/IBFT, enter the reference ID, and attach your receipt screenshot for verification.',
  },
};

export const SEED_DELIVERY_SETTINGS: DeliverySettings = {
  standardFee: 250,
  freeShippingMin: 4500,
  estimatedDays: '2–5 working days nationwide',
  expressCities: 'Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad',
  returnDays: 7,
  returnPolicyNote: 'Unopened, sealed items in original packaging may be exchanged or returned within 7 days of delivery.',
};

export const SEED_WEBSITE_SETTINGS: WebsiteSettings = {
  brandName: 'ORIFLAME',
  tagline: 'Beauty by Sweden',
  sellerNotice: 'Independent ORIFLAME Brand Partner · Pakistan (Not the official corporate website)',
  announcementText: 'Complimentary nationwide delivery on orders over Rs. 4,500 · Cash on Delivery available',
  phoneNumber: '03068439298',
  whatsappNumber: '923068439298',
  businessEmail: 'care@example.com',
  businessAddress: 'Lahore, Punjab, Pakistan',
  facebookUrl: 'https://facebook.com',
  instagramUrl: 'https://instagram.com',
  tiktokUrl: 'https://tiktok.com',
  aboutContent:
    'Welcome to our independent ORIFLAME beauty boutique serving customers across Pakistan. We curate authentic-inspired skincare, color cosmetics, fine fragrances, hair care, and thoughtful gift sets — backed by dedicated in-store customer support, careful packaging, and convenient nationwide Cash on Delivery.',
  privacyPolicy:
    'We collect only the contact and delivery details needed to process, ship, and support your order. Payment verification screenshots are stored privately and visible strictly to authorized store administrators. We never sell or share customer information with third parties.',
  returnPolicy:
    'Unopened products in their original sealed packaging may be requested for return or exchange within 7 days of delivery. Damaged or incorrect items are replaced promptly upon review through our Customer Support page.',
  termsContent:
    'This storefront is operated by an independent seller in Pakistan. Prices are listed in Pakistani Rupees (PKR) and confirmed on the server at checkout. Manual wallet/bank transfers are processed only after administrator verification.',
  seoTitle: 'ORIFLAME — Beauty by Sweden | Pakistan',
  seoDescription: 'Independent ORIFLAME luxury skincare, makeup, fine fragrances, and gift sets delivered across Pakistan with Cash on Delivery.',
};

export const SEED_REVIEWS: Review[] = [];

export { SEED_FAQ } from '../data/faq.ts';

export const CREATED_AT_DEFAULT = now;
