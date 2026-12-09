// Testi descrittivi delle pagine (utili per SEO e per l'approvazione AdSense).
// Ogni testo si può sovrascrivere in src/data/content.json, dentro "info", con la chiave indicata
// (es. intro_dolci). Paragrafi separati da una riga vuota.
import { info } from './content';

export type PageKey = 'dolci' | 'salato' | 'torte' | 'speciali';

const DEFAULTS: Record<`${'intro' | 'testo'}_${PageKey}`, string> = {
  intro_dolci:
    'Pasticcini freschi, mignon e dolcetti preparati ogni giorno nel nostro laboratorio artigianale di Moncalieri: dai bignè farciti alle tartellette di frutta, fino ai classici della tradizione piemontese.',
  testo_dolci: `Piccole Cose Dolci nasce nel settembre 1994 con un'idea semplice: dolci di piccolo formato, così da poterne assaggiare tanti in una volta sola. Ancora oggi ogni pasticcino viene preparato a mano nel nostro laboratorio di Via G. Boccardo 8, a Moncalieri.

Nel vassoio trovi i bignè in tante varianti (cioccolato, gianduia, pistacchio, caffè, vaniglia, caramello salato), le tartellette con frutta di stagione, i babà, i cannoli con ricotta, le mini cheesecake e i bicchierini di mousse. Non mancano i biscotti della tradizione piemontese come baci di dama, canestrelli, meliga e brutti ma buoni, oltre ai cioccolatini.

I vassoi di pasticcini sono perfetti per compleanni, pranzi della domenica, feste in ufficio e ricorrenze. Alcuni prodotti si possono preparare con ingredienti senza lattosio su richiesta: chiedici quali.`,

  intro_salato:
    'Salatini, pizzette, panini gastronomici e sfoglie salate preparati artigianalmente: l\'ideale per aperitivi, buffet e feste.',
  testo_salato: `Il salato di Piccole Cose Dolci è pensato per i momenti di festa: aperitivi, buffet di compleanno, rinfreschi per battesimi e comunioni, feste aziendali.

Prepariamo pizzette classiche e al pesto, tranci di pizza, panzerotti, salatini di pasta sfoglia (olive, würstel, prosciutto, sesamo, tonno e carciofini), cannoli salati e panini gastronomici farciti. Per le occasioni speciali realizziamo anche l'albero di panini, una composizione scenografica che fa sempre colpo al centro della tavola.

Le quantità si possono calcolare insieme in base al numero di invitati: contattaci per telefono o WhatsApp e ti aiutiamo a comporre il vassoio giusto.`,

  intro_torte:
    'Torte classiche e torte personalizzate per compleanni, matrimoni, battesimi e ogni occasione speciale, preparate su ordinazione nel nostro laboratorio.',
  testo_torte: `Ogni torta di Piccole Cose Dolci viene preparata su ordinazione. Tra le classiche trovi cheesecake, Mont Blanc, profiteroles, carrot cake, red velvet, torte alla frutta e tortine mimosa.

Per le feste realizziamo torte personalizzate: torte di compleanno, number cake con il numero degli anni, gender reveal cake, torte per cerimonie come battesimi, comunioni e cresime, fino alle torte nuziali. Possiamo concordare gusti, decorazioni, scritte e dimensioni in base al numero di invitati.

Per ordinare una torta ti consigliamo di contattarci con qualche giorno di anticipo, soprattutto per le torte personalizzate e nei periodi di festa. Alcune torte si possono preparare con ingredienti senza lattosio su richiesta.`,

  intro_speciali:
    'Le specialità delle feste: panettoni e tronchetti a Natale, colombe e uova di cioccolato a Pasqua, bugie a Carnevale e tante idee per San Valentino, Festa del papà, Festa della mamma e Halloween.',
  testo_speciali: `Durante l'anno il nostro laboratorio segue il calendario delle feste. A Natale prepariamo torte natalizie, tronchetti, torrone, cioccolato e marron glacé. A Pasqua arrivano le colombe in più gusti (classica, cioccolato, crema, pistacchio) e le uova di cioccolato, anche personalizzate con la tua sorpresa.

A Carnevale non possono mancare le bugie, mentre per San Valentino, la Festa del papà e la Festa della mamma realizziamo torte a tema, tartellette e tortine mimosa. Ad Halloween il laboratorio si colora di arancione con crostate, biscotti e cioccolatini a tema.

I prodotti delle feste sono disponibili solo in certi periodi dell'anno e spesso vanno prenotati: chiamaci o scrivici su WhatsApp per sapere cosa è disponibile.`,
};

/** Testo della pagina: da content.json (info) se presente, altrimenti il testo predefinito. Restituisce i paragrafi. */
export function pageText(kind: 'intro' | 'testo', page: PageKey): string[] {
  const key = `${kind}_${page}` as const;
  const text = info[key]?.trim() || DEFAULTS[key];
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
