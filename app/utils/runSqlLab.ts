import { registerDialect, toSqlite } from '~/utils/sqlDialect'
import type { CodeLabResult } from '~/utils/runCodeLab'

export interface SqlResult {
  ok: boolean
  columns: string[]
  rows: unknown[][]
  error: string | null
  timedOut: boolean
}

export interface SqlExpected {
  columns: string[]
  rows: unknown[][]
}

const RUN_TIMEOUT_MS = 4000
const ROW_CAP = 200

// sql.js (SQLite compiled to WASM) runs inside a Blob worker, same as the
// TypeScript labs: a runaway recursive CTE is stopped by terminating the
// worker instead of freezing the tab. The WASM is served from /sql/.
function workerSource(origin: string): string {
  return `
const ORIGIN = ${JSON.stringify(origin)};
importScripts(ORIGIN + '/sql/sql-wasm.js');
const toSqlite = ${toSqlite.toString()};
const registerDialect = ${registerDialect.toString()};
const strip = (s) => s.replace(/--.*$/gm, '').trim();
onmessage = async (e) => {
  const { setup, code, cap } = e.data;
  try {
    const SQL = await initSqlJs({ locateFile: () => ORIGIN + '/sql/sql-wasm.wasm' });
    const db = new SQL.Database();
    registerDialect(db);
    db.run(setup);
    let out = { columns: [], rows: [] };
    for (const raw of code.split(/;\\s*(?:\\n|$)/)) {
      if (!strip(raw)) continue;
      const st = toSqlite(raw);
      if (/^(select|with|values|pragma|explain)\\b/i.test(strip(st))) {
        const stmt = db.prepare(st);
        const columns = stmt.getColumnNames();
        const rows = [];
        while (stmt.step()) { rows.push(stmt.get()); if (rows.length > cap) break; }
        stmt.free();
        out = { columns, rows };
      } else {
        db.run(st);
      }
    }
    postMessage({ ok: true, ...out, error: null });
  } catch (err) {
    postMessage({ ok: false, columns: [], rows: [], error: String(err && err.message || err) });
  }
};`
}

export function runSqlQuery(setupSql: string, code: string): Promise<SqlResult> {
  const blobUrl = URL.createObjectURL(new Blob([workerSource(window.location.origin)], { type: 'application/javascript' }))
  return new Promise((resolve) => {
    const worker = new Worker(blobUrl)
    let settled = false
    const finish = (r: SqlResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(blobUrl)
      resolve(r)
    }
    const timer = setTimeout(() => finish({ ok: false, columns: [], rows: [], error: null, timedOut: true }), RUN_TIMEOUT_MS)
    worker.onmessage = (ev: MessageEvent) => finish({ ...(ev.data as Omit<SqlResult, 'timedOut'>), timedOut: false })
    worker.onerror = (ev) => finish({ ok: false, columns: [], rows: [], error: ev.message || 'Worker error', timedOut: false })
    worker.postMessage({ setup: setupSql, code, cap: ROW_CAP })
  })
}

const norm = (v: unknown) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v === undefined ? null : v)
const rowKey = (r: unknown[]) => JSON.stringify(r.map(norm))

/** Grades a query by comparing its result table with the expected one — the
 *  same three checks every SQL lab shows: columns, row count, row values. */
export async function runSqlLab(setupSql: string, code: string, expected: SqlExpected, orderMatters: boolean): Promise<CodeLabResult & { actual: SqlResult }> {
  const actual = await runSqlQuery(setupSql, code)
  if (!actual.ok) return { ok: false, checks: [], error: actual.error, timedOut: actual.timedOut, actual }
  const cols = (c: string[]) => c.map((x) => x.toLowerCase())
  const colsOk = JSON.stringify(cols(actual.columns)) === JSON.stringify(cols(expected.columns))
  const countOk = actual.rows.length === expected.rows.length
  let a = actual.rows.map(rowKey)
  let b = expected.rows.map(rowKey)
  if (!orderMatters) { a = [...a].sort(); b = [...b].sort() }
  const rowsOk = colsOk && countOk && JSON.stringify(a) === JSON.stringify(b)
  return {
    ok: true,
    timedOut: false,
    error: null,
    actual,
    checks: [
      { label: 'Returns the expected columns, in order', labelKey: 'lab.checkColumns', pass: colsOk, actual: actual.columns, expected: expected.columns },
      { label: `Returns ${expected.rows.length} ${expected.rows.length === 1 ? 'row' : 'rows'}`, labelKey: expected.rows.length === 1 ? 'lab.checkCountOne' : 'lab.checkCount', labelParams: { n: expected.rows.length }, pass: countOk, actual: actual.rows.length, expected: expected.rows.length },
      { label: orderMatters ? 'Rows match, in the same order' : 'Rows match the expected values', labelKey: orderMatters ? 'lab.checkRowsOrdered' : 'lab.checkRows', pass: rowsOk, actual: actual.rows.length > 3 ? `${actual.rows.length} rows` : actual.rows, expected: expected.rows.length > 3 ? `${expected.rows.length} rows` : expected.rows },
    ],
  }
}
