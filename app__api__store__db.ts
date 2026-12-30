import { Client, types } from "@neondatabase/serverless";

function postgresSql(source: string, previousChanges = 0) {
  let query = source;
  const ignoreConflicts = /^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i.test(query);

  query = query
    .replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i, (match) =>
      match.replace(/\s+OR\s+IGNORE/i, ""),
    )
    .replace(
      /\bjson_extract\(\s*((?:[a-z_]\w*\.)?[a-z_]\w*)\s*,\s*'\$\.client'\s*\)/gi,
      (_match, column: string) => `(${column}::jsonb ->> 'client')`,
    )
    .replace(/\bORDER\s+BY\s+rowid\b/gi, "ORDER BY email")
    .replace(/\bchanges\s*\(\s*\)/gi, String(previousChanges));

  if (ignoreConflicts) query = query.replace(/;\s*$/, "") + " ON CONFLICT DO NOTHING";

  let parameter = 0;
  return query.replace(/\?/g, () => `$${++parameter}`);
}

class NeonStatement {
  constructor(
    private database: NeonDatabase,
    public query: string,
    public values: unknown[] = [],
  ) {}

  bind(...values: unknown[]) {
    return new NeonStatement(this.database, this.query, values);
  }

  async run() {
    const result = await this.database.execute(this.query, this.values);
    return { meta: { changes: result.rowCount ?? result.rows.length } };
  }

  async first(column?: string) {
    const result = await this.database.execute(this.query, this.values);
    const row = result.rows[0];
    return column ? row?.[column] ?? null : row ?? null;
  }

  async all() {
    const result = await this.database.execute(this.query, this.values);
    return { results: result.rows };
  }
}

class NeonDatabase {
  constructor(private client: Client) {}

  static async connect(connectionString: string) {
    const client = new Client({
      connectionString,
      types: {
        getTypeParser(id, format) {
          if (id === types.builtins.INT8 && format !== "binary") {
            return (value: string) => {
              const number = Number(value);
              if (!Number.isSafeInteger(number)) {
                throw new RangeError(
                  "Postgres BIGINT is outside JavaScript's safe integer range.",
                );
              }
              return number;
            };
          }
          return types.getTypeParser(id, format);
        },
      },
    });
    await client.connect();
    return new NeonDatabase(client);
  }

  prepare(query: string) {
    return new NeonStatement(this, query);
  }

  execute(query: string, values: unknown[] = [], previousChanges = 0) {
    return this.client.query(postgresSql(query, previousChanges), values);
  }

  async batch(statements: NeonStatement[]) {
    await this.client.query("BEGIN");
    const results = [];
    let previousChanges = 0;
    try {
      for (const statement of statements) {
        const result = await this.execute(statement.query, statement.values, previousChanges);
        previousChanges = result.rowCount ?? result.rows.length;
        results.push({ meta: { changes: previousChanges }, results: result.rows });
      }
      await this.client.query("COMMIT");
      return results;
    } catch (error) {
      await this.client.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  }

  async transaction<T>(operation: () => Promise<T>) {
    await this.client.query("BEGIN");
    try {
      const result = await operation();
      await this.client.query("COMMIT");
      return result;
    } catch (error) {
      await this.client.query("ROLLBACK").catch(() => undefined);
      throw error;
    }
  }

  close() {
    return this.client.end();
  }
}

export function connectNeon(connectionString: string) {
  return NeonDatabase.connect(connectionString);
}
