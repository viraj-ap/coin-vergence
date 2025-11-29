// prisma/seed.js
require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const Database = require('better-sqlite3');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');

async function initPrisma() {
  // Use the DATABASE_URL from .env or default
  const dbUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';
  
  console.log('Database URL:', dbUrl);
  
  // Create the adapter with URL (not database instance)
  const adapter = new PrismaBetterSqlite3({ url: dbUrl });
  
  return new PrismaClient({ adapter });
}

async function main() {
  const prisma = await initPrisma();

  try {
    console.log('Starting seed...');

    const userA = 'user_2yzgzutWEcuW1GZQneTIe6mhwKQ';
    const userB = 'user_demo_1';

    // Clear tables (dev only) - order matters
    console.log('Clearing existing data...');
    await prisma.monthHistory.deleteMany({});
    await prisma.yearHistory.deleteMany({});
    await prisma.reminder.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.userSettings.deleteMany({});
    await prisma.chat.deleteMany({});

    console.log('Seeding user settings...');
    await prisma.userSettings.createMany({
      data: [
        { userId: userA, currency: 'INR' },
        { userId: userB, currency: 'USD' },
      ],
    });

    console.log('Seeding categories...');
    const categories = [
      { name: 'Salary', userId: userA, icon: '💼', type: 'income' },
      { name: 'Freelance', userId: userA, icon: '🧑‍💻', type: 'income' },
      { name: 'Rent', userId: userA, icon: '🏠', type: 'expense' },
      { name: 'Groceries', userId: userA, icon: '🛒', type: 'expense' },
      { name: 'Utilities', userId: userA, icon: '💡', type: 'expense' },
      { name: 'Entertainment', userId: userA, icon: '🎬', type: 'expense' },
      { name: 'Subscriptions', userId: userA, icon: '🔔', type: 'expense' },

      { name: 'Salary', userId: userB, icon: '💼', type: 'income' },
      { name: 'Groceries', userId: userB, icon: '🛒', type: 'expense' },
      { name: 'Transport', userId: userB, icon: '🚌', type: 'expense' },
    ];
    await prisma.category.createMany({ data: categories });

    console.log('Seeding transactions...');
    const txsUserA = [
      // OCT 2025
      { amount: 90000.0, description: 'October Salary', date: new Date('2025-10-01T09:00:00.000Z'), userId: userA, type: 'income', category: 'Salary', categoryIcon: '💼' },
      { amount: 25000.0, description: 'October Rent', date: new Date('2025-10-05T08:00:00.000Z'), userId: userA, type: 'expense', category: 'Rent', categoryIcon: '🏠' },
      { amount: 4200.0, description: 'Groceries (Oct week 1)', date: new Date('2025-10-07T18:30:00.000Z'), userId: userA, type: 'expense', category: 'Groceries', categoryIcon: '🛒' },
      { amount: 1200.0, description: 'Netflix subscription (Oct)', date: new Date('2025-10-10T12:00:00.000Z'), userId: userA, type: 'expense', category: 'Subscriptions', categoryIcon: '🔔' },
      { amount: 900.0, description: 'Electricity bill (Oct)', date: new Date('2025-10-12T09:00:00.000Z'), userId: userA, type: 'expense', category: 'Utilities', categoryIcon: '💡' },
      { amount: 3500.0, description: 'Groceries (Oct week 2)', date: new Date('2025-10-15T19:00:00.000Z'), userId: userA, type: 'expense', category: 'Groceries', categoryIcon: '🛒' },
      { amount: 12000.0, description: 'Freelance project (Oct)', date: new Date('2025-10-20T14:00:00.000Z'), userId: userA, type: 'income', category: 'Freelance', categoryIcon: '🧑‍💻' },
      { amount: 3200.0, description: 'Dining & entertainment (Oct)', date: new Date('2025-10-22T21:00:00.000Z'), userId: userA, type: 'expense', category: 'Entertainment', categoryIcon: '🎬' },

      // NOV 2025
      { amount: 90000.0, description: 'November Salary', date: new Date('2025-11-01T09:00:00.000Z'), userId: userA, type: 'income', category: 'Salary', categoryIcon: '💼' },
      { amount: 25000.0, description: 'November Rent', date: new Date('2025-11-05T08:00:00.000Z'), userId: userA, type: 'expense', category: 'Rent', categoryIcon: '🏠' },
      { amount: 4600.0, description: 'Groceries (Nov week 1)', date: new Date('2025-11-08T17:00:00.000Z'), userId: userA, type: 'expense', category: 'Groceries', categoryIcon: '🛒' },
      { amount: 1300.0, description: 'Spotify subscription (Nov)', date: new Date('2025-11-10T12:00:00.000Z'), userId: userA, type: 'expense', category: 'Subscriptions', categoryIcon: '🔔' },
      { amount: 1100.0, description: 'Water bill (Nov)', date: new Date('2025-11-11T09:00:00.000Z'), userId: userA, type: 'expense', category: 'Utilities', categoryIcon: '💡' },
      { amount: 3800.0, description: 'Groceries (Nov week 2)', date: new Date('2025-11-15T19:30:00.000Z'), userId: userA, type: 'expense', category: 'Groceries', categoryIcon: '🛒' },
      { amount: 5200.0, description: 'Diwali shopping', date: new Date('2025-11-20T16:00:00.000Z'), userId: userA, type: 'expense', category: 'Entertainment', categoryIcon: '🎬' },
      { amount: 6000.0, description: 'Small freelance job (Nov)', date: new Date('2025-11-25T11:00:00.000Z'), userId: userA, type: 'income', category: 'Freelance', categoryIcon: '🧑‍💻' },
    ];

    const txsUserB = [
      { amount: 4000.0, description: 'November Salary', date: new Date('2025-11-03T09:00:00.000Z'), userId: userB, type: 'income', category: 'Salary', categoryIcon: '💼' },
      { amount: 600.0, description: 'Groceries', date: new Date('2025-11-06T18:00:00.000Z'), userId: userB, type: 'expense', category: 'Groceries', categoryIcon: '🛒' },
      { amount: 250.0, description: 'Bus pass', date: new Date('2025-11-09T07:30:00.000Z'), userId: userB, type: 'expense', category: 'Transport', categoryIcon: '🚌' },
    ];

    for (const t of txsUserA) {
      await prisma.transaction.create({
        data: {
          amount: t.amount,
          description: t.description,
          date: t.date,
          userId: t.userId,
          type: t.type,
          category: t.category,
          categoryIcon: t.categoryIcon,
        },
      });
    }
    for (const t of txsUserB) {
      await prisma.transaction.create({
        data: {
          amount: t.amount,
          description: t.description,
          date: t.date,
          userId: t.userId,
          type: t.type,
          category: t.category,
          categoryIcon: t.categoryIcon,
        },
      });
    }

    console.log('Seeding reminders...');
    const reminders = [
      { userId: userA, date: new Date('2025-11-05T07:00:00.000Z'), description: 'Pay November rent', category: 'Rent', userEmail: 'test@example.com', telegramChatId: '' },
      { userId: userA, date: new Date('2025-11-30T15:30:00.000Z'), description: 'Doctor appointment', category: 'Health', userEmail: 'test@example.com', telegramChatId: '' },
      { userId: userA, date: new Date('2025-12-05T08:00:00.000Z'), description: 'Pay December rent', category: 'Rent', userEmail: 'test@example.com', telegramChatId: '' },
      { userId: userA, date: new Date('2025-11-10T12:00:00.000Z'), description: 'Check subscription renewals', category: 'Subscriptions', userEmail: 'test@example.com', telegramChatId: '' },
    ];
    for (const r of reminders) {
      await prisma.reminder.create({
        data: {
          userId: r.userId,
          date: r.date,
          description: r.description,
          category: r.category,
          userEmail: r.userEmail ?? '',
          telegramChatId: r.telegramChatId ?? '',
        },
      });
    }

    console.log('Seeding history...');
    function sumForMonth(transactionsArray, userId, month, year) {
      const filtered = transactionsArray.filter((t) => t.userId === userId && (t.date.getUTCMonth() + 1) === month && t.date.getUTCFullYear() === year);
      const income = filtered.filter((f) => f.type === 'income').reduce((s, row) => s + row.amount, 0);
      const expense = filtered.filter((f) => f.type === 'expense').reduce((s, row) => s + row.amount, 0);
      return { income, expense };
    }

    const allTxUserA = txsUserA;

    const oct = sumForMonth(allTxUserA, userA, 10, 2025);
    await prisma.monthHistory.create({ data: { userId: userA, day: 1, month: 10, year: 2025, income: oct.income, expense: oct.expense } });

    const nov = sumForMonth(allTxUserA, userA, 11, 2025);
    await prisma.monthHistory.create({ data: { userId: userA, day: 1, month: 11, year: 2025, income: nov.income, expense: nov.expense } });

    await prisma.yearHistory.create({ data: { userId: userA, month: 10, year: 2025, income: oct.income, expense: oct.expense } });
    await prisma.yearHistory.create({ data: { userId: userA, month: 11, year: 2025, income: nov.income, expense: nov.expense } });

    console.log('Seeding chats...');
    await prisma.chat.create({ data: { userId: userA, messages: JSON.stringify([{ from: 'user', text: 'Hello' }, { from: 'bot', text: 'Hi there' }]) } });
    await prisma.chat.create({ data: { userId: userB, messages: JSON.stringify([{ from: 'user', text: 'Balance?' }]) } });

    console.log('✅ Seed finished successfully!');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('❌ Seed failed:', e);
  process.exit(1);
});