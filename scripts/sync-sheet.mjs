// Scarica i contenuti dal Google Sheet, li valida e scrive src/data/content.json.
// Se il foglio non è raggiungibile o un tab è vuoto/rotto, mantiene i dati precedenti:
// il sito non si rompe mai per un errore nel foglio.
//
// Uso: SHEET_ID=<id del foglio> node scripts/sync-sheet.mjs
// Il foglio deve essere condiviso come "Chiunque abbia il link: Visualizzatore".
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import Papa from 'papaparse';
import sharp from 'sharp';
import { z } from 'zod';

const CONTENT_PATH = 'src/data/content.json';
const ASSETS_DIR = 'public/assets';
const REMOTE_DIR = `${ASSETS_DIR}/remote`;
const PLACEHOLDER = 'placeholder.webp';
const isCI = !!process.env.GITHUB_ACTIONS;

try { process.loadEnvFile?.(); } catch { /* nessun .env: ok */ }
const SHEET_ID = process.env.SHEET_ID;

const warnings = [];
const warn = (msg) => {
  warnings.push(msg);
  console.warn(isCI ? `::warning::${msg}` : `⚠️  ${msg}`);
};

// ---------- normalizzazione valori ----------
const TRUE_VALUES = new Set(['true', 'vero', 'si', 'sì', 'x', '✓', '✔', '1', 'yes']);
const bool = z.preprocess(
  (v) => TRUE_VALUES.has(String(v ?? '').trim().toLowerCase()),
  z.boolean(),
);
const text = z.preprocess((v) => String(v ?? '').replace(/\r/g, '').trim(), z.string());
const requiredText = text.pipe(z.string().min(1, 'campo obbligatorio vuoto'));
const order = z.preprocess((v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 9999;
}, z.number());
const dayMonth = z.preprocess((v) => {
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); // 2026-12-25
  if (m) return `${m[3].padStart(2, '0')}/${m[2].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/\-.](\d{1,2})(?:[/\-.]\d{2,4})?$/); // 25/12, 25-12, 25/12/2026
  if (m) return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}`;
  return s;
}, z.string().refine((s) => {
  const m = s.match(/^(\d{2})\/(\d{2})$/);
  return !!m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12;
}, 'data non valida (usa gg/mm, es. 25/12)'));
const timeRange = z.preprocess(
  (v) => String(v ?? '').trim().replace(/\s/g, '').replace(/[–—]/g, '-').replace(/\./g, ':'),
  z.string().regex(/^$|^\d{1,2}(:\d{2})?-\d{1,2}(:\d{2})?$/, 'orario non valido (es. 08:00-12:30)'),
).transform((s) => s && s.split('-').map((t) => {
  const [h, m = '00'] = t.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}).join('-'));

const CATEGORIES = ['Dolci', 'Salato', 'Torte', 'Speciali'];

// ---------- tab del foglio: nome tab, colonne (intestazione → chiave), schema ----------
const TABS = {
  products: {
    tab: 'Prodotti',
    columns: {
      visibile: 'visible', categoria: 'category', sezione: 'section', nome: 'name',
      descrizione: 'description', curiosita: 'curiosity', foto: 'photo',
      personalizzabile: 'customizable', 'senza lattosio': 'lactoseFree',
      'senza glutine': 'glutenFree', ordine: 'order',
    },
    schema: z.object({
      visible: bool, category: z.preprocess(
        (v) => CATEGORIES.find((c) => c.toLowerCase() === String(v ?? '').trim().toLowerCase()) ?? v,
        z.enum(CATEGORIES, { error: `categoria non valida (usa ${CATEGORIES.join(', ')})` }),
      ),
      section: text, name: requiredText, description: text, curiosity: text, photo: text,
      customizable: bool, lactoseFree: bool, glutenFree: bool, order,
    }).refine((p) => p.category !== 'Speciali' || p.section, {
      message: 'i prodotti "Speciali" devono avere una Sezione', path: ['section'],
    }),
    label: (r) => r.name,
  },
  sections: {
    tab: 'Sezioni speciali',
    columns: { visibile: 'visible', nome: 'name', emoji: 'emoji', data: 'date' },
    schema: z.object({ visible: bool, name: requiredText, emoji: text, date: dayMonth }),
    label: (r) => r.name,
  },
  faq: {
    tab: 'FAQ',
    columns: { domanda: 'question', risposta: 'answer', 'mostra contatti': 'showContacts', ordine: 'order' },
    schema: z.object({ question: requiredText, answer: requiredText, showContacts: bool, order }),
    label: (r) => r.question,
  },
  info: {
    tab: 'Info',
    columns: { chiave: 'key', valore: 'value' },
    schema: z.object({ key: requiredText, value: text }),
    label: (r) => r.key,
  },
  hours: {
    tab: 'Orari',
    columns: { giorno: 'day', mattina: 'morning', pomeriggio: 'afternoon' },
    schema: z.object({ day: requiredText, morning: timeRange, afternoon: timeRange }),
    label: (r) => r.day,
  },
  reviews: {
    tab: 'Recensioni',
    columns: { nome: 'author', testo: 'text' },
    schema: z.object({ author: requiredText, text: requiredText }),
    label: (r) => r.author,
  },
  allergens: {
    tab: 'Allergeni',
    columns: { categoria: 'category', prodotto: 'product', ingredienti: 'ingredients', allergeni: 'allergens' },
    schema: z.object({ category: requiredText, product: requiredText, ingredients: text, allergens: text }),
    label: (r) => r.product,
  },
};

const normHeader = (h) => String(h).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

async function fetchTab(tab) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const csv = await res.text();
  if (csv.trimStart().startsWith('<')) throw new Error('il foglio non è condiviso pubblicamente');
  return Papa.parse(csv, { header: true, skipEmptyLines: 'greedy' });
}

async function loadTab(key, previous) {
  const { tab, columns, schema, label } = TABS[key];
  let parsed;
  try {
    parsed = await fetchTab(tab);
  } catch (e) {
    warn(`Tab "${tab}": impossibile leggerlo (${e.message}). Uso i dati precedenti.`);
    return previous;
  }
  const headers = (parsed.meta.fields ?? []).map(normHeader);
  const missing = Object.keys(columns).filter((c) => !headers.includes(c));
  if (missing.length) {
    warn(`Tab "${tab}": mancano le colonne ${missing.join(', ')}. Uso i dati precedenti.`);
    return previous;
  }
  const rows = [];
  parsed.data.forEach((raw, i) => {
    const row = {};
    for (const [h, v] of Object.entries(raw)) {
      const k = columns[normHeader(h)];
      if (k) row[k] = v;
    }
    if (Object.values(row).every((v) => !String(v ?? '').trim() || /^false$/i.test(String(v).trim()))) return; // riga vuota
    const result = schema.safeParse(row);
    if (!result.success) {
      const why = result.error.issues.map((iss) => `${iss.path.join('.') || 'riga'}: ${iss.message}`).join('; ');
      warn(`Tab "${tab}", riga ${i + 2} (${label(row) || 'senza nome'}): saltata → ${why}`);
      return;
    }
    rows.push(result.data);
  });
  if (!rows.length && previous?.length) {
    warn(`Tab "${tab}": nessuna riga valida. Uso i dati precedenti.`);
    return previous;
  }
  console.log(`✓ ${tab}: ${rows.length} righe`);
  return rows;
}

// ---------- foto ----------
function driveId(url) {
  const m = url.match(/\/d\/([\w-]{20,})/) || url.match(/[?&]id=([\w-]{20,})/);
  return m?.[1];
}

async function resolvePhoto(photo, name) {
  if (!photo) {
    warn(`"${name}": nessuna foto, uso il segnaposto.`);
    return PLACEHOLDER;
  }
  if (!/^https?:\/\//i.test(photo)) {
    const rel = photo.replace(/^\/?(public\/)?assets\//, '');
    if (existsSync(`${ASSETS_DIR}/${rel}`)) return rel;
    warn(`"${name}": foto "${photo}" non trovata, uso il segnaposto.`);
    return PLACEHOLDER;
  }
  const id = driveId(photo);
  const fileName = `${id ?? createHash('sha1').update(photo).digest('hex').slice(0, 16)}.webp`;
  const target = `${REMOTE_DIR}/${fileName}`;
  if (existsSync(target)) return `remote/${fileName}`;
  const downloadUrl = id ? `https://drive.google.com/uc?export=download&id=${id}` : photo;
  try {
    const res = await fetch(downloadUrl, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') ?? '';
    if (!type.startsWith('image/')) throw new Error('il link non è un\'immagine pubblica (controlla la condivisione)');
    const buf = Buffer.from(await res.arrayBuffer());
    mkdirSync(REMOTE_DIR, { recursive: true });
    await sharp(buf).rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 }).toFile(target);
    console.log(`  ↓ foto "${name}" scaricata`);
    return `remote/${fileName}`;
  } catch (e) {
    warn(`"${name}": impossibile scaricare la foto (${e.message}), uso il segnaposto.`);
    return PLACEHOLDER;
  }
}

// ---------- main ----------
const previous = JSON.parse(readFileSync(CONTENT_PATH, 'utf8'));

if (!SHEET_ID) {
  console.log('SHEET_ID non impostato: uso src/data/content.json così com\'è.');
  process.exit(0);
}

const next = { ...previous };
for (const key of Object.keys(TABS)) {
  const prevValue = key === 'info'
    ? Object.entries(previous.info ?? {}).map(([k, value]) => ({ key: k, value }))
    : previous[key];
  next[key] = await loadTab(key, prevValue);
}
next.info = Object.fromEntries(next.info.map(({ key, value }) => [normHeader(key).replace(/\s+/g, '_'), value]));

const sectionNames = new Set(next.sections.map((s) => s.name.toLowerCase()));
for (const p of next.products) {
  if (p.category === 'Speciali' && !sectionNames.has(p.section.toLowerCase())) {
    warn(`"${p.name}": la sezione "${p.section}" non esiste nel tab "Sezioni speciali", il prodotto non verrà mostrato.`);
  }
  p.photo = await resolvePhoto(p.photo, p.name);
}

const out = JSON.stringify(next, null, 2) + '\n';
if (out !== readFileSync(CONTENT_PATH, 'utf8')) {
  writeFileSync(CONTENT_PATH, out);
  console.log('✓ content.json aggiornato');
} else {
  console.log('✓ nessuna modifica nei contenuti');
}
console.log(warnings.length ? `Completato con ${warnings.length} avvisi.` : 'Completato senza avvisi.');
