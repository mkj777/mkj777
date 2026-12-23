import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { loadData } from "./data.mjs";
import { header, card, recent, siteLink } from "./draw.mjs";

const root = new URL("../", import.meta.url);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Mit Repo und Website besteht eine Karte aus zwei Bildern nebeneinander, weil ein Bild nur einen Link haben kann.
// Am Handy rutscht der Link zur Website unter die Karte.
const hasBoth = (p) => Boolean(p.repo && p.site);
// 419 enthält rechts den Abstand zur zweiten Spalte. Leerzeichen dafür würden am Handy die Karten verschieben.
const SITE = 140, cardWidth = (p) => (hasBoth(p) ? 419 - SITE : 419);

// Gibt alle Bilder und das README zurück, ohne etwas zu schreiben.
export function build(config, data) {
  const files = {};
  const sum = (p) => data.repos[p.repo]?.commits.reduce((a, b) => a + b, 0) ?? -1;
  // Oben steht groß, woran gerade am meisten passiert. Der Rest bleibt in der Reihenfolge aus projects.json.
  const lead = [...config.projects].sort((a, b) => sum(b) - sum(a))[0];
  const rest = config.projects.filter((p) => p !== lead);

  for (const theme of ["dark", "light"]) {
    files[`header-${theme}.svg`] = header(data, theme, { w: 846 });
    files[`header-small-${theme}.svg`] = header(data, theme, { w: 400, compact: true });
    files[`recent-${theme}.svg`] = recent(config, data, theme, { w: 846 });
    files[`recent-small-${theme}.svg`] = recent(config, data, theme, { w: 400, compact: true });
    files[`lead-${theme}.svg`] = card(lead, data, theme, { w: 846, lead: true });
    for (const p of config.projects) {
      files[`${slug(p.name)}-${theme}.svg`] = card(p, data, theme, { w: cardWidth(p) });
      files[`${slug(p.name)}-small-${theme}.svg`] = card(p, data, theme, { w: 324 });
      if (hasBoth(p)) {
        files[`${slug(p.name)}-site-${theme}.svg`] = siteLink(p, theme, { w: SITE });
        files[`${slug(p.name)}-site-small-${theme}.svg`] = siteLink(p, theme, { w: SITE, compact: true });
      }
    }
  }

  // Die Bilder liegen auf dem Branch "output", siehe .github/workflows/update.yml
  const at = (name) => `https://raw.githubusercontent.com/${config.user}/${config.user}/output/${name}.svg`;
  const picture = (name, width, alt, small) => `<picture>` +
    (small ? `<source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="${at(`${small}-dark`)}"><source media="(max-width: 700px)" srcset="${at(`${small}-light`)}">` : "") +
    `<source media="(prefers-color-scheme: dark)" srcset="${at(`${name}-dark`)}"><img src="${at(`${name}-light`)}" width="${width}" alt="${attr(alt)}"></picture>`;
  // Ohne Link um das Bild setzt GitHub selbst einen und die dunkle Fassung geht verloren.
  const linked = (href, img) => `<a href="${href}">${img}</a>`;
  const project = (p, img) => linked(p.repo ? `https://github.com/${config.user}/${p.repo}` : p.site, img) +
    (hasBoth(p) ? linked(p.site, picture(`${slug(p.name)}-site`, SITE, p.site.replace("https://", ""), `${slug(p.name)}-site-small`)) : "");

  const readme = `<!-- Erzeugt von scripts/build.mjs. Projekte und Texte stehen in projects.json. -->
${linked(config.site, picture("header", 846, "I build software that makes complex work simpler.", "header-small"))}

${project(lead, picture("lead", 846, `${lead.name}: ${lead.text}`, `${slug(lead.name)}-small`))}

${rest.map((p) => project(p, picture(slug(p.name), cardWidth(p), `${p.name}: ${p.text}`, hasBoth(p) ? undefined : `${slug(p.name)}-small`))).join(" ")}

${linked(`https://github.com/${config.user}?tab=repositories`, picture("recent", 846, "Latest releases and languages", "recent-small"))}
`;
  return { files, readme };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = JSON.parse(readFileSync(new URL("projects.json", root)));
  const { PROFILE_DATA } = process.env;
  const data = PROFILE_DATA ? JSON.parse(readFileSync(PROFILE_DATA)) : await loadData(config);
  const { files, readme } = build(config, data);
  rmSync(new URL("dist/", root), { recursive: true, force: true });
  mkdirSync(new URL("dist/", root));
  for (const [name, content] of Object.entries(files)) writeFileSync(new URL(`dist/${name}`, root), content);
  writeFileSync(new URL("README.md", root), readme);
  console.log(`${Object.keys(files).length} Bilder in dist/, ${data.total} Beiträge im Jahr, Stand ${data.today}`);
}
