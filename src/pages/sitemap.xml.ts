import type { APIRoute } from 'astro';

const pages: [path: string, priority: string][] = [
  ['/', '1.00'],
  ['/salato.html', '0.80'],
  ['/torte.html', '0.80'],
  ['/speciali.html', '0.80'],
  ['/chi-siamo.html', '0.80'],
  ['/contatti.html', '0.64'],
  ['/ingredienti.html', '0.64'],
  ['/cookie-policy.html', '0.50'],
  ['/privacy_policy.html', '0.50'],
];

export const GET: APIRoute = ({ site }) => {
  const lastmod = new Date().toISOString();
  const urls = pages
    .map(([path, priority]) => `  <url><loc>${new URL(path, site)}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`)
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
