# Pasticceria Piccole Cose Dolci: sito web

Sito della pasticceria "Piccole Cose Dolci" di Moncalieri (TO): https://piccole-cose-dolci.it/

## Come funziona

```
src/data/content.json ──astro build (con validazione)──▶ dist/ ──GitHub Actions──▶ GitHub Pages
```

- **Tutti i contenuti** stanno in `src/data/content.json`: prodotti, festività, FAQ, contatti, orari, recensioni, allergeni.
- **A ogni build il JSON viene validato** (`src/lib/content.ts`). Se manca un campo, una foto non esiste o una data è scritta male, la build si ferma e indica cosa correggere.
- **Astro** genera HTML statico. Gli URL restano quelli originali (`/salato.html`, `/torte.html`…).
- **GitHub Actions** (`.github/workflows/deploy.yml`) pubblica a ogni push su `main`. Si può anche lanciare a mano dalla scheda Actions.

## Modificare i contenuti

### Aggiungere un prodotto
1. Metti la foto in `public/assets/<cartella>/` (es. `public/assets/dolci/`), meglio in formato `.webp`, circa 800px.
2. Aggiungi un oggetto in `products`:

```json
{
  "category": "Dolci",
  "name": "Bignè al limone",
  "description": "Ingredienti: Burro, Farina, Uova, Crema al limone.",
  "curiosity": "Testo che compare cliccando sul prodotto.",
  "photo": "dolci/bignelimone.webp",
  "lactoseFree": true
}
```

| Campo | Obbligatorio | Note |
|---|---|---|
| `category` | sì | `Dolci`, `Salato`, `Torte`, `Speciali` |
| `name` | sì | |
| `photo` | sì | percorso dentro `public/assets/` |
| `section` | solo per `Speciali` | nome di una festività in `sections` |
| `description`, `curiosity` | no | |
| `customizable` | no | targhetta "PERSONALIZZABILE" |
| `lactoseFree` | no | "Con ingredienti senza lattosio" (non certificato) |
| `glutenFree` | no | "Senza glutine su richiesta" |
| `visible` | no (default `true`) | `false` nasconde il prodotto senza cancellarlo |
| `order` | no | ordine nella pagina; senza `order` il prodotto va in fondo |

### Altri contenuti
- **Festività** (`sections`): `name`, `emoji`, `date` in formato `gg/mm`. La pagina Speciali mostra per prima la festa più vicina.
- **FAQ** (`faq`): nella risposta puoi usare i segnaposto `[orari]` e `[indirizzo]`. Con `showContacts: true` sotto la risposta compaiono telefono e WhatsApp.
- **Contatti** (`info`): telefono, WhatsApp, email, indirizzo, social.
  - `avviso`: se compilato, mostra un banner in alto su tutte le pagine (es. ferie).
  - `intro_dolci`, `testo_dolci` (e `_salato`, `_torte`, `_speciali`): sostituiscono i testi descrittivi predefiniti, che stanno in `src/lib/texts.ts`.
- **Orari** (`hours`): `"08:00-12:30"`, oppure `""` se chiuso.
- **Foto dei 30 anni**: basta aggiungere o togliere file in `public/assets/30/`.

## Sviluppo

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # build + validazione dei contenuti
npm run preview
npm run check     # controllo dei tipi
```

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/data/content.json` | Contenuti del sito |
| `src/lib/content.ts` | Validazione del JSON e helper (orari, contatti, festività) |
| `src/lib/texts.ts` | Testi descrittivi delle pagine prodotto |
| `src/layouts/BaseLayout.astro` | `<head>` unico: SEO, Google Analytics + Consent Mode v2, AdSense, JSON-LD |
| `src/components/` | Navbar, Footer, card/griglia/filtri/modale prodotti, FAQ, banner cookie |
| `src/pages/` | Una pagina per URL |
| `src/styles/global.css` | Stile |
| `public/` | Asset statici (foto, favicon, CNAME, ads.txt, robots.txt) |

## Tech stack

Astro, Bootstrap 5.3, GitHub Actions, GitHub Pages.

## Autore

- [@morenoboasso](https://www.github.com/morenoboasso)
