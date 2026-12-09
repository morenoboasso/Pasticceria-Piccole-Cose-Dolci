// Accesso ai contenuti del sito, letti da src/data/content.json.
// Il JSON viene validato a ogni build: se c'è un errore (campo mancante, foto inesistente…)
// la build si ferma con un messaggio che indica esattamente cosa correggere.
import { existsSync } from 'node:fs';
import { z } from 'zod';
import raw from '../data/content.json';

const CATEGORIES = ['Dolci', 'Salato', 'Torte', 'Speciali'] as const;
export type Category = (typeof CATEGORIES)[number];

const timeRange = z.string().regex(/^$|^\d{2}:\d{2}-\d{2}:\d{2}$/, 'usa il formato "08:00-12:30" o "" se chiuso');

// Campi facoltativi con valori predefiniti: per un prodotto bastano category, name e photo.
const ProductSchema = z.object({
  visible: z.boolean().default(true),
  category: z.enum(CATEGORIES),
  section: z.string().default(''),
  name: z.string().min(1),
  description: z.string().default(''),
  curiosity: z.string().default(''),
  /** percorso dentro public/assets, es. "dolci/baci.webp" */
  photo: z.string().min(1),
  customizable: z.boolean().default(false),
  lactoseFree: z.boolean().default(false),
  glutenFree: z.boolean().default(false),
  order: z.number().default(9999),
});

const SectionSchema = z.object({
  visible: z.boolean().default(true),
  name: z.string().min(1),
  emoji: z.string().default(''),
  /** gg/mm */
  date: z.string().regex(/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])$/, 'usa il formato gg/mm, es. "25/12"'),
});

const ContentSchema = z.object({
  products: z.array(ProductSchema),
  sections: z.array(SectionSchema),
  faq: z.array(z.object({
    question: z.string().min(1),
    /** può contenere i segnaposto [orari] e [indirizzo] */
    answer: z.string().min(1),
    showContacts: z.boolean().default(false),
    order: z.number().default(9999),
  })),
  info: z.object({
    telefono: z.string().min(1),
    whatsapp: z.string().min(1),
    email: z.string().default(''),
    indirizzo: z.string().min(1),
    cap: z.string().min(1),
    citta: z.string().min(1),
    provincia: z.string().min(1),
    facebook: z.string().default(''),
    instagram: z.string().default(''),
    /** se compilato, mostra un banner in alto su tutte le pagine (es. ferie) */
    avviso: z.string().default(''),
  }).catchall(z.string()),
  hours: z.array(z.object({ day: z.string().min(1), morning: timeRange, afternoon: timeRange })),
  reviews: z.array(z.object({ author: z.string().min(1), text: z.string().min(1) })),
  allergens: z.array(z.object({
    category: z.string().min(1),
    product: z.string().min(1),
    ingredients: z.string().default(''),
    /** numeri della legenda separati da spazio, es. "1 3 7" */
    allergens: z.string().default(''),
  })),
}).superRefine((c, ctx) => {
  const sections = new Set(c.sections.map((s) => s.name.toLowerCase()));
  c.products.forEach((p, i) => {
    if (!existsSync(`public/assets/${p.photo}`)) {
      ctx.addIssue({ code: 'custom', path: ['products', i, 'photo'], message: `"${p.name}": la foto public/assets/${p.photo} non esiste` });
    }
    if (p.category === 'Speciali' && !sections.has(p.section.toLowerCase())) {
      ctx.addIssue({ code: 'custom', path: ['products', i, 'section'], message: `"${p.name}": la sezione "${p.section}" non esiste in "sections"` });
    }
  });
});

function load() {
  const result = ContentSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Errori in src/data/content.json:\n${lines.join('\n')}`);
  }
  return result.data;
}

const content = load();

export type Product = z.infer<typeof ProductSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Hours = (typeof content.hours)[number];

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

const products = content.products;
export const info = content.info;
export const hours = content.hours;
export const reviews = content.reviews;
export const allergens = content.allergens;
export const faq = content.faq.slice().sort(byOrder);

export const photoUrl = (photo: string) => `/assets/${photo}`;

export function getProducts(category: Category): Product[] {
  return products.filter((p) => p.visible && p.category === category).sort(byOrder);
}

/** URL-friendly id: "Festa del Papà" → "festa-del-papa" */
export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Giorni mancanti alla prossima ricorrenza di una data gg/mm. */
export function daysUntil(date: string, today = new Date()): number {
  const [d, m] = date.split('/').map(Number);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < start) next = new Date(today.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - start.getTime()) / 86_400_000);
}

export function getSpecialSections() {
  const specials = getProducts('Speciali');
  return content.sections
    .filter((s) => s.visible)
    .map((s) => ({
      ...s,
      id: slugify(s.name),
      products: specials.filter((p) => p.section.toLowerCase() === s.name.toLowerCase()),
    }))
    .filter((s) => s.products.length > 0)
    .sort((a, b) => daysUntil(a.date) - daysUntil(b.date));
}

// ---------- contatti ----------
const digits = (s = '') => s.replace(/[^\d+]/g, '');
const intl = (s = '') => {
  const d = digits(s).replace(/^\+/, '');
  return d.startsWith('39') ? d : `39${d}`;
};

export const contacts = {
  phone: info.telefono,
  phoneHref: `tel:+${intl(info.telefono)}`,
  whatsapp: info.whatsapp,
  whatsappHref: `https://api.whatsapp.com/send?phone=${intl(info.whatsapp)}`,
  email: info.email,
  address: `${info.indirizzo}, ${info.cap} ${info.citta} (${info.provincia})`,
  facebook: info.facebook,
  instagram: info.instagram,
  notice: info.avviso?.trim() ?? '',
};

// ---------- orari ----------
const fmt = (range: string) => range.replace(/:00(?=-|$)/g, '').replace('-', '–');

export function hoursLabel(h: Hours): string {
  const parts = [h.morning, h.afternoon].filter(Boolean).map(fmt);
  return parts.length ? parts.join(', ') : 'Chiuso';
}

const SCHEMA_DAYS: Record<string, string> = {
  lunedi: 'Mo', martedi: 'Tu', mercoledi: 'We', giovedi: 'Th', venerdi: 'Fr', sabato: 'Sa', domenica: 'Su',
};

/** Orari nel formato schema.org (es. "Tu 08:00-12:30,15:30-19:00"). */
export function schemaOpeningHours(): string[] {
  return hours
    .map((h) => {
      const code = SCHEMA_DAYS[slugify(h.day)];
      const ranges = [h.morning, h.afternoon].filter(Boolean);
      return code && ranges.length ? `${code} ${ranges.join(',')}` : null;
    })
    .filter((x): x is string => !!x);
}

// ---------- FAQ ----------
/** Sostituisce i segnaposto [orari] e [indirizzo] nelle risposte FAQ. */
export function faqAnswerText(answer: string): string {
  return answer
    .replace(/\[orari\]/gi, hours.map((h) => `${h.day}: ${hoursLabel(h)}`).join('\n'))
    .replace(/\[indirizzo\]/gi, contacts.address);
}
