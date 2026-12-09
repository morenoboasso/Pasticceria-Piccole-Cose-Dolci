# Pasticceria Piccole Cose Dolci: sito web

Sito della pasticceria "Piccole Cose Dolci" di Moncalieri (TO): https://piccole-cose-dolci.it/

## Come funziona

```
Google Sheet (contenuti) ──npm run sync──▶ src/data/content.json ──astro build──▶ dist/ ──▶ GitHub Pages
```

- **Contenuti** (prodotti, festività, FAQ, orari, contatti, recensioni, allergeni): si gestiscono in un Google Sheet. Configurazione e guida per i titolari in [`google-sheet/README.md`](google-sheet/README.md).
- **`scripts/sync-sheet.mjs`**: legge il foglio, valida le righe (zod), scarica e ottimizza le foto da Drive e scrive `src/data/content.json`. Le righe non valide vengono saltate con un avviso. Se il foglio non risponde, restano i dati precedenti.
- **Astro** genera HTML statico. Gli URL restano quelli originali (`/salato.html`, `/torte.html`…).
- **GitHub Actions** (`.github/workflows/deploy.yml`) ricostruisce e pubblica il sito in tre casi: push su `main`, pulsante "Pubblica sito" nel foglio, ogni notte.

## Sviluppo

```bash
npm install
npm run dev          # http://localhost:4321 con i dati di src/data/content.json
npm run sync         # aggiorna content.json dal foglio (serve SHEET_ID in .env)
npm run build        # sync + build
npm run preview
```

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/layouts/BaseLayout.astro` | `<head>` unico: SEO, Google Analytics + Consent Mode v2, AdSense, JSON-LD |
| `src/components/` | Navbar, Footer, card/griglia/filtri/modale prodotti, FAQ, banner cookie |
| `src/pages/` | Una pagina per URL |
| `src/lib/content.ts` | Accesso ai dati e helper (orari, contatti, festività) |
| `src/styles/global.css` | Stile del sito |
| `public/` | Asset statici (foto, favicon, CNAME, ads.txt, robots.txt) |
| `public/assets/30/` | Foto dei 30 anni: aggiungi o togli file e lo slideshow si aggiorna da solo |

## Tech stack

Astro, Bootstrap 5.3, Google Sheets, GitHub Actions, GitHub Pages.

## Autore

- [@morenoboasso](https://www.github.com/morenoboasso)
