import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const databaseUrl = process.env.DATABASE_URL;

export const dbEnabled = !!databaseUrl;

let dbInstance: any = null;

export function getDb() {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }
  if (!dbInstance) {
    const sql = neon(databaseUrl);
    // Bundle the schema into drizzle for ease of querying
    dbInstance = drizzle(sql, { schema });
  }
  return dbInstance;
}
