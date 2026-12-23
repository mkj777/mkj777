import { fonts, text, width, wrap, icon, svg, r, random } from "./svg.mjs";

// Farben aus dem Profilbild
export const themes = {
  dark: { ink: "#fbf7ff", quiet: "#a79bb3", idle: "#3b3446", outline: "#fbf7ff", link: "#a493ff", burst: ["#4a2bff", "#6a3dff", "#a02cc4", "#ff2a9b", "#2f6bff", "#ff3b5c"] },
  light: { ink: "#17061f", quiet: "#665870", idle: "#d5cddb", outline: "#17061f", link: "#3a16ff", burst: ["#3a16ff", "#5b2bff", "#961aab", "#e5148a", "#1f5bff", "#ef2347"] },
};

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n = (v) => v.toLocaleString("en-US");

// Jeder Splitter ist ein Tag. Links fliegt das Jahr aus dem Kopf des Profilbilds,
// rechts stehen die letzten 30 Tage geordnet als Balken.
export function header(data, theme, { w, compact }) {
  const c = themes[theme];
  const burstH = compact ? 190 : 250;
  const lineSize = compact ? 35 : 44;
  const claim = compact ? ["I build software", "that makes complex", "work simpler."] : ["I build software that", "makes complex work simpler."];
  const h = burstH + 34 + claim.length * lineSize * 1.08 + 14;
  const base = burstH;
  const origin = { x: compact ? -60 : -110, y: burstH * 1.12 };
  const k = compact ? 1.05 : 1.6;
  const rowW = compact ? w * 0.5 : 300;
  const step = rowW / 30;
  const days = data.days.slice(-365);
  const max = Math.max(1, ...days.map((d) => d.count));
  const oldMax = Math.max(1, ...days.slice(0, -30).map((d) => d.count));
  const rnd = random(777);
  const old = days.length - 30;
  const parts = [];
  days.forEach((d, i) => {
    const a = rnd(), b = rnd(), e = rnd(), f = rnd(), g = rnd();
    const recent = i >= old;
    const size = Math.sqrt(d.count / max);
    const force = Math.sqrt(Math.min(1, d.count / oldMax)); // in der Wolke zählt der Vergleich mit den Tagen dort
    const t = i / (old - 1);
    const chaos = recent ? 0 : 1 - smooth(0.35, 1.02, t);
    const loose = chaos > 0.25;
    const x = recent ? w - rowW + (i - old + 0.5) * step : lerp(-10, w - rowW - step * 0.4, Math.pow(t, 0.92)) + (a - 0.5) * 46 * chaos;
    // Wolke: steigt vom Kopf nach rechts oben und sinkt dann auf die Grundlinie
    const cloudY = lerp(burstH * 0.6, burstH * 0.42, smooth(0, 0.5, t));
    let y = recent ? base : lerp(base, cloudY + (b - 0.5) * burstH * lerp(0.7, 0.62, t), chaos);
    const len = recent ? Math.max(3, size * (burstH - 34)) : lerp(Math.max(3, size * (burstH - 34)), (12 + force * 105 + e * e * 50) * k * (d.count ? 1 : 0.5), chaos);
    const wide = recent ? step * 0.62 : lerp(1.7, (2.5 + f * 7 + force * 6) * k * (d.count ? 1 : 0.6), chaos);
    const radial = Math.atan2(y - origin.y, x - origin.x) + Math.PI / 2 + (e - 0.5) * 0.7;
    const angle = lerp(0, radial > Math.PI ? radial - 2 * Math.PI : radial, chaos);
    if (loose) y += Math.max(0, 4 - (y - len * 0.7 * Math.cos(angle))); // oben nichts abschneiden
    const color = d.count === 0 ? c.idle : c.burst[Math.floor(g * c.burst.length)];
    const lift = lerp(0, 0.3, chaos);
    // Splitter: hinten spitz, vorn breit; wird mit der Zeit zum Balken
    const tip = lerp(wide / 2, 0.2, chaos), y0 = len * lift, y1 = -len * (1 - lift), mid = lerp(y1, y1 * 0.06, chaos);
    const shape = `M${r(-tip)} ${r(y0)}L${r(-wide / 2)} ${r(mid)}L${r(lerp(-wide / 2, 0, chaos))} ${r(y1)}L${r(lerp(wide / 2, 0.2, chaos))} ${r(y1)}L${r(wide / 2)} ${r(mid)}L${r(tip)} ${r(y0)}Z`;
    const at = `transform="translate(${r(x)} ${r(y)}) rotate(${r((angle * 180) / Math.PI)})"`;
    const from = `--x:${r((origin.x - x) * 0.9)}px;--y:${r((origin.y - y) * 0.9)}px;animation-delay:${r(t * 0.45)}s`;
    const loud = loose && force > 0.62;
    let mark = `<path d="${shape}" fill="${color}"/>`;
    // Weiße Skizzenlinien, leicht versetzt, wie im Bild
    if (loose && a > 0.62) mark = `<path d="${shape}" fill="none" stroke="${c.outline}" stroke-width="1.3" transform="translate(${r(3 - f * 6)} ${r(2 - e * 4)})"/>` + (b > 0.4 ? mark : "");
    // Die stärksten Tage sind weiße Strahlen mit farbiger Kante
    if (loud) mark = `<path d="${shape}" fill="${color}" transform="translate(5 3)"/><path d="${shape}" fill="${c.outline}"/>`;
    if (loose && b > 0.86) mark += scribble(Math.floor(f * 5), c.outline);
    parts.push({ z: loose ? force : 2, s: `<g ${at}><g class="s" style="${from}">${mark}</g></g>` });
  });
  parts.sort((p, q) => p.z - q.z);
  const month = data.days.slice(-30).reduce((s, d) => s + d.count, 0);
  const cap = compact ? 13 : 14;
  const capY = base + 22;
  const style = `<style>.s{animation:f .9s cubic-bezier(.16,.9,.3,1) backwards}@keyframes f{from{transform:translate(var(--x),var(--y)) scale(.1);opacity:0}}@media(prefers-reduced-motion:reduce){.s{animation:none}}</style>`;
  const body = style + parts.map((p) => p.s).join("") +
    text(fonts.text, compact ? `${n(data.total)} in a year` : `${n(data.total)} contributions in a year, one shard per day`, 0, capY, cap, c.quiet) +
    text(fonts.text, `${n(month)} in the last 30 days`, w, capY, cap, c.quiet, "end") +
    claim.map((l, i) => text(fonts.display, l, -2, base + 34 + lineSize * (1.02 + i * 1.08), lineSize, c.ink)).join("");
  return svg(w, Math.ceil(h), `${claim.join(" ")} ${n(data.total)} contributions in the last year, ${n(month)} in the last 30 days.`, body);
}

function scribble(kind, color) {
  const d = ["M-6-6L6 6M6-6L-6 6", "M-3-7V7M4-7V7M-8-2H8M-8 4H8", "M0-7V7M-7 0H7", "M-6 6L-2-7L3 5L7-6", "M-6-6H5L-5 6H6"][kind];
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;
}

const when = (iso, today) => {
  const days = Math.round((Date.parse(today) - Date.parse(iso.slice(0, 10))) / 864e5);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return "in " + new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
};

export function facts(p, data) {
  const repo = data.repos[p.repo];
  if (!repo) return p.stack ?? "";
  const parts = repo.language ? [repo.language] : [];
  if (repo.release) parts.push(`${repo.release.tag.replace(/^v?/, "v")} released ${when(repo.release.date, data.today)}`);
  else parts.push(`last change ${when(repo.lastCommit, data.today)}`);
  return parts.join(", ");
}

const repoOf = (p, data) => data.repos[p.repo];
const sumUp = (list) => list.reduce((a, b) => a + b, 0);

export function card(p, data, theme, { w, lead }) {
  const c = themes[theme];
  const commits = lead ? repoOf(p, data).commits : [];
  const ic = lead ? 64 : 44, name = lead ? 40 : 25, size = lead ? 18 : 15.5, x = ic + (lead ? 20 : 14);
  const barsW = lead ? 330 : 0, h = lead ? 180 : 146, top = lead ? 14 : 8;
  const lines = wrap(fonts.text, p.text, size, w - barsW - (lead ? 50 : 6));
  const note = sumUp(commits) ? `${n(sumUp(commits))} commits in the last 30 days` : "";
  const max = Math.max(1, ...commits), by = 126, step = barsW / 30, rnd = random(31);
  const bars = commits.map((v, i) => {
    const bh = v ? Math.max(4, Math.sqrt(v / max) * 108) : 2;
    const col = c.burst[Math.floor(rnd() * c.burst.length)];
    return `<rect x="${r(w - barsW + (i + 0.19) * step)}" y="${r(by - bh)}" width="${r(step * 0.62)}" height="${r(bh)}" fill="${v ? col : c.idle}"/>`;
  }).join("");
  const body = icon(p.icon, 0, top, ic) +
    text(fonts.display, p.name, x, top + ic / 2 + name * 0.35, name, c.ink) +
    lines.map((l, i) => text(fonts.text, l, 0, top + ic + (lead ? 34 : 27) + i * size * 1.4, size, c.ink)).join("") +
    text(fonts.text, facts(p, data), 0, h - 10, 13.5, c.quiet) + bars +
    (lead ? text(fonts.text, note, w, h - 10, 13.5, c.quiet, "end") : "");
  return svg(w, h, `${p.name}: ${p.text} ${facts(p, data)}. ${note}`, body);
}

// Eigener Link auf die Website, sitzt in der Zeile mit den Fakten rechts an der Karte
export function siteLink(p, theme, { w, compact }) {
  const c = themes[theme], label = p.site.replace("https://", "");
  const y = compact ? 14 : 24;
  return svg(w, compact ? 42 : 34, label, text(fonts.text, label, 0, y, 13.5, c.link) + `<rect x="0" y="${y + 3}" width="${r(width(fonts.text, label, 13.5))}" height="1" fill="${c.link}"/>`);
}

// Zuletzt: neueste Versionen und Sprachen der gezeigten Projekte
export function recent(config, data, theme, { w, compact }) {
  const c = themes[theme];
  const colW = compact ? w : 380, x2 = compact ? 0 : 423, colR = compact ? w : w - x2, head = 25;
  const releases = config.projects.filter((p) => repoOf(p, data)?.release)
    .sort((a, b) => repoOf(b, data).release.date.localeCompare(repoOf(a, data).release.date)).slice(0, 3);
  let body = text(fonts.display, "Latest releases", 0, 30, head, c.ink);
  releases.forEach((p, i) => {
    const rel = repoOf(p, data).release, y = 66 + i * 30;
    const tag = rel.tag.replace(/^v?/, "v");
    body += text(fonts.bold, p.name, 0, y, 15.5, c.ink) + text(fonts.text, tag, 118, y, 15.5, c.ink) + text(fonts.text, when(rel.date, data.today).replace("in ", ""), colW, y, 15.5, c.quiet, "end");
  });
  const y2 = compact ? 66 + releases.length * 30 + 20 : 0;
  const sizes = {};
  for (const repo of Object.values(data.repos)) for (const l of repo.languages) sizes[l.name] = (sizes[l.name] ?? 0) + l.size;
  const total = sumUp(Object.values(sizes));
  const top = Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 4);
  body += text(fonts.display, "Written in", x2, y2 + 30, head, c.ink);
  let x = x2;
  top.forEach(([name, size], i) => {
    const bw = (size / total) * colR, col = [c.burst[0], c.burst[3], c.burst[4], c.burst[2]][i];
    body += `<rect x="${r(x)}" y="${y2 + 52}" width="${r(Math.max(2, bw - 3))}" height="18" fill="${col}"/>`;
    x += bw;
    const lx = x2 + (i % 2) * (colR / 2), ly = y2 + 99 + Math.floor(i / 2) * 28;
    body += `<rect x="${r(lx)}" y="${ly - 11}" width="11" height="11" fill="${col}"/>` + text(fonts.bold, name, lx + 20, ly, 15.5, c.ink) +
      text(fonts.text, `${Math.round((size / total) * 100)}%`, lx + 26 + width(fonts.bold, name, 15.5), ly, 15.5, c.quiet);
  });
  if (total > sumUp(top.map((t) => t[1]))) body += `<rect x="${r(x)}" y="${y2 + 52}" width="${r(x2 + colR - x)}" height="18" fill="${c.idle}"/>`;
  return svg(w, y2 + 144, `Latest releases: ${releases.map((p) => `${p.name} ${repoOf(p, data).release.tag}`).join(", ")}. Written in ${top.map(([l, s]) => `${l} ${Math.round((s / total) * 100)}%`).join(", ")}.`, body);
}
