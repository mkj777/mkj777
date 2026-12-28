// Zeigt das README aus diesem Ordner im echten öffentlichen Profil und macht Bilder davon.
// Aufruf: node scripts/preview.mjs [zielordner], danach liegen dort dunkel.png, hell.png und handy.png.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { user } = JSON.parse(readFileSync(join(root, "projects.json")));
const target = resolve(process.argv[2] ?? join(tmpdir(), "profil-vorschau"));
mkdirSync(target, { recursive: true });

const html = execFileSync("gh", ["api", "markdown", "-f", "mode=gfm", "-F", `text=@${join(root, "README.md")}`], { encoding: "utf8" });
const code = `async page => {
  const views = [["dunkel", "dark", 1280, 1400], ["hell", "light", 1280, 1400], ["handy", "dark", 390, 2200]];
  const ready = [];
  await Promise.all(views.map(async ([name, colorScheme, width, height]) => {
    const p = await page.context().newPage();
    await p.route("https://raw.githubusercontent.com/${user}/${user}/output/*", r =>
      r.fulfill({ path: ${JSON.stringify(join(root, "dist") + "/")} + r.request().url().split("/").pop(), contentType: "image/svg+xml" })
        .catch(() => r.abort())); // das alte README lädt noch Bilder von Projekten, die es hier nicht mehr gibt
    await p.setViewportSize({ width, height });
    await p.emulateMedia({ colorScheme });
    await p.goto("https://github.com/${user}", { waitUntil: "load" });
    await p.waitForSelector(".profile-readme article");
    const broken = await p.evaluate(async html => {
      const box = document.querySelector(".profile-readme article");
      box.innerHTML = html;
      const images = [...box.querySelectorAll("img")];
      await Promise.all(images.map(i => i.decode().catch(() => {})));
      return images.filter(i => !i.naturalWidth).map(i => i.currentSrc);
    }, ${JSON.stringify(html)});
    if (broken.length) throw new Error("Bilder fehlen: " + broken.join(", "));
    ready.push([p, name]);
  }));
  // Im Hintergrund stehen Animationen still. Deshalb jede Seite einzeln nach vorn holen und die Splitter landen lassen.
  for (const [p, name] of ready) {
    await p.bringToFront();
    await p.waitForTimeout(1800);
    await p.screenshot({ path: ${JSON.stringify(target + "/")} + name + ".png" });
    await p.close();
  }
}`;
const file = join(target, "preview.js");
writeFileSync(file, code);
// Unter Windows ist playwright-cli ein Skript und braucht eine Shell.
const cli = (...args) => execFileSync(`playwright-cli -s=profil-${process.pid} ${args.map((a) => `"${a}"`).join(" ")}`, { shell: true, encoding: "utf8", cwd: target });
cli("open", "about:blank");
try {
  const out = cli("run-code", `--filename=${file}`);
  if (/### Error/.test(out)) throw new Error(out);
} finally {
  cli("close");
}
console.log(`Bilder in ${target}`);
