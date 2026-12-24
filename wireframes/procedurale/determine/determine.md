# Flusso determine - wireframe v2 (feature procedurale)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> del flusso (`wireframes/procedurale/determine/`, hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

NUOVO il 30/10/2026 nella feature procedurale: riallineamento degli ambiti (MIN-20261029, A-1 e A-5: TX-0020 ha l'ambito
procedurale del suo requisito RF020). Portato dal flusso `determine` del fisico (git HEAD
`wireframes/fisico/determine/`, approvato il 22/10/2026) e adattato al contratto nuovo della slice procedurale (pack 1.4.0,
catalogo rev. 4): indirizzo `GET /api/procedurale/domande/{codice}/determina`, campo `perimetro` nella risposta, P4 sul
perimetro ADA con 404 uguale per la domanda fuori perimetro e per quella inesistente, menu e breadcrumb del procedurale.
Il vecchio indirizzo `/fisico/determine` non resta come alias (A-4). Restano come prima: nessun export, nessun ultimo dato
sincronizzato, link alla scheda della domanda nell'elenco operativo.

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /procedurale/determine/:codice? | dettaglio | dettaglio v2 (modulo di ricerca, testata, KPI, tabella) | csr.tx-0020.read |

Profili con il grant (catalogo rev. 4): p1-dirigente, p2-referente-adg, p3-funzionario-area-pro (regionali) e
p4-responsabile-procedimento-ada (SCOPED sul perimetro ADA, `territoriale-ada`). P5 non lo ha piu' (A-2), ne' il P3
dell'area fisica, P6, P7 e i P3 delle altre aree: 403 dal backend, la voce di menu non compare.

Il segmento `:codice` e' facoltativo (react-router: `:codice?`): senza codice (`/procedurale/determine`, la voce di menu) la
pagina mostra solo il modulo di ricerca e lo stato "senza codice", senza letture; con il codice legge TX-0020. Una sola
route, un solo pattern: lo stato senza codice e' lo stato vuoto del dettaglio (come approvato per il fisico il 22/10).

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), lo stesso della scheda della domanda dell'elenco operativo.

- /procedurale/determine/:codice?: Shell (menu Procedurale, voce "Determine di una domanda") > Breadcrumb (Home >
  Procedurale > Determine di una domanda > Domanda) > Card "Cerca le determine di una domanda" (modulo role=search: codice
  a barre, Cerca) > Testata (tipo della domanda, "non piu' negli scarichi SIAN" se chiusa, numero di determine valide,
  perimetro, "Apri la scheda della domanda") > KPI x2 (numero di determine, determina attuale) > "Determine valide, dalla
  piu' recente": una card per determina (data e codice nel titolo, badge della tipologia e "Determina attuale" sulla
  prima, campi della tipologia, "Da questa determina la domanda prende") > Stati (revisione del 24/12/2026)

Niente barra dei filtri, pill "Dati al" e download: TX-0020 non ha parametri di query, non porta `ultimiDatiSincronizzati`
e non ha un endpoint di export (e' una scheda, come TX-0058 dell'elenco). Il perimetro, che nelle altre pagine del
procedurale sta nella barra dei filtri, qui e' un badge della testata, come nella scheda della domanda dell'elenco.

## Campi (provenance `spec`: `openapi-procedurale.json`)

| campo | schema | resa |
|---|---|---|
| codiceABarre, tipoDomanda, domandaChiusa | DetermineDomanda | titolo, badge del tipo, badge "Domanda chiusa" |
| perimetro (REGIONALE, ADA) | DetermineDomanda | badge "Perimetro: regionale" o "Perimetro: ADA, domande della tua area" |
| corrente.valore (codice, data), corrente.motivo | DeterminaCorrente, DeterminaDellaDomanda | KPI Determina corrente; NON_VALORIZZATO detto in testo |
| elenco[] (codice, data, fonteStatoAreaProgrammazione, fonteComparto) | DeterminaDellaDomanda | card delle determine, KPI "Numero di determine"; la riga "Da questa determina la domanda prende" |
| elenco[].tipologia, statoAssegnato, contributoRichiesto, contributoAmmesso, responsabileProcedimento, adaRiferimento | DeterminaDellaDomanda (D-13 del backend) | badge della tipologia e campi della card secondo la tipologia |
| protocolloAgea, dataPresentazione | DetermineDomanda (D-13 del backend) | campi delle card di presentazione e di presentazione e istruttoria |

## Grafici del flusso

Nessun grafico: la risposta e' un elenco breve di determine (codice, data e due indicatori si/no), che la tabella rende
meglio di qualunque tipo del catalogo; i KPI riassumono la corrente e la fonte dei due campi.

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /procedurale/determine/:codice? | nessuno | - | TX-0020 | - | determina corrente assente: motivo NON_VALORIZZATO detto in testo, elenco vuoto |

## Link del flusso (drill-down dichiarati)

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /procedurale/determine/:codice? | cerca-domanda | Cerca nel modulo (anche dallo stato senza codice) | procedurale: /procedurale/determine/:codice? | codice (sole cifre del testo scritto) | - |
| /procedurale/determine/:codice? | scheda-domanda | "Apri la scheda della domanda" nella testata | elenco-operativo: /elenco-operativo/domande/:tipo/:codiceABarre | tipo = tipoDomanda, codiceABarre = codiceABarre della risposta | - |
| /procedurale/determine/:codice? | scheda-di-partenza | "Apri la scheda della domanda di <tipo>, scheda Determine" nell'avviso "domanda dell'altro tipo" | elenco-operativo: /elenco-operativo/domande/:tipo/:codiceABarre | tipo = tipo portato dal link della scheda (state), codiceABarre = codice cercato | - |

`scheda-domanda` si vede solo con il grant csr.tx-0058.read (gate di UX: tutti i profili con csr.tx-0020.read lo hanno; per
il P4 anche TX-0058 e' sul perimetro ADA, quindi la scheda della domanda trovata qui si apre) e con la domanda non chiusa
(`domandaChiusa` falso): la scheda dell'elenco risponde 404 per le domande chiuse. Il passaggio inverso, dalla scheda
dell'elenco a questa pagina, lo dichiara la feature elenco-operativo (`determine-della-domanda`, OP-EO-07).

In arrivo da `determine-della-domanda` (decisione D1 dell'utente del 30/10/2026, review step9 EO-01): il link porta il tipo
della scheda nello state della navigazione, mai nell'indirizzo. TX-0020 ha solo il codice a barre e sceglie la domanda con
la regola dell'aggancio (per prima la domanda con determine aperte), quindi un codice di due domande (SOSTEGNO e PAGAMENTO,
scenario SC-PC_DETERMINA_TIPO) puo' dare la domanda dell'altro tipo, anche quando la domanda di partenza non ha determine
aperte: se `tipoDomanda` della risposta e' diverso dal tipo portato dal link, la pagina lo dice in un avviso
`role="status"` sopra la testata, con un testo vero in ogni caso (decisione D4 dell'utente del 30/10/2026, review step9
passata 2), e offre il link `scheda-di-partenza` alla scheda della domanda di partenza aperta sulla scheda Determine
(elenco-operativo: /elenco-operativo/domande/:tipo/:codiceABarre, tipo = tipo portato dal link, codiceABarre = codice
cercato; visibile con csr.tx-0058.read). Il tipo si legge una volta sola all'arrivo: senza state (ricarica, Indietro o
Avanti del browser, indirizzo condiviso, ricerca dal modulo) o dopo un cambio d'utente nessun avviso.

## Filtri nell'URL (url_params)

Nessun parametro di query: TX-0020 ha solo il codice a barre, nel path.

| pagina | parametro | fonte (operationId.parametro) | multiplo | obbligatorio |
|---|---|---|---|---|
| /procedurale/determine/:codice? | nessuno (codice nel path) | - | - | - |

## Perimetro e domanda non trovata (P4)

- La risposta dichiara `perimetro`: REGIONALE per P1, P2, P3 dell'area procedurale e per chi ha anche uno di questi
  profili; ADA per il solo P4. La testata lo dice in un badge di testo (scelta di disegno 2 del dossier).
- Il P4 trova solo le domande della sua area; se lo stesso codice a barre e' di due domande, la scelta si fa fra quelle
  della sua area (D-11 del backend).
- Una domanda fuori dal perimetro del P4 risponde 404 NOT_FOUND con lo stesso corpo di una domanda inesistente (anche il
  P4 senza gruppi ADA riceve 404, mai 403): la pagina mostra lo stesso messaggio nei due casi, "Domanda non trovata:
  nessuna domanda con il codice a barre ... fra quelle che puoi consultare", e non distingue i casi in nessun modo
  (testo, stato, focus, tempi), cosi' non rivela l'esistenza di domande di altre aree.

## Stati resi (obbligatori)

- senza codice (vuoto iniziale): "Scrivi il codice a barre di una domanda..." e il solo modulo, nessuna lettura
- domanda dell'altro tipo (solo in arrivo dalla scheda dell'elenco con un tipo diverso da `tipoDomanda`): `role="status"`,
  "Il codice a barre N e' anche di una domanda di <tipo della risposta>: questa pagina mostra quella domanda, non la domanda
  di <tipo della scheda> da cui arrivi." con il link alla scheda di partenza
- vuoto: determina corrente null con motivo NON_VALORIZZATO ed elenco vuoto: "Nessuna determina aperta per la domanda ...
  (non valorizzato)", mai una tabella vuota senza spiegazione
- domanda chiusa: badge in testo "Domanda chiusa: non e' piu' nelle fonti SIAN", niente link alla scheda; determine visibili
- perimetro ADA: badge "Perimetro: ADA, domande della tua area" nella testata
- caricamento: scheletro di testata, riquadri e tabella, `role="status"` + `aria-live="polite"`
- domanda non trovata: 404 NOT_FOUND, `role="alert"`, stesso messaggio per inesistente e fuori perimetro, con "Cerca un
  altro codice" che porta il focus al campo
- errore: `role="alert"`, discriminato sul problem-type `urn:cruscottocsr:problem:*` (400 DATO_NON_VALIDO codice senza
  cifre o oltre 30, detto sotto il campo; 403 ACCESSO_NEGATO; 429 TROPPE_RICHIESTE e 503 CAPACITA_ESAURITA o TEMPO_SCADUTO
  ritentati rispettando Retry-After; 401/419 sessione)

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus sul titolo dopo il cambio di route e dopo una ricerca, axe (nel lint
  di step1: axe deferito a step8, bloccante nel gate 11/11).
- Modulo di ricerca con role=search, label esplicita, aiuto collegato (aria-describedby) e messaggio d'errore collegato al
  campo per un codice senza cifre.
- Il perimetro e' un badge di testo ("Perimetro: ADA, domande della tua area"), non solo un colore (WCAG 1.4.1).
- RESIDUO umano da verificare qui: ordine di lettura di modulo, testata, KPI e tabella; comprensibilita' di "stato area
  programmazione", "comparto", "determina corrente" e del messaggio "fra quelle che puoi consultare"; contrasto della resa
  finale (il low-fi non fa fede sul colore).
- Le colonne si/no e la determina corrente sono dette in testo, non solo con icone o colore.

## Punti aperti che toccano questo flusso

- OP-PR-13: TX-0020 entra nel procedurale (riallineamento degli ambiti): voce di menu "Determine di una domanda"
  (/procedurale/determine, grant csr.tx-0020.read) e card Procedurale della Home allo step6; la route /fisico/determine
  esce senza alias.
- OP-PR-14: link dalla scheda della domanda dell'elenco operativo verso questa pagina (refresh della feature
  elenco-operativo, ex OP-FIS-08).
- OP-PR-06: profili misti; per TX-0020 il backend da' il perimetro regionale a chi ha anche un profilo non scoped col grant.
- Audit (informativo): il registro conserva chi, quando ed esito della lettura, non quale domanda (il codice a barre e'
  sostituito dal segnaposto della regola comune NFR-84); i 404 fuori perimetro e inesistente sono registrati uguali.

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /procedurale/determine | tutta la pagina | nessun filtro (una domanda) |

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

- P6: niente voce "Sottofasi di ammissibilita'" nel menu (unico cambiamento del flusso).

## Revisioni del 24/12/2026 (revisione interna del procedurale del 22/12)

Fonte: revisione interna dell'ambito procedurale del 22-23/12/2026 (Leonardo con Lavinia e Alessia, Word "Revisione
cruscotto ambito procedurale_22121016" in `documenti/note-e-richieste/`), piano del 24/12/2026
(`lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/PIANO-REVISIONI-24122026.md`), scelte D5 e D6 accettate
dall'utente il 24/12/2026.

**P8: determine a card, senza termini tecnici.** La revisione chiede di spiegare o togliere "determine con riga aperta",
"determina corrente" e "domanda corrente", di mostrare numero, codice e data delle determine ("determine valide", "determina
attuale") e di trasformare l'elenco in card per determina con data, codice, tipologia e i campi della tipologia.

- **Testi.** "Determina corrente" diventa "determina attuale" (la piu' recente fra le valide: data, poi codice);
  "determine con riga aperta" diventa "determine valide" (una determina e' valida per la domanda finche' la sua riga non e'
  stata ritirata o sostituita da un caricamento successivo); il badge "Domanda corrente" esce, e al posto di "Domanda chiusa:
  non e' piu' nelle fonti SIAN" la testata dice "Domanda non piu' negli scarichi SIAN". I nomi del contratto
  (`corrente`, `domandaChiusa`) non cambiano.
- **KPI.** Due: "Numero di determine" (determine valide) e "Determina attuale" (codice; data e tipologia nel sottotitolo).
  Escono "Stato area programmazione da" e "Comparto da": lo dice ogni card.
- **Card.** Una per determina, dalla piu' recente, in una griglia a due colonne (una sotto i 1100 px). Titolo "Codice del
  gg/mm/aaaa"; badge della tipologia in testo ("Determina di presentazione", "Determina di istruttoria", "Determina di
  presentazione e istruttoria", "Determina di ammissibilita'", "Altro atto: <stati>"); sulla prima il badge "Determina
  attuale". Campi:

  | tipologia | campi |
  |---|---|
  | presentazione | data di presentazione, protocollo AGEA, importo richiesto |
  | istruttoria | importo richiesto, responsabile del procedimento, ADA di riferimento |
  | presentazione e istruttoria | data di presentazione, protocollo AGEA, importo richiesto, responsabile del procedimento (incaricato dell'istruttoria) |
  | ammissibilita' | esito istruttorio (lo stato assegnato alla domanda), importo richiesto, importo ammesso |
  | altro atto | stato assegnato alla domanda, importo richiesto, importo ammesso |

  In ogni card, se la domanda prende da quella determina lo stato area programmazione o il comparto, la riga "Da questa
  determina la domanda prende" lo dice ("lo stato area programmazione", "il comparto" o entrambi: gli indicatori si/no di
  TX-0020, senza il valore); altrimenti la riga non c'e'. Vedi la correzione D4 qui sotto.
- **Tipologia** (D-13 del backend): si ricava dagli stati area programmazione che la determina assegna alle sue righe valide,
  di tutte le domande. Con almeno un esito (ammessa, ammissibile ma non finanziabile, non ammissibile) = ammissibilita';
  altrimenti presentate e in istruttoria = presentazione e istruttoria; solo presentate = presentazione; solo in istruttoria
  = istruttoria; nessuno di questi (solo decadenze, rinunce, annullamenti, rettifiche, o nessuno stato) = altro atto. Esempi
  reali della revisione: G06301 presentazione, G16950 istruttoria, G01285 presentazione e istruttoria, G09005 ammissibilita'.
- **Dati.** Importi, responsabile e ADA vengono dalla riga della domanda nella determina (DETERMINADOMANDA). Data di
  presentazione e protocollo AGEA vengono dalla domanda, cioe' dal report CSR-DS ("Data Protocollo Sian Ds" e "Num
  Protocollo Sian Ds", per esempio AGEA.ASR.2024.1500770): sono campi nuovi della domanda, conservati dall'acquisizione SIAN
  (V30). Un campo senza valore si dice in testo: "non indicato nella determina" per importi, responsabile e ADA; "non
  disponibile" per data e protocollo (domande di pagamento, domande non rilasciate, o fonte non ancora caricata).
- **Stati** invariati salvo i testi: senza codice, domanda dell'altro tipo, nessuna determina valida ("Nessuna determina
  valida per la domanda N: la domanda non e' in nessuna determina caricata, o le sue righe sono state ritirate"), domanda non
  piu' negli scarichi, perimetro ADA, caricamento (scheletro di testata e card), non trovata, errore.
- **WCAG.** Tipologia e "attuale" in testo nei badge, non solo colore; titoli delle card come intestazioni h2 con id, una
  lista di definizioni per i campi; ordine di lettura: modulo, testata, KPI, card dalla piu' recente.

## Correzione della review step9 del 24/12/2026 (D4, scelta dell'utente delle 14:37:17Z)

La review step9 FULL del 24/12/2026 (passata 1, V16) ha notato che la riga "Da questa determina la domanda prende" chiedeva il
valore del comparto ("il comparto (Ortofrutta)"), mentre la tabella dei campi del flusso mappa solo i due indicatori
fonteStatoAreaProgrammazione e fonteComparto di DeterminaDellaDomanda, e TX-0020 non porta il comparto. L'utente ha scelto di
correggere il wireframe (D4), senza aggiungere campi al contratto:

- la riga rende i due indicatori si/no: "lo stato area programmazione" se fonteStatoAreaProgrammazione e' vero, "il comparto"
  se fonteComparto e' vero, entrambi uniti da "e"; senza nessuno dei due la riga non c'e';
- il nome del comparto non si mostra (l'esempio della card G01004 dice ora "il comparto"); nella scheda della domanda
  dell'elenco operativo il comparto c'e' col codice e la descrizione, dalla domanda.

Il codice del frontend rendeva gia' i soli indicatori (lib/determine.ts, testoDaQuestaDetermina): nessuna modifica.
