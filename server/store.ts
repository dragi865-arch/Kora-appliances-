import fs from 'node:fs';
import path from 'node:path';
import type {
  Category,
  City,
  DeliveryZone,
  Product,
  Promotion,
  Province,
  PublicUser,
  StoreDatabase,
  StoreSettings,
  TaxSettings,
  UserRecord,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const HERO_IMG = '/src/assets/images/hero_modern_kitchen_1798116818988.jpg';
const IMG_REFRIGERATOR = '/src/assets/images/cat_refrigerator_1798116820536.jpg';
const IMG_FREEZER = '/src/assets/images/cat_freezer_1798116818997.jpg';
const IMG_OVEN = '/src/assets/images/cat_oven_cooking_1798116820539.jpg';
const IMG_AIR_FRYER = '/src/assets/images/cat_air_fryer_1798116821069.jpg';
const IMG_KETTLE_TOASTER = '/src/assets/images/cat_kettle_toaster_1798116820945.jpg';

export const HERO_IMAGE_URL = HERO_IMG;

function buildSeedDatabase(): StoreDatabase {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const categories: Category[] = [
    {
      id: 'cat-refrigerators',
      slug: 'refrigerators',
      name: 'Refrigerators',
      singularName: 'Refrigerator',
      description: 'Precision inverter cooling and spacious shelving for modern family kitchens.',
      group: 'refrigeration',
      imageUrl: IMG_REFRIGERATOR,
      visualKey: 'refrigerator',
      sortOrder: 1,
      isArchived: false,
    },
    {
      id: 'cat-freezers',
      slug: 'freezers',
      name: 'Freezers',
      singularName: 'Freezer',
      description: 'Reliable deep-freeze storage built for high ambient Pakistani summers.',
      group: 'refrigeration',
      imageUrl: IMG_FREEZER,
      visualKey: 'freezer',
      sortOrder: 2,
      isArchived: false,
    },
    {
      id: 'cat-water-coolers',
      slug: 'water-coolers',
      name: 'Water Coolers',
      singularName: 'Water Cooler',
      description: 'Hygienic chilled drinking water solutions for homes and offices.',
      group: 'refrigeration',
      imageUrl: '',
      visualKey: 'water-cooler',
      sortOrder: 3,
      isArchived: false,
    },
    {
      id: 'cat-ice-makers',
      slug: 'ice-makers',
      name: 'Ice Makers',
      singularName: 'Ice Maker',
      description: 'Compact countertop ice generation for everyday hosting and summer drinks.',
      group: 'refrigeration',
      imageUrl: '',
      visualKey: 'ice-maker',
      sortOrder: 4,
      isArchived: false,
    },
    {
      id: 'cat-stoves',
      slug: 'stoves',
      name: 'Stoves',
      singularName: 'Stove',
      description: 'Heavy-duty brass burner ranges and tempered glass cooktops.',
      group: 'cooking',
      imageUrl: '',
      visualKey: 'stove',
      sortOrder: 5,
      isArchived: false,
    },
    {
      id: 'cat-ovens',
      slug: 'ovens',
      name: 'Ovens',
      singularName: 'Oven',
      description: 'Even convection baking and precision temperature control.',
      group: 'cooking',
      imageUrl: IMG_OVEN,
      visualKey: 'oven',
      sortOrder: 6,
      isArchived: false,
    },
    {
      id: 'cat-microwave-ovens',
      slug: 'microwave-ovens',
      name: 'Microwave Ovens',
      singularName: 'Microwave Oven',
      description: 'Fast reheating, defrosting, and daily countertop convenience.',
      group: 'cooking',
      imageUrl: '',
      visualKey: 'microwave',
      sortOrder: 7,
      isArchived: false,
    },
    {
      id: 'cat-air-fryers',
      slug: 'air-fryers',
      name: 'Air Fryers',
      singularName: 'Air Fryer',
      description: 'Crisp results with rapid hot-air circulation and minimal oil.',
      group: 'small',
      imageUrl: IMG_AIR_FRYER,
      visualKey: 'air-fryer',
      sortOrder: 8,
      isArchived: false,
    },
    {
      id: 'cat-deep-fryers',
      slug: 'deep-fryers',
      name: 'Deep Fryers',
      singularName: 'Deep Fryer',
      description: 'Thermostat-controlled stainless basins for consistent golden frying.',
      group: 'small',
      imageUrl: '',
      visualKey: 'deep-fryer',
      sortOrder: 9,
      isArchived: false,
    },
    {
      id: 'cat-electric-kettles',
      slug: 'electric-kettles',
      name: 'Electric Kettles',
      singularName: 'Electric Kettle',
      description: 'Fast boiling steel bodies with automatic shut-off protection.',
      group: 'small',
      imageUrl: IMG_KETTLE_TOASTER,
      visualKey: 'kettle',
      sortOrder: 10,
      isArchived: false,
    },
    {
      id: 'cat-toasters',
      slug: 'toasters',
      name: 'Toasters',
      singularName: 'Toaster',
      description: 'Even browning controls, removable crumb trays, and timeless finishes.',
      group: 'small',
      imageUrl: IMG_KETTLE_TOASTER,
      visualKey: 'toaster',
      sortOrder: 11,
      isArchived: false,
    },
    {
      id: 'cat-sandwich-makers',
      slug: 'sandwich-makers',
      name: 'Sandwich Makers',
      singularName: 'Sandwich Maker',
      description: 'Non-stick grilling plates designed for quick breakfast preparation.',
      group: 'small',
      imageUrl: '',
      visualKey: 'sandwich-maker',
      sortOrder: 12,
      isArchived: false,
    },
  ];

  // Exact PKR prices per specification.
  // Initial variant stock is explicitly marked stockVerified: false so the admin verifies real stock before live launch.
  const products: Product[] = [
    {
      id: 'prod-refrigerator',
      slug: 'refrigerator',
      name: 'Refrigerator',
      categorySlug: 'refrigerators',
      categoryName: 'Refrigerators',
      group: 'refrigeration',
      pricePkr: 200000,
      shortDescription: 'French-door inverter refrigerator engineered for quiet operation and even multi-air cooling.',
      description:
        'Designed for contemporary Pakistani households, our flagship French-door Refrigerator pairs energy-conscious inverter cooling with wide tempered-glass shelving, humidity-balanced crisper drawers, and low-voltage stability for dependable everyday freshness.',
      imageUrl: IMG_REFRIGERATOR,
      gallery: [IMG_REFRIGERATOR, HERO_IMG],
      visualKey: 'refrigerator',
      specifications: [
        { label: 'Configuration', value: 'French Door with Bottom Freezer' },
        { label: 'Cooling System', value: 'No-Frost Multi-Air Flow Inverter' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz (Pakistan Standard)' },
        { label: 'Shelving', value: 'Adjustable Tempered Glass' },
        { label: 'Interior Lighting', value: 'Cool White LED' },
        { label: 'Climate Class', value: 'T (Tropical Ambient Rated)' },
      ],
      variants: [
        {
          id: 'var-ref-steel',
          colorName: 'Brushed Stainless',
          colorHex: '#B7B9B6',
          sku: 'KA-REF-SS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ref-graphite',
          colorName: 'Dark Graphite',
          colorHex: '#3B3D3F',
          sku: 'KA-REF-DG',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ref-pearl',
          colorName: 'Pearl Silver',
          colorHex: '#D8D9D6',
          sku: 'KA-REF-PS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: true,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-freezer',
      slug: 'freezer',
      name: 'Freezer',
      categorySlug: 'freezers',
      categoryName: 'Freezers',
      group: 'refrigeration',
      pricePkr: 250000,
      shortDescription: 'Heavy-duty chest deep freezer with high-density insulation and fast-freeze mode.',
      description:
        'Built for generous seasonal storage, this chest Freezer maintains dependable sub-zero cooling even during elevated summer temperatures. Features a balanced hinged lid, removable wire baskets, interior lighting, and easy-clean embossed aluminum lining.',
      imageUrl: IMG_FREEZER,
      gallery: [IMG_FREEZER],
      visualKey: 'freezer',
      specifications: [
        { label: 'Style', value: 'Horizontal Chest Freezer' },
        { label: 'Insulation', value: 'High-Density Thermal Foam' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Inner Lining', value: 'Corrosion-Resistant Embossed Aluminum' },
        { label: 'Baskets', value: 'Removable Storage Baskets' },
        { label: 'Defrost Drain', value: 'Front-Access Drainage Plug' },
      ],
      variants: [
        {
          id: 'var-frz-white',
          colorName: 'Pearl White',
          colorHex: '#ECEBE6',
          sku: 'KA-FRZ-PW',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-frz-silver',
          colorName: 'Brushed Steel',
          colorHex: '#AEB0AD',
          sku: 'KA-FRZ-BS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: true,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(11),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-water-cooler',
      slug: 'water-cooler',
      name: 'Water Cooler',
      categorySlug: 'water-coolers',
      categoryName: 'Water Coolers',
      group: 'refrigeration',
      pricePkr: 80000,
      shortDescription: 'Standing hot, cold, and ambient water dispenser with food-grade steel tank.',
      description:
        'Cleanly styled for family dining spaces and offices, the Water Cooler offers dependable chilled and heated water on demand. Includes child-safety hot tap lock, removable drip tray, and a hygienic stainless steel reservoir.',
      imageUrl: '',
      gallery: [],
      visualKey: 'water-cooler',
      specifications: [
        { label: 'Water Modes', value: 'Cold / Hot / Room Temperature' },
        { label: 'Tank Material', value: 'Food-Grade Stainless Steel' },
        { label: 'Safety', value: 'Child-Lock Hot Water Tap' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Drip Tray', value: 'Removable Washable Tray' },
      ],
      variants: [
        {
          id: 'var-wc-white',
          colorName: 'Warm White',
          colorHex: '#F0EFEA',
          sku: 'KA-WC-WW',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-wc-black',
          colorName: 'Matte Black',
          colorHex: '#232322',
          sku: 'KA-WC-MB',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-ice-maker',
      slug: 'ice-maker',
      name: 'Ice Maker',
      categorySlug: 'ice-makers',
      categoryName: 'Ice Makers',
      group: 'refrigeration',
      pricePkr: 50000,
      shortDescription: 'Compact countertop ice maker with selectable cube sizes and self-cleaning cycle.',
      description:
        'Keep fresh ice ready whenever guests arrive. This countertop Ice Maker operates quietly on standard household power, includes an insulated viewing lid, full-basket alert indicator, and removable ice scoop.',
      imageUrl: '',
      gallery: [],
      visualKey: 'ice-maker',
      specifications: [
        { label: 'Type', value: 'Countertop Portable Ice Maker' },
        { label: 'Cube Options', value: 'Small & Large Bullet Cubes' },
        { label: 'Cleaning', value: 'One-Touch Rinse Cycle' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Included Accessories', value: 'Ice Basket & Scoop' },
      ],
      variants: [
        {
          id: 'var-ice-silver',
          colorName: 'Satin Silver',
          colorHex: '#C2C4C0',
          sku: 'KA-ICE-SS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ice-charcoal',
          colorName: 'Charcoal',
          colorHex: '#333436',
          sku: 'KA-ICE-CH',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(9),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-stove',
      slug: 'stove',
      name: 'Stove',
      categorySlug: 'stoves',
      categoryName: 'Stoves',
      group: 'cooking',
      pricePkr: 50000,
      shortDescription: 'Multi-burner cooking stove with cast-iron pan supports and auto ignition.',
      description:
        'Built for everyday South Asian cooking from slow simmering to high-heat wok searing. The Stove features durable burners, sturdy pan grids for heavy cookware, ergonomic metal knobs, and a wipe-clean surface.',
      imageUrl: '',
      gallery: [],
      visualKey: 'stove',
      specifications: [
        { label: 'Fuel Type', value: 'Natural Gas (SNGPL / SSGC Ready)' },
        { label: 'Pan Supports', value: 'Heavy-Duty Cast Iron' },
        { label: 'Ignition', value: 'Integrated Auto-Spark Ignition' },
        { label: 'Surface', value: 'Tempered Glass / Brushed Steel' },
        { label: 'Knobs', value: 'Heat-Resistant Tactile Control Knobs' },
      ],
      variants: [
        {
          id: 'var-stv-black',
          colorName: 'Obsidian Glass',
          colorHex: '#1C1D1E',
          sku: 'KA-STV-OG',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-stv-steel',
          colorName: 'Brushed Stainless',
          colorHex: '#B7B9B6',
          sku: 'KA-STV-SS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(8),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-oven',
      slug: 'oven',
      name: 'Oven',
      categorySlug: 'ovens',
      categoryName: 'Ovens',
      group: 'cooking',
      pricePkr: 100000,
      shortDescription: 'Built-in electric convection oven with triple-glazed cool-touch glass door.',
      description:
        'Elevate baking and roasting with precise electronic temperature control and fan-assisted convection heat. Finished in brushed steel and matte black glass to integrate effortlessly into modern cabinetry.',
      imageUrl: IMG_OVEN,
      gallery: [IMG_OVEN, HERO_IMG],
      visualKey: 'oven',
      specifications: [
        { label: 'Type', value: 'Built-In Electric Convection Oven' },
        { label: 'Door', value: 'Triple-Glazed Removable Glass' },
        { label: 'Controls', value: 'Digital Display & Timer' },
        { label: 'Cooking Modes', value: 'Bake, Fan Bake, Grill, Defrost' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
      ],
      variants: [
        {
          id: 'var-ovn-black-steel',
          colorName: 'Matte Black & Steel',
          colorHex: '#252627',
          sku: 'KA-OVN-BS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ovn-stainless',
          colorName: 'Full Stainless',
          colorHex: '#B4B7B5',
          sku: 'KA-OVN-FS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: true,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-microwave-oven',
      slug: 'microwave-oven',
      name: 'Microwave Oven',
      categorySlug: 'microwave-ovens',
      categoryName: 'Microwave Ovens',
      group: 'cooking',
      pricePkr: 100000,
      shortDescription: 'Versatile countertop microwave oven with digital presets and ceramic interior.',
      description:
        'Designed for quick weekday meals, reheating, and even defrosting. The Microwave Oven pairs a clean minimalist exterior with an easy-wipe interior cavity, child lock, and responsive touchpad controls.',
      imageUrl: '',
      gallery: [],
      visualKey: 'microwave',
      specifications: [
        { label: 'Installation', value: 'Countertop Freestanding' },
        { label: 'Interior', value: 'Easy-Clean Coated Cavity' },
        { label: 'Safety', value: 'Integrated Child Lock' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Turntable', value: 'Removable Tempered Glass Plate' },
      ],
      variants: [
        {
          id: 'var-mw-black',
          colorName: 'Matte Black',
          colorHex: '#232322',
          sku: 'KA-MW-MB',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-mw-silver',
          colorName: 'Brushed Silver',
          colorHex: '#C4C5C1',
          sku: 'KA-MW-BS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-air-fryer',
      slug: 'air-fryer',
      name: 'Air Fryer',
      categorySlug: 'air-fryers',
      categoryName: 'Air Fryers',
      group: 'small',
      pricePkr: 50000,
      shortDescription: 'Digital countertop air fryer with rapid circulation basket and brushed handle.',
      description:
        'Prepare crispy snacks, roasted vegetables, and weeknight dinners with significantly less oil. Intuitive touch presets, a cool-touch brushed steel handle, and a dishwasher-safe non-stick basket streamline every meal.',
      imageUrl: IMG_AIR_FRYER,
      gallery: [IMG_AIR_FRYER],
      visualKey: 'air-fryer',
      specifications: [
        { label: 'Control Panel', value: 'Digital Touch LED Display' },
        { label: 'Basket Coating', value: 'Non-Stick Detachable Crisper Basket' },
        { label: 'Heating Technology', value: 'Rapid Hot-Air Circulation' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Safety', value: 'Auto Shut-Off & Overheat Protection' },
      ],
      variants: [
        {
          id: 'var-af-charcoal',
          colorName: 'Matte Charcoal',
          colorHex: '#2B2B2A',
          sku: 'KA-AF-MC',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-af-cream',
          colorName: 'Warm Stone',
          colorHex: '#DFD9CE',
          sku: 'KA-AF-WS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-af-sage',
          colorName: 'Forest Slate',
          colorHex: '#3A4A43',
          sku: 'KA-AF-FS',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: true,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-deep-fryer',
      slug: 'deep-fryer',
      name: 'Deep Fryer',
      categorySlug: 'deep-fryers',
      categoryName: 'Deep Fryers',
      group: 'small',
      pricePkr: 50000,
      shortDescription: 'Stainless steel deep fryer with adjustable thermostat and cool-zone oil basin.',
      description:
        'Deliver crisp, restaurant-consistent results at home. Built with an adjustable thermostat dial, removable stainless steel oil tank, viewing window lid, and foldable cool-touch basket handle.',
      imageUrl: '',
      gallery: [],
      visualKey: 'deep-fryer',
      specifications: [
        { label: 'Body Material', value: 'Brushed Stainless Steel' },
        { label: 'Temperature Control', value: 'Adjustable Thermostat Dial' },
        { label: 'Oil Basin', value: 'Removable for Simple Cleaning' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Handle', value: 'Cool-Touch Folding Basket Handle' },
      ],
      variants: [
        {
          id: 'var-df-steel',
          colorName: 'Brushed Steel',
          colorHex: '#B6B9B6',
          sku: 'KA-DF-BS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-df-black',
          colorName: 'Steel & Matte Black',
          colorHex: '#2C2C2C',
          sku: 'KA-DF-SB',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-electric-kettle',
      slug: 'electric-kettle',
      name: 'Electric Kettle',
      categorySlug: 'electric-kettles',
      categoryName: 'Electric Kettles',
      group: 'small',
      pricePkr: 40000,
      shortDescription: 'Fast-boil cordless stainless steel kettle with 360-degree swivel base.',
      description:
        'A refined daily essential for tea and coffee preparation. The Electric Kettle features a concealed heating element, boil-dry safety shut-off, smooth drip-free spout, and sturdy brushed metal handle.',
      imageUrl: IMG_KETTLE_TOASTER,
      gallery: [IMG_KETTLE_TOASTER],
      visualKey: 'kettle',
      specifications: [
        { label: 'Body', value: 'Food-Grade Stainless Steel' },
        { label: 'Base', value: '360° Cordless Swivel Base' },
        { label: 'Safety', value: 'Auto Shut-Off & Boil-Dry Protection' },
        { label: 'Heating Element', value: 'Concealed Rapid-Boil Plate' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
      ],
      variants: [
        {
          id: 'var-ek-steel',
          colorName: 'Brushed Stainless',
          colorHex: '#BEBFBB',
          sku: 'KA-EK-SS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ek-cream',
          colorName: 'Warm Cream',
          colorHex: '#E5DEC9',
          sku: 'KA-EK-WC',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-ek-black',
          colorName: 'Matte Black',
          colorHex: '#232322',
          sku: 'KA-EK-MB',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-toaster',
      slug: 'toaster',
      name: 'Toaster',
      categorySlug: 'toasters',
      categoryName: 'Toasters',
      group: 'small',
      pricePkr: 30000,
      shortDescription: 'Two-slice toaster with precision browning dial, reheat, and defrost settings.',
      description:
        'Start mornings with evenly golden toast. Compact and thoughtfully finished, the Toaster includes self-centering wide slots, cancel/reheat/defrost buttons, and a slide-out crumb tray.',
      imageUrl: IMG_KETTLE_TOASTER,
      gallery: [IMG_KETTLE_TOASTER],
      visualKey: 'toaster',
      specifications: [
        { label: 'Capacity', value: '2 Wide Self-Centering Slots' },
        { label: 'Controls', value: 'Browning Dial + Cancel / Reheat / Defrost' },
        { label: 'Cleaning', value: 'Slide-Out Crumb Tray' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Cord Management', value: 'Under-Base Cord Storage' },
      ],
      variants: [
        {
          id: 'var-tst-cream',
          colorName: 'Warm Cream',
          colorHex: '#E6DFCE',
          sku: 'KA-TST-WC',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-tst-steel',
          colorName: 'Brushed Steel',
          colorHex: '#BDBFBB',
          sku: 'KA-TST-BS',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-tst-black',
          colorName: 'Matte Black',
          colorHex: '#252524',
          sku: 'KA-TST-MB',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: 'prod-sandwich-maker',
      slug: 'sandwich-maker',
      name: 'Sandwich Maker',
      categorySlug: 'sandwich-makers',
      categoryName: 'Sandwich Makers',
      group: 'small',
      pricePkr: 30000,
      shortDescription: 'Non-stick countertop sandwich maker with locking handle and ready indicator.',
      description:
        'Crisp, sealed sandwiches in minutes with minimal cleanup. Features evenly heated non-stick plates, a cool-touch latch handle, vertical storage footprint, and power-ready indicator lights.',
      imageUrl: '',
      gallery: [],
      visualKey: 'sandwich-maker',
      specifications: [
        { label: 'Plates', value: 'Non-Stick Fixed Cooking Plates' },
        { label: 'Handle', value: 'Cool-Touch Locking Latch' },
        { label: 'Indicators', value: 'Power & Ready-to-Cook Lights' },
        { label: 'Voltage Compatibility', value: '220–240V / 50Hz' },
        { label: 'Storage', value: 'Compact Upright Stand' },
      ],
      variants: [
        {
          id: 'var-sm-black',
          colorName: 'Matte Black',
          colorHex: '#242423',
          sku: 'KA-SM-MB',
          stockQty: 5,
          stockVerified: false,
        },
        {
          id: 'var-sm-white',
          colorName: 'Warm White',
          colorHex: '#ECEAE3',
          sku: 'KA-SM-WW',
          stockQty: 5,
          stockVerified: false,
        },
      ],
      isFeatured: false,
      isBestSeller: false,
      isArchived: false,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
  ];

  // Promotions are strictly admin-controlled; zero invented discounts on initial load.
  const promotions: Promotion[] = [
    {
      id: 'promo-refrigeration',
      group: 'refrigeration',
      title: 'Refrigeration Appliances',
      subtitle: 'Refrigerators, deep freezers, water coolers, and ice makers tailored for Pakistani homes.',
      badgeText: '',
      discountPercent: null,
      isActive: false,
      ctaLabel: 'Explore Refrigeration',
      ctaHref: '/category/refrigerators',
      updatedAt: now.toISOString(),
    },
    {
      id: 'promo-cooking',
      group: 'cooking',
      title: 'Cooking Appliances',
      subtitle: 'Precision stoves, built-in electric ovens, and versatile microwave ovens.',
      badgeText: '',
      discountPercent: null,
      isActive: false,
      ctaLabel: 'Explore Cooking',
      ctaHref: '/category/ovens',
      updatedAt: now.toISOString(),
    },
    {
      id: 'promo-small',
      group: 'small',
      title: 'Small Kitchen Appliances',
      subtitle: 'Thoughtfully engineered air fryers, deep fryers, electric kettles, toasters, and sandwich makers.',
      badgeText: '',
      discountPercent: null,
      isActive: false,
      ctaLabel: 'Explore Small Appliances',
      ctaHref: '/category/air-fryers',
      updatedAt: now.toISOString(),
    },
  ];

  const provinces: Province[] = [
    { id: 'prov-punjab', name: 'Punjab', isEnabled: true },
    { id: 'prov-sindh', name: 'Sindh', isEnabled: true },
    { id: 'prov-ict', name: 'Islamabad Capital Territory', isEnabled: true },
    { id: 'prov-kp', name: 'Khyber Pakhtunkhwa', isEnabled: true },
    { id: 'prov-balochistan', name: 'Balochistan', isEnabled: true },
  ];

  const cities: City[] = [
    { id: 'city-lahore', provinceId: 'prov-punjab', name: 'Lahore', isEnabled: true },
    { id: 'city-rawalpindi', provinceId: 'prov-punjab', name: 'Rawalpindi', isEnabled: true },
    { id: 'city-faisalabad', provinceId: 'prov-punjab', name: 'Faisalabad', isEnabled: true },
    { id: 'city-multan', provinceId: 'prov-punjab', name: 'Multan', isEnabled: true },
    { id: 'city-karachi', provinceId: 'prov-sindh', name: 'Karachi', isEnabled: true },
    { id: 'city-hyderabad', provinceId: 'prov-sindh', name: 'Hyderabad', isEnabled: true },
    { id: 'city-islamabad', provinceId: 'prov-ict', name: 'Islamabad', isEnabled: true },
    { id: 'city-peshawar', provinceId: 'prov-kp', name: 'Peshawar', isEnabled: true },
    { id: 'city-quetta', provinceId: 'prov-balochistan', name: 'Quetta', isEnabled: true },
  ];

  // Zero invented delivery fees: admin configures exact PKR delivery fees per zone before accepting live orders.
  const deliveryZones: DeliveryZone[] = [
    {
      id: 'zone-lhr-central',
      provinceId: 'prov-punjab',
      cityId: 'city-lahore',
      areaName: 'Gulberg, DHA, Model Town & Central Lahore',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-rwp-main',
      provinceId: 'prov-punjab',
      cityId: 'city-rawalpindi',
      areaName: 'Bahria Town, Saddar & Rawalpindi Urban',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-fsd-main',
      provinceId: 'prov-punjab',
      cityId: 'city-faisalabad',
      areaName: 'Peoples Colony, Madina Town & City Area',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-mux-main',
      provinceId: 'prov-punjab',
      cityId: 'city-multan',
      areaName: 'Cantt, Gulgasht & Multan City',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-khi-south',
      provinceId: 'prov-sindh',
      cityId: 'city-karachi',
      areaName: 'Clifton, DHA, PECHS & Gulshan-e-Iqbal',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-hyd-main',
      provinceId: 'prov-sindh',
      cityId: 'city-hyderabad',
      areaName: 'Latifabad, Qasimabad & Cantt',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-isb-sectors',
      provinceId: 'prov-ict',
      cityId: 'city-islamabad',
      areaName: 'F-Sectors, G-Sectors, E-Sectors & DHA Islamabad',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-pew-main',
      provinceId: 'prov-kp',
      cityId: 'city-peshawar',
      areaName: 'Hayatabad, University Town & Cantt',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
    {
      id: 'zone-uet-main',
      provinceId: 'prov-balochistan',
      cityId: 'city-quetta',
      areaName: 'Cantt, Model Town & Central Quetta',
      ratePkr: null,
      specialNote: 'Admin must configure the delivery fee before order confirmation is enabled.',
      estimatedDays: 'Configure in Admin',
      requiresManualApproval: true,
      isEnabled: true,
      isVerified: false,
    },
  ];

  const taxSettings: TaxSettings = {
    ratePercent: 9,
    includeDeliveryInTax: false,
    label: 'Tax (9%)',
    legalNotice:
      'Initial 9% tax rate setting. This value is configurable by the store administrator and does not constitute confirmation of legal tax compliance in Pakistan.',
    updatedAt: now.toISOString(),
  };

  const storeSettings: StoreSettings = {
    businessName: 'Kora Appliances',
    tagline: 'Discover premium home appliances designed for modern homes.',
    currencyCode: 'PKR',
    currencySymbol: 'Rs',
    supportEmail: '',
    supportPhone: '',
    guestCheckoutEnabled: true,
    socialLinks: {
      instagram: 'https://instagram.com',
      facebook: 'https://facebook.com',
      youtube: 'https://youtube.com',
    },
    paymentMethods: [
      {
        id: 'cod',
        label: 'Cash on Delivery',
        description: 'Pay in PKR upon delivery once your order is confirmed.',
        enabled: true,
      },
      {
        id: 'bank_transfer',
        label: 'Bank Transfer',
        description: 'Direct bank transfer with reference code verification.',
        enabled: false,
        bankDetails: {
          bankName: '',
          accountTitle: '',
          accountNumber: '',
          iban: '',
          instructions: 'Transfer the exact order total and provide your payment reference number during checkout.',
        },
      },
      {
        id: 'online_payment',
        label: 'Online Payment',
        description: 'Requires merchant payment gateway credentials configured on the server.',
        enabled: false,
        requiresGatewayConfig: true,
      },
      {
        id: 'card',
        label: 'Debit / Credit Card',
        description: 'Requires merchant card processor credentials configured on the server.',
        enabled: false,
        requiresGatewayConfig: true,
      },
    ],
    policies: {
      faq: [
        {
          question: 'How are delivery charges calculated?',
          answer:
            'Delivery charges depend on your selected Pakistani province, city, and delivery zone. Only administrator-configured rates are applied at checkout. If a location is not yet configured, order confirmation is paused until our team sets the applicable rate.',
        },
        {
          question: 'How is the 9% tax applied?',
          answer:
            'By default, the 9% tax rate is calculated on the product subtotal on the server and displayed separately from delivery charges. Each confirmed order stores the applied rate and tax amount permanently.',
        },
        {
          question: 'Can I choose different colours of the same appliance?',
          answer:
            'Yes. On each product page, select from the available colour swatches. Adding the same product in two different colours creates two separate lines in your shopping cart.',
        },
        {
          question: 'Which payment methods are supported?',
          answer:
            'Cash on Delivery is enabled by default. Bank Transfer becomes available once store banking details are configured by the administrator. Online Payment and Debit/Credit Card require active merchant gateway credentials.',
        },
        {
          question: 'How can I track my order status?',
          answer:
            'Signed-in customers can view every order status update in My Orders. Guests can check order progress using their order number and checkout email address.',
        },
      ],
      deliveryPolicy:
        'Delivery is available across configured Pakistani provinces, cities, and delivery zones. Exact delivery fees are set and verified by the store administrator in PKR based on appliance size and destination. We do not assume free delivery or apply arbitrary fees to unconfigured locations. When a delivery zone is awaiting rate confirmation or marked unavailable, checkout prevents order confirmation until the rate is configured.',
      returnsPolicy:
        'Appliances may be reviewed for return or exchange requests if reported promptly upon delivery with original packaging, manuals, and unused condition. Any transit damage should be noted at the time of inspection with the delivery team. Refunds for approved returns are processed back to the original payment method following inspection.',
      privacyPolicy:
        'We collect only the customer details required to manage your account, process orders, coordinate Pakistani deliveries, calculate applicable charges, and send newsletter updates when you explicitly consent. Customer records and order histories are isolated per account and never shared with other customers. Newsletter subscribers may unsubscribe at any time.',
      termsConditions:
        'All prices are listed in Pakistani Rupees (PKR / Rs) and verified server-side prior to order confirmation. Initial inventory quantities must be verified by the store administrator prior to accepting live orders. Tax rates are applied according to the active store tax configuration and stored with each order snapshot. Online payments are never simulated and require verified merchant credentials.',
    },
    updatedAt: now.toISOString(),
  };

  return {
    version: 1,
    categories,
    products,
    promotions,
    provinces,
    cities,
    deliveryZones,
    taxSettings,
    storeSettings,
    users: [],
    orders: [],
    newsletter: [],
  };
}

let cachedDb: StoreDatabase | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): StoreDatabase {
  if (cachedDb) return cachedDb;
  ensureDir();
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as StoreDatabase;
      return cachedDb;
    } catch (err) {
      console.error('Failed to read store.json, rebuilding seed store:', err);
    }
  }
  cachedDb = buildSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: StoreDatabase): void {
  ensureDir();
  const tmpPath = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_FILE);
  cachedDb = db;
}

export function toPublicUser(u: UserRecord): PublicUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive,
    addresses: u.addresses,
    wishlist: u.wishlist,
    createdAt: u.createdAt,
  };
}

export function hasConfiguredAdmin(): boolean {
  const envPass = process.env['ADMIN_PASSWORD']?.trim();
  if (envPass) return true;
  const db = loadDb();
  return db.users.some((u) => u.role === 'admin' && u.isActive);
}
