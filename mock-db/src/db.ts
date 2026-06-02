import pg from 'pg'

const { Pool } = pg

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ??
    'postgresql://geo_mock:geo_mock_secret@127.0.0.1:5434/geo_mock',
  /** Windows 下避免中文经 API 写入变成 ???? */
  options: '-c client_encoding=UTF8',
})

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[],
) {
  return pool.query<T>(text, params)
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}
