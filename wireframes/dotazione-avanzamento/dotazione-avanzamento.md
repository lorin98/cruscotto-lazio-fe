# Flusso dotazione-avanzamento - wireframe v2 (feature finanziario)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/dotazione-avanzamento/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /finanziario/dotazione | report | report v2 (KPI, grafici, tabella interattiva) | csr.tx-0002.read, csr.tx-0003.read |
| /finanziario/avanzamento | report | report v2 (KPI, grafici, tabella interattiva) | csr.tx-0004.read, csr.tx-0005.read, csr.tx-0006.read, csr.tx-0007.read (dal 24/12/2026 anche csr.tx-0003.read, facoltativo: solo per la nota del top-up quando l'impegnato supera la dotazione) |

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), resa approvata nel prototipo `prototipo/finanziario/`.

- /finanziario/dotazione: Shell > Barra filtri (controllo SIGC) > Breadcrumb > Titolo > Card dotazione e pagamenti (barre con top-up e di cui) + Card quota FEASR, non FEASR e top-up (ciambella con importi e totale delle risorse) > Stati
- /finanziario/avanzamento: Shell > Barra filtri (controllo SIGC) > Breadcrumb > Titolo > KPI x4 (stanziato dai bandi, impegnato con la parte stimata e i trascinamenti, pagato lordo, dotazione) > KPI x4 dei rapporti (revisione del 24/12/2026) > Card distribuzione dotazione spesa pubblica (sankey, a tutta larghezza) > Nota di lettura dell'impegnato > Card RF004-RF007 (quattro ciambelle) > Card residuo sui pagamenti per intervento con le rettifiche (tabella, pannello laterale del dettaglio) > Stati

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /finanziario/dotazione | Dotazione e pagamenti per intervento | barre (dotazione + top-up; impegnato con di cui top-up e di cui trascinamenti; pagamenti con di cui top-up) | TX-0002 | dettaglio dell'intervento | perimetro ADA: dotazione regionale non affiancata; top-up senza fonte: dichiarato nella legenda |
| /finanziario/dotazione | Quota FEASR, non FEASR e top-up | ciambella (importo e percentuale nelle etichette, totale delle risorse al centro) | TX-0003 | nessuno | 'grafico non disponibile' con il motivo; senza top-up a due parti |
| /finanziario/avanzamento | Distribuzione dotazione spesa pubblica | sankey a tutta larghezza (pagato sopra, da pagare sotto) | TX-0005, TX-0006, TX-0007 | nessuno | ramo con fonte assente non disegnato, dichiarato; impegnato oltre la dotazione: nodo 'Oltre la dotazione' e nota con l'eccedenza (24/12/2026) |
| /finanziario/avanzamento | Stanziato, impegnato, pagato e residui | 4 ciambelle (importo e percentuale, totale al centro) | TX-0004..TX-0007 | nessuno | ciambella con un termine assente non disegnata, motivo; RF004 e RF006 con stanziato o impegnato oltre la dotazione: barra impilata dotazione + oltre la dotazione (24/12/2026) |
| /finanziario/avanzamento | Dotazione residua sui pagamenti per intervento | tabella | TX-0007 (interventi[], fonteRettifiche) | "Si': n rettifiche" apre il dettaglio delle rettifiche | rettifiche non caricate: fonte non attiva |

Stanziato (dai bandi), impegnato (dagli import, con la parte stimata) e rettifiche hanno ora una fonte; se manca, le card lo dicono con il motivo, mai uno zero. Quote Stato e Regione e vincolo LEADER non esistono piu' (R21, X3).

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

## Punti aperti che toccano questo flusso

- Nessuno specifico del flusso.

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /finanziario/dotazione | Dotazione e pagamenti per intervento, Quota FEASR e non FEASR, tabella della spesa pubblica | misto (per intervento) |
| /finanziario/avanzamento | KPI, Distribuzione dotazione spesa pubblica, ciambelle RF004-RF007 | misto |

### Modifiche del flusso

- R14, R21, X3: via la card del contributo ambientale e le colonne contributo, quota Stato, quota Regione e vincolo LEADER.
- R05, R06: ciambelle con importo e percentuale nelle etichette e il totale al centro (quota FEASR, RF004-RF007).
- R15: "Pagato netto sulla dotazione" diventa "Avanzamento rispetto ai pagamenti effettuati".
- R08: residuo sui pagamenti per intervento con pagato lordo, rettifiche, netto, indicatore e dettaglio; documento e data
  delle rettifiche nella card.
- Stanziato dai bandi; impegnato con la parte stimata e la nota di lettura.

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

- Dotazione: il grafico per intervento diventa "Dotazione, impegnato e pagamenti per intervento" con la barra dell'impegnato di spesa pubblica (TX-0002); avviso degli impegnati diversi come nel Riepilogo (legge TX-0011, col suo grant; nel wireframe un `alert` con `role="note"`, nel codice l'avviso di attenzione del kit).
- Avanzamento: il quarto box e' "Dotazione spesa pubblica" (dotazione degli interventi selezionati, TX-0007) al posto di "Dotazione residua sui pagamenti"; nel Sankey "Dove va la dotazione" l'impegnato torna un solo nodo (rilevato piu' stimato), la parte stimata resta nel tooltip, nella tabella equivalente e nella nota di lettura.
- Tabella RF007: "Si': n rettifiche" al posto di "Si': n righe", come nel Riepilogo (aggiunta dopo l'approvazione delle 14:36Z: flusso da riapprovare).

## Revisioni dell'11/11/2026 (note di Leonardo del 10/11/2026, scelte dell'utente)

- Titoli e sottotitoli dei sei grafici di Avanzamento (i codici RF restano nei titoli per riferimento):
  1. "Distribuzione dotazione spesa pubblica" - ripartizione fra importo impegnato pagato e da pagare e importo da impegnare;
  2. "Avanzamento dei pagamenti rispetto alla dotazione" - percentuale di pagamenti al netto di rettifiche sulla dotazione spesa pubblica;
  3. "Importo stanziato e da stanziare (RF004)" - suddivisione della dotazione fra importo stanziato e da stanziare;
  4. "Pagamenti sull'importo impegnato (RF005)" - avanzamento dei pagamenti rispetto all'importo impegnato;
  5. "Dotazione residua sugli impegni (RF006)" - avanzamento dell'importo impegnato rispetto alla dotazione;
  6. "Dotazione residua sui pagamenti (RF007)" - avanzamento dei pagamenti rispetto alla dotazione.
- Sankey: il pagato sopra il da pagare (ordine fisso dei nodi).
- Gauge tenuto (scelta dell'utente, benche' simile al grafico 6): al centro la dotazione, accanto alla fine dell'arco la
  percentuale con l'importo dei pagamenti netti (il mock di Leonardo riportava 135,9 M euro, che e' il pagato lordo: la
  percentuale e' sul netto, 134,6 M euro).
- Dotazione: L'avviso dice da dove viene l'impegnato: calcolato dal cruscotto, per gli interventi SIGC dalle domande dell'ASR2-20 (il pagato se il procedimento e' chiuso, altrimenti l'ammesso o il richiesto secondo lo stato di avanzamento) piu' la stima delle annualita' future dei bandi pluriennali, per gli interventi NO SIGC dal contributo ammesso delle determine PROSA (in sua assenza dall'importo ammesso SIAN); il cofinanziato FEASR e' lo stesso importo riportato alla dotazione quando la supera.
- Revisione dell'11/11/2026 dopo la review step9 (passata 1): nel Sankey il nodo del pagato si chiama "Pagato (lordo)" (scelta dell'utente: accanto al gauge, che e' sul netto) e
  le etichette dei nodi vanno su due righe; al centro del gauge l'importo della dotazione con la parola "dotazione"; l'importo
  netto alla fine dell'arco e' corto ("134,6 M€", "0,19 M€", "9 mila €"), il valore pieno e' nella tabella equivalente; l'avviso
  dell'impegnato dice la regola esatta del backend (pagato, ammesso o richiesto secondo lo stato; PROSA o ammesso SIAN).

## Revisioni del 18/11/2026 (note di revisione del 17/11/2026, scelte dell'utente del 18/11/2026)

- Avanzamento, punto 2: il gauge "Avanzamento dei pagamenti rispetto alla dotazione" esce dalla pagina (resta nel dettaglio
  dell'intervento); il Sankey "Distribuzione dotazione spesa pubblica" prende tutta la larghezza.
- Avanzamento, punto 3: titoli e sottotitoli delle ciambelle (codici RF in coda, come scelto l'11/11):
  1. "Importo stanziato rispetto alla dotazione (RF004)" - suddivisione della dotazione fra importo stanziato e da stanziare;
  2. "Pagamenti rispetto all'importo impegnato (RF005)" - suddivisione dell'importo impegnato fra pagamenti totali e ancora
     da pagare;
  3. "Importo impegnato rispetto alla dotazione (RF006)" - suddivisione della dotazione fra importo impegnato e dotazione
     residua;
  4. "Pagamenti rispetto alla dotazione (RF007)" - suddivisione della dotazione fra pagamenti al netto delle rettifiche e
     dotazione residua (Leonardo scriveva "pagamenti totali": la ciambella mostra i pagamenti netti, 134,6 M euro e non i
     135,9 lordi; scelta dell'utente).
- Avanzamento, punto 4 (l'impegnato o lo stanziato oltre la dotazione non sono voluti ma capitano, e si compensano fra
  interventi): il grafico non si disegna e dice la causa, "Grafico non disponibile: sono presenti valori negativi in quanto
  l'importo impegnato risulta superiore alla dotazione spesa pubblica." nel Sankey e in RF006, "...l'importo stanziato..." in
  RF004 (es. SRG06). Resta la tabella equivalente. Gli altri valori negativi tengono il testo generico. Prefisso "Grafico non
  disponibile:" come in tutta l'app (commento di Giulia Cunsolo: scelta dell'utente).
- Dotazione, punto 11: l'avviso sull'impegnato cofinanziato FEASR esce dalla pagina (e dal Riepilogo); la regola del
  tetto alla dotazione resta (Leonardo: "va bene il modo in cui viene calcolato").

## Revisioni del 10/12/2026 (richiesta dell'utente)

- Menu: la voce "Riserva di efficacia" diventa "SIGC: riserva di efficacia" (titolo della pagina invariato). Il 15/12/2026, su richiesta dell utente, "riserva" ha l iniziale minuscola.

## Revisioni del 24/12/2026 (riunione del 18/12/2026 e mail del 14/12/2026, scelta D7 dell'utente del 24/12/2026)

Fonti: mail di Deloitte del 18/12/2026 ("Sezione Dotazione e spesa: nel grafico Quota FEASR e NON FEASR aggiungere importo
TOP-UP se presente; nel grafico Dotazione, impegnato e pagamenti per intervento evidenziare la quota dell'impegnato col
TOP-UP"; "Trascinamenti ... devono andare ad aggiungersi come importi all'impegnato"), trascrizione della riunione (punti 13,
14 e 15), mail del 14/12/2026 (R5). Backend: D-15 e D-18 di finanziario.

### Dotazione e spesa

- **Quota FEASR, non FEASR e top-up**: ciambella a tre parti quando gli interventi selezionati hanno top-up (Allegato V del
  PSP, colonna BILANCIO); al centro il totale delle risorse (dotazione + top-up), la scomposizione sotto la ciambella, sopra
  la legenda (31/12/2026: nel foro non ci sta). Senza top-up resta
  a due parti; senza la fonte la nota "Top-up: fonte non attiva (Allegato V del PSP)".
- **Dotazione, impegnato e pagamenti per intervento** (serie a tinta unita; dal 31/12/2026 i motivi solo su top-up e
  trascinamenti): barra della dotazione con il segmento tratteggiato del top-up;
  impegnato e pagamenti con il "di cui top-up" evidenziato dallo stesso tratteggio; impegnato anche col "di cui
  trascinamenti PSR 2014-2020". Tabella equivalente con le colonne nuove.
- Filtro anno: dotazione, quote e top-up "non dipende dall'anno"; impegnato e pagamenti degli anni scelti; di cui
  trascinamenti "non calcolabile con il filtro anno".

### Avanzamento

- **Rapporti** (punto 14): quattro box sotto i primi quattro, stanziato sulla dotazione, impegnato sulla dotazione, pagato
  sull'impegnato, pagato (netto delle rettifiche) sulla dotazione; ognuno uguale alla percentuale della sua ciambella,
  calcolato dalle letture gia' fatte, una cifra decimale.
- **Impegnato o stanziato oltre la dotazione** (punto 15): niente piu' "grafico non disponibile". Nel Sankey un nodo in
  ingresso "Oltre la dotazione" accanto alla dotazione, tutta impegnata; RF006 e RF004 diventano una barra impilata
  dotazione (100%) + oltre la dotazione (importo e percentuale, colore di avviso). Nota: "L'impegnato supera la dotazione di
  n,n M euro (+nn,n%): l'eccedenza puo' essere coperta da top-up e risorse regionali; dotazione top-up degli interventi selezionati n,n M euro"
  (TX-0003; senza il suo grant la nota non nomina il top-up).
- Box dell'impegnato con "di cui trascinamenti".
- **Filtro anno**: "Pagato sull'impegnato" e la ciambella RF005 restano; Sankey, RF004, RF006, RF007 e gli altri tre rapporti
  "non calcolabile con il filtro anno" con la tabella equivalente dei valori disponibili; nella tabella RF007 per intervento
  rettifiche, netto e residuo col motivo del backend (D-15 (d)).

### Correzione della review step11 del 24/12/2026 (J18)

- Residuo sugli impegni senza la parte top-up, che ha una dotazione sua: in TX-0006 e nel riepilogo il residuo e' la
  dotazione meno l'impegnato senza top-up (con la fonte della tipologia di finanziamento attiva).
- Ciambella RF006 con un top-up nell'impegnato: le due parti sono "Importo impegnato senza top-up" e "Dotazione residua";
  nota "L'impegnato comprende nn,n M€ di top-up, fuori dalla dotazione: la dotazione residua si calcola senza il top-up". La tabella
  equivalente aggiunge "di cui top-up (fuori dalla dotazione)" e "Importo impegnato senza top-up".
- Sankey: il top-up entra nell'impegnato dal nodo "Oltre la dotazione".
- Senza top-up la pagina non cambia.
