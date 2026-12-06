// The lessons teach Postgres-flavoured SQL, the in-browser engine is SQLite
// (sql.js). This shim bridges the few constructs the course actually uses:
// `x::type` casts, date_trunc, to_char and AT TIME ZONE. Anything else is
// plain SQL both engines share. Used by the SQL lab runner and by the seeder
// generator, so a lesson's printed results match what the lab produces.

// Both functions are self-contained on purpose: the lab worker rebuilds them
// from `Function.prototype.toString()`, so they can't close over module scope.
export function toSqlite(sql: string): string {
  const CAST_TYPES: Record<string, string> = { numeric: 'REAL', decimal: 'REAL', float: 'REAL', int: 'INTEGER', integer: 'INTEGER', bigint: 'INTEGER', text: 'TEXT', varchar: 'TEXT', date: 'TEXT' }
  return sql
    .replace(/((?:\w+\.)?\w+\s*\([^()]*\)|\([^()]*\)|[\w.]+)::(\w+)/g, (_m, expr: string, type: string) => `CAST(${expr} AS ${CAST_TYPES[type.toLowerCase()] ?? 'TEXT'})`)
    .replace(/\s+AT\s+TIME\s+ZONE\s+'[^']*'/gi, '')
    .replace(/\bILIKE\b/gi, 'LIKE')
}

interface FnHost { create_function: (name: string, fn: (...args: any[]) => any) => unknown }

export function registerDialect(db: FnHost): void {
  db.create_function('date_trunc', (unit: string, ts: string) => {
    if (ts == null) return null
    const s = String(ts)
    const u = String(unit).toLowerCase()
    if (u === 'day') return `${s.slice(0, 10)} 00:00:00`
    if (u === 'month') return `${s.slice(0, 7)}-01 00:00:00`
    if (u === 'year') return `${s.slice(0, 4)}-01-01 00:00:00`
    return s
  })
  db.create_function('to_char', (ts: string, fmt: string) => {
    if (ts == null) return null
    const s = String(ts)
    const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(s.slice(5, 7)) - 1] ?? ''
    return String(fmt).replace(/YYYY/g, s.slice(0, 4)).replace(/MM/g, s.slice(5, 7)).replace(/DD/g, s.slice(8, 10)).replace(/Mon/g, mon)
  })
}
