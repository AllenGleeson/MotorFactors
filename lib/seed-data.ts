import type { Part } from "./parts";
import type { DemoUser } from "./users";

// The demo's starting data. GitHub Pages has no server or database, so the app
// starts from this and keeps changes in the browser (see lib/demo-db.ts).
// The passwords are visible to anyone who looks at the site's code: fine for a
// demo with made-up accounts, never for real ones.

// Parts: based on the sample in the brief, plus extra rows. Two sample rows are
// left out on purpose because they're bad data the upload skips:
//   EXH-7710 has no list price; BRK-1042 appears twice at different prices
//   (we keep the first, 48.50, here).
// The sample's rows are dated as a recent upload; the extra rows as an earlier one.
// Two parts start unpublished so the publish/unpublish actions have something to show.
export const SEED_PARTS: Part[] = [
  { partNumber: "BRK-1042", description: "Front brake pads Ford Focus 2015-2018", listPriceCents: 4850, stock: 22, uploadedAt: "2026-12-15", published: true },
  { partNumber: "BRK-1043", description: "Rear brake pads Ford Focus 2015-2018", listPriceCents: 3990, stock: 14, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BRK-2210", description: "Front brake discs (pair) VW Golf Mk7", listPriceCents: 8900, stock: 8, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0310", description: "Oil filter VW 1.6 TDI", listPriceCents: 995, stock: 140, uploadedAt: "2026-12-15", published: true },
  { partNumber: "FLT-0420", description: "Air filter Toyota Yaris 2011-2020", listPriceCents: 1240, stock: 35, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0515", description: "Cabin pollen filter Skoda Octavia 2013-2020", listPriceCents: 1175, stock: 0, uploadedAt: "2026-12-01", published: true },
  { partNumber: "FLT-0611", description: "Fuel filter Ford Transit 2.2 TDCi", listPriceCents: 2460, stock: 18, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BAT-0075", description: "075 car battery 12V 60Ah", listPriceCents: 11200, stock: 6, uploadedAt: "2026-12-15", published: true },
  { partNumber: "BAT-0096", description: "096 car battery 12V 70Ah", listPriceCents: 12800, stock: 4, uploadedAt: "2026-12-01", published: true },
  { partNumber: "WPR-2400", description: "Wiper blade 24 inch", listPriceCents: 1420, stock: 0, uploadedAt: "2026-12-15", published: true },
  { partNumber: "WPR-1800", description: "Wiper blade 18 inch", listPriceCents: 1190, stock: 26, uploadedAt: "2026-12-01", published: true },
  { partNumber: "CLT-5531", description: "Clutch kit Toyota Corolla 2009-2013", listPriceCents: 26500, stock: 3, uploadedAt: "2026-12-15", published: true },
  { partNumber: "CLT-5620", description: "Clutch kit VW Golf 1.6 TDI 2009-2012", listPriceCents: 28900, stock: 0, uploadedAt: "2026-12-01", published: false },
  { partNumber: "EXH-7700", description: "Exhaust clamp 45mm", listPriceCents: 580, stock: 30, uploadedAt: "2026-12-01", published: true },
  { partNumber: "SPK-1100", description: "Spark plug NGK iridium", listPriceCents: 940, stock: 200, uploadedAt: "2026-12-01", published: true },
  { partNumber: "BLB-0055", description: "H7 headlight bulb 55W", listPriceCents: 650, stock: 75, uploadedAt: "2026-12-01", published: true },
  { partNumber: "OIL-5W30", description: "Engine oil 5W-30 fully synthetic 5L", listPriceCents: 4200, stock: 48, uploadedAt: "2026-12-01", published: true },
  { partNumber: "TMB-3301", description: "Timing belt kit Ford 1.6 Duratec", listPriceCents: 14500, stock: 2, uploadedAt: "2026-12-01", published: true },
  { partNumber: "SHK-4410", description: "Front shock absorber Nissan Qashqai 2014-2021", listPriceCents: 7630, stock: 5, uploadedAt: "2026-12-01", published: true },
  { partNumber: "ALT-9020", description: "Alternator Renault Megane 1.5 dCi", listPriceCents: 31000, stock: 1, uploadedAt: "2026-12-01", published: false },
];

// Users: one staff account and three of each customer type, one per price level.
export const DEMO_PASSWORD = "demo1234";

const pw = DEMO_PASSWORD;

export const SEED_USERS: DemoUser[] = [
  { id: "u1", email: "staff@ballykeel.example", name: "Ballykeel Counter Staff", role: "staff", password: pw },

  // Garages
  { id: "u2", email: "murphys@garage.example", name: "Murphy's Garage", role: "customer", customerType: "garage", level: "bronze", password: pw },
  { id: "u3", email: "obrien@garage.example", name: "O'Brien Motors", role: "customer", customerType: "garage", level: "silver", password: pw },
  { id: "u4", email: "fitzgerald@garage.example", name: "Fitzgerald's Garage", role: "customer", customerType: "garage", level: "gold", password: pw },

  // Mechanics
  { id: "u5", email: "daly@mechanic.example", name: "Daly Auto Repairs", role: "customer", customerType: "mechanic", level: "bronze", password: pw },
  { id: "u6", email: "walsh@mechanic.example", name: "Walsh Mobile Mechanics", role: "customer", customerType: "mechanic", level: "silver", password: pw },
  { id: "u7", email: "ryan@mechanic.example", name: "Ryan's Car Care", role: "customer", customerType: "mechanic", level: "gold", password: pw },

  // Body shops
  { id: "u8", email: "lynch@bodyshop.example", name: "Lynch Panel & Paint", role: "customer", customerType: "body_shop", level: "bronze", password: pw },
  { id: "u9", email: "carroll@bodyshop.example", name: "Carroll Crash Repairs", role: "customer", customerType: "body_shop", level: "silver", password: pw },
  { id: "u10", email: "kelly@bodyshop.example", name: "Kelly Body Shop", role: "customer", customerType: "body_shop", level: "gold", password: pw },
];
