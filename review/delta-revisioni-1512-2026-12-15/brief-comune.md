# Review step9 FULL sul delta delle revisioni del finanziario del 14/12/2026, giro A (15/12/2026, passata 1)

La forma è la stessa della review FULL sul delta del 10/12 (`review/delta-note-1012-2026-12-10/brief-comune.md`, che rimanda
alle sezioni "Riferimenti" e "Regole" di `review/revisioni-2026-10-31/review/brief-comune.md`). Valgono anche qui, salvo
perimetro, cartella di output e scelte qui sotto.

Intensità FULL: feature con authz e scoping. Feature coinvolte: finanziario ed elenco-operativo.

Repo frontend: `C:/Users/lorin/Desktop/Lorenzo/sian-ng/progetti/arsial/arsial-cruscotto/cruscotto-lazio-fe`.

Backend di riferimento: `../cruscotto-lazio-be`.
- Contratto: `openapi/openapi-finanziario.json`. TX-0014 ha campi nuovi: `importoUtilizzatoResiduo`,
  `residuoAncoraDisponibile`, `percentualeUtilizzoRiserva`, `percentualeUtilizzoResiduo`, `utilizzoDal`, `utilizzoAl`,
  `residuoDal`, `residuoAl`, e `utilizzoProgressivo[].quota/riferimento`.
- Decisioni in `datamodel/<slice>-decisions.json`:
  - D-14 di finanziario;
  - D-04 Rev. 3 e D-05 Rev. 3 di amministrazione;
  - D-27 Rev. 2 di acquisizione-sian;
  - D-09 Rev. 4 di elenco-operativo.
- Scenari: SC-FI_RISERVA in `acceptance/finanziario-scenarios.json`.

Richiesta di partenza: `../../analisi-2026-12-14/revisioni-finanziario/mail-14122026.txt` (R1, R3, R4). Piano in
`PIANO-REVISIONI-14122026.md`, approvazione in `APPROVAZIONE-1512.md`. Foto "dopo" in `dopo/` con il testo in `dopo.txt`.

## Cosa è cambiato
Perimetro: `git diff d67edf8 HEAD`, esclusi stati e report dei gate.

**5b9297a**: wireframe approvati e step1 registrato.
- `wireframes/sigc/riserva.html` e `sigc.md`: sei riquadri, grafico a due linee, tabella con riferimento e quota.
- `wireframes/pagamenti` e `wireframes/dettaglio-domanda` dell'elenco operativo: "Protocollo elenco".

**15528ba** finanziario (R4).
- `specs/openapi-finanziario.json` e client rigenerato.
- `lib/dto.ts` (RiservaLike).
- `lib/riserva.ts`: `finestreUtilizzo`, `testoFinestra`, `testoPercentuale`, `utilizzoOltreResiduo`, `kpiRiserva` a sei voci
  con le note.
- `lib/grafici/riserva.ts`: due serie, una per quota con la sua soglia, fasce sulla prima, `NOME_QUOTA`, tabella con
  riferimento e quota, funzione spezzata per la complessità.
- `ui/RiservaReport.tsx`: KPI 4 + 2, colonne della tabella degli utilizzi, avviso oltre il residuo, voci della tabella dei
  valori.
- Mock (`api/mock/esempio.ts`) e fixture (`testing/fixture.ts`) allineati a SC-FI_RISERVA; test.

**878dfa1** (R1): `lib/stima.ts`, testo della stima "dal richiesto delle domande con il procedimento aperto".

**d1e7e41** elenco-operativo (R3).
- `ui/colonne.tsx`: colonna a scelta "Protocollo elenco".
- `lib/voci.ts`: anteprima, "protocollo elenco …".
- `ui/TabelleScheda.tsx`: nella tabella dei pagamenti della scheda la colonna "Protocollo elenco" è visibile, dopo il Decreto.
- Test.

**Non committato**: `specs/openapi-finanziario.json` cambia solo la descrizione di `quotaDaRichiesto`, per la correzione J5
della review BE; il client è rigenerato.

## Scelte approvate dall'utente (15/12/2026, 12:12:16Z)
Non sono finding: segnala solo se il codice le tradisce.
- Riquadri della riserva, nell'ordine:
  - "Importo accumulato" e "Importo congelato";
  - "Utilizzato riserva 5%", con la percentuale (sul congelato, prima del congelamento sull'accumulata) e la finestra degli
    utilizzi;
  - "Residuo 2%";
  - in una seconda riga, "Utilizzato riserva 2%" (percentuale e finestra) e "Residuo 2% ancora disponibile".
- Le finestre e le percentuali vengono dal backend. Il calendario del FE serve solo se il backend non le manda.
- La quota di un utilizzo la decide il backend (per data, D-04 Rev. 3).
- Il grafico mostra una linea per quota. Il cumulato del residuo riparte da zero.
- "Protocollo elenco" è a scelta nell'elenco dei pagamenti e visibile di partenza nella scheda della domanda.
- La stima dell'impegnato dice "procedimento aperto": D-27 Rev. 2, senza wireframe nuovo.

## Punti da valutare
- **Wireframe e codice.** Coerenza fra wireframe approvati e codice: testi visibili, aria, tabelle equivalenti del grafico,
  lettura del grafico.
- **Casi limite dei riquadri.** Residuo non assegnato, riserva zero, prima del congelamento, finestra del residuo diversa da
  un anno, utilizzo oltre il residuo.
- **Linea del residuo con un solo utilizzo.** Oggi si vede come un punto isolato. Valuta se serve partire da zero
  all'inizio della finestra.
- **Kit condiviso e altre pagine.** PALETTE, `CardGrafico` e le altre pagine del finanziario che usano `lib/riserva.ts` o i
  grafici.
- **Elenco operativo.** Il protocollo nella scheda e nell'elenco; ordine e preferenze delle colonne salvate dagli utenti
  (colonna prima nascosta e ora visibile).

Esiti già misurati, da non rilanciare: tsc ed eslint puliti, vitest 1782/1782 (81 file). NON lanciare build, test o dev
server: gira un mvn verify sul backend e l'app locale è accesa.

Output: `review/delta-revisioni-1512-2026-12-15/<lente>-passata1.json`. È l'unico file che puoi scrivere. Contiene un array
di oggetti `{"id","severity":"CRITICO|MAGGIORE|MINORE|COSMETICO","feature","titolo","file","riga","evidenza","fix"}`, con
l'id prefissato dalla lente (V, H, A; X per l'antagonista).

## Passata 2 MIRATA (15/12/2026)
Perimetro: le correzioni dei finding accettati in `findings-passata1.json` (J1-J19). Il Judge è in `judge-passata1.md`. Il
commit delle correzioni è 2cdf364: `git diff 2b467bf 2cdf364`.

Revisore unico. Due compiti:
- per ogni J, dire se è chiuso, con l'evidenza su file e riga;
- cercare i problemi NUOVI introdotti dalle correzioni.

Dove guardare per i problemi nuovi:
- il grafico: la linea del 5% sempre presente, i punti di partenza a zero, le percentuali del backend, la legenda senza
  selezione, il residuo scuro col rombo, la quota sconosciuta;
- la lettura del wireframe;
- `lib/riserva.ts`: quote, motivi della percentuale assente, "previsto" e finestra chiusa;
- il kit condiviso: `colonneTesto` di TabellaEquivalente in TabellaDati, usato da tutte le card;
- TabellaStatica nella pagina;
- titolo "(5% e 2%)": menu, briciole, route-manifest e test di altre feature;
- uiplan: i dieci campi nuovi;
- i test nuovi: passano per la ragione giusta?

Respinti o rinviati dal Judge, da non riaprire salvo che le correzioni li peggiorino:
- X5: etichette dell'export decise da D-14 (e), punto aperto per l'utente;
- V9: spec_pins, che si risolvono col passo di handover.

Esiti già misurati, da non rilanciare: tsc ed eslint puliti; vitest come nel commit. Niente build, test o dev server.

Output: `review/delta-revisioni-1512-2026-12-15/verifica-passata2.json`. È un array di oggetti con questi campi:
- `id`: "J<n>", oppure "N<n>" per un problema nuovo;
- `esito`: "CHIUSO" o "APERTO", solo per i J;
- `severity`: solo per gli N e per un J ancora aperto;
- `feature`, `titolo`, `file`, `riga`, `evidenza`, `fix`.

## Passata 3 MIRATA (15/12/2026)

La passata 2 è FAIL 78: sono emersi 7 MINORE e 1 COSMETICO, gli N1-N8 di `verifica-passata2.json`, accettati in
`judge-passata2.md`. Le correzioni stanno nel commit 122749a, quindi il perimetro è `git diff 29d9552 122749a`.

Revisore unico. Due compiti:
- per ogni N1-N8, dire se è chiuso, con l'evidenza su file e riga;
- cercare i problemi NUOVI introdotti da queste correzioni, e solo da queste.

Dove guardare per i problemi nuovi:
- `percentualeUso`: base, arrotondamento, ripiego sul backend;
- la coerenza fra riquadri, ultimo punto del grafico e descrizione accessibile;
- la lettura a una e a due linee, con e senza montante;
- `QUOTA_NON_RICONOSCIUTA` e la quota grezza;
- i test nuovi: discriminano davvero?

N4 riapre per il formato lo stesso tema di X5: il file ha due decimali, la pagina uno, come da wireframe. È un punto aperto per
l'utente, da non segnalare come difetto.

Esiti già misurati, da non rilanciare: tsc ed eslint puliti, vitest 1795/1795.

Output: `review/delta-revisioni-1512-2026-12-15/verifica-passata3.json`, nello stesso formato della passata 2. Per gli N di
questa passata usa "M<n>".
