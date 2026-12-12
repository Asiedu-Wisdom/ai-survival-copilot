// A quick guard for CI, which has no database: every table a migration creates must turn on
// row-level security and give the owner (and only the owner) select/insert/update/delete.
// The full check against a real database is supabase/tests/journey_rls.sql (see README).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = "supabase/migrations";
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(`${dir}/${f}`, "utf8").replace(/--.*$/gm, ""))
  .join("\n");

const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/gi)].map((m) => m[1]);

test("migrations create the V1 and V2 tables", () => {
  for (const t of ["checklists", "student_profiles", "student_journeys", "student_task_progress", "student_documents"]) assert.ok(tables.includes(t), t);
});

for (const t of tables) {
  test(`${t}: row-level security on, owner-only policy for every action`, () => {
    assert.match(sql, new RegExp(`alter table public\\.${t}\\s+enable row level security`, "i"));
    for (const action of ["select", "insert", "update", "delete"]) {
      const policies = [...sql.matchAll(new RegExp(`create policy "[^"]+" on public\\.${t}\\s+for ${action} to (\\w+)([^;]*);`, "gi"))];
      assert.equal(policies.length, 1, `${t}: expected one ${action} policy`);
      const [, role, body] = policies[0];
      assert.equal(role, "authenticated", `${t} ${action}: only signed-in users`);
      assert.match(body, /\(select auth\.uid\(\)\) = user_id/, `${t} ${action}: limited to the user's own rows`);
    }
  });
}
