import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { build } from "../scripts/build.mjs";
import { loadData } from "../scripts/data.mjs";

const config = JSON.parse(readFileSync(new URL("../projects.json", import.meta.url)));
const day = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);

function sample(counts = (i) => (i * 7) % 40, commits = (i) => i) {
  const days = Array.from({ length: 368 }, (_, i) => ({ date: day(i), count: counts(i) }));
  const repos = {};
  config.projects.filter((p) => p.repo).forEach((p, k) => {
    repos[p.repo] = {
      language: "Rust", languages: [{ name: "Rust", size: 900 }, { name: "TypeScript", size: 100 + k }],
      release: k ? { tag: "1.0.0", date: `${day(300)}T00:00:00Z` } : undefined,
      lastCommit: `${day(360)}T00:00:00Z`, commits: Array.from({ length: 30 }, (_, i) => commits(i, p.repo)),
    };
  });
  return { today: day(367), total: 1234, days, repos };
}

// Reicht für die selbst erzeugten SVGs: jedes Tag wird in der richtigen Reihenfolge geschlossen.
function assertWellFormed(name, s) {
  const open = [];
  for (const [, close, tag, self] of s.matchAll(/<(\/?)([a-zA-Z]+)(?:\s+[\w:-]+="[^"<]*")*\s*(\/?)>/g)) {
    if (close) assert.equal(open.pop(), tag, name);
    else if (!self) open.push(tag);
  }
  assert.deepEqual(open, [], name);
  assert.equal(s.match(/</g).length, s.match(/<\/?[a-zA-Z]+(?:\s+[\w:-]+="[^"<]*")*\s*\/?>/g).length, `${name}: kaputtes Tag`);
}

for (const [label, data] of [["normal", sample()], ["ohne jede Aktivität", sample(() => 0, () => 0)]]) {
  test(`Bilder und README sind vollständig: ${label}`, () => {
    const { files, readme } = build(config, data);
    for (const [name, s] of Object.entries(files)) {
      assert.doesNotMatch(s, /NaN|undefined|Infinity/, name);
      assertWellFormed(name, s);
      assert.ok(s.length < 400_000, `${name} ist zu groß`);
    }
    const used = [...readme.matchAll(/\/output\/([^"]+)"/g)].map((m) => m[1]);
    assert.ok(used.length > 10);
    for (const name of used) assert.ok(files[name], `${name} steht im README, wird aber nicht erzeugt`);
    for (const p of config.projects) {
      if (p.repo) assert.ok(readme.includes(`"https://github.com/${config.user}/${p.repo}"`), `${p.name}: Repo`);
      if (p.site) assert.ok(readme.includes(`"${p.site}"`), `${p.name}: Website`);
    }
  });
}

test("das aktivste Projekt steht groß oben", () => {
  const { readme } = build(config, sample(undefined, (i, repo) => (repo === "sundown" ? 9 : 1)));
  assert.match(readme, /mkj777\/sundown"><picture>[^\n]*lead-light/);
});

test("Sonderzeichen in Texten machen nichts kaputt", () => {
  const odd = { ...config, projects: config.projects.map((p) => ({ ...p, text: 'A & B <c> "d"' })) };
  const { files, readme } = build(odd, sample());
  assertWellFormed("lead", files["lead-dark.svg"]);
  assert.ok(readme.includes("A &amp; B &lt;c> &quot;d&quot;"));
});

test("jedes Icon ist da", () => {
  for (const p of config.projects) assert.ok(existsSync(new URL(`../icons/${p.icon}`, import.meta.url)), p.icon);
});

test("ein privates Repo bricht den Lauf ab", async (t) => {
  t.mock.method(globalThis, "fetch", async (_, { body }) => {
    const calendar = { totalContributions: 1, weeks: [{ contributionDays: sample().days.map((d) => ({ date: d.date, contributionCount: d.count })) }] };
    const data = body.includes("contributionCalendar") ? { user: { id: "x", contributionsCollection: { contributionCalendar: calendar } } } : { repository: { isPrivate: true } };
    return { ok: true, json: async () => ({ data }) };
  });
  await assert.rejects(loadData(config, "token"), /privat/);
});
