# Google Sheet: configurazione (una tantum)

Il sito legge i contenuti da un Google Sheet. Questi passaggi vanno fatti **una sola volta**.

## 1. Crea il foglio
1. Crea un nuovo Google Sheet, es. "Sito Piccole Cose Dolci".
2. **Condividi → Accesso generale → Chiunque abbia il link: Visualizzatore**. Il sito lo legge in sola lettura.
3. Copia l'ID dal link: `https://docs.google.com/spreadsheets/d/`**`QUESTO_È_L_ID`**`/edit`.

## 2. Installa lo script
1. Nel foglio: **Estensioni → Apps Script**.
2. Incolla il contenuto di [`Codice.gs`](Codice.gs) al posto del codice presente e salva.
3. Ricarica il foglio: compare il menu **🧁 Sito**.
4. **🧁 Sito → ⚙️ Prepara foglio**. Crea i tab con intestazioni, caselle e menu a tendina. Al primo avvio Google chiede le autorizzazioni.
5. **🧁 Sito → 📥 Importa dati dal sito**. Indica il branch GitHub da cui leggere `src/data/content.json` (vuoto = `main`). Il file deve essere già **pushato** su quel branch: per provarlo prima del merge, fai il push di `feat/astro-rework` e scrivi quel nome.

## 3. Collega il foglio a GitHub
1. Su GitHub crea un **fine-grained token**: Settings → Developer settings → Personal access tokens → Fine-grained.
   - Repository access: solo `Pasticceria-Piccole-Cose-Dolci`.
   - Permissions: **Contents: Read and write**. Serve per l'evento `repository_dispatch`.
2. In Apps Script: **Impostazioni progetto (⚙️) → Proprietà script → Aggiungi**: `GITHUB_TOKEN` = il token.
3. Nel repo GitHub: **Settings → Secrets and variables → Actions → Variables → New variable**: `SHEET_ID` = l'ID del foglio.
4. Nel repo GitHub: **Settings → Pages → Source: GitHub Actions**. Il dominio personalizzato resta `piccole-cose-dolci.it` (file `public/CNAME`).

## 4. Foto da Google Drive
- Crea una cartella Drive "Foto sito" condivisa come **Chiunque abbia il link: Visualizzatore**. I file al suo interno ereditano la condivisione.
- Nella colonna **Foto** si incolla il link della foto (tasto destro sul file → Condividi → Copia link).
- Durante la build la foto viene scaricata, ridimensionata e convertita in WebP.
- Le foto già presenti nel sito restano scritte come percorso (es. `dolci/baci.webp`): vanno bene così.

---

# Guida per chi aggiorna il sito 🧁

**Aggiungere un prodotto**
1. Vai nel tab **Prodotti** e scrivi in una riga vuota in fondo.
2. Spunta **Visibile**, scegli la **Categoria** dal menu a tendina e scrivi **Nome** e **Descrizione** (es. "Ingredienti: …").
3. La **Curiosità** è facoltativa: compare quando si clicca sul prodotto.
4. In **Foto** incolla il link della foto su Drive.
5. Spunta **Personalizzabile**, **Senza lattosio** o **Senza glutine** se servono.
6. Per i prodotti delle feste scegli **Categoria = Speciali** e la **Sezione** (Natale, Pasqua…).

**Nascondere un prodotto** (es. fuori stagione): togli la spunta da **Visibile**. Non serve cancellare la riga.

**Avviso in alto sul sito** (es. ferie): nel tab **Info**, alla riga `avviso`, scrivi il testo. Per toglierlo, svuota la cella.

**Testi delle pagine** (facoltativo): nel tab **Info** puoi aggiungere le chiavi `intro_dolci` (frase sotto il titolo) e `testo_dolci` (testo in fondo alla pagina), e lo stesso per `_salato`, `_torte` e `_speciali`. Per andare a capo tra un paragrafo e l'altro lascia una riga vuota. Se non le aggiungi, restano i testi predefiniti.

**Orari**: tab **Orari**, formato `08:00-12:30`. Se un giorno è chiuso, lascia le celle vuote.

**Pubblicare le modifiche**: menu **🧁 Sito → 🔄 Pubblica sito**. Dopo circa 2 minuti il sito è aggiornato. Se te ne dimentichi, il sito si aggiorna comunque da solo ogni notte.

> Se una riga è compilata male (es. manca il nome), il sito **non si rompe**: quella riga viene saltata e il resto si pubblica normalmente.
