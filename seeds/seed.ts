import dotenv from 'dotenv';
dotenv.config();

import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import QRCode from 'qrcode';

const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:5173';

const conn = mysql.createPool({
  host:     process.env.DB_HOST     ?? 'localhost',
  port:     parseInt(process.env.DB_PORT ?? '3306', 10),
  user:     process.env.DB_USER     ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME     ?? 'restaurant_qr',
  multipleStatements: false,
});

function uuid() { return crypto.randomUUID(); }

async function makeQR(token: string): Promise<string> {
  return QRCode.toDataURL(`${CLIENT_URL}/menu?t=${token}`, {
    width: 512, margin: 2,
    color: { dark: '#1a3a2a', light: '#ffffff' },
  });
}

async function seed() {
  console.log('🌱 Seeding Fakahani Coffee Shop...\n');

  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  await conn.query('TRUNCATE TABLE order_items');
  await conn.query('TRUNCATE TABLE orders');
  await conn.query('TRUNCATE TABLE menu_items');
  await conn.query('TRUNCATE TABLE categories');
  await conn.query('TRUNCATE TABLE restaurant_tables');
  await conn.query('TRUNCATE TABLE users');
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('✓ Tables cleared');

  // ── Users ─────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('admin1234', 12);
  await conn.execute('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [uuid(), 'Admin', 'admin@fakahani.com', adminHash, 'admin']);

  const staffHash = await bcrypt.hash('staff1234', 12);
  await conn.execute('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [uuid(), 'Serveur 1', 'serveur@fakahani.com', staffHash, 'server']);
  await conn.execute('INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [uuid(), 'Barista', 'barista@fakahani.com', staffHash, 'kitchen']);

  console.log('✓ Admin     → admin@fakahani.com   / admin1234');
  console.log('✓ Serveur   → serveur@fakahani.com / staff1234');
  console.log('✓ Barista   → barista@fakahani.com / staff1234');

  // ── Categories ────────────────────────────────────────────────────────────
  const cats: Record<string, string> = {};
  const categories = [
    { key: 'cafe',         name: 'Café Classique',        desc: 'Espresso, Americano, Cappuccino…', order: 1 },
    { key: 'iced',         name: 'Iced & Hot Coffee',     desc: 'Cafés glacés et chauds aromatisés', order: 2 },
    { key: 'frapp',        name: 'Frappuccino',           desc: 'Frappuccinos onctueux', order: 3 },
    { key: 'shake',        name: 'Milk-shake',            desc: 'Milk-shakes faits maison', order: 4 },
    { key: 'smoothie',     name: 'Smoothie',              desc: 'Smoothies frais aux fruits', order: 5 },
    { key: 'cocktail',     name: 'Cocktail',              desc: 'Cocktails sans alcool', order: 6 },
    { key: 'jus',          name: 'Jus',                   desc: 'Jus de fruits frais pressés', order: 7 },
    { key: 'mojito',       name: 'Mojito',                desc: 'Mojitos rafraîchissants', order: 8 },
    { key: 'the',          name: 'Thé',                   desc: 'Thés chauds et infusions', order: 9 },
    { key: 'boisson',      name: 'Boisson',               desc: 'Sodas, eaux et suppléments', order: 10 },
  ];

  for (const cat of categories) {
    const id = uuid();
    cats[cat.key] = id;
    await conn.execute(
      'INSERT INTO categories (id, name, description, sort_order) VALUES (?, ?, ?, ?)',
      [id, cat.name, cat.desc, cat.order],
    );
  }
  console.log(`✓ ${categories.length} catégories`);

  // ── Menu items ────────────────────────────────────────────────────────────
  const items = [
    // Café classique
    { cat: 'cafe',     name: 'Espresso',               desc: '',                                                   price: 3,    featured: false },
    { cat: 'cafe',     name: 'Americano',              desc: '',                                                   price: 3,    featured: false },
    { cat: 'cafe',     name: 'Capucin',                desc: '',                                                   price: 3.5,  featured: false },
    { cat: 'cafe',     name: 'Café Latte',             desc: '',                                                   price: 3.8,  featured: false },
    { cat: 'cafe',     name: 'Cappuccino',             desc: '',                                                   price: 3.8,  featured: true  },
    { cat: 'cafe',     name: 'Nescafé',                desc: '',                                                   price: 3.8,  featured: false },
    { cat: 'cafe',     name: 'Café Turc',              desc: '',                                                   price: 4.5,  featured: false },

    // Iced / Hot coffee
    { cat: 'iced',     name: 'Vanille',                desc: 'Glacé ou chaud',                                    price: 6,    featured: false },
    { cat: 'iced',     name: 'Caramel',                desc: 'Glacé ou chaud',                                    price: 6,    featured: true  },
    { cat: 'iced',     name: 'Noisette',               desc: 'Glacé ou chaud',                                    price: 6,    featured: false },
    { cat: 'iced',     name: 'Iced Americano',         desc: 'Classique ou caramel',                              price: 5.5,  featured: false },

    // Frappuccino
    { cat: 'frapp',    name: 'Frappuccino Nutella',    desc: '',                                                   price: 9,    featured: true  },
    { cat: 'frapp',    name: 'Frappuccino Oreo',       desc: '',                                                   price: 9,    featured: false },
    { cat: 'frapp',    name: 'Frappuccino Caramel',    desc: '',                                                   price: 9,    featured: false },

    // Milk-shake
    { cat: 'shake',    name: 'Milk-shake Pistache',    desc: '',                                                   price: 9,    featured: false },
    { cat: 'shake',    name: 'Milk-shake Vanille',     desc: '',                                                   price: 9,    featured: false },
    { cat: 'shake',    name: 'Milk-shake Fraise',      desc: '',                                                   price: 9,    featured: false },
    { cat: 'shake',    name: 'Milk-shake Chocolat',    desc: '',                                                   price: 9,    featured: true  },
    { cat: 'shake',    name: 'Milk-shake Caramel',     desc: '',                                                   price: 9,    featured: false },
    { cat: 'shake',    name: 'Milk-shake Speculoos',   desc: '',                                                   price: 11,   featured: false },
    { cat: 'shake',    name: 'Milk-shake Nutella',     desc: '',                                                   price: 11,   featured: true  },
    { cat: 'shake',    name: 'Milk-shake Oreo',        desc: '',                                                   price: 11,   featured: false },

    // Smoothie
    { cat: 'smoothie', name: 'Havana',                 desc: 'Mangue, ananas',                                    price: 11,   featured: false },
    { cat: 'smoothie', name: 'Detox',                  desc: 'Citron, amande, concombre',                         price: 11,   featured: true  },
    { cat: 'smoothie', name: 'Florida',                desc: 'Fraise, raisin, banane',                            price: 11,   featured: false },

    // Cocktail
    { cat: 'cocktail', name: 'Summer',                 desc: 'Pastèque, melon, kiwi',                             price: 10,   featured: true  },
    { cat: 'cocktail', name: 'Piña Colada',            desc: 'Ananas, noix de coco',                              price: 10,   featured: false },
    { cat: 'cocktail', name: 'Fruits Secs',            desc: 'Banane, datte, miel, fruits secs',                  price: 13,   featured: false },

    // Jus
    { cat: 'jus',      name: 'Jus Fraise',             desc: 'Frais pressé',                                      price: 7.5,  featured: false },
    { cat: 'jus',      name: 'Jus Kiwi',               desc: 'Frais pressé',                                      price: 7.5,  featured: false },
    { cat: 'jus',      name: 'Lait de Poule',          desc: '',                                                   price: 7.5,  featured: false },
    { cat: 'jus',      name: 'Jus Citron',             desc: '',                                                   price: 5.5,  featured: false },
    { cat: 'jus',      name: 'Citron Amande',          desc: '',                                                   price: 6.5,  featured: false },
    { cat: 'jus',      name: 'Jus Ananas',             desc: 'Frais pressé',                                      price: 7.5,  featured: false },

    // Mojito
    { cat: 'mojito',   name: 'Mojito Original',        desc: '',                                                   price: 8,    featured: false },
    { cat: 'mojito',   name: 'Mojito Grenadine',       desc: '',                                                   price: 8,    featured: false },
    { cat: 'mojito',   name: 'Mojito Blue',            desc: '',                                                   price: 8,    featured: true  },
    { cat: 'mojito',   name: 'Mojito Fraise',          desc: '',                                                   price: 8,    featured: false },

    // Thé
    { cat: 'the',      name: 'Thé Classique',          desc: '',                                                   price: 3,    featured: false },
    { cat: 'the',      name: 'Thé Amande',             desc: '',                                                   price: 5,    featured: false },
    { cat: 'the',      name: 'Oriental Spécial Arab',  desc: 'Théière servie avec une assiette de fruits secs et un brownie', price: 12.5, featured: true },

    // Boisson
    { cat: 'boisson',  name: 'Soda',                   desc: 'Boga / Fanta / Apla',                               price: 4,    featured: false },
    { cat: 'boisson',  name: 'Soda Premium',           desc: 'Boisson énergisante, etc.',                         price: 5,    featured: false },
    { cat: 'boisson',  name: 'Eau 1L',                 desc: '',                                                   price: 2.5,  featured: false },
    { cat: 'boisson',  name: 'Eau 0.5L',               desc: '',                                                   price: 1.5,  featured: false },
    { cat: 'boisson',  name: 'Suppléments divers',     desc: '',                                                   price: 2,    featured: false },
  ];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    await conn.execute(
      `INSERT INTO menu_items (id, category_id, name, description, price, is_featured, allergens, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuid(), cats[item.cat], item.name, item.desc, item.price, item.featured ? 1 : 0, '[]', i + 1],
    );
  }
  console.log(`✓ ${items.length} articles de menu`);

  // ── Tables ────────────────────────────────────────────────────────────────
  for (let n = 1; n <= 10; n++) {
    const token = crypto.randomBytes(32).toString('hex');
    const qrUrl = await makeQR(token);
    await conn.execute(
      'INSERT INTO restaurant_tables (id, number, label, capacity, qr_token, qr_url) VALUES (?, ?, ?, ?, ?, ?)',
      [uuid(), n, `Table ${n}`, 4, token, qrUrl],
    );
  }
  console.log('✓ 10 tables avec QR codes');

  console.log('\n✅ Seed Fakahani terminé!\n');
  console.log('  Connexions:');
  console.log('  Admin   → admin@fakahani.com   / admin1234');
  console.log('  Serveur → serveur@fakahani.com / staff1234');
  console.log('  Barista → barista@fakahani.com / staff1234\n');
}

seed()
  .catch(err => { console.error('\nSeed échoué:', err.message); process.exit(1); })
  .finally(() => conn.end());
