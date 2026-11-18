# Judge: review step9 FULL sul delta delle note di revisione del 17/11/2026 (passata 2 mirata)

Perimetro: le correzioni della passata 1, `git diff d197113 HEAD` (HEAD 7f17d44).
- 8f61b37: wireframe della panoramica riapprovato e trigger dell'uiplan a cinque voci.
- 7f17d44: codice e test (J-01, J-03, J-04, J-06 ... J-13).
- Fuori da src, tests, wireframes e uiplan.json cambia solo `.claude/state/green-fe-finanziario.state.json`.

Ho verificato in sola lettura (git diff, grep, lettura) l'esito del verificatore (`verifica-passata2.json`), finding per
finding. Non ho lanciato build, test ne' vite. Ho lanciato solo tre script di controllo che leggono e basta:
`wireframe-hash.sh`, `check-ui-authz.sh` e `review-score.sh`.

Ingresso: i 13 finding della passata 1 (J-01 ... J-13: 8 MINORE, 5 COSMETICO; FAIL 71). Il verificatore dice 12 chiusi,
J-06 parziale (COSMETICO), nessuna regressione.

- **Intensita'**: FULL, come la passata 1.
- **Scelte dell'utente del 18/11** (`brief-passata2.md`): non sono finding. Il codice le rispetta tutte:
  - titolo, fonte e sottotitolo delle Domande SIGC (J-02);
  - pin del contratto dell'handover (J-05);
  - suggerimento sul valore compatto (J-07);
  - pannello che si chiude anche con Azzera (J-03).

## 1. Gate non declassabili

- **Data-access type-safe (jOOQ/Oracle)**: non si applica. E' una regola del backend e questo e' un delta di frontend.
- **Fedelta' dell'autorizzazione**: nessun CRITICO.
  - Le correzioni non toccano `src/app`, `src/shared/api`, `specs/`, `handover/`, i route-manifest ne' `plan/`.
  - Grant e `security` restano quelli verificati nella passata 1.
- **Nota di processo, invariata dalla passata 1**: `check-ui-authz.sh` rifiuta ancora le spec di entrambe le feature perche'
  il pin non corrisponde.
  - Le spec nuove del backend sono in repo, ma il pin dei route-manifest e' quello di prima.
  - Per scelta dell'utente non e' un finding di questa passata.
  - Va ripinnato con l'handover formale, prima dello step8.

Esito: nessun CRITICO imposto dai gate.

## 2. Esito per finding

| J | Sev. passata 1 | Esito | Verifica del Judge (codice a 7f17d44) |
|---|---|---|---|
| J-01 | MINORE | chiuso | `voceNumero` (SinotticoDomande.tsx:45-60) rende "pagate parzialmente: **non disponibile**" quando `v == null`. Il test J-01 (note-revisione-20261117.test.tsx) toglie i due campi dalla risposta e attende le cinque voci con le due assenze. |
| J-02 | MINORE | chiuso | Panoramica.tsx:188 e :191, DettaglioIntervento.tsx:265 e report.ts:113 dicono i testi scelti il 18/11. panoramica.html:125-126 e' allineato. Ho ricalcolato l'hash di `wireframes/panoramica` (`wireframe-hash.sh`): 959ffb24... e' identico a `approved_hash` (uiplan.json:1542, 10:09:55Z), quindi la riapprovazione e' valida. Il testo vecchio resta solo nella nota storica di panoramica.md:156. |
| J-03 | MINORE | chiuso | I 9 test di pagina non cliccano piu' "Applica i filtri" dopo Azzera. Asseriscono il dialogo chiuso e l'indirizzo: `''`, `?sigc=false`, `?anno=2025`. Un grep multilinea non trova piu' la sequenza Azzera, poi Applica. Rinominato anche il test di entita-filtri-ui.test.tsx:155. |
| J-04 | MINORE | chiuso | `useBarraFiltri` usa `usePannelloConFocus` (PaginaFinanziario.tsx:76-84). Dalla barra il pannello si apre con `apri('barra')`, dallo stato vuoto (ContestoFiltri) con `apri('vuoto')`. L'h1 arriva a TestaPagina con `refTitolo`. `onApplica` chiude e, dal vuoto e con criteri cambiati, sposta il focus sull'h1. Azzera passa da `onApplica({})` (PannelloFiltri.tsx:20), una sola chiamata. Il test J-04 prova l'indirizzo `''`, il dialogo chiuso e il focus sull'h1. |
| J-05 | MINORE | chiuso | uiplan.json:124 e :344 elencano le cinque voci e i cinque codici. Il detail di OP-FE-05 (:1658) dice "stato di pagamento, voci esclusive". Il pin dell'handover resta fuori perimetro per scelta dell'utente. |
| J-06 | MINORE | **parziale, resta aperto come COSMETICO** | La tessera mappa `VOCI_STATO_PAGAMENTO` (SinotticoDomande.tsx:107), quindi niente piu' ordine e testi a mano. Restano due parti del fix chiesto, dettagli in §3. |
| J-07 | MINORE | chiuso | `ValoreCompatto` sta nel kit (Kpi.tsx:76-90, la funzione da :81) e lo usano ValoreKpi e voceImporto. `testoSenzaImporto` sta in lib/formato.ts:47, con un test unitario: nessuna, alcune e tutte le somme, e l'oggetto vuoto. La resa e' invariata per le tessere con e senza unita'. Cambia solo la posizione del `title`, per scelta dell'utente; kit-sigc.test.tsx:261 e' aggiornato e CSS ed e2e non hanno selettori toccati. |
| J-08 | MINORE | chiuso | Sono tolti la prop `righe`, RigaKpi (anche da index.ts), RigheKpi, CorpoKpi, le regole `.ui-kpi__righe` e i tre test. Il selettore della tessera non pertinente ora punta a `.ui-kpi__punti` (tema.css:511). Un grep non trova piu' `RigaKpi`, `RigheKpi` ne' `ui-kpi__righe`; i `righe=` rimasti sono di Tabella e simili, e con tsc pulito nessun `<Kpi>` passa `righe`. |
| J-09 | COSMETICO | chiuso | Le costanti DA_STANZIARE e DOTAZIONE_RESIDUA (AvanzamentoReport.tsx:42-43) sono usate in `parti` e in `negativi`. "Dotazione residua" della riga 221 e' una voce della tabella, non una chiave dei negativi. |
| J-10 | COSMETICO | chiuso | CODICE_ESITO (esempio.ts:81) e `tra('pagamento', CODICE_ESITO[esito(d)])` in `filtrate()`. Le chiavi sono quelle di `esito()` (riga 113). |
| J-11 | COSMETICO | chiuso | `negativi.every(...)` (avanzamento.ts:116). Il caso con dotazioneResidua e impegnatoDaPagare negativi attende il testo generico (finanziario-grafici.test.ts:828-830). |
| J-12 | COSMETICO | chiuso | Il titolo del test e' "ciambella e voci del residuo sui pagamenti; il gauge non e' in pagina" (avanzamento/page.test.tsx:62). |
| J-13 | COSMETICO | chiuso | PuntiKpi usa `useId`: l'`id` va sul `<p>` e `aria-labelledby` sulla `<ul>` solo se c'e' l'intestazione, altrimenti l'attributo e' assente. Il test usa `getByRole('list', { name: 'Di cui:' })`. |

### Regressioni cercate (nessuna accolta)

- **PaginaFinanziario con usePannelloConFocus**:
  - dalla barra il focus torna al bottone Filtri, che resta (modalita' 'barra', nessuno spostamento);
  - senza pannello (dettaglio, chip fissi) ContestoFiltri resta null e l'invito resta nel testo;
  - Esc chiude e azzera lo stato;
  - nessuna doppia chiamata di `onApplica`.
- **Kpi senza `righe`**: nessun chiamante in nessun ambito. tsc e' pulito: una prop in eccesso su `<Kpi>` non compilerebbe.
- **ValoreCompatto**:
  - senza un pieno diverso rende un fragment, quindi il DOM e' quello di prima;
  - con il pieno lo `span[title]` sta dentro `.ui-kpi__valore`;
  - la regola `.ui-kpi__valore small` vale ancora, perche' e' un selettore discendente.
- **Voci "non disponibile"**: la stessa resa vale ora anche per le voci di sostegno e di pagamento della tessera Domande
  totali. E' coerente con la regola del kit, non e' un difetto.
- **Non accolti come finding**:
  - Le note OP-FE-05 dei wireframe (panoramica.md:79, domande.md:68, sigc.md:76, sigc.html:65) dicono "pagate, da pagare e
    importo pagato hanno la stessa fonte". E' un'affermazione sulla fonte, ancora vera, non un elenco delle voci. Toccarle
    invaliderebbe tre approvazioni senza correggere nulla.
  - Le tessere Domande totali, Presentate e Beneficiari hanno `n(v ?? 0)` (SinotticoDomande.tsx:39). C'era gia' a 7c8e696,
    fuori dal delta e fuori da J-01, che riguardava lo stato di pagamento.

## 3. Finding aperti dopo la passata 2

Un solo finding aperto, in `findings-passata2.json`.

**J-06 (COSMETICO, era MINORE).** Tabella dello stato di pagamento senza controllo di completezza e con il campo ripetuto
nei grafici SIGC.
- **Dove**: `src/entities/domanda/lib/vocabolario.ts:36` e `src/features/finanziario/lib/grafici/sigc.ts:49-53`.
- **Cosa resta**:
  - `VOCI_STATO_PAGAMENTO` e' un array tipato per riga, non un `Record<EsitoPagamentoDomanda, ...>`, quindi una voce
    dimenticata non e' segnalata dal tipo ne' da un test;
  - `VOCI_DOMANDE_SIGC` riscrive la coppia codice-campo invece di prenderla dalla tabella.
- **Perche' COSMETICO (anti-inflation)**:
  - la parte DRY del difetto originale e' risolta: la tessera non riscrive piu' ordine, campi e testi;
  - i campi sono comunque verificati da tsc (`s[v.campo]` e `d[v.campo]` sono chiavi dei DTO);
  - resta la duplicazione di cinque letterali, stesso metro di J-09 della passata 1.
- **Fix**: tipare la tabella come `Record` sugli esiti, o aggiungere un test che confronti gli esiti con le chiavi di
  `ETICHETTE_ESITO_PAGAMENTO`. Poi far prendere il `campo` di VOCI_DOMANDE_SIGC dalla tabella.

### Finding contestati (CRITICO rigettati)

Nessuno: in ingresso non c'erano CRITICO.

## 4. Riepilogo e verdetto

- **Chiusi**: 12 su 13 (J-01 ... J-05, J-07 ... J-13).
- **Parziale**: 1, J-06, che resta aperto declassato da MINORE a COSMETICO.
- **Regressioni nuove**: nessuna.
- **CRITICO e MAGGIORE**: nessuno.

`review-score.sh FULL findings-passata2.json` (green-fe, lanciato dal Judge):

```
{"intensity":"FULL","critico":0,"maggiore":0,"minore":0,"cosmetico":1,"score":99,"threshold":80,"verdict":"pass"}
(exit 0)
```

**Verdetto: PASS**, punteggio 99 su 80 (100 - 1x1). La passata 1 era FAIL a 71.

## 5. Residui (non bloccanti)

1. **J-06 (COSMETICO)**: si puo' chiudere quando si tocca di nuovo il vocabolario della domanda. Il gate non lo richiede.
2. **Spec da ripinnare**: i route-manifest delle due feature vanno ripinnati sulle spec nuove con l'handover formale, dopo il
   sigillo del backend. Oggi `check-ui-authz.sh` rifiuta il pin e l'uiplan non passa uiplan-validate per lo stesso motivo.
   Poi servono lo step6 e lo step8 sul commit finale.
3. **Note OP-FE-05 dei wireframe**: sono descrittive e ancora vere, quindi non vanno toccate.
