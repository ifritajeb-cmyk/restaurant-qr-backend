/**
 * Migration runner — reads 001_init.sql and executes it statement by statement.
 * Run with: npm run migrate
 */
import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

async function run() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     ?? 'localhost',
    port:     parseInt(process.env.DB_PORT ?? '3306', 10),
    user:     process.env.DB_USER     ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    // No database yet — we create it in the SQL file
    multipleStatements: true,
  });

  const sql = fs.readFileSync(path.join(__dirname, '001_init.sql'), 'utf-8');

  try {
    console.log('Running migration...');
    await conn.query(sql);
    console.log('✓ Migration complete');
  } finally {
    await conn.end();
  }
}

run().catch(err => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
