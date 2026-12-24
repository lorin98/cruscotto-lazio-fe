# Flusso domande - wireframe v2 (feature finanziario)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/domande/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /finanziario/domande | report | report v2 (KPI, grafici, tabella interattiva) | csr.tx-0008.read, csr.tx-0009.read, csr.tx-0010.read |

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), resa approvata nel prototipo `prototipo/finanziario/`.

- /finanziario/domande: Shell > Barra filtri > Breadcrumb > Titolo > KPI x4 > Card domande per anno (barre impilate per classe di annualita', interruttore Presentate | Con pagamento, tabella di dettaglio) + Card importi per anno (linea) > Tabella Domande per intervento, anno e annualita' (revisione del 24/12/2026) > Stati

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /finanziario/domande | Domande per anno di raccolta | barre impilate per classe di annualita' (1a..5a e oltre, non classificate, NO SIGC: domanda unica), misura presentate o con pagamento | TX-0008 (annualita[]) | filtra la tabella sull'anno; nella tabella equivalente "Apri nell'elenco" su ogni cella = link:elenco-anno-annualita (elenco-operativo: /elenco-operativo/domande) | riga senza anno: barra a parte; classe assente: nessun segmento |
| /finanziario/domande | Domande per intervento, anno e annualita' | tabella | TX-0008 (perIntervento) | "Apri nell'elenco" su ogni riga = link:elenco-intervento-anno-annualita | importo assente: "non valorizzato" |
| /finanziario/domande | Importi ammessi e decretati per anno | linea | TX-0010 | nessuno; nella tabella equivalente "Apri nell'elenco" su ogni riga = link:elenco-anno (elenco-operativo: /elenco-operativo/domande) | stanziato: fonte non attiva |

Il decretato viene dagli elenchi di liquidazione, come dice la fonte della card (OP-FE-05).

## Link del flusso (drill-down dichiarati)

Drill-down verso l'elenco operativo (decisione D-2 dell'utente del 12/10/2026): dal livello minimo di un report si apre
l'elenco gia' filtrato, con i filtri correnti del finanziario (intervento, os, og, op, azione), e il numero di domande
coincide con quello del report (D-02 e SC-EO_DRILLDOWN dell'elenco operativo: presentata=true&anno=2025&annualita=PRIMA
riproduce la prima annualita' del 2025 di TX-0008).

Limite noto (OP-FE-09): per un utente P4 che ha anche un profilo regionale (P3 di un'altra area, P6 o P7) il report e'
limitato alla sua ADA, mentre l'elenco aperto dal link e' regionale: li' il numero non coincide. Da chiedere ad ARSIAL se
questi profili misti esistono; se si', un parametro del backend restringera' l'elenco al perimetro del report.

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /finanziario/domande | elenco-presentate-domande | azione "Apri nell'elenco" del KPI Domande presentate | elenco-operativo: /elenco-operativo/domande | - | presentata=true + filtri correnti |
| /finanziario/domande | elenco-prima-annualita | azione "Apri nell'elenco" del KPI Di cui prima annualita' | elenco-operativo: /elenco-operativo/domande | - | presentata=true, annualita=PRIMA + filtri correnti |
| /finanziario/domande | elenco-anno-annualita | azione "Apri nell'elenco" su una cella (anno per classe di annualita') della tabella equivalente di Domande per anno di raccolta | elenco-operativo: /elenco-operativo/domande | - | presentata=true, anno (SENZA per la riga senza anno), annualita della colonna (numero 1, 2, 3... dal 24/12/2026, NON_CLASSIFICATE; per "NO SIGC: domanda unica" il criterio delle domande di sostegno dell'elenco) + filtri correnti (anno compreso) |
| /finanziario/domande | elenco-intervento-anno-annualita | azione "Apri nell'elenco" su una riga di Domande per intervento, anno e annualita' | elenco-operativo: /elenco-operativo/domande | - | presentata=true, intervento, anno, annualita come sopra + filtri correnti |
| /finanziario/domande | elenco-anno | azione "Apri nell'elenco" su una riga (anno) della tabella equivalente di Importi ammessi e decretati per anno | elenco-operativo: /elenco-operativo/domande | - | presentata=true, anno + filtri correnti |

Il clic sulle barre resta quello approvato (filtra la tabella in pagina): l'apertura nell'elenco e' un'azione esplicita
"Apri nell'elenco" sulle celle delle tabelle equivalenti e sui due KPI di conteggio (decisione dell'utente del 13/10/2026).
L'elenco riporta richiesto, ammesso e pagato delle domande dell'anno; stanziato e decretato non sono campi dell'elenco. I KPI
Importo ammesso e Importo stanziato non hanno l'azione (il secondo ha fonte non attiva).

## Stati resi (obbligatori)

- vuoto: messaggio azionabile con "Modifica i filtri" (mai schermo bianco)
- caricamento: scheletro delle card, `role="status"` + `aria-live="polite"`; letture al piu' due alla volta
- errore: `role="alert"`, discriminato sul problem-type `urn:cruscottocsr:problem:*` (403 accesso negato; 503 capacita'
  esaurita, ritentata rispettando Retry-After; 504 tempo scaduto; 401/419 sessione)

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus sul titolo dopo il cambio di route, focus-trap di pannello e
  drawer, tabella equivalente di ogni grafico, axe.
- RESIDUO umano da verificare qui: ordine di lettura, didascalie dei grafici, etichette comprensibili, contrasto della
  resa finale (il low-fi non fa fede sul colore; fa fede il prototipo approvato).
- RESIDUO umano: dimensione dei bersagli (WCAG 2.5.8) dei link "Apri nell'elenco" nelle celle (minimo 24 px nel kit) e loro allineamento a destra nelle celle numeriche.

## Punti aperti che toccano questo flusso

- OP-FE-05 (riscritto il 13/10/2026): pagate, da pagare e importo pagato SIGC hanno la stessa fonte, gli importi della
  domanda (flusso ASR2-20); i pagamenti totali di TX-0002 sono lordi (elenchi di liquidazione), il pagato netto di TX-0011
  ne toglie le rettifiche; il decretato viene dagli elenchi di liquidazione. Resta da confermare con ARSIAL quale fonte fa
  fede per il pagato a regime.
- OP-FE-09: profili misti (P4 con un profilo regionale): il report e' ADA, l'elenco aperto dal link e' regionale.

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /finanziario/domande | KPI, Domande per anno di raccolta, Importi per anno | misto |

### Modifiche del flusso

- Stanziato dai bandi (quadro sinottico); per anno "non valorizzato" col motivo finche' i bandi non danno l'importo
  annuo (P2).
- Revisione dell'11/11/2026 (note di Leonardo del 10/11/2026): la vista Tabella di Importi per anno ha le intestazioni della
  tabella di dettaglio (Anno di raccolta, Importo stanziato, Importo ammesso, Importo decretato (elenchi di liquidazione),
  Domande senza importo ammesso, Elenco operativo); le due sezioni stanno una sotto l'altra a tutta larghezza e le tabelle
  della pagina sono compatte (intestazioni su piu' righe, meno spazio fra le colonne): nessuno scorrimento orizzontale da
  1366 px in su (misurato: con le due sezioni affiancate le tabelle degli importi scorrevano anche compatte).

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

## Revisioni dell'11/11/2026 dopo la review step9 (passata 1)

- le due tabelle di Importi per anno (vista Tabella e dettaglio) hanno una sola definizione delle colonne e
  lo stesso testo per un importo assente: "non valorizzato" (il dato non e' presente nella fonte), scelta dell'utente.

## Revisioni del 10/12/2026 (richiesta dell'utente)

- Menu: la voce "Riserva di efficacia" diventa "SIGC: riserva di efficacia" (titolo della pagina invariato). Il 15/12/2026, su richiesta dell utente, "riserva" ha l iniziale minuscola.

## Revisioni del 24/12/2026 (riunione del 18/12/2026, scelta D7 dell'utente del 24/12/2026)

Fonti: mail di Deloitte del 18/12/2026 ("Panoramica domande: per ogni intervento, va distinto per anno di raccolta il numero
di domande e gli importi per ogni annualita' (quindi dettagliando l'attuale informazione altre annualita'); per le misure
NO SIGC che non hanno impegni pluriennali prevedere solo il riferimento dell'anno senza distinzione di annualita'"),
trascrizione della riunione (punti 9 e 10: annualita' complete, istogramma colorato per annualita'), mail del 14/12/2026 (R5).
Backend: D-15 e D-16 di finanziario.

- **Domande per anno di raccolta**: barre impilate per classe di annualita' al posto di prima / altre / non classificate:
  1a, 2a, 3a, 4a, 5a annualita' e oltre, non classificate (SIGC senza numero di annualita'), "NO SIGC: domanda unica"
  (domande di sostegno). Un colore per classe nell'ordine delle annualita' (scala sequenziale per i numeri, grigio per
  le non classificate, un colore distinto per la domanda unica), legenda sempre visibile. Interruttore "Presentate | Con
  pagamento" (con pagamento = almeno un pagamento, anche in parte: non sono le "pagate per intero" della pagina SIGC).
- **Domande per anno: dettaglio**: una colonna per classe presente con presentate e, fra parentesi, con pagamento; "Apri
  nell'elenco" in ogni cella con il numero dell'annualita'.
- **Tabella nuova "Domande per intervento, anno e annualita'"** (TX-0008 perIntervento): presentate, con pagamento,
  richiesto, ammesso e pagato per intervento, anno e classe; ricerca, ordinamento, 25 righe per pagina, Scarica (CSV e
  XLSX di TX-0008), "Apri nell'elenco" per riga.
- I KPI restano; "Di cui prima annualita'" invariato.
- **Filtro anno di raccolta** (D-15): con anni scelti grafici e tabelle hanno solo quegli anni; KPI Importo stanziato =
  somma dello stanziato per anno degli anni scelti.
- La "Panoramica domande" dell'elenco operativo (sinottico) e' del filone elenco: le stesse classi vanno usate li'.

### Correzione della review step9 del 24/12/2026 (D1/D2/D3, scelte dell'utente delle 14:37:17Z)

- **D1, "Non classificate"** (domande SIGC senza numero di annualita'): nessuna azione "Apri nell'elenco", ne' nella
  tabella per anno e classe ne' nella tabella per intervento, perche' l'elenco operativo non ha un filtro esatto per quel
  gruppo e aprirebbe un insieme diverso da quello della cella. Al posto del link la nota "non apribile nell'elenco: l'elenco non ha un filtro esatto per le domande senza numero di annualita'" (solo a chi ha il grant dell'elenco, cioe' a chi vedrebbe i link).
- Le altre celle: le annualita' numerate col loro numero (la colonna "5a annualita' e oltre" con i numeri da 5 a 10, il
  massimo del filtro dell'elenco); "NO SIGC: domanda unica" con le domande di sostegno (tipo SOSTEGNO); il totale
  dell'anno senza annualita'. Nella tabella per intervento una voce numerata apre esattamente il suo numero (fino a 10),
  una voce non riconosciuta nessun link.
