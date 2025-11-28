import { PrismaClient } from '@prisma/client';

let sqliteAdapterCtor: any = undefined;
try {
  const maybe = require('@prisma/adapter-better-sqlite3');
  sqliteAdapterCtor =
    maybe.PrismaBetterSQLite3 || maybe.PrismaBetterSqlite3 || maybe.default || maybe;
} catch (e) {
  sqliteAdapterCtor = undefined;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  if (sqliteAdapterCtor) {
    const adapter = new sqliteAdapterCtor({
      url: process.env.DATABASE_URL ?? 'file:./dev.db',
    });
    return new PrismaClient({ adapter });
  }

  throw new Error(
    'Prisma Client requires an adapter for the "client" engine. ' +
      'Install @prisma/adapter-better-sqlite3 and better-sqlite3 (or provide accelerateUrl).'
  );
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
