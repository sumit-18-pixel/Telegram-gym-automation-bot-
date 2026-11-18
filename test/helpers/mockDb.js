// test/helpers/mockDb.js
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Creates an in-memory SQLite database that mimics the Cloudflare D1 interface
 */
export function createMockD1Database() {
  const sqlite = new DatabaseSync(':memory:');
  
  // Enable foreign keys
  sqlite.exec('PRAGMA foreign_keys = ON;');

  // Load and execute schema
  const schemaPath = resolve('database/schema.sql');
  const schemaSql = readFileSync(schemaPath, 'utf8');
  sqlite.exec(schemaSql);

  // Wrap with Cloudflare D1 compatible interface
  return {
    _rawDb: sqlite,

    prepare(query) {
      let boundParams = [];

      return {
        bind(...params) {
          boundParams = params.map(p => (p === undefined ? null : p));
          return this;
        },

        first() {
          const stmt = sqlite.prepare(query);
          return stmt.get(...boundParams) || null;
        },

        all() {
          const stmt = sqlite.prepare(query);
          const results = stmt.all(...boundParams);
          return { results: results || [] };
        },

        run() {
          const stmt = sqlite.prepare(query);
          const info = stmt.run(...boundParams);
          return {
            meta: {
              last_row_id: Number(info.lastInsertRowid),
              changes: Number(info.changes)
            }
          };
        }
      };
    },

    async batch(statements) {
      const results = [];
      for (const stmt of statements) {
        results.push(await stmt.run());
      }
      return results;
    }
  };
}
