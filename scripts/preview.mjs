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
  await Promise.all(views.map(async ([name, colorScheme, width, height]) => {
    const p = await page.context().newPage();
    await p.route("https://raw.githubusercontent.com/${user}/${user}/output/*", r =>
      r.fulfill({ path: ${JSON.stringify(join(root, "dist") + "/")} + r.request().url().split("/").pop(), contentType: "image/svg+xml" }));
    await p.setViewportSize({ width, height });
    await p.emulateMedia({ colorScheme });
    await p.goto("https://github.com/${user}", { waitUntil: "load" });
    const broken = await p.evaluate(async html => {
      document.querySelector(".profile-readme")?.remove();
      const box = document.createElement("div");
      box.className = "Box mt-4 profile-readme";
      box.innerHTML = '<div class="Box-body p-4"><div class="text-mono text-small mb-3">${user}/README.md</div><article class="markdown-body entry-content container-lg f5">' + html + "</article></div>";
      const pinned = document.querySelector(".js-pinned-items-reorder-container");
      pinned.parentElement.insertBefore(box, pinned);
      const images = [...box.querySelectorAll("img")];
      await Promise.all(images.map(i => i.decode().catch(() => {})));
      return images.filter(i => !i.naturalWidth).map(i => i.currentSrc);
    }, ${JSON.stringify(html)});
    if (broken.length) throw new Error("Bilder fehlen: " + broken.join(", "));
    await p.waitForTimeout(1800); // die Splitter fliegen noch
    await p.screenshot({ path: ${JSON.stringify(target + "/")} + name + ".png" });
    await p.close();
  }));
}`;
const file = join(target, "preview.js");
writeFileSync(file, code);
// Unter Windows ist playwright-cli ein Skript und braucht eine Shell.
const cli = (...args) => execFileSync(`playwright-cli -s=profil ${args.map((a) => `"${a}"`).join(" ")}`, { shell: true, encoding: "utf8", cwd: target });
cli("open", "about:blank");
try {
  const out = cli("run-code", `--filename=${file}`);
  if (/### Error/.test(out)) throw new Error(out);
} finally {
  cli("close");
}
console.log(`Bilder in ${target}`);
