/* eslint-disable no-console */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client';
import { productImages } from './product-images';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

// Deterministic PRNG so the seed is reproducible.
let s = 42;
const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1));

const categories = [
  { name: 'Smartphones', slug: 'smartphones', icon: 'Smartphone', description: 'Flagship and mid-range phones from the brands you trust.', imageUrl: img('photo-1511707171634-5f897ff02aa9') },
  { name: 'Laptops', slug: 'laptops', icon: 'Laptop', description: 'Ultrabooks, creator machines and gaming laptops.', imageUrl: img('photo-1496181133206-80ce9b88a853') },
  { name: 'Tablets', slug: 'tablets', icon: 'Tablet', description: 'Portable power for work, study and play.', imageUrl: img('photo-1544244015-0df4b3ffc6b0') },
  { name: 'Smartwatches', slug: 'smartwatches', icon: 'Watch', description: 'Health tracking, notifications and style on your wrist.', imageUrl: img('photo-1523275335684-37898b6baf30') },
  { name: 'Headphones', slug: 'headphones', icon: 'Headphones', description: 'Noise cancelling, wireless and studio-grade audio.', imageUrl: img('photo-1505740420928-5e560c06d30e') },
  { name: 'Gaming Consoles', slug: 'gaming-consoles', icon: 'Gamepad2', description: 'Next-gen consoles, handhelds and controllers.', imageUrl: img('photo-1606144042614-b2417e99c4e3') },
  { name: 'TVs & Monitors', slug: 'tvs-monitors', icon: 'Monitor', description: 'OLED TVs, high-refresh gaming and pro monitors.', imageUrl: img('photo-1593359677879-a4bb92f829d1') },
  { name: 'Computer Accessories', slug: 'accessories', icon: 'Keyboard', description: 'Keyboards, mice, storage and everything in between.', imageUrl: img('photo-1587829741301-dc798b83add3') },
  { name: 'Smart Home', slug: 'smart-home', icon: 'House', description: 'Speakers, displays, lighting and security.', imageUrl: img('photo-1558089687-f282ffcbc126') },
];

const imagePools: Record<string, string[]> = {
  smartphones: ['photo-1511707171634-5f897ff02aa9', 'photo-1592750475338-74b7b21085ab', 'photo-1610945265064-0e34e5519bbf', 'photo-1598327105666-5b89351aff97', 'photo-1601784551446-20c9e07cdbdb', 'photo-1565849904461-04a58ad377e0'],
  laptops: ['photo-1496181133206-80ce9b88a853', 'photo-1517336714731-489689fd1ca8', 'photo-1525547719571-a2d4ac8945e2', 'photo-1593642702821-c8da6771f0c6', 'photo-1541807084-5c52b6b3adef', 'photo-1603302576837-37561b2e2302'],
  tablets: ['photo-1544244015-0df4b3ffc6b0', 'photo-1561154464-82e9adf32764', 'photo-1585790050230-5dd28404ccb9', 'photo-1589739900243-4b52cd9b104e'],
  smartwatches: ['photo-1523275335684-37898b6baf30', 'photo-1546868871-7041f2a55e12', 'photo-1579586337278-3befd40fd17a', 'photo-1508685096489-7aacd43bd3b1', 'photo-1434493789847-2f02dc6ca35d'],
  headphones: ['photo-1505740420928-5e560c06d30e', 'photo-1583394838336-acd977736f90', 'photo-1546435770-a3e426bf472b', 'photo-1590658268037-6bf12165a8df', 'photo-1618366712010-f4ae9c647dcb'],
  'gaming-consoles': ['photo-1606144042614-b2417e99c4e3', 'photo-1486401899868-0e435ed85128', 'photo-1612287230202-1ff1d85d1bdf', 'photo-1578303512597-81e6cc155b3e', 'photo-1621259182978-fbf93132d53d'],
  'tvs-monitors': ['photo-1593359677879-a4bb92f829d1', 'photo-1527443224154-c4a3942d3acf', 'photo-1585792180666-f7347c490ee2', 'photo-1461151304267-38535e780c79'],
  accessories: ['photo-1527864550417-7fd91fc51a46', 'photo-1587829741301-dc798b83add3', 'photo-1595225476474-87563907a212', 'photo-1615663245857-ac93bb7c39e7'],
  'smart-home': ['photo-1558089687-f282ffcbc126', 'photo-1543512214-318c7553f230', 'photo-1589492477829-5e65395b66cc', 'photo-1512446816042-444d641267d4', 'photo-1557438159-51eec7a6c9e8'],
};

const brands = ['Apple', 'Samsung', 'Google', 'OnePlus', 'Xiaomi', 'Dell', 'Lenovo', 'ASUS', 'Microsoft', 'Sony', 'Bose', 'Garmin', 'Nintendo', 'Valve', 'LG', 'Logitech', 'Keychron', 'Amazon', 'Philips Hue'];

type Seed = {
  name: string;
  brand: string;
  category: string;
  price: number;
  compareAt?: number;
  stock: number;
  featured?: boolean;
  shortDesc: string;
  description: string;
  colors?: [string, string][];
  storage?: [string, number][];
  specs: Record<string, string>;
  daysAgo: number;
};

const products: Seed[] = [
  // ---- Smartphones ----
  { name: 'iPhone 16 Pro', brand: 'Apple', category: 'smartphones', price: 999, stock: 42, featured: true, daysAgo: 70,
    shortDesc: 'Titanium design, A18 Pro chip and a 48MP Fusion camera system.',
    description: 'iPhone 16 Pro is built from aerospace-grade titanium and powered by the A18 Pro chip. The pro camera system with a 48MP Fusion camera, 5x telephoto and 4K120 Dolby Vision recording makes it a filmmaking powerhouse, while Camera Control puts every shot at your fingertip.',
    colors: [['Desert Titanium', '#BFA48F'], ['Natural Titanium', '#C2BCB2'], ['Black Titanium', '#3C3C3D'], ['White Titanium', '#F2F1ED']],
    storage: [['128GB', 0], ['256GB', 100], ['512GB', 300], ['1TB', 500]],
    specs: { Display: '6.3" Super Retina XDR OLED, 120Hz ProMotion', Chip: 'A18 Pro', 'Main Camera': '48MP Fusion + 48MP Ultra Wide + 12MP 5x Telephoto', Battery: 'Up to 27 hours video playback', Connectivity: '5G, Wi-Fi 7, USB-C (USB 3)', 'Water Resistance': 'IP68' } },
  { name: 'Galaxy S25 Ultra', brand: 'Samsung', category: 'smartphones', price: 1179, compareAt: 1299, stock: 35, featured: true, daysAgo: 55,
    shortDesc: 'Galaxy AI, built-in S Pen and a 200MP camera.',
    description: 'The Galaxy S25 Ultra pairs a titanium frame with the Snapdragon 8 Elite for Galaxy. Its 200MP wide camera, 50MP ultra-wide and 5x optical zoom capture stunning detail, and the integrated S Pen and Galaxy AI features help you write, edit and search faster.',
    colors: [['Titanium Silverblue', '#8DA1B9'], ['Titanium Black', '#2B2B2E'], ['Titanium Gray', '#8E8D8A']],
    storage: [['256GB', 0], ['512GB', 120], ['1TB', 360]],
    specs: { Display: '6.9" Dynamic AMOLED 2X, 120Hz', Processor: 'Snapdragon 8 Elite for Galaxy', 'Main Camera': '200MP + 50MP UW + 50MP 5x + 10MP 3x', Battery: '5000mAh, 45W wired', RAM: '12GB', 'Water Resistance': 'IP68' } },
  { name: 'Pixel 9 Pro', brand: 'Google', category: 'smartphones', price: 899, compareAt: 999, stock: 28, daysAgo: 120,
    shortDesc: 'The best of Google AI with a pro-level triple camera.',
    description: 'Pixel 9 Pro brings Gemini built in, a 50MP main camera with Super Res Zoom up to 30x, and seven years of OS and security updates. The Tensor G4 chip makes photos, video and everyday tasks feel effortless.',
    colors: [['Obsidian', '#202124'], ['Porcelain', '#ECE8E1'], ['Hazel', '#8A9283'], ['Rose Quartz', '#EBC9C2']],
    storage: [['128GB', 0], ['256GB', 100], ['512GB', 220]],
    specs: { Display: '6.3" Super Actua LTPO OLED, 120Hz', Processor: 'Google Tensor G4', 'Main Camera': '50MP + 48MP UW + 48MP 5x Telephoto', Battery: '4700mAh', RAM: '16GB', Updates: '7 years OS & security' } },
  { name: 'OnePlus 13', brand: 'OnePlus', category: 'smartphones', price: 899, stock: 24, daysAgo: 30,
    shortDesc: 'Hasselblad camera, 6000mAh battery and 100W charging.',
    description: 'OnePlus 13 combines the Snapdragon 8 Elite with a massive 6000mAh battery and 100W SUPERVOOC charging. The fourth-gen Hasselblad camera system delivers natural colour, and the 2K ProXDR display is one of the brightest on any phone.',
    colors: [['Midnight Ocean', '#1E2A44'], ['Black Eclipse', '#151515'], ['Arctic Dawn', '#E7E9EC']],
    storage: [['256GB', 0], ['512GB', 100]],
    specs: { Display: '6.82" 2K LTPO AMOLED, 120Hz', Processor: 'Snapdragon 8 Elite', 'Main Camera': '50MP Hasselblad triple camera', Battery: '6000mAh, 100W wired, 50W wireless', RAM: '12GB / 16GB', 'Water Resistance': 'IP68 & IP69' } },
  { name: 'Xiaomi 15 Ultra', brand: 'Xiaomi', category: 'smartphones', price: 1099, compareAt: 1299, stock: 4, daysAgo: 12,
    shortDesc: 'Leica quad camera with a 1-inch main sensor.',
    description: 'Xiaomi 15 Ultra is built for photographers, featuring a Leica Summilux optical system, a 1-inch type main sensor and a 200MP periscope telephoto. A 5410mAh battery and 90W HyperCharge keep it going all day.',
    colors: [['Silver Chrome', '#C9C9C9'], ['Black', '#1A1A1A']],
    storage: [['512GB', 0], ['1TB', 200]],
    specs: { Display: '6.73" WQHD+ AMOLED, 120Hz', Processor: 'Snapdragon 8 Elite', 'Main Camera': '50MP 1" + 200MP periscope + 50MP UW + 50MP 3x', Battery: '5410mAh, 90W', RAM: '16GB' } },

  // ---- Laptops ----
  { name: 'MacBook Air 13" M4', brand: 'Apple', category: 'laptops', price: 999, stock: 30, featured: true, daysAgo: 40,
    shortDesc: 'Impossibly thin, all-day battery and the power of M4.',
    description: 'The MacBook Air with M4 chip is strikingly thin and fanless, with up to 18 hours of battery life. Its Liquid Retina display, 12MP Center Stage camera and support for two external displays make it the perfect everyday laptop.',
    colors: [['Sky Blue', '#B7C9D9'], ['Silver', '#E3E4E5'], ['Starlight', '#F0E4D3'], ['Midnight', '#2E3642']],
    storage: [['256GB / 16GB', 0], ['512GB / 16GB', 200], ['512GB / 24GB', 400]],
    specs: { Display: '13.6" Liquid Retina, 500 nits', Chip: 'Apple M4, 10-core CPU, 8-core GPU', Memory: '16GB unified memory', Battery: 'Up to 18 hours', Weight: '1.24 kg', Ports: '2× Thunderbolt 4, MagSafe 3, 3.5mm' } },
  { name: 'MacBook Pro 14" M4 Pro', brand: 'Apple', category: 'laptops', price: 1999, stock: 15, featured: true, daysAgo: 90,
    shortDesc: 'Pro performance with M4 Pro and a Liquid Retina XDR display.',
    description: 'MacBook Pro with M4 Pro is a beast for developers, editors and 3D artists. Thunderbolt 5, a nano-texture display option and up to 22 hours of battery make it the ultimate pro notebook.',
    colors: [['Space Black', '#2E2E30'], ['Silver', '#E3E4E5']],
    storage: [['512GB / 24GB', 0], ['1TB / 24GB', 200], ['1TB / 48GB', 600]],
    specs: { Display: '14.2" Liquid Retina XDR, 120Hz', Chip: 'Apple M4 Pro, 12-core CPU, 16-core GPU', Memory: '24GB unified memory', Battery: 'Up to 22 hours', Ports: '3× Thunderbolt 5, HDMI, SDXC, MagSafe 3' } },
  { name: 'Dell XPS 14', brand: 'Dell', category: 'laptops', price: 1499, compareAt: 1699, stock: 18, daysAgo: 150,
    shortDesc: 'Seamless glass design with Intel Core Ultra and RTX graphics.',
    description: 'The Dell XPS 14 features a CNC-machined aluminium chassis, an edge-to-edge glass touchpad and a stunning 3.2K OLED option. Intel Core Ultra processors with NVIDIA GeForce RTX graphics power creative workloads.',
    colors: [['Platinum', '#D9D9D9'], ['Graphite', '#3A3A3C']],
    storage: [['512GB / 16GB', 0], ['1TB / 32GB', 400]],
    specs: { Display: '14.5" 3.2K OLED touch, 120Hz', Processor: 'Intel Core Ultra 7 155H', Graphics: 'NVIDIA GeForce RTX 4050 6GB', Memory: '16GB LPDDR5x', Weight: '1.68 kg' } },
  { name: 'ThinkPad X1 Carbon Gen 13', brand: 'Lenovo', category: 'laptops', price: 1749, stock: 12, daysAgo: 25,
    shortDesc: 'Under 1 kg business ultrabook with legendary keyboard.',
    description: 'The ThinkPad X1 Carbon Gen 13 Aura Edition weighs under 1kg yet passes MIL-STD-810H durability tests. Intel Core Ultra (Series 2) processors deliver all-day battery and on-device AI acceleration.',
    colors: [['Black Paint', '#1C1C1C']],
    storage: [['512GB / 32GB', 0], ['1TB / 32GB', 150]],
    specs: { Display: '14" 2.8K OLED, 120Hz', Processor: 'Intel Core Ultra 7 258V', Memory: '32GB LPDDR5x', Weight: '0.99 kg', Security: 'Fingerprint reader, IR camera, dTPM 2.0' } },
  { name: 'ROG Zephyrus G16', brand: 'ASUS', category: 'laptops', price: 2199, compareAt: 2499, stock: 9, featured: true, daysAgo: 60,
    shortDesc: 'Slim gaming powerhouse with RTX 4080 and OLED display.',
    description: 'The ROG Zephyrus G16 packs an Intel Core Ultra 9 and NVIDIA GeForce RTX 4080 into a 1.85kg aluminium chassis. Its 240Hz ROG Nebula OLED display delivers instant response and perfect blacks.',
    colors: [['Eclipse Gray', '#3D4046'], ['Platinum White', '#E8E8E8']],
    specs: { Display: '16" 2.5K OLED, 240Hz, G-Sync', Processor: 'Intel Core Ultra 9 185H', Graphics: 'NVIDIA GeForce RTX 4080 12GB', Memory: '32GB LPDDR5x', Storage: '1TB PCIe 4.0 SSD' } },

  // ---- Tablets ----
  { name: 'iPad Pro 11" M4', brand: 'Apple', category: 'tablets', price: 999, stock: 22, featured: true, daysAgo: 100,
    shortDesc: 'Thinnest Apple product ever with Ultra Retina XDR.',
    description: 'iPad Pro with M4 features a breakthrough tandem OLED Ultra Retina XDR display, an impossibly thin design and support for Apple Pencil Pro and Magic Keyboard.',
    colors: [['Space Black', '#2E2E30'], ['Silver', '#E3E4E5']],
    storage: [['256GB', 0], ['512GB', 200], ['1TB', 600]],
    specs: { Display: '11" Ultra Retina XDR tandem OLED, 120Hz', Chip: 'Apple M4', Camera: '12MP wide + LiDAR', Connectivity: 'Wi-Fi 6E, Thunderbolt / USB 4', Weight: '444 g' } },
  { name: 'iPad Air 13" M3', brand: 'Apple', category: 'tablets', price: 799, stock: 26, daysAgo: 35,
    shortDesc: 'Big-screen iPad with M3 performance.',
    description: 'iPad Air 13-inch with the M3 chip gives you a large Liquid Retina display, Apple Pencil Pro support and all-day battery life in a light, colourful design.',
    colors: [['Blue', '#A8BBD0'], ['Purple', '#C9BCD9'], ['Starlight', '#F0E4D3'], ['Space Gray', '#5B5E63']],
    storage: [['128GB', 0], ['256GB', 100], ['512GB', 300]],
    specs: { Display: '13" Liquid Retina', Chip: 'Apple M3', Camera: '12MP landscape front camera', Battery: 'Up to 10 hours', Weight: '616 g' } },
  { name: 'Galaxy Tab S10 Ultra', brand: 'Samsung', category: 'tablets', price: 1099, compareAt: 1199, stock: 14, daysAgo: 110,
    shortDesc: '14.6" Dynamic AMOLED with S Pen included.',
    description: 'The Galaxy Tab S10 Ultra brings a huge anti-reflective 14.6-inch display, an included S Pen and Galaxy AI tools to a premium armour-aluminium body rated IP68.',
    colors: [['Moonstone Gray', '#7C7F86'], ['Platinum Silver', '#D5D6D8']],
    storage: [['256GB / 12GB', 0], ['512GB / 12GB', 120]],
    specs: { Display: '14.6" Dynamic AMOLED 2X, 120Hz', Processor: 'MediaTek Dimensity 9300+', 'In the box': 'S Pen', Battery: '11,200mAh', 'Water Resistance': 'IP68' } },
  { name: 'Surface Pro 11th Edition', brand: 'Microsoft', category: 'tablets', price: 1199, stock: 0, daysAgo: 200,
    shortDesc: '2-in-1 Copilot+ PC with Snapdragon X Elite.',
    description: 'Surface Pro 11th Edition is a versatile 2-in-1 with Snapdragon X processors, an optional OLED display and up to 14 hours of video playback. Pair it with the Flex Keyboard for a full laptop experience.',
    colors: [['Platinum', '#D9D9D9'], ['Black', '#1E1E1E'], ['Sapphire', '#2D4A7A']],
    storage: [['256GB / 16GB', 0], ['512GB / 16GB', 200]],
    specs: { Display: '13" PixelSense Flow, 120Hz', Processor: 'Snapdragon X Elite', Memory: '16GB LPDDR5x', Battery: 'Up to 14 hours video', Weight: '895 g' } },

  // ---- Smartwatches ----
  { name: 'Apple Watch Series 10', brand: 'Apple', category: 'smartwatches', price: 399, stock: 40, featured: true, daysAgo: 85,
    shortDesc: 'Thinnest Apple Watch with the biggest display.',
    description: 'Apple Watch Series 10 has the largest, brightest display yet in the thinnest design. Sleep apnea notifications, depth and water temperature sensors, and faster charging make it more capable than ever.',
    colors: [['Jet Black', '#121212'], ['Rose Gold', '#E6C7B8'], ['Silver', '#DADADA']],
    storage: [['42mm GPS', 0], ['46mm GPS', 30], ['46mm GPS + Cellular', 130]],
    specs: { Display: 'Wide-angle LTPO3 OLED Always-On', Chip: 'S10 SiP', Health: 'ECG, Blood Oxygen, Sleep apnea notifications', Battery: 'Up to 18 hours', 'Water Resistance': '50m' } },
  { name: 'Apple Watch Ultra 2', brand: 'Apple', category: 'smartwatches', price: 799, stock: 16, daysAgo: 180,
    shortDesc: 'Rugged titanium for endurance athletes and explorers.',
    description: 'Apple Watch Ultra 2 features a 49mm titanium case, the brightest Apple display ever at 3000 nits, precision dual-frequency GPS and up to 36 hours of battery life.',
    colors: [['Natural Titanium', '#C2BCB2'], ['Black Titanium', '#3C3C3D']],
    specs: { Case: '49mm titanium', Display: '3000-nit Always-On Retina', GPS: 'Precision dual-frequency', Battery: 'Up to 36 hours (72 in low power)', 'Water Resistance': '100m, EN13319 dive rated' } },
  { name: 'Galaxy Watch Ultra', brand: 'Samsung', category: 'smartwatches', price: 549, compareAt: 649, stock: 21, daysAgo: 140,
    shortDesc: 'Titanium build with up to 100 hours of battery.',
    description: 'Galaxy Watch Ultra is built for extremes with a titanium Grade 4 frame, 10ATM water resistance and up to 100 hours of battery in power-saving mode. Advanced health metrics are powered by Galaxy AI.',
    colors: [['Titanium Gray', '#8E8D8A'], ['Titanium White', '#EDEDED'], ['Titanium Silver', '#C5C6C8']],
    specs: { Display: '1.5" Super AMOLED, 3000 nits', Case: '47mm Titanium Grade 4', Battery: 'Up to 100 hours (power saving)', 'Water Resistance': '10ATM + IP68' } },
  { name: 'Garmin fēnix 8 AMOLED', brand: 'Garmin', category: 'smartwatches', price: 999, stock: 7, daysAgo: 20,
    shortDesc: 'Multisport GPS watch with built-in flashlight and speaker.',
    description: 'fēnix 8 is the ultimate adventure watch with an AMOLED display, built-in LED flashlight, speaker and microphone for voice commands, topo maps and up to 16 days of battery life.',
    colors: [['Slate Gray', '#4A4D52'], ['Bare Titanium', '#BFBAB2']],
    storage: [['47mm', 0], ['51mm', 100]],
    specs: { Display: '1.4" AMOLED, sapphire lens', Battery: 'Up to 16 days smartwatch mode', Navigation: 'Multi-band GPS, topo maps', 'Water Resistance': '10ATM, dive rated to 40m' } },

  // ---- Headphones ----
  { name: 'Sony WH-1000XM5', brand: 'Sony', category: 'headphones', price: 329, compareAt: 399, stock: 38, featured: true, daysAgo: 160,
    shortDesc: 'Industry-leading noise cancellation with 30-hour battery.',
    description: 'The WH-1000XM5 delivers industry-leading noise cancellation with two processors controlling eight microphones, exceptional call quality and up to 30 hours of battery with quick charging.',
    colors: [['Black', '#1A1A1A'], ['Silver', '#D4D2CE'], ['Midnight Blue', '#1F2A44']],
    specs: { Type: 'Over-ear, wireless', 'Noise Cancelling': 'Yes, Auto NC Optimizer', Battery: 'Up to 30 hours (ANC on)', Codecs: 'SBC, AAC, LDAC', Weight: '250 g' } },
  { name: 'AirPods Pro 2', brand: 'Apple', category: 'headphones', price: 199, compareAt: 249, stock: 60, featured: true, daysAgo: 210,
    shortDesc: 'Active Noise Cancellation and a clinical-grade Hearing Aid feature.',
    description: 'AirPods Pro 2 feature up to 2x more Active Noise Cancellation, Adaptive Audio, Personalised Spatial Audio and a USB-C MagSafe charging case with a built-in speaker for Find My.',
    colors: [['White', '#F5F5F5']],
    specs: { Type: 'In-ear, true wireless', Chip: 'Apple H2', Battery: 'Up to 6 hours (30 with case)', 'Water Resistance': 'IP54 (earbuds & case)', Charging: 'USB-C, MagSafe, Qi' } },
  { name: 'Bose QuietComfort Ultra Headphones', brand: 'Bose', category: 'headphones', price: 379, compareAt: 429, stock: 19, daysAgo: 75,
    shortDesc: 'World-class quiet with immersive spatial audio.',
    description: 'QuietComfort Ultra Headphones combine Bose\'s best noise cancellation with Immersive Audio that puts sound all around you. Plush cushions and a refined design keep them comfortable all day.',
    colors: [['Black', '#1A1A1A'], ['White Smoke', '#E8E6E1'], ['Sandstone', '#C9B79C']],
    specs: { Type: 'Over-ear, wireless', 'Noise Cancelling': 'CustomTune ANC', Battery: 'Up to 24 hours', Codecs: 'SBC, AAC, aptX Adaptive' } },
  { name: 'Galaxy Buds3 Pro', brand: 'Samsung', category: 'headphones', price: 199, compareAt: 249, stock: 33, daysAgo: 130,
    shortDesc: 'Blade design, adaptive ANC and Hi-Fi 24-bit audio.',
    description: 'Galaxy Buds3 Pro deliver 24-bit Hi-Fi sound through a two-way speaker, intelligent adaptive ANC and Galaxy AI interpreter features in a sleek blade design.',
    colors: [['Silver', '#C5C6C8'], ['White', '#F5F5F5']],
    specs: { Type: 'In-ear, true wireless', Drivers: '2-way (10.5mm + 6.1mm planar)', Battery: 'Up to 6 hours (26 with case)', 'Water Resistance': 'IP57' } },

  // ---- Gaming ----
  { name: 'PlayStation 5 Pro', brand: 'Sony', category: 'gaming-consoles', price: 699, stock: 11, featured: true, daysAgo: 45,
    shortDesc: 'Sharper graphics, faster frame rates and PSSR upscaling.',
    description: 'PS5 Pro features an upgraded GPU, advanced ray tracing and PlayStation Spectral Super Resolution for crisper visuals at higher frame rates. Includes a 2TB SSD and DualSense wireless controller.',
    colors: [['White', '#F4F4F4']],
    specs: { Storage: '2TB SSD', Resolution: 'Up to 8K, 4K at 120Hz', 'Ray Tracing': 'Advanced', 'In the box': 'DualSense controller', Connectivity: 'Wi-Fi 7' } },
  { name: 'Xbox Series X', brand: 'Microsoft', category: 'gaming-consoles', price: 499, compareAt: 549, stock: 17, daysAgo: 240,
    shortDesc: 'The fastest, most powerful Xbox ever.',
    description: 'Xbox Series X delivers 12 teraflops of processing power, true 4K gaming at up to 120 FPS and Quick Resume across multiple games. Play thousands of titles with Game Pass.',
    colors: [['Carbon Black', '#1A1A1A']],
    storage: [['1TB', 0], ['2TB Galaxy Black', 100]],
    specs: { Processor: 'Custom AMD Zen 2, 8 cores', GPU: '12 TFLOPS RDNA 2', Storage: '1TB NVMe SSD', Resolution: 'True 4K, up to 120 FPS' } },
  { name: 'Nintendo Switch 2', brand: 'Nintendo', category: 'gaming-consoles', price: 449, stock: 3, featured: true, daysAgo: 8,
    shortDesc: 'Bigger screen, magnetic Joy-Con 2 and 4K TV play.',
    description: 'Nintendo Switch 2 features a larger 7.9-inch 1080p display with HDR, new magnetic Joy-Con 2 controllers with mouse functionality, and 4K output when docked. Includes 256GB of storage.',
    colors: [['Black', '#1A1A1A']],
    specs: { Display: '7.9" LCD 1080p, HDR, 120Hz', Storage: '256GB', 'TV Output': 'Up to 4K 60fps', Controllers: 'Joy-Con 2 (magnetic)' } },
  { name: 'Steam Deck OLED', brand: 'Valve', category: 'gaming-consoles', price: 549, stock: 13, daysAgo: 170,
    shortDesc: 'Your Steam library, anywhere, on an HDR OLED screen.',
    description: 'Steam Deck OLED has a 7.4-inch HDR OLED display, a 50Wh battery for 30-50% more playtime, faster Wi-Fi 6E and up to 1TB of storage.',
    colors: [['Black', '#1A1A1A']],
    storage: [['512GB', 0], ['1TB', 100]],
    specs: { Display: '7.4" HDR OLED, 90Hz', Processor: 'AMD APU (Zen 2 + RDNA 2)', Battery: '50Wh', Connectivity: 'Wi-Fi 6E, Bluetooth 5.3' } },

  // ---- TVs & Monitors ----
  { name: 'LG OLED evo C4 65"', brand: 'LG', category: 'tvs-monitors', price: 1699, compareAt: 2199, stock: 8, featured: true, daysAgo: 95,
    shortDesc: 'Self-lit OLED with α9 AI Processor Gen7 and 144Hz.',
    description: 'LG OLED evo C4 delivers perfect black, infinite contrast and over a billion colours. The α9 AI Processor Gen7 upscales content, while 144Hz, G-Sync and FreeSync Premium make it a gamer\'s dream.',
    storage: [['55"', -400], ['65"', 0], ['77"', 1000]],
    specs: { Panel: '4K OLED evo', Processor: 'α9 AI Processor Gen7', 'Refresh Rate': '144Hz, VRR, G-Sync', HDR: 'Dolby Vision, HDR10, HLG', 'Smart TV': 'webOS 24' } },
  { name: 'Samsung Odyssey OLED G9 49"', brand: 'Samsung', category: 'tvs-monitors', price: 1299, compareAt: 1599, stock: 6, daysAgo: 190,
    shortDesc: 'Dual QHD 240Hz curved OLED gaming monitor.',
    description: 'The Odyssey OLED G9 wraps you in a 49-inch 1800R curved Dual QHD display with a 0.03ms response time and 240Hz refresh rate. Glare-free OLED with DisplayHDR True Black 400.',
    specs: { Size: '49" 32:9, 1800R curve', Resolution: '5120 × 1440 (Dual QHD)', 'Refresh Rate': '240Hz', 'Response Time': '0.03ms (GtG)', HDR: 'VESA DisplayHDR True Black 400' } },
  { name: 'Sony BRAVIA 8 55"', brand: 'Sony', category: 'tvs-monitors', price: 1399, stock: 10, daysAgo: 115,
    shortDesc: 'OLED with Cognitive Processor XR and Acoustic Surface Audio+.',
    description: 'BRAVIA 8 combines a 4K OLED panel with Sony\'s XR processing for lifelike picture and sound that comes straight from the screen. Google TV built in, perfect for PS5 with Auto HDR Tone Mapping.',
    storage: [['55"', 0], ['65"', 600]],
    specs: { Panel: '4K OLED', Processor: 'XR Processor', Audio: 'Acoustic Surface Audio+', 'Smart TV': 'Google TV', Gaming: '4K 120Hz, VRR, ALLM' } },
  { name: 'Dell UltraSharp 27 4K USB-C Hub Monitor', brand: 'Dell', category: 'tvs-monitors', price: 579, compareAt: 699, stock: 25, daysAgo: 260,
    shortDesc: '4K IPS Black with 98% DCI-P3 and 90W USB-C.',
    description: 'The UltraSharp U2723QE features IPS Black technology for 2000:1 contrast, 98% DCI-P3 colour coverage and a built-in USB-C hub with 90W power delivery, RJ45 and KVM.',
    specs: { Size: '27"', Resolution: '3840 × 2160 (4K)', Panel: 'IPS Black, 2000:1', Color: '98% DCI-P3, 100% sRGB', Connectivity: 'USB-C 90W, HDMI, DP, RJ45' } },

  // ---- Accessories ----
  { name: 'Logitech MX Master 3S', brand: 'Logitech', category: 'accessories', price: 99, stock: 75, featured: true, daysAgo: 300,
    shortDesc: 'Quiet clicks, 8K DPI tracking on any surface.',
    description: 'MX Master 3S is an iconic performance mouse with Quiet Clicks, an 8000 DPI optical sensor that tracks on glass, MagSpeed electromagnetic scrolling and multi-device Flow control.',
    colors: [['Graphite', '#3A3A3C'], ['Pale Gray', '#D6D6D6']],
    specs: { Sensor: '8000 DPI Darkfield', Battery: 'Up to 70 days, USB-C', Connectivity: 'Bluetooth, Logi Bolt', Buttons: '7' } },
  { name: 'Logitech MX Keys S', brand: 'Logitech', category: 'accessories', price: 109, compareAt: 119, stock: 48, daysAgo: 280,
    shortDesc: 'Low-profile wireless keyboard with smart backlighting.',
    description: 'MX Keys S offers spherically-dished keys for fluid, quiet typing, smart backlighting that adjusts to your environment and Smart Actions that automate repetitive tasks.',
    colors: [['Graphite', '#3A3A3C'], ['Pale Gray', '#D6D6D6']],
    specs: { Layout: 'Full-size', Backlight: 'Smart illumination', Battery: 'Up to 10 days (backlit), 5 months off', Connectivity: 'Bluetooth, Logi Bolt' } },
  { name: 'Keychron Q1 Max', brand: 'Keychron', category: 'accessories', price: 219, stock: 2, daysAgo: 65,
    shortDesc: 'Full-aluminium QMK/VIA wireless mechanical keyboard.',
    description: 'Keychron Q1 Max is a 75% layout custom mechanical keyboard with a CNC aluminium body, double-gasket design, hot-swappable switches and 2.4GHz/Bluetooth/wired connectivity.',
    colors: [['Carbon Black', '#2A2A2A'], ['Shell White', '#EDEDED']],
    storage: [['Gateron Jupiter Red', 0], ['Gateron Jupiter Brown', 0], ['Gateron Jupiter Banana', 0]],
    specs: { Layout: '75%', Body: 'Full CNC aluminium', Switches: 'Hot-swappable', Connectivity: '2.4GHz, Bluetooth 5.1, USB-C', Firmware: 'QMK / VIA' } },
  { name: 'Samsung T9 Portable SSD 2TB', brand: 'Samsung', category: 'accessories', price: 179, compareAt: 229, stock: 55, daysAgo: 220,
    shortDesc: 'Up to 2,000MB/s rugged portable storage.',
    description: 'The T9 Portable SSD delivers USB 3.2 Gen 2x2 speeds up to 2,000MB/s, a rugged rubber exterior that survives 3m drops, and Dynamic Thermal Guard for consistent performance.',
    storage: [['1TB', -60], ['2TB', 0], ['4TB', 170]],
    specs: { Interface: 'USB 3.2 Gen 2x2 (20Gbps)', Speed: 'Up to 2,000MB/s', Durability: 'Drop resistant up to 3m', Warranty: '5 years' } },

  // ---- Smart home ----
  { name: 'Echo Show 8 (3rd Gen)', brand: 'Amazon', category: 'smart-home', price: 149, compareAt: 169, stock: 44, daysAgo: 145,
    shortDesc: 'HD smart display with spatial audio and smart home hub.',
    description: 'Echo Show 8 features an 8-inch HD touchscreen, spatial audio, a built-in Zigbee smart home hub and a 13MP camera for video calls. Ask Alexa to show recipes, control lights and more.',
    colors: [['Charcoal', '#3A3A3C'], ['Glacier White', '#F0F0F0']],
    specs: { Display: '8" HD touchscreen', Camera: '13MP with privacy shutter', 'Smart Home Hub': 'Zigbee, Matter, Thread', Audio: 'Spatial audio, 2× 2" speakers' } },
  { name: 'Nest Learning Thermostat (4th Gen)', brand: 'Google', category: 'smart-home', price: 279, stock: 20, featured: true, daysAgo: 50,
    shortDesc: 'Smart thermostat that learns your schedule and saves energy.',
    description: 'The Nest Learning Thermostat uses AI to learn your routine and adjust temperature automatically. A bigger, borderless display, Matter support and the included Temperature Sensor keep every room comfortable.',
    colors: [['Polished Silver', '#C9C9C9'], ['Polished Obsidian', '#2B2B2E'], ['Polished Gold', '#D6B98C']],
    specs: { Display: 'Borderless, curved glass', Connectivity: 'Wi-Fi, Thread, Matter', 'In the box': 'Nest Temperature Sensor (2nd gen)', Compatibility: 'Works with 95% of HVAC systems' } },
  { name: 'Philips Hue White & Color Starter Kit', brand: 'Philips Hue', category: 'smart-home', price: 199, compareAt: 229, stock: 31, daysAgo: 230,
    shortDesc: '3 color smart bulbs plus the Hue Bridge.',
    description: 'Set the mood with 16 million colours and shades of white light. The starter kit includes three A19 bulbs and the Hue Bridge for whole-home control, automations and voice assistant support.',
    specs: { 'In the box': '3× A19 colour bulbs, Hue Bridge', Brightness: '1100 lumens per bulb', Connectivity: 'Zigbee, Bluetooth, Matter via Bridge', Lifetime: '25,000 hours' } },
  { name: 'Echo Studio', brand: 'Amazon', category: 'smart-home', price: 199, stock: 0, daysAgo: 330,
    shortDesc: 'High-fidelity smart speaker with spatial audio and Alexa.',
    description: 'Echo Studio delivers room-filling, high-fidelity sound with five speakers, Dolby Atmos spatial audio and automatic room acoustics tuning. Alexa is built in to control your smart home, play music and answer questions hands-free.',
    colors: [['Charcoal', '#3A3A3C'], ['Glacier White', '#F0F0F0']],
    specs: { Audio: '3" woofer, 0.8" tweeter', Connectivity: 'Wi-Fi, Bluetooth', Assistant: 'Alexa', 'Smart Home': 'Matter controller' } },
];

const reviewTemplates: [number, string, string][] = [
  [5, 'Absolutely love it', 'Exceeded my expectations in every way. Build quality is superb and performance is fantastic. Delivery was quick too.'],
  [5, 'Best purchase this year', 'I did a lot of research before buying and I am so glad I chose this one. Feels premium and works flawlessly.'],
  [4, 'Great, with minor nitpicks', 'Really impressed overall. Battery life could be slightly better, but for the price it is an excellent device.'],
  [5, 'Worth every penny', 'Setup took five minutes and it has been perfect since. TECHZONE packaging was excellent and it arrived a day early.'],
  [4, 'Very solid', 'Does everything I need it to. A couple of software quirks but nothing that a quick update did not fix.'],
  [3, 'Good but not perfect', 'Decent product. It works as advertised, though I expected a little more for this price point.'],
  [5, 'Premium feel', 'The materials and finish are top notch. Customer support helped me with a question within the hour.'],
  [4, 'Recommended', 'Happy with this purchase. Fast shipping, well packed, and the product performs great day to day.'],
];

const customers = [
  ['Emma', 'Johnson'], ['Liam', 'Smith'], ['Olivia', 'Brown'], ['Noah', 'Davis'], ['Ava', 'Martinez'],
  ['Lucas', 'Garcia'], ['Mia', 'Wilson'], ['Ethan', 'Anderson'], ['Sophia', 'Thomas'], ['Mason', 'Lee'],
];

const cities = [
  ['New York', 'NY', '10001'], ['Los Angeles', 'CA', '90012'], ['Chicago', 'IL', '60601'], ['Austin', 'TX', '73301'],
  ['Seattle', 'WA', '98101'], ['Miami', 'FL', '33101'], ['Denver', 'CO', '80202'], ['Boston', 'MA', '02108'],
];

async function main() {
  console.log('🌱 Seeding TECHZONE database…');

  // Clean (order matters for FK constraints)
  await prisma.stockMovement.deleteMany();
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.address.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@techzone.com').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  await prisma.user.create({
    data: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, rounds),
      firstName: 'Store',
      lastName: 'Admin',
      role: 'ADMIN',
    },
  });

  const customerHash = await bcrypt.hash('Customer@123', rounds);
  const users = [];
  for (const [i, [firstName, lastName]] of customers.entries()) {
    const [city, state, postalCode] = cities[i % cities.length];
    const created = new Date(Date.now() - between(200, 400) * 86400000);
    const user = await prisma.user.create({
      data: {
        email: `${firstName}.${lastName}@example.com`.toLowerCase(),
        passwordHash: customerHash,
        firstName,
        lastName,
        phone: `+1 555 01${String(i).padStart(2, '0')}`,
        createdAt: created,
        addresses: {
          create: {
            label: 'Home',
            fullName: `${firstName} ${lastName}`,
            phone: `+1 555 01${String(i).padStart(2, '0')}`,
            line1: `${between(10, 999)} ${pick(['Maple', 'Oak', 'Cedar', 'Pine', 'Elm'])} Street`,
            city,
            state,
            postalCode,
            country: 'United States',
            isDefault: true,
          },
        },
      },
      include: { addresses: true },
    });
    users.push(user);
  }

  const catMap = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const cat = await prisma.category.create({ data: { ...c, sortOrder: i } });
    catMap.set(c.slug, cat.id);
  }
  const brandMap = new Map<string, string>();
  for (const name of brands) {
    const b = await prisma.brand.create({ data: { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') } });
    brandMap.set(name, b.id);
  }

  const created = [];
  for (const [i, p] of products.entries()) {
    const pool = imagePools[p.category];
    const picked = productImages[p.name];
    const images = picked?.length ? picked.map(img) : [0, 1, 2].map((k) => img(pool[(i + k) % pool.length]));
    const slug = p.name.toLowerCase().replace(/["]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const sku = `TZ-${p.category.slice(0, 3).toUpperCase()}-${String(1000 + i)}`;
    const product = await prisma.product.create({
      data: {
        name: p.name,
        slug,
        sku,
        description: p.description,
        shortDesc: p.shortDesc,
        price: p.price,
        compareAtPrice: p.compareAt ?? null,
        stock: p.stock,
        lowStockAlert: 5,
        images,
        colors: (p.colors ?? []).map(([name, hex]) => ({ name, hex })),
        storageOptions: (p.storage ?? []).map(([label, priceDelta]) => ({ label, priceDelta: Math.max(0, priceDelta) })),
        specs: p.specs,
        isFeatured: !!p.featured,
        categoryId: catMap.get(p.category)!,
        brandId: brandMap.get(p.brand)!,
        createdAt: new Date(Date.now() - p.daysAgo * 86400000),
      },
    });
    await prisma.stockMovement.create({ data: { productId: product.id, change: p.stock + 20, reason: 'Initial stock' } });
    created.push(product);
  }

  // Orders spread across the last 12 months, growing toward the present.
  const soldMap = new Map<string, number>();
  let orderCount = 0;
  for (let n = 0; n < 140; n++) {
    const daysAgo = Math.floor(Math.pow(rand(), 1.6) * 360);
    const createdAt = new Date(Date.now() - daysAgo * 86400000 - between(0, 86000) * 1000);
    const user = pick(users);
    const addr = user.addresses[0];
    const lineCount = between(1, 3);
    const chosen = new Set<number>();
    while (chosen.size < lineCount) chosen.add(between(0, created.length - 1));

    const items = [...chosen].map((idx) => {
      const p = created[idx];
      const qty = rand() > 0.85 ? 2 : 1;
      soldMap.set(p.id, (soldMap.get(p.id) ?? 0) + qty);
      const colors = p.colors as { name: string }[];
      const storages = p.storageOptions as { label: string; priceDelta: number }[];
      const storage = storages.length ? pick(storages) : null;
      return {
        productId: p.id,
        productName: p.name,
        image: p.images[0],
        unitPrice: Number(p.price) + (storage?.priceDelta ?? 0),
        quantity: qty,
        color: colors.length ? pick(colors).name : '',
        storage: storage?.label ?? '',
      };
    });
    const subtotal = Math.round(items.reduce((s2, it) => s2 + it.unitPrice * it.quantity, 0) * 100) / 100;
    const shippingCost = subtotal >= 99 ? 0 : 9.99;
    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const total = Math.round((subtotal + shippingCost + tax) * 100) / 100;

    const status =
      daysAgo > 14
        ? rand() > 0.07 ? 'DELIVERED' : 'CANCELLED'
        : daysAgo > 6
          ? pick(['SHIPPED', 'DELIVERED', 'DELIVERED'])
          : pick(['PENDING', 'PROCESSING', 'PROCESSING', 'SHIPPED']);
    const paymentMethod = pick(['CARD', 'CARD', 'PAYPAL', 'CASH_ON_DELIVERY', 'BANK_TRANSFER'] as const);
    const paymentStatus =
      status === 'CANCELLED' ? 'REFUNDED' : status === 'DELIVERED' || paymentMethod !== 'CASH_ON_DELIVERY' ? 'PAID' : 'PENDING';

    const ymd = createdAt.toISOString().slice(2, 10).replace(/-/g, '');
    await prisma.order.create({
      data: {
        orderNumber: `TZ-${ymd}-${10000 + n}`,
        userId: user.id,
        status,
        paymentMethod,
        paymentStatus,
        subtotal,
        shippingCost,
        tax,
        total,
        customerName: `${user.firstName} ${user.lastName}`,
        customerEmail: user.email,
        customerPhone: user.phone ?? '+1 555 0100',
        shippingAddress: {
          fullName: addr.fullName, phone: addr.phone, line1: addr.line1, line2: addr.line2,
          city: addr.city, state: addr.state, postalCode: addr.postalCode, country: addr.country,
        } as Prisma.InputJsonValue,
        createdAt,
        updatedAt: createdAt,
        items: { create: items },
      },
    });
    orderCount++;
  }
  for (const [productId, sold] of soldMap) {
    await prisma.product.update({ where: { id: productId }, data: { soldCount: sold } });
  }

  // Reviews
  let reviewCount = 0;
  for (const p of created) {
    const reviewers = [...users].sort(() => rand() - 0.5).slice(0, between(1, 5));
    for (const u of reviewers) {
      const [rating, title, comment] = pick(reviewTemplates);
      const purchased = await prisma.orderItem.findFirst({ where: { productId: p.id, order: { userId: u.id } } });
      await prisma.review.create({
        data: {
          userId: u.id, productId: p.id, rating, title, comment, verified: !!purchased,
          createdAt: new Date(Date.now() - between(1, 200) * 86400000),
        },
      });
      reviewCount++;
    }
    const agg = await prisma.review.aggregate({ where: { productId: p.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({
      where: { id: p.id },
      data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count },
    });
  }

  console.log(`✅ Seeded ${categories.length} categories, ${brands.length} brands, ${created.length} products,`);
  console.log(`   ${users.length} customers, ${orderCount} orders, ${reviewCount} reviews.`);
  console.log(`\n   Admin login:    ${adminEmail} / ${adminPassword}`);
  console.log(`   Customer login: emma.johnson@example.com / Customer@123\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
