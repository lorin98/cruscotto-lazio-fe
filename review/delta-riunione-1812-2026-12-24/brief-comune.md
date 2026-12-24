# Review step9 FULL sul delta delle revisioni della riunione del 18/12/2026 e del procedurale del 22/12 (24/12/2026, passata 1)

La forma è la stessa della review FULL del giro A (`review/delta-revisioni-1512-2026-12-15/brief-comune.md`). Valgono le
sezioni "Riferimenti" e "Regole" a cui quel brief rimanda (`review/revisioni-2026-10-31/review/brief-comune.md`), salvo
perimetro, output e scelte qui sotto.

**Intensità:** FULL, perché le feature hanno authz e scoping.

**Feature:** finanziario, elenco-operativo, procedurale, fisico, istituzionale. Il kit condiviso e i filtri sono cambiati.

**Repo frontend:** `C:/Users/lorin/Desktop/Lorenzo/sian-ng/progetti/arsial/arsial-cruscotto/cruscotto-lazio-fe`.

**Backend di riferimento**, in `../cruscotto-lazio-be`:
- contratti in `openapi/openapi-<slice>.json`; le copie FE sono in `specs/`;
- decisioni in `datamodel/<slice>-decisions.json`; le revisioni del 24/12/2026 in fondo a ogni voce, comprese le
  "Precisazioni approvate ... 13:22:03Z";
- scenari in `acceptance/<slice>-scenarios.json`.

**Richieste di partenza**, in `../../lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/`:
- piano in `PIANO-REVISIONI-24122026.md`: F1-F8 mail di Deloitte, M1-M8 note di Leonardo, P1-P13 revisione del procedurale,
  R5 e R2;
- approvazioni in `APPROVAZIONE-2412.md` (19 wireframe e scelte A1-A12) e `APPROVAZIONE-2412-B.md` (variante con top-up di
  RF006).

## Cosa è cambiato

Perimetro: `git diff a109341 HEAD`, esclusi stati e report dei gate. L'elenco dei 196 file è in `perimetro.txt`.

**Wireframe approvati**, in `wireframes/`: 19 flussi più la variante RF006. I testi visibili, l'aria e le tabelle equivalenti
del codice devono seguirli.

**Commit, in ordine:**
- **Filtri (F1)**: 052adcf. Famiglia di intervento nel pannello e nella barra (`entities/filtri`, `shared/ui`). È usato da
  tutti gli ambiti.
- **Finanziario**, da 13c527a a 376ea91, più 2d2f2d6 e d92a15e:
  - D-15: filtro per anno di raccolta;
  - D-16: classi di annualità e drill-down verso l'elenco con anno e `numeroAnnualita`;
  - D-18: top-up e trascinamenti in dotazione, riepilogo, panoramica e avanzamento; i quattro rapporti; "Oltre la
    dotazione"; RF006 col residuo senza top-up (J18 del BE);
  - D-17: righe d'azione nel riepilogo.
- **Elenco operativo**: b7df3ff, 8eb5654, e612f76 (uiplan), 8ff4e4b (J24), 9144298 (J23, il testo della fonte arriva dal BE),
  5f05df3 (J10). Contiene:
  - sinottico anno × annualità;
  - chip del numero di annualità;
  - colonne tipologia, punteggi e SIGC/NO SIGC;
  - scheda con tranche, rettifiche e tipologia.
- **Procedurale**: 3c23bc3, 5e51795, eaf1f68, 2ce2000. Contiene:
  - P1: quinto KPI "Importo richiesto";
  - P2: card di sintesi al posto dei grafici per stato;
  - P4/P5: riga "Totale";
  - P6: perimetro SIGC/NO SIGC;
  - P7: tabella RF029;
  - D-13: determine a schede con tipologia.
- **"NO SIGC" (P13)**: fb30cdf, 324 sostituzioni in 61 file. Il nome del file scaricato dell'istituzionale è
  `verifica-smp-no-sigc-...`. I codici interni `NO_SIGC` restano.

## Scelte approvate dall'utente (24/12/2026)

Non sono finding: segnala solo se il codice le tradisce. Le A1-A12 sono in `APPROVAZIONE-2412.md`. Le più rilevanti per il FE:
- A1: anno × annualità sull'insieme filtrato;
- A2: tipologia nei pagamenti solo come colonna;
- A5: importo richiesto non nella card della Home;
- A6: grafici per stato tolti solo dalla panoramica;
- A9: pagato sulla dotazione col netto, sull'impegnato col lordo;
- A10: grafico del riepilogo col filtro anno, coi pagamenti lordi e la dicitura;
- A11: "Con pagamento";
- A12: azione dalle righe ASR2-20.

## Punti da valutare

- **Wireframe e codice.** Coerenza per ognuno dei 20 flussi: testi visibili, etichette, ordine delle card, tabelle equivalenti
  dei grafici, descrizioni accessibili.
- **Filtro famiglia e filtro anno.**
  - Stato nell'URL e preferenze salvate.
  - Combinazione con gli altri filtri.
  - Le parti "non calcolabili con il filtro anno": il motivo arriva dal backend?
  - I drill-down portano davvero `anno`, `numeroAnnualita` e `sigc` verso l'elenco, come nello uiplan?
- **Top-up e trascinamenti.**
  - Assenza della fonte, cioè TIPOLOGIA_FINANZIAMENTO non attiva.
  - Somme e percentuali nelle ciambelle, nel Sankey ("Oltre la dotazione") e nei rapporti.
  - Coerenza col residuo del BE.
- **Elenco operativo.**
  - Colonne a scelta nuove e preferenze salvate dagli utenti: colonne prima assenti, ordine.
  - Export.
  - Chip `numeroAnnualita` con multi-valore.
  - Il testo della fonte mostrato com'è.
- **Procedurale.** Riga "Totale" con uno e con più interventi; perimetro SIGC/NO SIGC; schede delle determine con campi
  mancanti ("non indicato nella determina").
- **Passata "NO SIGC".**
  - Nessun codice interno toccato per errore.
  - Testi aria e test.
  - Nomi dei file scaricati.
- **Authz e scoping.** Le pagine e i link nuovi rispettano i permessi `csr.tx-*` dello uiplan? Ci sono rotte nuove senza
  guardia?
- **Test.** Discriminano davvero, o passano per la ragione sbagliata?

Esiti già misurati, da non rilanciare: tsc ed eslint puliti, vitest 1836/1836 (82 file). NON lanciare build, test o dev
server: sul backend gira il gate step10.

Output: `review/delta-riunione-1812-2026-12-24/<lente>-passata1.json`, l'unico file che puoi scrivere.
- Contiene un array di oggetti `{"id","severity":"CRITICO|MAGGIORE|MINORE|COSMETICO","feature","titolo","file","riga","evidenza","fix"}`.
- L'id ha il prefisso della lente: V, H, A, e X per l'antagonista.
- Scrivi il file subito e aggiornalo man mano.

## Passata 2 MIRATA (24/12/2026)

Perimetro: `git diff b96ad6f 4e36ba6`. Contiene le correzioni dei finding accettati in `findings-passata1.json` (J1-J27) e le
decisioni dell'utente delle 14:37:17Z:
- D1: la cella "Non classificate" non ha link;
- D2: il box "Impegnato sulla dotazione" della panoramica senza top-up;
- D3: la card "Avanzamento per intervento" non calcolabile col filtro anno;
- D4: il wireframe delle determine mostra solo i flag;
- D5: la famiglia nel pannello dell'elenco resta fuori.

Il Judge della passata 1 è in `judge-passata1.md`. I wireframe corretti per D1-D4, in attesa dell'approvazione dell'utente,
sono in `../../lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/wireframe-bozze-3/`: `fin/finanziario/domande`,
`fin/finanziario/panoramica`, `proc/procedurale/determine`. Per quei flussi confronta il codice con le bozze.

Revisore unico. Due compiti:
- per ogni J, dire se è chiuso, con l'evidenza su file e riga e il test che lo prova;
- cercare i problemi NUOVI introdotti dalle correzioni.

Dove guardare per i problemi nuovi:
- **Funzione unica di J1** (impegnato sulla dotazione senza top-up): ciambella, barra, box, nota del flusso, Sankey e panoramica
  (D2) devono dire la stessa cosa, anche con residuo 0, top-up assente e fonte non attiva.
- **Parametro della riserva separato dal filtro anno (J2):** link vecchi con `anno`, menu, briciole, preferenze.
- **Link delle classi (J3):**
  - numeri esatti;
  - fail-closed;
  - filtri correnti invece di `sigc=true`;
  - DOMANDA_UNICA;
  - OP-FE-11 nel dettaglio;
  - uiplan.
- **Kit condiviso**, usato da tutte le feature:
  - colonne nuove nascoste per gli stati salvati prima (J7). Un effetto collaterale è dichiarato: uno stato di prima del
    rilascio riparte con le colonne opzionali nascoste. Valuta se è accettabile, sapendo che gli stati stanno nella history;
  - voci degli interventi nel hook (J6);
  - regola unica della famiglia (J19): i codici atipici vanno in "Altro";
  - CaselleFamiglie coi pezzi del kit (J20).
- **Funzioni spostate in lib (J22, J23, J24):** devono essere equivalenti a prima.
- **Test nuovi:** discriminano davvero?

Respinto dal Judge, da non riaprire salvo peggioramenti: H11.

Esiti già misurati, da non rilanciare: tsc ed eslint puliti, vitest 1874/1874 (83 file). Niente build, test o dev server.

Output: `review/delta-riunione-1812-2026-12-24/verifica-passata2.json`, array di
`{"id":"J<n>"|"N<n>","esito":"CHIUSO|APERTO" (solo J),"severity" (N e J aperti),"feature","titolo","file","riga","evidenza","fix"}`.
