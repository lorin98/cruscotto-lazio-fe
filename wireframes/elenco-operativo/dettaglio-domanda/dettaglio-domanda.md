# Flusso dettaglio-domanda - wireframe v2 (feature elenco-operativo)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> del flusso (`wireframes/elenco-operativo/dettaglio-domanda/`; hash da `wireframe-hash.sh`): modificare un file qui
> invalida l'approvazione del flusso (e solo di questo flusso).

Rivisto il 30/10/2026 per il riallineamento degli ambiti (decisioni A-1 e A-3 dell'utente del 29/10/2026, MIN-20261029;
pack 1.4.0, catalogo rev. 4): le determine di una domanda (TX-0020) sono del procedurale. Si aggiunge un solo link, dalla
scheda Determine alla pagina "Determine di una domanda" del procedurale (OP-EO-07, gia' OP-FIS-08 del fisico); il resto
della scheda non cambia.

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /elenco-operativo/domande/:tipo/:codiceABarre | dettaglio | dettaglio v2 (testata, KPI, schede) | csr.tx-0058.read |

Scoping: `territoriale-ada`. Una domanda inesistente, chiusa o fuori dal perimetro del chiamante risponde 404 NOT_FOUND
con lo stesso corpo (D-06): la pagina non distingue i tre casi.

## Component tree (per pagina)

- /elenco-operativo/domande/:tipo/:codiceABarre: Shell > Breadcrumb (Home > Elenco operativo > Domande o Pagamenti,
  l'elenco di partenza > Domanda) > Testata di dettaglio (tipo e codice a barre,
  intervento, h1 = denominazione o codice a barre se assente, badge CUAA, stato SIAN, area programmazione, SIGC, anno e
  annualita', perimetro) > KPI x4 (richiesto, ammesso, pagato, ancora da pagare) > Schede: Sintesi (dati della domanda +
  Card dall'ammesso al pagato (cascata)) | Domande collegate | Determine | Pagamenti | Recuperi | Anomalie > Stati

Una sola lettura (TX-0058) alimenta tutte le schede; il numero fra parentesi nelle etichette delle schede e' la lunghezza
delle liste del DTO.

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /elenco-operativo/domande/:tipo/:codiceABarre | Dall'ammesso al pagato | cascata | TX-0058 (domanda.ammesso, pagato, ancoraDaPagare) | nessuno | senza ammesso o pagato il grafico non si disegna: resta la tabella con il motivo |

## Link del flusso (drill-down dichiarati)

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /elenco-operativo/domande/:tipo/:codiceABarre | domanda-collegata | clic sul codice a barre nella scheda "Domande collegate" | elenco-operativo: /elenco-operativo/domande/:tipo/:codiceABarre | tipo, codiceABarre | - |
| /elenco-operativo/domande/:tipo/:codiceABarre | domande-del-beneficiario | "Altre domande del beneficiario" (testo = CUAA; assente se il CUAA manca) | elenco-operativo: /elenco-operativo/domande | - | testo |
| /elenco-operativo/domande/:tipo/:codiceABarre | torna-all-elenco | "Torna all'elenco", la briciola "Domande" o il link dell'avviso, con la scheda aperta dall'elenco delle domande (senza ricerca di partenza: l'elenco senza filtri) | elenco-operativo: /elenco-operativo/domande | - | gli url_params dell'elenco delle domande (la ricerca di partenza) |
| /elenco-operativo/domande/:tipo/:codiceABarre | torna-all-elenco-dei-pagamenti | "Torna all'elenco", la briciola "Pagamenti" o il link dell'avviso, con la scheda aperta dall'elenco dei pagamenti | elenco-operativo: /elenco-operativo/pagamenti | - | gli url_params dell'elenco dei pagamenti (la ricerca di partenza) |
| /elenco-operativo/domande/:tipo/:codiceABarre | determine-della-domanda | "Apri le determine della domanda nell'area Procedurale" sotto la tabella della scheda Determine (solo con csr.tx-0020.read) | procedurale: /procedurale/determine/:codice? | codice = codiceABarre della scheda | - |

Il link determine-della-domanda porta alle determine del codice a barre della scheda, non a un insieme da riprodurre coi
filtri. TX-0020 ha solo il codice e sceglie la domanda con la regola dell'aggancio: se lo stesso codice e' anche di una
domanda dell'altro tipo (SOSTEGNO e PAGAMENTO, scenario SC-PC_DETERMINA_TIPO) puo' mostrare quella. Per questo il link
porta il tipo della scheda nello state della navigazione (mai nell'indirizzo) e la pagina delle determine avvisa quando
la domanda mostrata e' dell'altro tipo, con il ritorno a questa scheda (decisione D1 dell'utente del 30/10/2026, review
step9 EO-01). Lo vedono i profili con csr.tx-0020.read (p1-dirigente, p2-referente-adg,
p3-funzionario-area-pro, p4-responsabile-procedimento-ada sul proprio perimetro); la scheda e' gia' nel perimetro del
P4, quindi l'arrivo non risponde 404. Finche' il flusso determine del procedurale non e' approvato il link non si rende
(OP-EO-07).

In arrivo: dalle anteprime dell'elenco delle domande (`dettaglio-domanda`) e dell'elenco dei pagamenti
(`dettaglio-domanda-del-pagamento`, solo per le domande correnti) e dalla pagina delle determine del procedurale
(`scheda-domanda`, solo per le domande non chiuse). Il ritorno porta all'elenco di partenza con la sua
query, la vista per ambito e le colonne scelte (state della cronologia, mai la cronologia stessa: solo un indirizzo dei
due elenchi); una domanda collegata aperta dalla scheda porta con se' la stessa ricerca di partenza.

## Filtri nell'URL (url_params)

Nessuno: la pagina e' identificata dai parametri di path `tipo` (SOSTEGNO, PAGAMENTO) e `codiceABarre` (cifre), gli stessi
della spec di TX-0058.

## Stati resi (obbligatori)

- vuoto: per scheda (es. "Nessuna anomalia presente per questa domanda"); la pagina non ha uno stato vuoto
- caricamento: scheletro della testata e delle card, `role="status"` + `aria-live="polite"`
- errore: `role="alert"`, discriminato sul problem-type `urn:cruscottocsr:problem:*` (404 domanda non disponibile, stesso
  messaggio per inesistente, chiusa e fuori perimetro; 400 tipo o codice a barre non validi; 403; 503 con Retry-After; 504;
  401/419 sessione); il 404 e il riferimento non valido hanno il link "Torna all'elenco" verso l'elenco di partenza. Un
  riferimento non valido nel percorso (tipo fuori contratto, codice non di sole cifre, separatori codificati anche due
  volte) non fa nessuna lettura

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus sul titolo dopo il cambio di route, schede con frecce da tastiera,
  tabella equivalente del grafico, axe (deferito a step8: il lint di step1 e' statico).
- Un solo h1 (denominazione del beneficiario o, se assente, il codice a barre).
- Ogni tabella delle schede ha caption e intestazioni con scope; importi allineati a destra, assenti dichiarati col
  motivo, mai a zero.
- RESIDUO umano da verificare qui: ordine di lettura della testata, comprensibilita' dei badge di stato, contrasto della
  resa finale (il low-fi non fa fede sul colore).
- Il link alle determine dice nel testo dove porta, area compresa ("nell'area Procedurale"): scopo del link chiaro dal
  solo testo (WCAG 2.4.4) e cambio di area annunciato prima del clic.

## Punti aperti che toccano questo flusso

- OP-EO-07: link determine-della-domanda verso il procedurale, reso solo dopo l'approvazione del flusso determine del
  procedurale.
- OP-EO-04 (voce nel menu) riguarda tutta la feature.

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /elenco-operativo/domande/:codice | tutta la pagina | nessun filtro (una domanda) |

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

## Revisioni del 04/11/2026 (secondo feedback di Leonardo/Deloitte, decisioni dell'utente)

- Tabella "Pagamenti della domanda (elenchi di liquidazione)" e "Per un pagamento escluso", senza "righe".

## Revisioni del 15/12/2026 (mail di Deloitte / Regione Lazio del 14/12/2026, R3; scelta D8 dell'utente del 15/12/2026)

- Tabella dei pagamenti della scheda: la colonna "Protocollo elenco" (prima "Protocollo", nascosta) e' visibile di
  partenza, subito dopo il decreto; senza protocollo la cella dice "non indicato". Tipologia di elenco e di pagamento restano
  a scelta dal bottone Colonne.

## Revisioni del 24/12/2026 (riunione del 18/12/2026 e revisione interna del procedurale del 22/12/2026; raccomandazioni accettate dall'utente il 24/12/2026)

Richieste: F4 e F8 della mail di Deloitte del 18/12/2026; M1 e M2 della trascrizione della riunione; P12 della revisione
interna del procedurale del 22/12/2026. I dati vengono tutti da TX-0058 (D-06 Rev. 3 del backend), sempre in una sola
lettura.

- **Testata.** Il badge dell'annualita' dice il numero ("Campagna 2025, 1a annualita'"), oppure "altre annualita'" o "senza
  annualita'" per una NO SIGC.
- **Sintesi, card "Dati della domanda".** Quattro voci in piu':
  - "Tipologia di finanziamento": Co-Finanziato, Top-up o Aiuti regionali aggiuntivi; "non indicata" se manca;
  - i due punteggi del report CSR-DS, cioe' autovalutazione e istruttoria di ammissibilita'. Se mancano dice "non
    valorizzato", come per le domande SIGC e quelle di pagamento;
  - "Domanda rettificata" (M2): il codice della domanda che questa rettifica. E' un link solo se la domanda e' consultabile,
    cioe' corrente e nel perimetro; altrimenti c'e' il codice con "non consultabile", senza dire perche' (come il 404 della
    scheda). Se la domanda non ne rettifica nessuna, la voce dice "nessuna";
  - "Rettificata da": le domande del perimetro che indicano questa come rettificata, con il link; senza nessuna, "nessuna
    domanda".
- **Sintesi, nuova card "Pagato per tranche"** (M1).
  - Una tabella per tipologia di pagamento dei decreti: anticipo, acconti (SAL), saldo, piu' le altre tipologie presenti e
    "tipologia non indicata". Per ognuna il numero dei pagamenti con esito Pagata e il pagato, poi il totale.
  - Anticipo, acconti e saldo ci sono sempre, anche a zero: il backend li manda solo se presenti, il frontend completa con
    gli zeri.
  - Per una domanda di sostegno contano anche i pagamenti delle domande di pagamento collegate, correnti e nel perimetro:
    le NO SIGC sono pagate sulle domande di pagamento. Per una domanda di pagamento il totale e' il liquidato.
  - Senza pagamenti la card dice "Nessun pagamento per questa domanda".
- **Scheda Determine** (P12). "Spesa imponibile" e "Spesa imponibile ammessa" sono visibili di partenza, in fondo; ADA,
  provincia e comparto restano a scelta.
- **Scheda Pagamenti** (F4). "Tipologia di finanziamento" e' visibile di partenza dopo l'Esito ("non indicata" se manca).
  "Programmazione" e' a scelta: PSP Programmazione 2023/2027 oppure PSP - Trascinamenti PSR 2014/2020.

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /elenco-operativo/domande/:tipo/:codiceABarre | domanda-rettificata | codice della domanda rettificata (solo se consultabile) e codici delle domande che la rettificano | elenco-operativo: /elenco-operativo/domande/:tipo/:codiceABarre | tipo, codiceABarre | la ricerca di partenza, come le domande collegate |
