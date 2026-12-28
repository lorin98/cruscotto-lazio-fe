# Flusso stati - wireframe v2 (feature procedurale)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/procedurale/stati/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /procedurale/stati-sostegno | lista | lista v2 (KPI, card grafico, tabella interattiva, drawer) | csr.tx-0024.read, csr.tx-0025.read, csr.tx-0027.read |
| /procedurale/stati-pagamento | lista | lista v2 (KPI, card grafico, tabella interattiva, drawer) | csr.tx-0024.read, csr.tx-0025.read, csr.tx-0028.read |

TX-0027 e TX-0028 sono EQ con ui_hint list: pattern lista, con lo scoping territoriale-ada dichiarato nella pill del
perimetro (mai rimovibile). Due route separate (una per tipo di domanda), cosi' ogni pagina ha il suo grant, la sua voce
di menu e un indirizzo condivisibile; il passaggio fra le due e' nel menu, che conserva i filtri.

Cambiato il 22/10/2026 (giro G3 del backend): pill "Dati al" da TX-0024, download PNG, CSV, XLSX della card e CSV, XLSX
della tabella per intervento (GET /api/procedurale/stati-sostegno/{formato} e stati-pagamento/{formato}), nessun riferimento
al parametro `azione`.

## Component tree (per pagina)

- /procedurale/stati-sostegno: Shell > Barra filtri (con la pill "Dati al") > Breadcrumb > Titolo > KPI x2 (domande di
  sostegno, di cui non rilasciate) > Card Domande di sostegno per stato (barre impilate; interruttore Grafico | Tabella,
  vista iniziale Grafico; pulsanti PNG, CSV, XLSX) > Tabella interattiva per intervento e stato (cerca, Colonne, CSV, XLSX,
  ordinamento, totali dal backend, paginazione) > Drawer di anteprima dell'intervento > Stati
- /procedurale/stati-pagamento: come sopra con TX-0028 (cinque stati CSR-DP)

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /procedurale/stati-sostegno | Domande di sostegno per stato | barre orizzontali impilate (rilasciate, non rilasciate), undici voci di SR-01 nell'ordine del backend, poi gli altri stati | TX-0027 (totale) | filtra la tabella per intervento sulla voce (chip della pagina, non nell'URL); nella tabella equivalente link:elenco-stato-sostegno (elenco-operativo: /elenco-operativo/domande) | In compilazione con FONTE_NON_ATTIVA DOMANDE_IN_COMPILAZIONE: voce omessa e dichiarata, mai 0 |
| /procedurale/stati-pagamento | Domande di pagamento per stato | barre orizzontali impilate, cinque voci CSR-DP, poi gli altri stati | TX-0028 (totale) | come sopra; link:elenco-stato-pagamento | come sopra |

La tabella per intervento e' il contenuto principale della lista (una riga per intervento selezionato, righe complete nel DTO:
l'ordinamento e la ricerca sul client sono ammessi; i totali vengono dal campo totale del backend, mai sommati nel browser).
Gli altri stati (codici SIAN fuori catalogo, es. SOSPESA o l'estrazione a campione) non hanno colonne nella tabella (dal 10/12/2026): stanno nel totale e nel grafico, e una riga sotto la tabella li dice solo se ci sono.

## Download (come nel finanziario)

| pagina | dove | formati | file |
|---|---|---|---|
| /procedurale/stati-sostegno | card del grafico | PNG (vista Grafico), CSV, XLSX | PNG nel browser con l'intestazione di NFR-50 (non in audit); CSV e XLSX = GET /api/procedurale/stati-sostegno/{formato} |
| /procedurale/stati-sostegno | tabella per intervento e stato | CSV, XLSX | lo stesso file: una riga per intervento e stato (voci di SR-01, altri stati, totale dell'intervento) con domande e di cui non rilasciate, poi le righe del totale; tutte le colonne, non solo quelle scelte |
| /procedurale/stati-pagamento | card e tabella | come sopra | GET /api/procedurale/stati-pagamento/{formato} |

Stessi filtri della pagina (intervento, os, og, op, stato), header X-Requested-With, registrati in AUDIT_ESPORTAZIONE;
intestazione del file con tipo di domanda, perimetro (ADA per il P4) e ultimo dato sincronizzato per flusso.

## Link del flusso (drill-down dichiarati)

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /procedurale/stati-sostegno | elenco-stato-sostegno | Apri nell'elenco su una voce della tabella equivalente | elenco-operativo: /elenco-operativo/domande | - | statoSostegno = nome della voce o codice dell'altro stato, voceProgrammazione = filtro stato + intervento, os, og, op |
| /procedurale/stati-sostegno | elenco-stato-sostegno-riga | Apri nell'elenco su una voce del drawer di un intervento | elenco-operativo: /elenco-operativo/domande | - | statoSostegno, voceProgrammazione = filtro stato, intervento della riga |
| /procedurale/stati-sostegno | dettaglio-intervento-stati-sostegno | Apri il dettaglio dal drawer | procedurale: /procedurale/interventi/:codice | codice | stato |
| /procedurale/stati-pagamento | elenco-stato-pagamento | Apri nell'elenco su una voce della tabella equivalente | elenco-operativo: /elenco-operativo/domande | - | statoPagamento, voceProgrammazione = filtro stato + intervento, os, og, op |
| /procedurale/stati-pagamento | elenco-stato-pagamento-riga | Apri nell'elenco su una voce del drawer | elenco-operativo: /elenco-operativo/domande | - | statoPagamento, voceProgrammazione = filtro stato, intervento della riga |
| /procedurale/stati-pagamento | dettaglio-intervento-stati-pagamento | Apri il dettaglio dal drawer | procedurale: /procedurale/interventi/:codice | codice | stato |

Riproducibilita' (D-02 Rev. 4 di elenco-operativo, D-04 Rev. 5 del procedurale): `statoSostegno`/`statoPagamento` dell'elenco
selezionano le domande rilasciate che il report conta per quella chiave, quindi il link apre domande meno di cui non
rilasciate; l'etichetta lo dice ("Apri nell'elenco (n rilasciate)") e non c'e' link per una voce senza domande rilasciate o
con la fonte non attiva. Nell'elenco `statoSostegno` e `statoPagamento` valgono in alternativa a `stato`, e la voce si mostra
come chip (wireframe dell'elenco approvato).

## Filtri nell'URL (url_params)

| pagina | parametro | fonte (operationId.parametro) | multiplo | obbligatorio |
|---|---|---|---|---|
| /procedurale/stati-sostegno | intervento, os, og, op, anno, stato | TX-0027.intervento, .os, .og, .op, .anno, .stato | si' | no |
| /procedurale/stati-pagamento | intervento, os, og, op, anno, stato | TX-0028.intervento, .os, .og, .op, .anno, .stato | si' | no |

Con il filtro per stato area programmazione le domande non rilasciate (che non hanno quello stato) contano solo se il filtro
chiede le domande senza stato (D-04 Rev. 4): la pagina lo dice nella nota del KPI di cui non rilasciate.

## Stati resi (obbligatori)

- vuoto: "Nessuna domanda di sostegno (di pagamento CSR-DP) per i filtri scelti" con "Modifica i filtri"
- caricamento: scheletro della card e della tabella, `role="status"` + `aria-live="polite"`
- errore: `role="alert"`, discriminato sul problem-type (400 filtro non valido; 403; 503 con Retry-After; 429; 401/419)

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus dopo il cambio di route, focus-trap del drawer, tabella equivalente
  del grafico, intestazioni ordinabili come bottoni con lo stato annunciato, righe apribili con Invio, axe (deferito a step8).
- RESIDUO umano: leggibilita' della tabella larga (fino a 11 voci piu' gli altri stati) a 320 px con lo scorrimento
  orizzontale della sola tabella (WCAG 1.4.10); intestazioni brevi delle colonne (es. "Autorizzazione ente") con la
  descrizione completa di SR-01 nel nome accessibile.
- RESIDUO umano: il segmento "non rilasciate" delle barre impilate distinguibile senza colore; contrasto della resa finale.
- Con la voce In compilazione assente (fonte non attiva) anche il suo "di cui non rilasciate" e' reso come non disponibile
  (il DTO porta 0, ma per una voce senza fonte non ha significato): da confermare al gate.
- Download: un pulsante per formato con la sigla visibile e il nome accessibile completo (WCAG 2.5.3), aria-disabled
  durante la preparazione col focus sul pulsante (WCAG 2.4.3), esito in role=status, errore in role=alert col motivo.

## Punti aperti che toccano questo flusso

- OP-PR-06: profili misti: il report e' ADA, l'elenco aperto dai link e' regionale.
- OP-PR-08: regole del drill-down per stato (parte rilasciata).
- OP-PR-09: stato "PROPOSTO AL PAGAMENTO-ESTRAZ. CAMPIONE-DA ESEGUIRE" fra gli altri stati di pagamento (punto aperto del
  backend verso ARSIAL).
- Chiusi col giro G3 (22/10/2026): OP-PR-01 (pill "Dati al" da TX-0024), OP-PR-05 (CSV e XLSX di TX-0027 e TX-0028).

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /procedurale/stati-* | KPI, grafici, tabelle e anteprime | solo NO SIGC: non pertinenti con SIGC |

### Modifiche del flusso

- RF027: le 11 voci degli stati di sostegno nell'ordine di processo di Utilities SIAN (in compilazione, stampato, firmata,
  rilasciato, preso in carico, ricevibile, non ricevibile, in istruttoria presso ente competente, istruttoria atto
  ammissibile, istruttoria atto non ammissibile, istruita con esito positivo su tutte le misure), come le da' il backend
  (D-12 b del procedurale): il FE non le riordina. RF028 invariato.
- R02: etichette degli stati tutte visibili (barre orizzontali alte quanto serve, testo a capo).

### Regole comuni (kit, tutte le aree)

- **Filtro SIGC (R01, F1-F5)**: controllo "Tutti | SIGC | NO SIGC" sempre visibile nella barra dei filtri (parametro `sigc`,
  assente = tutti), conservato fra le pagine e fra le aree; filtra gli **interventi** per classificazione della
  programmazione (gli interventi non classificati restano fuori da SIGC e da NO SIGC). Ogni card dichiara la sua natura:
  **misto** (si ricalcola), **solo SIGC** / **solo NO SIGC** (col valore opposto: **non pertinente**), **il filtro non si
  applica** (dato non scomponibile: visibile normale).
- **Card non pertinente**: titolo e badge "Non pertinente al filtro NO SIGC" (o SIGC) con il motivo leggibile ("Riguarda solo
  le domande SIGC"); corpo in grigio, non interattivo, senza interruttore Grafico/Tabella e senza Scarica; il dato e' quello
  **senza** filtro (il backend col valore opposto risponde zero righe). La tabella equivalente resta leggibile dagli
  strumenti assistivi.
- **Assi (R02)**: nessuna etichetta saltata; barre orizzontali alte quanto serve al numero di categorie; zoom solo oltre una
  soglia alta; verifica a 1680, 1100 e 390 px.
- **Sinottici (R09)**: valore su una riga (carattere adattivo, formato compatto con il valore pieno accessibile), unita' non
  separabile dal numero.
- **Barra dei filtri (R11)**: attaccata al bordo superiore scorrendo (e il menu laterale con lei).
- **Tabelle medio-grandi (R12)**: intestazione ferma scorrendo, riquadro alto quanto la finestra, 25 righe per pagina,
  prima colonna ferma nelle tabelle larghe.
- **Ciambelle (R05, R06)**: importo e percentuale nelle etichette, totale al centro.

## Revisione del 10/12/2026 (note del 09/12/2026 sull'ambito procedurale, scelte dell'utente del 10/12/2026)

- P2: nella tabella per intervento e stato (sostegno e pagamento) esce la colonna "Altri stati" e le colonne per codice in
  Colonne. Da dove veniva: TX-0027/TX-0028 contano le domande per codice di stato SIAN; "Altri stati" erano i codici che non
  sono fra gli 11 stati della domanda di sostegno (5 di pagamento) di SR-01. Sui dati di oggi e' sempre vuota ("nessuno").
  Se compaiono, una riga sotto la tabella li dice; restano nel totale, nel grafico e nei file.
- P6: niente voce "Sottofasi di ammissibilita'" nel menu.

## Revisioni del 24/12/2026 (revisione interna del procedurale del 22/12)

Fonte: revisione interna dell'ambito procedurale del 22-23/12/2026 (Leonardo con Lavinia e Alessia, Word "Revisione
cruscotto ambito procedurale_22121016" in `documenti/note-e-richieste/`), piano del 24/12/2026
(`lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/PIANO-REVISIONI-24122026.md`), scelte D5 e D6 accettate
dall'utente il 24/12/2026.

- **P4 e P5, riga del totale.** Nelle tabelle "Domande di sostegno per intervento e stato" e "Domande di pagamento per
  intervento e stato" la riga del totale si chiama "Totale" (non piu' "Totale (dal backend, tutti gli interventi dei
  filtri)") e compare solo se la risposta ha almeno due interventi: con un solo intervento (filtro su un intervento, o un
  solo intervento con domande) coinciderebbe con la sua riga. Mentre si cerca nella tabella l'etichetta resta "Totale" e
  compare la nota "Il totale resta quello di tutti gli interventi dei filtri, non solo di quelli cercati", perche' il totale e'
  quello del backend. I file CSV e XLSX non
  cambiano (la riga del totale c'e' sempre, come nell'export del backend).
- **P3 (solo risposta).** Una domanda puo' essere stampata ma non rilasciata: nel SIAN "stampata" viene prima di "firmata" e
  "rilasciata", quindi le domande stampate sono fra le non rilasciate (come quelle in compilazione), che restano fuori
  dall'elenco operativo. Nessuna modifica.

## Revisione del 28/12/2026: filtro per anno di raccolta (scelte A1 e A2 dell'utente del 28/12/2026)

Fonte: richiesta R5 della mail di Deloitte e della Regione del 14/12/2026 ("prevedere un filtro in tutte le sezioni che permetta di selezionare l'anno di campagna della singola domanda"); risposta di Deloitte e della Regione del 28/12/2026 alla domanda 6a della nostra mail del 15/12/2026: il filtro "vale per tutti gli ambiti".

- Il filtro "Anno di raccolta" del pannello (vedi il flusso panoramica) vale anche per TX-0027 e TX-0028 e per i loro file.
- Le domande non rilasciate non hanno l'anno: con un anno scelto restano fuori. Il KPI "Di cui non rilasciate" vale 0 e sotto il
  valore dice "con il filtro Anno di raccolta non si contano: non hanno l'anno"; nel grafico e nella tabella la loro parte e' 0.
  E' la stessa regola del filtro per stato area programmazione (D-04 Rev. 4), che le conta solo se chiede le domande senza stato.
