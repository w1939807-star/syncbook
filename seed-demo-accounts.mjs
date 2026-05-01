/**
 * Seed demo accounts for SyncBook
 * Run: node seed-demo-accounts.mjs
 */
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const conn = await mysql.createConnection(DATABASE_URL);

const accounts = [
  { email: "admin@syncbook.demo", password: "Admin1234!", name: "SyncBook Admin", role: "admin" },
  { email: "accountant@syncbook.demo", password: "Acc1234!", name: "Jane Accountant", role: "accountant" },
  { email: "client@syncbook.demo", password: "Client1234!", name: "Bob Client", role: "client" },
];

for (const acc of accounts) {
  const hash = await bcrypt.hash(acc.password, 12);
  const openId = `email:${acc.email}`;
  try {
    await conn.execute(
      `INSERT INTO users (openId, email, name, passwordHash, loginMethod, role, isActive, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 'email', ?, 1, NOW(), NOW())
       ON DUPLICATE KEY UPDATE passwordHash = VALUES(passwordHash), name = VALUES(name), role = VALUES(role)`,
      [openId, acc.email, acc.name, hash, acc.role]
    );
    console.log(`✓ ${acc.role}: ${acc.email}`);
  } catch (e) {
    console.error(`✗ ${acc.email}:`, e.message);
  }
}

await conn.end();
console.log("\nDemo accounts seeded successfully!");
