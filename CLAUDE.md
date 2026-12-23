# GitHub-Profil

- Das README auf `main` erscheint oben auf https://github.com/mkj777. Ein Merge ist sofort öffentlich.
- `README.md` ist erzeugt. Projekte, Texte und Reihenfolge stehen in `projects.json`, die Zeichnung in `scripts/draw.mjs`.
- Die Bilder liegen nicht auf `main`, sondern auf dem Branch `output`. `update.yml` überschreibt ihn alle sechs Stunden und nach jedem Merge. Ein PR zeigt sein neues Design deshalb nicht auf github.com, dafür gibt es `scripts/preview.mjs`.
- Nur öffentliche Daten. Projekte mit privatem Repo bekommen in `projects.json` kein `repo`, nur `site`.
- Farben und Splitter kommen aus dem Profilbild. Ändert sich das Bild, passt das Design nicht mehr.
