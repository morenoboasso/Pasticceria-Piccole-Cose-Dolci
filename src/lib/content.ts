// Accesso ai contenuti del sito (generati da scripts/sync-sheet.mjs a partire dal Google Sheet).
import content from '../data/content.json';

export type Category = 'Dolci' | 'Salato' | 'Torte' | 'Speciali';

export interface Product {
  visible: boolean;
  category: Category;
  section: string;
  name: string;
  description: string;
  curiosity: string;
  photo: string;
  customizable: boolean;
  lactoseFree: boolean;
  glutenFree: boolean;
  order: number;
}

export interface Section {
  visible: boolean;
  name: string;
  emoji: string;
  /** gg/mm */
  date: string;
}

export interface Faq { question: string; answer: string; showContacts: boolean; order: number }
export interface Hours { day: string; morning: string; afternoon: string }
export interface Review { author: string; text: string }
export interface Allergen { category: string; product: string; ingredients: string; allergens: string }

const products = content.products as Product[];

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

export const info = content.info as Record<string, string>;
export const hours = content.hours as Hours[];
export const reviews = content.reviews as Review[];
export const allergens = content.allergens as Allergen[];
export const faq = (content.faq as Faq[]).slice().sort(byOrder);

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
  return (content.sections as Section[])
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
