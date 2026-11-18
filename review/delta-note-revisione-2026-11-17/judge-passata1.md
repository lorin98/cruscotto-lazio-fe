# Judge: review step9 FULL sul delta delle note di revisione del 17/11/2026 (passata 1)

Perimetro: `git diff 7c8e696 HEAD`, cioe' i commit da 3855824 a 74f886c, senza stati e report dei gate.
- Feature: finanziario ed elenco-operativo, piu' il kit.
- Toccati anche i pannelli di fisico, istituzionale e procedurale.

Ho verificato il codice a HEAD 74f886c in sola lettura (git diff/show, grep, lettura). Nel working tree c'e' solo la cartella
di questa review, non tracciata. Non ho lanciato build, test ne' vite. Ho lanciato solo due script di controllo che leggono e
basta: `check-ui-authz.sh` e `review-score.sh`.

Ingresso: 17 finding, nessuno CRITICO.
- Lente V: 4.
- Lente H: 4.
- Lente A: 3.
- Antagonista: 5.

- **Intensita'**: FULL, come da brief (feature con authz e scoping).
- **Cross-model**: `cross_model_review` non e' configurato, quindi e' disabled.

## 1. Gate non declassabili (prima del giudizio)

- **Data-access type-safe (jOOQ/Oracle)**: non si applica. E' una regola del backend e questo e' un delta di frontend.
- **Fedelta' dell'autorizzazione**: nessun CRITICO.
  - Il delta non tocca `src/app` (tabella delle route) ne' `src/shared/api`.
  - In `SEZIONI` di Avanzamento cambiano solo i titoli; i grant restano gli stessi.
  - Escono due letture protette: la `ConGrant` del gauge (`GRANT.residuoPagamenti`) e `AvvisoImpegnati`
    (`hasGrant(GRANT.riepilogo)`). Togliere un lettore non allarga i privilegi.
  - Nelle due spec, l'insieme di path, metodi, operationId e `security` e' identico fra 7c8e696 e HEAD (jq + sha256 sulla
    proiezione). Cambiano solo schemi e descrizioni.
- **Nota di processo**: `check-ui-authz.sh` esce oggi con 6 su entrambe le feature, perche' la spec non corrisponde al pin.
  - `route-manifest.json` e `plan/elenco-operativo/route-manifest.json` pinnano ancora le spec di prima delle modifiche del
    backend (bf6e72b, a4bef6a).
  - Gli step 2-9 delle due feature sono `in_progress` e i gate sono vuoti: lo step8 sul commit finale non c'e' ancora.
  - Non e' una violazione di authz, perche' i campi `security` sono invariati. Pero' lo step6 e lo step8 devono ripinnare le
    spec prima di chiudere il giro.

Esito: nessun CRITICO imposto dai gate.

## 2. Valutazione dei finding

Tutti i 17 finding li ho verificati sul codice.
- 16 sono veri, nel perimetro e azionabili. X-4 e' respinto.
- Uniti due gruppi di doppioni: V-01 con A-02, V-02 con X-3.
- Declassati due finding: H-01 e A-01.
- Ristretto V-04: una delle sue due parti non regge.

Restano **13 finding** finali, da J-01 a J-13, in `findings-passata1.json`.

| J | Origine | Esito | Severita' finale | Motivo |
|---|---|---|---|---|
| J-01 | V-01 + A-02 | accettato, unito | MINORE | Verificato a SinotticoDomande.tsx:38-50 e :121/:124: `n(v ?? 0)` rende "0" per i due campi nuovi, che nel contratto sono opzionali (dto.ts:95, :98). Il grafico SIGC dello stesso dato li omette e lo dichiara. Il default a 0 c'era gia' per le tre voci vecchie, ma la card ora si presenta come partizione delle domande totali. |
| J-02 | V-02 + X-3 | accettato, unito | MINORE (X-3 era COSMETICO) | Verificato a Panoramica.tsx:188 e :191, report.ts:113 e DettaglioIntervento.tsx:265. La caption (sigc.ts:76) e la fonte della pagina SIGC (SigcReport.tsx:43) sono gia' quelle nuove: la stessa card dice due cose diverse. Il titolo e' quello di panoramica.html:125, quindi il fix richiede la riapprovazione del wireframe. |
| J-03 | V-03 | accettato | MINORE | Verificato in 9 test di pagina: dopo Azzera cliccano "Applica i filtri" su un dialogo gia' chiuso. Con una regressione ad "Azzera svuota solo la bozza" i test passerebbero lo stesso. Stesso metro di J-11 dell'11/11 (test che non provano cio' che promettono). |
| J-04 | X-1 | accettato | MINORE | Verificato a PaginaFinanziario.tsx:96-99. Il focus sull'h1 c'e' solo al montaggio (focus.ts:13-16); gli altri ambiti usano usePannelloConFocus, e i loro test lo provano. Il difetto c'era gia' con Applica, ma il brief chiede proprio "Azzera immediato: focus e chiusura del pannello" (WCAG 2.4.3). |
| J-05 | X-2 | accettato | MINORE | Verificato a uiplan.json:124, :344 e :1658. Nel diff di uiplan.json cambiano solo hash e date delle approvazioni: il piano sigillato descrive un contratto dei link a tre voci, mentre il codice e i wireframe ne hanno cinque. |
| J-06 | H-02 | accettato | MINORE | Verificato a SinotticoDomande.tsx:114-128 contro vocabolario.ts:1-3 e :20. Il vocabolario si dichiara "una sola fonte", anche per il riepilogo dell'elenco, e la tessera lo riscrive a mano. Problema diverso da J-01 (DRY e non resa dell'assenza), ma il fix tocca le stesse righe e conviene farli insieme. |
| J-07 | H-03 | accettato | MINORE | Verificato: voceImporto (righe 53-73) copia la regola R09 di ValoreKpi (Kpi.tsx:105-116), e notaSenzaImporto e' provata solo da un render di pagina. Duplicazione sotto soglia, MINORE da checklist. |
| J-08 | H-04 | accettato | MINORE | Verificato: `righe=` compare solo in Kpi.tsx; RigaKpi, RigheKpi, CSS e tre test restano senza chiamanti. Stesso metro di J-13 dell'11/11 (codice quasi morto). |
| J-09 | H-01 | declassato | COSMETICO (era MINORE) | Le chiavi per etichetta sono vere (AvanzamentoReport.tsx:196/199, :214/215), ma "un rename lo perde in silenzio" non regge: i due soli chiamanti sono provati da note-revisione-20261117.test.tsx:98-99. Resta la duplicazione dei letterali, stesso metro di J-15 dell'11/11. |
| J-10 | A-01 | declassato | COSMETICO (era MINORE) | Vero: filtrate() ignora `pagamento`. Riguarda solo il dev server con i mock. Il valore del parametro e' provato sull'URL (finanziario-link-elenco.test.ts:149-156, sigc/page.test.tsx), il filtro lo fa il server, e la lacuna c'era gia' (filtrate non cambia da 7c8e696). |
| J-11 | A-03 | accettato | COSMETICO | Verificato ad avanzamento.ts:115: con `some` il motivo specifico vale anche con altri rami negativi, contro la lettera della scelta approvata. Caso raro, e la tabella tiene i valori. |
| J-12 | V-04 | accettato, ristretto | COSMETICO | Vero per il titolo del test (avanzamento/page.test.tsx:62). Non vero per riepilogo.md:114: e' una voce datata della sezione del 04/11, superata dalla sezione del 18/11 nello stesso file. Il fix si limita al test. |
| J-13 | X-5 | accettato | COSMETICO | Verificato a Kpi.tsx:169-170: il `<p>` "Di cui:" non e' legato alla `<ul>`. La lettura lineare e' corretta, per questo resta cosmetico. |
| - | X-4 | respinto | (COSMETICO) | Il testo e' identico al wireframe riapprovato il 18/11 (domande.html:172) e il finding stesso dice che non e' una difformita'. Il fix e' condizionale ("se l'utente e' d'accordo... altrimenti lasciare"), quindi non azionabile (criterio 3). Resta una domanda per l'utente (§5). |

### Difetti evidenti mancati

Nessuno nuovo. Ho controllato i punti del brief.
- **Azzera**:
  - una sola chiamata di `onApplica` per clic, in tutti i pannelli (finanziario, programma, procedurale), quindi nessuna
    doppia navigazione;
  - il filtro SIGC della barra resta (`?sigc=false` a page.test.tsx:222), e l'anno dell'istituzionale anche;
  - il pannello si chiude.
- **Kpi con `elenco`**:
  - senza `elenco` il corpo e' quello di prima (CorpoKpi), quindi le tessere esistenti non cambiano;
  - con l'assenza l'elenco non si mostra;
  - la lista ha `list-style: disc`, quindi WebKit le tiene il ruolo.
- **Link e clic con i valori nuovi**: PAGATA_IN_PARTE e AMMESSO_E_PAGATO_ZERO arrivano all'URL (test del codice per barra e
  clic di pagina); il filtro dell'elenco offre le cinque voci (ETICHETTE_VALORI.pagamento).
- **Fixture e mock**: le somme tornano (800 = 380 + 120 + 200 + 60 + 40; 1.284 = 301 + 392 + 202 + 60 + 329). Il mock del
  finanziario chiude per differenza.
- **Residui**: "si sovrappongono" resta solo come negazione nella descrizione aria nuova e nelle note marcate "Superato" dei
  wireframe. Il gauge resta solo nel dettaglio.

## 3. Riepilogo e verdetto

- **Accettati**: 16 su 17, uniti in 13 finding finali.
  - MINORE: 8 (J-01 ... J-08).
  - COSMETICO: 5 (J-09 ... J-13).
- **Rigettati**: 1 (X-4, COSMETICO).
- **Declassati**: 2 (H-01 e A-01, da MINORE a COSMETICO).
- **CRITICO e MAGGIORE**: nessuno.

`review-score.sh FULL findings-passata1.json` (green-fe, lanciato dal Judge):

```
{"intensity":"FULL","critico":0,"maggiore":0,"minore":8,"cosmetico":5,"score":71,"threshold":80,"verdict":"fail"}
review-score: REVIEW GATE FALLITO: crit=0 magg=0 score=71/80 (FULL)   (exit 2)
```

**Verdetto: FAIL**, punteggio 71 su 80 (100 - 8x3 - 5x1).
- Non ci sono bloccanti di severita': il gate cade solo per l'accumulo dei MINORE.
- Con i cinque COSMETICO aperti, per arrivare a 80 bisogna chiudere almeno 3 MINORE. Per chiudere bene il giro conviene
  chiuderli tutti.

## 4. Finding contestati (CRITICO rigettati)

Nessuno: in ingresso non c'erano CRITICO.

## 5. Scelte dell'utente e wireframe

Nessun finding contraddice le scelte approvate il 18/11:
- Azzera immediato senza nota;
- gauge fuori da Avanzamento;
- titoli RF004-RF007;
- prefisso "Grafico non disponibile";
- voci esclusive;
- quattro card;
- niente avviso.

Tre finding toccano pero' testi approvati e richiedono una decisione o una riapprovazione.
- **J-02**: il titolo della card in Panoramica e' quello di panoramica.html:125. Il fix cambia il wireframe, da riapprovare.
- **J-05**: aggiornare uiplan.json invalida le approvazioni sha256 (vedi le regole di conformita'). Va fatto prima dello step8,
  con la ri-registrazione dello step1 del finanziario.
- **X-4 (respinto)**: chiedere all'utente se la nota "Somme delle domande con l'importo: senza importo richiesto 12, ..."
  va riformulata, per esempio in "Domande senza importo: richiesto 12, ...". Il testo e' quello approvato, quindi oggi non
  e' un difetto.

## 6. Ordine di correzione consigliato

1. **Elenco operativo, tessere**:
   - J-06 (tabella delle voci in entities/domanda) insieme a J-01 ("non disponibile" per l'assente, con il test);
   - poi J-07 (ValoreCompatto del kit e nota in lib/formato);
   - poi J-13 (aria-labelledby).
2. **Kit**: J-08 (rimozione di `righe`).
3. **Finanziario**:
   - J-04 (focus dopo Azzera dallo stato vuoto, con il test);
   - J-03 (test di pagina di Azzera);
   - J-11, J-09, J-12.
4. **Testi approvati**: J-02 (titolo, sottotitolo e fonte, con la riapprovazione di panoramica.html) e J-05 (uiplan.json e
   step1).
5. **Mock**: J-10.

Dopo le correzioni servono:
- lo step6 e lo step8 sul commit finale, con il ripin delle spec nei route-manifest (`check-ui-authz.sh` oggi esce con 6);
- la passata 2 della review.
