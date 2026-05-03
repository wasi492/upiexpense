/**
 * seed.js — Populates the database with realistic fake UPI transactions
 * Run once: node seed.js
 */
require('dotenv').config();
const { initDb, run, queryOne } = require('./db');
const { v4: uuidv4 } = require('uuid');
const { categorize } = require('./categorizer');

const merchants = [
  { name: 'Swiggy',          upi: 'swiggy@icici' },
  { name: 'Zomato',          upi: 'zomato@kotak' },
  { name: 'Amazon',          upi: 'amazon@apl' },
  { name: 'Uber',            upi: 'uber@hdfcbank' },
  { name: 'Netflix',         upi: 'netflix@icici' },
  { name: 'Airtel',          upi: 'airtel.payments@airtel' },
  { name: 'Jio Recharge',    upi: 'jio@jiopay' },
  { name: 'BigBasket',       upi: 'bigbasket@hdfcbank' },
  { name: 'Flipkart',        upi: 'flipkart@yesbank' },
  { name: 'Ola',             upi: 'ola@icici' },
  { name: 'PVR Cinemas',     upi: 'pvr@paytm' },
  { name: 'Apollo Pharmacy', upi: 'apollo@hdfc' },
  { name: 'DMart',           upi: 'dmart@sbi' },
  { name: 'Starbucks',       upi: 'starbucks@razorpay' },
  { name: 'Rapido',          upi: 'rapido@ybl' },
  { name: 'Hotstar',         upi: 'hotstar@paytm' },
  { name: 'Dominos Pizza',   upi: 'dominos@hdfcbank' },
  { name: 'MakeMyTrip',      upi: 'makemytrip@icici' },
  { name: 'BPCL Petrol',     upi: 'bpcl@yesbank' },
  { name: 'Medplus',         upi: 'medplus@axis' },
];

const banks = ['HDFC Bank', 'SBI', 'ICICI Bank', 'Axis Bank', 'Kotak Bank'];
const creditSources = ['Rahul Sharma', 'Priya Gupta', 'Amit Kumar', 'Company Salary', 'Refund - Amazon'];

function randomBetween(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function randomDate(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  d.setHours(Math.floor(Math.random() * 23), Math.floor(Math.random() * 59));
  return d.toISOString();
}

async function seed() {
  await initDb();
  console.log('🌱 Seeding demo transactions...\n');

  let count = 0;

  // 80 debit transactions over last 90 days
  for (let i = 0; i < 80; i++) {
    const merchant = merchants[Math.floor(Math.random() * merchants.length)];
    const bank     = banks[Math.floor(Math.random() * banks.length)];
    const amount   = randomBetween(50, 3500);
    const ts       = randomDate(90);
    const txnId    = 'TXN' + Math.random().toString(36).substr(2, 12).toUpperCase();
    const rawSms   = `Dear Customer, INR ${amount} debited from your a/c for UPI txn at ${merchant.name}. UPI Ref: ${txnId}. -${bank}`;
    const category = categorize(merchant.name, rawSms);

    const existing = queryOne('SELECT id FROM transactions WHERE txn_id = ?', [txnId]);
    if (!existing) {
      run(
        `INSERT INTO transactions (id, amount, type, merchant, upi_id, bank, txn_id, raw_sms, category, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), amount, 'debit', merchant.name, merchant.upi, bank, txnId, rawSms, category, ts]
      );
      count++;
    }
  }

  // 15 credit transactions
  for (let i = 0; i < 15; i++) {
    const source = creditSources[Math.floor(Math.random() * creditSources.length)];
    const bank   = banks[Math.floor(Math.random() * banks.length)];
    const amount = randomBetween(500, 15000);
    const ts     = randomDate(90);
    const txnId  = 'TXN' + Math.random().toString(36).substr(2, 12).toUpperCase();
    const rawSms = `INR ${amount} credited to your a/c. UPI Ref: ${txnId}. From: ${source}. -${bank}`;

    const existing = queryOne('SELECT id FROM transactions WHERE txn_id = ?', [txnId]);
    if (!existing) {
      run(
        `INSERT INTO transactions (id, amount, type, merchant, upi_id, bank, txn_id, raw_sms, category, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), amount, 'credit', source, null, bank, txnId, rawSms, 'Transfer', ts]
      );
      count++;
    }
  }

  console.log(`✅ Seeded ${count} transactions successfully!`);
  console.log('\n👉 Now run: node index.js');
  process.exit(0);
}

seed().catch(err => { console.error('Seed failed:', err); process.exit(1); });
