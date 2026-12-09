/**
 * Apps Script del Google Sheet "Sito Piccole Cose Dolci".
 * Da incollare in: Estensioni → Apps Script (vedi google-sheet/README.md).
 *
 * Aggiunge il menu "🧁 Sito" con:
 *  - 🔄 Pubblica sito         → avvia la ricostruzione del sito su GitHub (online in ~2 minuti)
 *  - ⚙️ Prepara foglio         → (una tantum) crea i tab, le intestazioni, i menu a tendina e le caselle
 *  - 📥 Importa dati dal sito  → (una tantum) riempie i tab con i contenuti attuali del sito
 */

const REPO = 'morenoboasso/Pasticceria-Piccole-Cose-Dolci';
const contentUrl = (branch) =>
  `https://raw.githubusercontent.com/${REPO}/${encodeURIComponent(branch).replace(/%2F/g, '/')}/src/data/content.json`;
const CATEGORIES = ['Dolci', 'Salato', 'Torte', 'Speciali'];

// Le intestazioni DEVONO corrispondere a quelle lette da scripts/sync-sheet.mjs
const TABS = {
  'Prodotti': {
    headers: ['Visibile', 'Categoria', 'Sezione', 'Nome', 'Descrizione', 'Curiosità', 'Foto', 'Personalizzabile', 'Senza lattosio', 'Senza glutine', 'Ordine'],
    checkboxes: [1, 8, 9, 10],
    widths: [70, 100, 170, 220, 320, 320, 260, 120, 110, 110, 70],
  },
  'Sezioni speciali': {
    headers: ['Visibile', 'Nome', 'Emoji', 'Data'],
    checkboxes: [1],
    widths: [70, 240, 70, 90],
  },
  'FAQ': {
    headers: ['Domanda', 'Risposta', 'Mostra contatti', 'Ordine'],
    checkboxes: [3],
    widths: [320, 480, 120, 70],
  },
  'Info': {
    headers: ['Chiave', 'Valore'],
    checkboxes: [],
    widths: [160, 420],
  },
  'Orari': {
    headers: ['Giorno', 'Mattina', 'Pomeriggio'],
    checkboxes: [],
    widths: [120, 130, 130],
  },
  'Recensioni': {
    headers: ['Nome', 'Testo'],
    checkboxes: [],
    widths: [160, 600],
  },
  'Allergeni': {
    headers: ['Categoria', 'Prodotto', 'Ingredienti', 'Allergeni'],
    checkboxes: [],
    widths: [180, 220, 420, 120],
  },
};

const NOTES = {
  'Prodotti': {
    'Sezione': 'Solo per i prodotti "Speciali": scegli la festività (deve esistere nel tab "Sezioni speciali").',
    'Foto': 'Incolla il link di condivisione della foto su Google Drive (la foto deve essere condivisa: "Chiunque abbia il link").',
    'Ordine': 'Facoltativo: numero per ordinare i prodotti (1 = primo).',
    'Visibile': 'Togli la spunta per nascondere il prodotto dal sito senza cancellarlo.',
    'Senza lattosio': 'Spunta se il prodotto si può preparare CON INGREDIENTI senza lattosio. Sul sito compare "Con ingredienti senza lattosio" (non è una certificazione).',
  },
  'Sezioni speciali': { 'Data': 'Giorno/mese della festività, es. 25/12. Serve a mostrare per prima la festa più vicina.' },
  'FAQ': {
    'Risposta': 'Puoi scrivere [orari] o [indirizzo]: verranno sostituiti in automatico.',
    'Mostra contatti': 'Se spuntato, sotto la risposta compaiono telefono e WhatsApp.',
  },
  'Info': { 'Valore': 'Chiave "avviso": banner in alto su tutte le pagine (es. "Chiusi per ferie dal 10 al 20 agosto"). Chiavi intro_dolci / testo_dolci (e _salato, _torte, _speciali): sostituiscono i testi descrittivi delle pagine; lascia vuoto per usare quelli predefiniti.' },
  'Orari': { 'Mattina': 'Formato 08:00-12:30. Lascia vuoto se chiuso.' },
  'Allergeni': { 'Allergeni': 'Numeri della legenda separati da spazio, es. 1 3 7.' },
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🧁 Sito')
    .addItem('🔄 Pubblica sito', 'pubblicaSito')
    .addSeparator()
    .addItem('⚙️ Prepara foglio (solo la prima volta)', 'preparaFoglio')
    .addItem('📥 Importa dati dal sito (solo la prima volta)', 'importaDati')
    .addToUi();
}

function pubblicaSito() {
  const ui = SpreadsheetApp.getUi();
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) {
    ui.alert('Manca il token GitHub. Chiedi a Moreno di configurarlo (Impostazioni progetto → Proprietà script → GITHUB_TOKEN).');
    return;
  }
  const res = UrlFetchApp.fetch(`https://api.github.com/repos/${REPO}/dispatches`, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ event_type: 'publish' }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() === 204) {
    ui.alert('✅ Fatto! Il sito si sta aggiornando: le modifiche saranno online tra circa 2 minuti.');
  } else {
    ui.alert(`❌ Qualcosa è andato storto (errore ${res.getResponseCode()}). Riprova più tardi o avvisa Moreno.`);
  }
}

function preparaFoglio() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach((name) => {
    const cfg = TABS[name];
    const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    const cols = cfg.headers.length;
    const rows = Math.max(sheet.getMaxRows(), 300);
    if (sheet.getMaxRows() < rows) sheet.insertRowsAfter(sheet.getMaxRows(), rows - sheet.getMaxRows());

    // tutto come "testo normale": evita che Sheets trasformi 25/12 in una data o 08:00 in un orario
    sheet.getRange(1, 1, rows, cols).setNumberFormat('@');
    sheet.getRange(1, 1, 1, cols).setValues([cfg.headers])
      .setFontWeight('bold').setBackground('#ffd388').setWrap(true);
    sheet.setFrozenRows(1);
    cfg.widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));
    sheet.getRange(2, 1, rows - 1, cols).setWrap(true).setVerticalAlignment('top');
    cfg.checkboxes.forEach((c) => sheet.getRange(2, c, rows - 1, 1).insertCheckboxes());

    const notes = NOTES[name] || {};
    cfg.headers.forEach((h, i) => { if (notes[h]) sheet.getRange(1, i + 1).setNote(notes[h]); });
  });

  // menu a tendina
  const prodotti = ss.getSheetByName('Prodotti');
  const sezioni = ss.getSheetByName('Sezioni speciali');
  prodotti.getRange('B2:B').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIES, true).setAllowInvalid(false).build());
  prodotti.getRange('C2:C').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInRange(sezioni.getRange('B2:B'), true).setAllowInvalid(true).build());

  const extra = ss.getSheetByName('Foglio1') || ss.getSheetByName('Sheet1');
  if (extra && ss.getSheets().length > 1 && extra.getLastRow() === 0) ss.deleteSheet(extra);
  ss.setActiveSheet(prodotti);
  SpreadsheetApp.getUi().alert('✅ Foglio pronto.');
}

function importaDati() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt(
    'Importa dati dal sito',
    'I tab verranno SOVRASCRITTI.\nDa quale branch GitHub importare? (lascia vuoto per "main")',
    ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const branch = answer.getResponseText().trim() || 'main';

  const res = UrlFetchApp.fetch(contentUrl(branch), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    ui.alert(`❌ Non trovo src/data/content.json sul branch "${branch}" (errore ${res.getResponseCode()}).\n\n` +
      'Il file deve essere già stato pushato su GitHub in quel branch.');
    return;
  }
  const c = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  // le foto già presenti sul sito restano come percorso (es. dolci/baci.webp): funzionano così come sono
  const data = {
    'Prodotti': c.products.map((p) => [p.visible, p.category, p.section, p.name, p.description, p.curiosity, p.photo, p.customizable, p.lactoseFree, p.glutenFree, p.order]),
    'Sezioni speciali': c.sections.map((s) => [s.visible, s.name, s.emoji, s.date]),
    'FAQ': c.faq.map((f) => [f.question, f.answer, f.showContacts, f.order]),
    'Info': Object.keys(c.info).map((k) => [k, c.info[k]]),
    'Orari': c.hours.map((h) => [h.day, h.morning, h.afternoon]),
    'Recensioni': c.reviews.map((r) => [r.author, r.text]),
    'Allergeni': c.allergens.map((a) => [a.category, a.product, a.ingredients, a.allergens]),
  };
  Object.keys(data).forEach((name) => {
    const sheet = ss.getSheetByName(name);
    const rows = data[name];
    const cols = TABS[name].headers.length;
    const last = sheet.getLastRow();
    if (last > 1) sheet.getRange(2, 1, last - 1, cols).clearContent();
    TABS[name].checkboxes.forEach((col) => sheet.getRange(2, col, sheet.getMaxRows() - 1, 1).uncheck());
    if (rows.length) sheet.getRange(2, 1, rows.length, cols).setValues(rows);
  });
  ui.alert('✅ Dati importati.');
}
