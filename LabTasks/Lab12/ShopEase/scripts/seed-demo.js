const { DatabaseService } = require('../dist/database/database.service');
const { hashPassword, verifyPassword } = require('../dist/auth/password');
const { randomUUID } = require('node:crypto');
const db = new DatabaseService();
(async () => {
  try {
    await db.onModuleInit();
    const email = 'demo@shopease.com';
    const existing = await db.pool.query('SELECT password_hash FROM users WHERE email=$1', [email]);
    if (existing.rowCount) {
      if (!await verifyPassword('ShopEase123!', existing.rows[0].password_hash)) throw new Error('Demo email already exists with a different password; left unchanged.');
    } else {
      await db.pool.query('INSERT INTO users(id,name,email,phone,password_hash) VALUES($1,$2,$3,$4,$5)',
        [randomUUID(), 'Demo Shopper', email, '03001234567', await hashPassword('ShopEase123!')]);
    }
    console.log('Demo account ready: demo@shopease.com');
  } finally { await db.onModuleDestroy(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
