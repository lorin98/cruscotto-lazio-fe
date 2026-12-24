# Judge FE, passata 1 (24/12/2026): delta della riunione del 18/12 e del procedurale del 22/12

Perimetro: `git diff a109341 HEAD` (196 file, `perimetro.txt`). Ho controllato ogni finding sul codice (git, grep, lettura).
Dove serviva ho guardato anche il BE: `PostgresElencoOperativoAdapter.perSigc`, `PredicatiReport.numeroAnnualita`, D-16 di
finanziario, SC-EO_ANNUALITA. Non ho lanciato build né test.

## Esito delle lenti

| Lente | Finding | Severità dichiarate |
|---|---|---|
| V | 18 | 2 MAGGIORE, 14 MINORE, 2 COSMETICO |
| H | 14 | 4 MAGGIORE, 10 MINORE |
| A | 9 | 2 MAGGIORE, 7 MINORE |
| Antagonista (X) | 11 | 4 MAGGIORE, 5 MINORE, 2 COSMETICO |

52 finding in tutto:
- confluiscono in **27 accettati**: 4 MAGGIORE, 21 MINORE e 2 COSMETICO;
- **1 è respinto** (H11);
- **5 punti richiedono una decisione** (D1-D5): X9, V15 e V16 per intero; parte di V12/X5 e parte di X1.

### Gate non declassabili della FE

- **Nessun finding CRITICO.**
- **Il delta non tocca rotte, guardie, `contextProjection`, CSRF né `dangerouslySetInnerHTML`.** Su `src/app` cambia solo
  `aree.ts`, cioè la `ricercaConservata` del finanziario.
- **`check-ui-authz` contro `handover/`: pass** (prova della lente A, in sola lettura).
- **La spec non è allineata.** Contro `specs/` lo script risponde "spec manomessa", perché le pin sono ancora quelle del giro
  A. Security e operationId sono invariati fra le due copie: non è un allargamento dei grant. Va corretto prima del gate step8,
  ed è J18 (io).

## Accettati

### MAGGIORE (4)

| J | Origine | Assegnato | Contenuto |
|---|---|---|---|
| J1 | V1, V2, H1, X1, X2 | fin | Top-up e RF006: due regole per l'impegnato sulla dotazione |
| J2 | V3, H3, A1, X3 | fin | Parametro `anno` condiviso fra l'anno n della riserva e il filtro anno di raccolta |
| J3 | A5, H2, A9, V12, X5 | fin | Drill-down delle classi di annualità: il link apre un insieme diverso dalla cella |
| J4 | A8 | elenco | Sinottico anno × annualità: chiave di riga con l'indice, il focus finisce sul body |

**J1, top-up e RF006.** `datiDellaSezione` (AvanzamentoReport.tsx:281), `useImpegnatoOltre` e `notaDelFlusso` decidono "oltre
la dotazione" sull'impegnato lordo. La ciambella J18 e il Sankey usano invece l'impegnato senza top-up
(`impegnatoSullaDotazione`). Esempio: dotazione 100, impegnato 105, residuo del BE +5. La variante approvata (P-8,
avanzamento.html:139) vuole la ciambella "impegnato senza top-up / dotazione residua"; il codice disegna la barra e scrive
"supera di 5".

Anche il box "Impegnato sulla dotazione" usa il lordo. Coi dati del test J18 dice 62,5 %, la ciambella 50 %. Il wireframe vuole
i rapporti "uguali alla percentuale della sua ciambella".

C'è poi un caso limite: con residuo 0, `topUp` è null anche se tutto l'oltre è top-up.

H1 propone la correzione giusta: una sola funzione pura che serve tutti questi punti. Tengo MAGGIORE: la pagina contraddice il
residuo del BE proprio nel caso per cui la variante è stata approvata. V2, che era MINORE, confluisce qui. L'estensione di X1
alla panoramica va in D2.

**J2, parametro `anno` condiviso.** In a109341 `anno` era in `PARAMETRI_DI_PAGINA` e il menu non lo conservava fra le pagine.
Dopo il delta è il filtro D-15 e `ricercaDeiFiltriFinanziari` lo porta in tutte le voci del menu, riserva compresa. La riserva
continua a leggerlo e scriverlo come suo anno n (page.tsx:8). La frase aggiunta in RiservaReport.tsx:186 ammette la
condivisione ma non la impedisce. È una regressione rispetto a sigc.md:156, "non usa il filtro anno (ha il suo anno n)".

panoramica.md:190 ("la pagina lo dice se nell'indirizzo c'è un anno") prevede che un anno arrivi nell'indirizzo, ma non che
diventi l'anno n. Nemmeno prevede il verso opposto. A1, che era MINORE, segue la maggioranza.

**J3, drill-down delle classi di annualità.** Ho verificato quattro difetti:
- La riga "6ª annualità" della tabella per intervento usa `classeDi`, quindi apre `numeroAnnualita=5..10`. Una voce non
  riconosciuta apre tutto l'anno. Entrambi i casi vanno contro la regola fail-closed di link-elenco.ts:132.
- Per le classi numerate il link forza `sigc=true` al posto dei filtri correnti, e il test alla riga 69 fissa proprio questo
  comportamento. Il wireframe (domande.md:44) dice invece "+ filtri correnti". `numeroAnnualita` vale già solo per le SIGC
  (`PredicatiReport.numeroAnnualita`).
- "NO SIGC: domanda unica" usa `sigc=false`, che nel BE è un filtro per intervento (`perimetroIntervento`). Il wireframe chiede
  "il criterio delle domande di sostegno dell'elenco". D-16 conferma: domanda di sostegno NO SIGC = DOMANDA_UNICA.
- Nel dettaglio dell'intervento i link di classe non seguono OP-FE-11. Il trigger di `elenco-anno-intervento` nello uiplan dice
  ancora "Senza sigc".

V12 e X5 segnalano un quinto caso. Le SIGC con prima annualità falsa e senza numero (P5 di SC-EO_ANNUALITA) sono
NON_CLASSIFICATA in TX-0008 e `annualita=ALTRE` nell'elenco. Il fix di V12 (`ALTRE` + `NON_CLASSIFICATE`) è sbagliato, perché
`ALTRE` comprende anche le domande numerate dalla 2a in su. Va in D1.

**J4, chiave di riga del sinottico.** `chiaveRiga` contiene la posizione `k` (SinotticoDomande.tsx:254). La card si ricalcola
sull'insieme filtrato (A1 approvata), quindi dopo "Filtra per" la riga cambia chiave e viene rimontata, e il focus finisce sul
body. Il wireframe (domande.md:110-112) lo vieta espressamente, e TabellaRipartizione (riga 212) usa già la chiave della voce.

Il test non lo vede: il mock restituisce sempre le stesse sei voci. Inoltre la seconda sequenza di clic non si può raggiungere
dall'interfaccia.

### MINORE (21)

| J | Origine | Assegnato | Contenuto |
|---|---|---|---|
| J5 | A3, X4, H13, A6 | fin | Righe d'azione del riepilogo: link sull'intervento intero e nome accessibile del padre |
| J6 | V10, H4 | fin+proc | Chip "Famiglia SRA" mai mostrato nella barra del procedurale |
| J7 | A4, X11 | elenco+fin | Colonne salvate prima del rilascio: le colonne nuove nascoste tornano visibili |
| J8 | H7, X10, V18 (a) | fin | "6ª" contro "6a": due grafie dell'annualità, regola in tre posti |
| J9 | V4, V5 | fin | Card delle quote: titolo, sottotitolo, centro e tratteggio non come il wireframe |
| J10 | V6, X8 | fin | Trascinamenti solo nel tooltip; colonne della tabella equivalente diverse dal wireframe |
| J11 | V7, X7 | fin | "Top-up: fonte non attiva" assente dalle barre e dalla nota dell'eccedenza |
| J12 | V8, X6 | fin | "Non dipende dall'anno" mancante in box, legenda e colonna top-up |
| J13 | V9 | fin | Un chip per anno di raccolta invece di uno solo |
| J14 | V11 | elenco | Ordine delle annualità nel grafico per prima apparizione |
| J15 | V13 | io | Link elenco-intervento-anno-annualita e domanda-rettificata assenti dagli uiplan |
| J16 | V14 | fin | Dettaglio: tabella per classe senza richiesto, ammesso e pagato |
| J17 | A2 | fin | Tooltip dei trascinamenti con `<br/>` in richText |
| J18 | A7 | io | Spec pinnate (handover/, spec_pins) ferme al giro A |
| J19 | H5 | fin | Famiglia dell'intervento calcolata da due funzioni con regole diverse |
| J20 | H6 | fin | CaselleFamiglie ricopia le Caselle del kit e perde etichetta, disabilitato e vuoto |
| J21 | H8 | fin | annoRaccoltaValido e MAX_NUMERO_ANNUALITA duplicano regole del contratto |
| J22 | H9 | fin | Funzioni pure nuove nei componenti ui/ (la parte di RF006 sta in J1) |
| J23 | H10 | elenco | notaSenzaImporto duplica testoSenzaImporto; criteri composti nel componente |
| J24 | H12 | fin | Voci D-18 in quattro elenchi; array paralleli in spesa.ts |
| J25 | H14 | elenco | Pagato per tranche: un Importo assente diventa 0 |

Note sulle severità:
- **H4 → MINORE.** I filtri applicati sono giusti. Cambia solo la resa dei chip, non i dati.
- **X10 e X11 → MINORE**, uniti ai rispettivi MINORE (H7 e A4). Per J7 il comportamento non è di formattazione: le colonne nuove
  ricompaiono, anche dopo una ricarica della scheda.
- **A6 confluisce in J5:** stesso componente, la correzione è rendere le righe d'azione non apribili.

### COSMETICO (2)

| J | Origine | Assegnato | Contenuto |
|---|---|---|---|
| J26 | V17 | fin | Avanzamento: riga della fonte nei rapporti, etichetta, motivo del filtro anno, linea della dotazione |
| J27 | V18 (b, c) | fin | "Azione senza azione...", formatNumber e "0" per l'assenza, posizione della colonna Totale |

## Respinti

- **H11** (resa SIGC / NO SIGC in quattro funzioni). Respinto per tre motivi:
  - nel delta la duplicazione nuova è `testoPerimetroIntervento`, tre righe: sotto la soglia della checklist;
  - non dà risultati diversi dalle altre funzioni;
  - il refactor proposto (etichette uniche in `shared/lib/sigc.ts` usate da entities, procedurale ed elenco) tocca codice fuori
    dal perimetro.

  Il costo della passata P13 è già pagato.

Nessun altro respinto: tutti i file e le righe citati esistono e i problemi descritti sono reali.

## Finding contestati (CRITICO rigettati)

Nessuno: nessuna lente ha dichiarato un CRITICO.

## Richiedono una decisione (non sono difetti del codice)

Questi punti chiedono di cambiare il comportamento approvato nei wireframe, oppure un dato che il contratto non ha.

- **D1, cella "Non classificate" (parte di V12 e X5).** TX-0008 la definisce come le SIGC senza numero, con la prima annualità
  falsa compresa. L'elenco non ha un filtro che selezioni esattamente quell'insieme:
  - `NON_CLASSIFICATE` = PRIMA_ANNUALITA nulla;
  - `ALTRE` comprende anche le domande numerate.

  Le strade possibili:
  - un parametro esatto chiesto a green-be (es. `senzaNumero=true`) e un `sigc` per domanda, come già previsto in OP-FE-11;
  - nessun link su quella cella;
  - il link di oggi, con una nota che dichiari lo scarto.
- **D2, panoramica (estensione di X1).** Il box "Impegnato sulla dotazione" della panoramica (aggregati.ts `quotaImpegnata`)
  divide l'impegnato con il top-up. Nessun wireframe lo lega alla ciambella RF006. Va deciso se deve togliere il top-up come
  l'avanzamento dopo J1.
- **D3, V15.** Col filtro anno il KPI "Pagato lordo sulla dotazione" è "non calcolabile", ma la card "Avanzamento per
  intervento" disegna la stessa media ponderata. Per quella card il wireframe dice "il resto invariato", quindi cambiarla
  modifica un flusso approvato.
- **D4, V16.** determine.md:211 chiede il valore ("il comparto (Ortofrutta)"), ma la sua stessa tabella dei dati (riga 51)
  mappa solo i flag, e TX-0020 non porta il comparto. Le strade possibili:
  - aggiungere comparto e stato a TX-0020 (BE);
  - correggere il wireframe.
- **D5, X9.** Famiglia di intervento nel pannello dell'elenco operativo. panoramica.md:177 limita F1 al pannello comune ("l'elenco
  operativo ha il suo pannello") e il wireframe dell'elenco del 24/12 non la prevede. Estenderla cambia un flusso approvato.

## Assegnazioni

| Filone | J |
|---|---|
| fin | J1, J2, J3, J5, J8, J9, J10, J11, J12, J13, J16, J17, J19, J20, J21, J22, J24, J26, J27, più la parte del kit di J6 e J7 |
| elenco | J4, J14, J23, J25, più la parte dell'elenco di J7 |
| proc | la chiamata di J6 (`useCriteriNellIndirizzo` passa le voci degli interventi) |
| io | J15, J18, più le parti di uiplan di J2 (rotta della riserva) e J3 (query di DOMANDA_UNICA, trigger di elenco-anno-intervento, OP-FE-11) |

## Punteggio

`review-score.sh FULL findings-passata1.json`: critici 0, maggiori 4, minori 21, cosmetici 2. Punteggio **0/80, FAIL**
(rc 2).

Prossimi passi:
1. correggere i 27 J;
2. far decidere D1-D5 all'utente;
3. eseguire la passata 2 mirata.
