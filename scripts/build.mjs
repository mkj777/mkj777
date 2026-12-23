import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { loadData } from "./data.mjs";
import { header, card, recent } from "./draw.mjs";

const root = new URL("../", import.meta.url);
const config = JSON.parse(readFileSync(new URL("projects.json", root)));
const data = process.env.PROFILE_DATA ? JSON.parse(readFileSync(process.env.PROFILE_DATA)) : await loadData(config);

rmSync(new URL("dist/", root), { recursive: true, force: true });
mkdirSync(new URL("dist/", root));
const out = (name, s) => writeFileSync(new URL(`dist/${name}.svg`, root), s);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const sum = (p) => data.repos[p.repo]?.commits.reduce((a, b) => a + b, 0) ?? 0;

// Oben steht groß, woran gerade am meisten passiert. Der Rest bleibt in der Reihenfolge aus projects.json.
const lead = [...config.projects].sort((a, b) => sum(b) - sum(a))[0];
const rest = config.projects.filter((p) => p !== lead);

for (const theme of ["dark", "light"]) {
  out(`header-${theme}`, header(data, theme, { w: 846 }));
  out(`header-small-${theme}`, header(data, theme, { w: 400, compact: true }));
  out(`recent-${theme}`, recent(config, data, theme, { w: 846 }));
  out(`recent-small-${theme}`, recent(config, data, theme, { w: 400, compact: true }));
  out(`${slug(lead.name)}-lead-${theme}`, card(lead, data, theme, { w: 846, lead: true }));
  for (const p of config.projects) out(`${slug(p.name)}-${theme}`, card(p, data, theme, { w: 400 }));
}

const picture = (name, width, alt, small) => `<picture>` +
  (small ? `<source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="dist/${small}-dark.svg"><source media="(max-width: 700px)" srcset="dist/${small}-light.svg">` : "") +
  `<source media="(prefers-color-scheme: dark)" srcset="dist/${name}-dark.svg"><img src="dist/${name}-light.svg" width="${width}" alt="${alt}"></picture>`;
const link = (p) => (p.repo ? `https://github.com/${config.user}/${p.repo}` : p.site);
const linked = (p, img) => `<a href="${link(p)}">${img}</a>`;

writeFileSync(new URL("README.md", root), `<a href="https://maximiliankielholz.de">${picture("header", 846, "I build software that makes complex work simpler.", "header-small")}</a>

${linked(lead, picture(`${slug(lead.name)}-lead`, 846, `${lead.name}: ${lead.text}`, slug(lead.name)))}

${rest.map((p) => linked(p, picture(slug(p.name), 400, `${p.name}: ${p.text}`))).join(" &nbsp; &nbsp; ")}

<a href="https://github.com/${config.user}?tab=repositories">${picture("recent", 846, "Latest releases and languages", "recent-small")}</a>
`);
