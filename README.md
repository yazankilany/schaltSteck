# SchaltSteck Web

Mobile-first Progressive Web App zur Elektro-Materialzählung.

## Dateien
- `index.html` – Seitenstruktur
- `style.css` – Gestaltung
- `app.js` – Zähler, Sondermaterial, lokales Speichern und PDF
- `manifest.json` – Installationsinformationen für PWA
- `service-worker.js` – Offline-Caching
- `icons/` – App-Symbole

## Lokal testen
Am einfachsten mit der VS-Code-Erweiterung **Live Server**:
1. Ordner `SchaltSteck_Web` in VS Code öffnen.
2. `index.html` rechts anklicken.
3. **Open with Live Server** wählen.

Alternativ im Projektordner einen lokalen Webserver starten:
```bash
python -m http.server 8000
```
Dann `http://localhost:8000` öffnen.

Hinweis: PDF-Erstellung benötigt beim ersten Laden eine Internetverbindung, weil jsPDF über ein CDN geladen wird. Die restliche App-Oberfläche und die Zählfunktion werden offline zwischengespeichert.

## Auf GitHub Pages veröffentlichen
1. Neues GitHub-Repository namens `SchaltSteck` erstellen.
2. Alle Dateien und den Ordner `icons` in das Repository hochladen (nicht den ZIP-Ordner selbst).
3. In GitHub: **Settings → Pages**.
4. Bei **Build and deployment** `Deploy from a branch` wählen.
5. Branch `main`, Ordner `/ (root)` wählen und speichern.
6. Warten, bis GitHub die veröffentlichte Website-URL anzeigt.

## Datenschutz
Eingaben werden mit `localStorage` nur im Browser des jeweiligen Geräts gespeichert. Sie werden nicht an GitHub hochgeladen oder zwischen Geräten synchronisiert. Browserdaten löschen kann diese gespeicherten Eingaben entfernen. Für echte Kundendaten das Gerät schützen und keine persönlichen Daten in öffentliche GitHub-Dateien schreiben.
