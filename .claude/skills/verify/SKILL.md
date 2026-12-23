---
name: verify
description: Profil-README bauen, im echten GitHub-Profil ansehen und Bilder davon machen
---

# Profil ansehen

Braucht `gh` (angemeldet), `pnpm` und `playwright-cli`.

```bash
pnpm install
GITHUB_TOKEN=$(gh auth token) pnpm build   # echte öffentliche Daten, schreibt dist/ und README.md
node scripts/preview.mjs <zielordner>      # dunkel.png, hell.png, handy.png
scripts/check.sh
```

`preview.mjs` öffnet das öffentliche Profil ohne Anmeldung, ersetzt dort das README durch das aus dem Ordner und liefert die Bilder aus `dist/`. Fehlt ein Bild, bricht es ab. Auf den Bildern sind nur öffentliche Daten, sie dürfen in den PR.

Darauf achten: Wolke und Balken im Kopf, kein abgeschnittener Text, zwei Karten nebeneinander am Desktop und eine am Handy, die dunkle Fassung im dunklen Profil.

Hat sich `README.md` nur geändert, weil ein anderes Projekt gerade aktiver ist, gehört das nicht in den PR.
