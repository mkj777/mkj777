// Kleine Helfer zum Zeichnen. Text wird zu Pfaden, weil GitHub in Bildern keine Webfonts lädt.
import { readFileSync } from "node:fs";
import opentype from "opentype.js";

const root = new URL("../", import.meta.url);
export const loadFont = (url) => {
  const b = readFileSync(url);
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
export const fonts = {
  display: loadFont(new URL("fonts/Archivo-SemiExpanded-ExtraBold.ttf", root)),
  bold: loadFont(new URL("fonts/Archivo-Bold.ttf", root)),
  text: loadFont(new URL("fonts/Archivo-Medium.ttf", root)),
};

export const r = (n) => Math.round(n * 10) / 10;
export const width = (font, s, size) => font.getAdvanceWidth(s, size);

export function text(font, s, x, y, size, fill, anchor = "start") {
  const w = width(font, s, size);
  const x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
  return `<path fill="${fill}" d="${font.getPath(s, x0, y, size).toPathData(1)}"/>`;
}

// Bricht um und gleicht die Zeilen an, damit kein einzelnes Wort übrig bleibt.
export function wrap(font, s, size, max) {
  const count = breakLines(font, s, size, max).length;
  while (max > size * 6 && breakLines(font, s, size, max - 4).length === count) max -= 4;
  return breakLines(font, s, size, max);
}

function breakLines(font, s, size, max) {
  const lines = [""];
  for (const word of s.split(" ")) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (width(font, next, size) > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

export function icon(file, x, y, size) {
  const mime = file.endsWith(".svg") ? "image/svg+xml" : "image/png";
  const data = readFileSync(new URL(`icons/${file}`, root)).toString("base64");
  const id = file.replace(/\W/g, "");
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.22}"/></clipPath><image clip-path="url(#${id})" x="${x}" y="${y}" width="${size}" height="${size}" href="data:${mime};base64,${data}"/>`;
}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
export const svg = (w, h, title, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(title)}</title>${body}</svg>\n`;

// Fester Zufall: Das Bild ändert sich nur, wenn sich die Daten ändern.
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
