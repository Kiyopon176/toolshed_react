// Deterministic generator for the initial tools catalog (120 records).

export const CATEGORIES = ['drills', 'saws', 'sanders', 'garden', 'ladders', 'cleaning', 'painting', 'measuring', 'automotive', 'plumbing'];
export const DISTRICTS = ['Almaly', 'Bostandyk', 'Medeu', 'Auezov', 'Zhetysu', 'Nauryzbay'];
const CONDITIONS = ['new', 'excellent', 'good', 'fair'];

export const NEIGHBOURS = [
  { name: 'Aigerim K.', email: 'aigerim@toolshed.demo' },
  { name: 'Daniyar S.', email: 'daniyar@toolshed.demo' },
  { name: 'Madina T.', email: 'madina@toolshed.demo' },
  { name: 'Yerlan B.', email: 'yerlan@toolshed.demo' },
  { name: 'Zarina M.', email: 'zarina@toolshed.demo' },
  { name: 'Timur A.', email: 'timur@toolshed.demo' },
  { name: 'Saule N.', email: 'saule@toolshed.demo' },
  { name: 'Arman O.', email: 'arman@toolshed.demo' },
];

// [name, powerSource, basePricePerDay(USD), weightKg, features[]]
const TEMPLATES = {
  drills: [
    ['Cordless Drill Driver', 'battery', 6, 1.6, ['2 batteries included', '2-speed gearbox', 'LED work light']],
    ['Hammer Drill', 'corded', 8, 2.4, ['Concrete & brick mode', 'Side handle', 'Depth stop']],
    ['SDS Plus Rotary Hammer', 'corded', 14, 3.2, ['Chisel mode', '3 J impact energy', 'Carrying case']],
    ['Impact Driver', 'battery', 7, 1.3, ['180 Nm torque', 'Quick-change chuck', 'Belt clip']],
    ['Right Angle Drill', 'battery', 9, 1.8, ['Fits tight spaces', 'Variable speed', 'Keyless chuck']],
    ['Magnetic Drill Press', 'corded', 28, 12, ['Metal drilling up to 32 mm', 'Safety strap', 'Coolant bottle']],
  ],
  saws: [
    ['Circular Saw', 'corded', 9, 3.6, ['185 mm blade', 'Bevel 0–45°', 'Laser guide']],
    ['Jigsaw', 'battery', 7, 2.1, ['Pendulum action', 'Tool-free blade change', 'Dust blower']],
    ['Mitre Saw', 'corded', 18, 14, ['Sliding rails', '305 mm blade', 'Clamp included']],
    ['Reciprocating Saw', 'battery', 10, 3.0, ['Demolition blades set', 'Orbital mode', 'Anti-vibration']],
    ['Chainsaw', 'gas', 25, 5.5, ['40 cm bar', 'Chain brake', 'Spare chain']],
    ['Hand Saw Set', 'manual', 3, 1.2, ['3 saws', 'Hardpoint teeth', 'Wall mount']],
  ],
  sanders: [
    ['Random Orbital Sander', 'corded', 6, 1.5, ['125 mm pad', 'Dust bag', '20 sanding discs']],
    ['Belt Sander', 'corded', 9, 3.4, ['75 mm belt', 'Sanding frame', '5 spare belts']],
    ['Drywall Sander', 'corded', 16, 4.5, ['Telescopic arm', 'Vacuum port', 'LED ring']],
    ['Detail Sander', 'battery', 5, 1.1, ['Mouse-shaped pad', 'Finger attachment', '30 sheets']],
    ['Floor Sander', 'corded', 35, 45, ['Professional drum', 'Edge sander included', 'Dust extraction']],
    ['Angle Grinder', 'corded', 7, 2.2, ['125 mm discs', 'Safety guard', '10 cutting discs']],
  ],
  garden: [
    ['Petrol Lawn Mower', 'gas', 20, 28, ['46 cm cut', 'Self-propelled', 'Mulching kit']],
    ['Hedge Trimmer', 'battery', 9, 3.0, ['60 cm blade', 'Anti-jam', 'Blade cover']],
    ['Leaf Blower', 'battery', 7, 2.5, ['Turbo mode', 'Shoulder strap', 'Vacuum kit']],
    ['Pressure Washer', 'corded', 15, 11, ['150 bar', 'Patio cleaner', 'Soap tank']],
    ['Garden Tiller', 'gas', 26, 32, ['Tilling width 60 cm', 'Adjustable depth', 'Transport wheels']],
    ['Pruning Set', 'manual', 3, 2.0, ['Loppers', 'Secateurs', 'Pruning saw']],
  ],
  ladders: [
    ['Aluminium Step Ladder', 'manual', 4, 6, ['6 steps', 'Tool tray', '150 kg rating']],
    ['Telescopic Ladder', 'manual', 7, 11, ['3.8 m reach', 'Folds to 90 cm', 'Soft-close']],
    ['Multi-Purpose Ladder', 'manual', 8, 14, ['4×4 configuration', 'Scaffold mode', 'Stabiliser bar']],
    ['Extension Ladder', 'manual', 10, 18, ['7 m reach', 'Rope pull', 'Wall standoff']],
    ['Mini Scaffold Tower', 'manual', 22, 40, ['Platform 1.8 m', 'Lockable wheels', 'Guard rails']],
    ['Platform Step', 'manual', 3, 4, ['2 steps', 'Non-slip top', 'Fold flat']],
  ],
  cleaning: [
    ['Wet & Dry Vacuum', 'corded', 8, 7, ['30 L tank', 'Blower function', 'HEPA filter']],
    ['Carpet Cleaner', 'corded', 17, 12, ['Hot water extraction', 'Upholstery tool', 'Shampoo sample']],
    ['Steam Cleaner', 'corded', 9, 4, ['3.5 bar', '10 attachments', 'Grout brush']],
    ['Window Vacuum', 'battery', 5, 0.7, ['Streak-free blade', 'Spray bottle', 'Microfibre pad']],
    ['Floor Scrubber', 'corded', 30, 25, ['Twin brushes', 'Clean & dirty tanks', 'Squeegee']],
    ['Gutter Cleaning Kit', 'manual', 4, 3, ['Telescopic pole', 'Scoop', 'Gloves']],
  ],
  painting: [
    ['Paint Sprayer', 'corded', 14, 4.5, ['HVLP system', '3 nozzles', '1.2 L cup']],
    ['Airless Paint Sprayer', 'corded', 32, 16, ['Large walls & fences', '15 m hose', 'Extension pole']],
    ['Wallpaper Steamer', 'corded', 8, 3.5, ['Large steam plate', '4 L tank', 'Scraper']],
    ['Heat Gun', 'corded', 5, 0.8, ['2 temperature levels', '4 nozzles', 'Paint stripping']],
    ['Paint Mixer Drill', 'corded', 11, 4.0, ['Paddle mixer', 'Twin handles', '2-speed']],
    ['Roller & Tray Pro Kit', 'manual', 3, 2.0, ['Extension pole', '3 roller sizes', 'Drop cloth']],
  ],
  measuring: [
    ['Laser Level', 'battery', 9, 0.6, ['Cross-line laser', 'Self-levelling', 'Tripod']],
    ['Laser Distance Meter', 'battery', 5, 0.2, ['50 m range', 'Area & volume', 'Memory']],
    ['Stud & Wire Detector', 'battery', 4, 0.3, ['Metal, wood, live wire', 'Depth 80 mm', 'Audio alert']],
    ['Rotary Laser Level', 'battery', 24, 3, ['500 m range', 'Receiver', 'Grade staff']],
    ['Moisture Meter', 'battery', 4, 0.2, ['Wood & building materials', 'Backlit display', 'Pins cover']],
    ['Thermal Camera', 'battery', 22, 0.5, ['Find heat leaks', 'Wi-Fi export', '160×120 sensor']],
  ],
  automotive: [
    ['Car Jack & Stands', 'manual', 6, 18, ['2 t trolley jack', '2 axle stands', 'Wheel chocks']],
    ['Battery Jump Starter', 'battery', 6, 1.1, ['1000 A peak', 'USB power bank', 'Smart clamps']],
    ['Torque Wrench', 'manual', 4, 1.4, ['40–200 Nm', 'Click type', 'Socket set']],
    ['Car Polisher', 'corded', 10, 2.5, ['Dual action', '3 pads', 'Polish compound']],
    ['Tyre Inflator', 'battery', 4, 1.0, ['Auto stop', 'Digital gauge', 'Valve adapters']],
    ['OBD2 Diagnostic Scanner', 'battery', 7, 0.4, ['Reads & clears codes', 'Live data', 'Bluetooth']],
  ],
  plumbing: [
    ['Drain Snake Machine', 'corded', 16, 9, ['15 m cable', 'Auto feed', 'Gloves']],
    ['Pipe Wrench Set', 'manual', 3, 3.2, ['3 sizes', 'Cast iron', 'Case']],
    ['Plumbing Inspection Camera', 'battery', 13, 0.9, ['5 m probe', 'Waterproof', 'Records video']],
    ['Pipe Threading Kit', 'manual', 12, 7, ['6 dies', 'Ratchet handle', 'Oil']],
    ['PPR Pipe Welder', 'corded', 9, 2.8, ['20–63 mm sockets', 'Thermostat', 'Pipe cutter']],
    ['Submersible Water Pump', 'corded', 11, 5, ['Flooded basements', '10 m hose', 'Float switch']],
  ],
};

const BRANDS = {
  drills: ['Bosch', 'Makita', 'DeWalt', 'Metabo'],
  saws: ['Makita', 'Bosch', 'Stihl', 'Einhell'],
  sanders: ['Festool', 'Bosch', 'Makita', 'Black+Decker'],
  garden: ['Stihl', 'Husqvarna', 'Kärcher', 'Gardena'],
  ladders: ['Krause', 'Hailo', 'Zarges', 'Werner'],
  cleaning: ['Kärcher', 'Vax', 'Bissell', 'Nilfisk'],
  painting: ['Wagner', 'Graco', 'Bosch', 'Steinel'],
  measuring: ['Bosch', 'Leica', 'Stanley', 'Flir'],
  automotive: ['Bahco', 'Noco', 'Michelin', 'Autel'],
  plumbing: ['Ridgid', 'Rothenberger', 'Knipex', 'Grundfos'],
};

const CATEGORY_LABEL = {
  drills: 'drill drilling',
  saws: 'saw cutting',
  sanders: 'sander sanding grinder',
  garden: 'garden outdoor',
  ladders: 'ladder height',
  cleaning: 'cleaning cleaner',
  painting: 'painting paint',
  measuring: 'measuring laser',
  automotive: 'car automotive',
  plumbing: 'plumbing pipe water',
};

function mulberry32(seed) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function priceTierOf(price) {
  if (price < 8) return 'budget';
  if (price <= 18) return 'standard';
  return 'premium';
}

export function buildSearchTokens(...texts) {
  const tokens = new Set();
  texts
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9äöü]+/i)
    .filter((w) => w.length >= 2)
    .forEach((word) => {
      for (let i = 2; i <= word.length; i++) tokens.add(word.slice(0, i));
    });
  return [...tokens];
}

const DESCRIPTIONS = {
  new: 'Bought this season and used only a couple of times.',
  excellent: 'Well looked after, cleaned after every use.',
  good: 'Shows some signs of use but works perfectly.',
  fair: 'Cosmetic wear, fully functional — priced accordingly.',
};

export function generateTools() {
  const rand = mulberry32(2026);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const tools = [];
  const now = Date.UTC(2026, 10, 30);
  let n = 0;

  for (const category of CATEGORIES) {
    for (const [baseName, powerSource, basePrice, weightKg, features] of TEMPLATES[category]) {
      // Two listings per template from different neighbours/brands → 120 tools.
      for (let v = 0; v < 2; v++) {
        const brand = BRANDS[category][(v * 2 + Math.floor(rand() * 2)) % 4];
        const condition = pick(CONDITIONS);
        const conditionFactor = { new: 1.15, excellent: 1, good: 0.9, fair: 0.75 }[condition];
        const pricePerDay = Math.max(2, Math.round(basePrice * conditionFactor * (0.85 + rand() * 0.4)));
        const ownerIndex = Math.floor(rand() * NEIGHBOURS.length);
        const name = `${brand} ${baseName}`;
        const rating = Math.round((3.6 + rand() * 1.4) * 10) / 10;
        const district = pick(DISTRICTS);
        tools.push({
          name,
          nameLower: name.toLowerCase(),
          brand,
          model: `${brand.slice(0, 2).toUpperCase()}-${100 + Math.floor(rand() * 900)}`,
          category,
          description: `${baseName} available for rent from a neighbour in ${district}. ${DESCRIPTIONS[condition]} Pick up in the evening or on weekends; quick instructions included.`,
          features,
          pricePerDay,
          deposit: Math.max(10, Math.round(pricePerDay * 6 / 5) * 5),
          priceTier: priceTierOf(pricePerDay),
          condition,
          powerSource,
          district,
          deliveryAvailable: rand() > 0.55,
          minRentalDays: pricePerDay > 20 ? 2 : 1,
          weightKg,
          rating,
          reviewsCount: Math.floor(rand() * 60),
          ownerIndex,
          ownerName: NEIGHBOURS[ownerIndex].name,
          image: `/img/tools/${category}.svg`,
          createdAt: now - n * 1000 * 60 * 60 * 7 - Math.floor(rand() * 1000 * 60 * 60 * 6),
          searchTokens: buildSearchTokens(name, CATEGORY_LABEL[category]),
        });
        n++;
      }
    }
  }
  return tools;
}
