# Flusso riepilogo - wireframe v2 (feature finanziario)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/riepilogo/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).
>
> Aggiornamento del 21/10/2026 (decisione F2 dell'utente, review sul delta FE X3, X3-b e V6): la pagina si apre sulla
> vista Grafico, con l'interruttore di pagina Grafico | Tabella e il sottotitolo della vista iniziale.

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /finanziario/riepilogo | report | report v2 (KPI, grafici, tabella interattiva) | csr.tx-0011.read |

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), resa approvata nel prototipo `prototipo/finanziario/`.

- /finanziario/riepilogo: Shell > Barra filtri > Breadcrumb > Titolo > Card riepilogo per intervento (interruttore di pagina Grafico | Tabella; vista iniziale Grafico: card del grafico a barre, col suo interruttore Grafico | Tabella equivalente e Scarica; vista Tabella: cerca, colonne, esporta CSV, ordinamento, totali, riga AT, paginazione) > Drawer di anteprima > Stati

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /finanziario/riepilogo | Dotazione e pagamenti per intervento | barre | TX-0011 | dettaglio dell'intervento | valore assente: barra omessa, dichiarata |

La pagina si apre sulla vista Grafico, come ogni card (richiesta dell'utente del 19/10/2026). L'interruttore di pagina
"Vista del riepilogo", Grafico | Tabella nello stesso ordine dell'interruttore delle card, sceglie fra il grafico e la
tabella del riepilogo; la scelta resta tornando dal dettaglio dell'intervento o dall'elenco operativo (cronologia del
browser). L'interruttore della card del grafico mostra invece la sua tabella equivalente, con i soli valori del grafico
(intervento, dotazione, pagamenti netti): e' il canale accessibile del grafico. Totali, dotazione dell'Assistenza tecnica
(AT001, intero programma: solo senza filtri, dal 10/12/2026) e link all'elenco operativo stanno nella tabella del riepilogo (vista
Tabella), come nel flusso approvato il 13/10/2026.

Nella vista Tabella la riga apre il drawer di anteprima; dal drawer si passa al dettaglio dell'intervento. Export CSV con gli stessi filtri e X-Requested-With.

## Link del flusso (drill-down dichiarati)

Drill-down verso l'elenco operativo (decisione D-2 dell'utente del 12/10/2026) dalle celle della tabella (vista Tabella) e dal drawer.

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /finanziario/riepilogo | elenco-presentate-riga | cella Domande presentate di una riga, o del drawer | elenco-operativo: /elenco-operativo/domande | - | presentata=true, intervento della riga |
| /finanziario/riepilogo | elenco-pagamenti-riga | cella Pagamenti lordi di una riga, o del drawer (R08, prima sulla cella dei pagamenti netti) | elenco-operativo: /elenco-operativo/pagamenti | - | esito=PAGATA, intervento della riga |

La riga dell'Assistenza tecnica non ha link (AT001 non e' selezionabile nell'elenco). Il link dei pagamenti sta sulla cella
Pagamenti lordi (R08): l'elenco dei pagamenti mostra il pagato lordo delle righe PAGATA, lo stesso valore della colonna;
le rettifiche hanno la loro colonna e il dettaglio nell'anteprima. Prima della colonna dei lordi il link stava sui pagamenti netti
con l'etichetta "righe di pagamento, importi lordi" (decisione dell'utente del 13/10/2026).
Dotazione, risorse FEASR, stanziato, impegnato e residui non sono collegati (non sono insiemi di domande).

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

- OP-FE-06 (risolto in parte): dopo il login si torna al riepilogo con i filtri (/auth/login?ritorno=, D-11 Rev. 9 del
  backend); ricerca, ordine, pagina e vista della tabella, salvate nella cronologia del browser, ripartono da capo.
- OP-FE-09: profili misti (P4 con un profilo regionale): il riepilogo e' ADA, l'elenco aperto dai link della riga e' regionale.

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /finanziario/riepilogo | tabella, grafico e anteprima per intervento | misto (per intervento) |
| /finanziario/riepilogo | riga Assistenza tecnica | solo senza alcun filtro: con SIGC o NO SIGC (o un altro filtro) non c'e' |

### Modifiche del flusso

- R08: colonne Pagamenti lordi, Rettifiche, Con rettifiche (indicatore con il dettaglio nell'anteprima) accanto ai
  pagamenti netti; export CSV con le stesse colonne. Il link ai pagamenti dell'elenco passa sulla cella Pagamenti lordi
  (stesso importo dell'elenco), senza piu' l'etichetta "importi lordi" sui netti.
- Impegnato con la colonna "di cui stimato" e la nota di lettura (stimaImpegni).
- R12: intestazione ferma, 25 righe per pagina, prima colonna ferma.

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

- Tutto RF011 in questa pagina, senza interruttore di pagina: prima la "Tabella di riepilogo per intervento (RF011)" con i nove campi nell'ordine del requisito (dotazione, quota FEASR, stanziato, domande presentate, impegnato cofinanziato FEASR, impegnato cofinanziato FEASR e non, pagamenti al netto delle rettifiche, dotazione residua sugli impegni e sui pagamenti); di cui stimato, pagamenti lordi, rettifiche e con rettifiche nel selettore Colonne, nascoste all'apertura (l'anteprima e il CSV le hanno tutte).
- Avviso sempre visibile sopra la tabella quando nella selezione i due impegnati differiscono (cofinanziato FEASR riportato alla dotazione): elenca intervento, cofinanziato FEASR e FEASR e non. Regola del tetto invariata (tutti gli interventi). Nel wireframe e' un `alert` con `role="note"` (vocabolario dei template); nel codice il kit lo rende come avviso di attenzione (giallo) con la prima frase in grassetto.
- Sotto la tabella il grafico "Dotazione, impegnato e pagamenti per intervento" (tre barre); l'asse parte dal valore piu' basso vero.
- "Si': n rettifiche" al posto di "Si': n righe"; il link ai pagamenti dice "elenco dei pagamenti".

## Revisioni dell'11/11/2026 (note di Leonardo del 10/11/2026)

- L'avviso dice da dove viene l'impegnato: calcolato dal cruscotto, per gli interventi SIGC dalle domande dell'ASR2-20 (il pagato se il procedimento e' chiuso, altrimenti l'ammesso o il richiesto secondo lo stato di avanzamento) piu' la stima delle annualita' future dei bandi pluriennali, per gli interventi NO SIGC dal contributo ammesso delle determine PROSA (in sua assenza dall'importo ammesso SIAN); il cofinanziato FEASR e' lo stesso importo riportato alla dotazione quando la supera. Lo stesso testo nella pagina Dotazione e spesa.
- Revisione dell'11/11/2026 dopo la review step9 (passata 1): l'avviso dice la regola esatta del backend per l'impegnato SIGC (pagato se il procedimento e' chiuso,
  altrimenti ammesso o richiesto secondo lo stato di avanzamento) e NO SIGC (contributo ammesso PROSA, in sua assenza l'ammesso SIAN).

## Revisioni del 18/11/2026 (note di revisione del 17/11/2026, scelte dell'utente del 18/11/2026)

- Punto 5: nella tabella di riepilogo esce l'etichetta "(alla dotazione)" accanto all'impegnato cofinanziato FEASR (anche
  nell'anteprima); il calcolo resta quello di oggi, col tetto alla dotazione per tutti gli interventi (Leonardo: "va bene il
  modo in cui viene calcolato"; chiude il punto aperto A3).
- Punto 11: esce l'avviso sull'impegnato cofinanziato FEASR diverso dall'impegnato FEASR e non (anche in Dotazione e spesa).

## Revisioni del 10/12/2026 (richieste dell'utente, scelte del 10/12/2026)

- La riga "Dotazione assistenza tecnica (AT001, intero programma)" c'e' solo senza alcun filtro (intervento, obiettivo
  specifico, generale o di policy, azione portante, SIGC o NO SIGC); con un filtro la tabella finisce col totale. Stessa
  regola nel CSV e nell'XLSX del riepilogo (D-08 Rev. 1 del backend).
- Menu: la voce "Riserva di efficacia" diventa "SIGC: riserva di efficacia". Il 15/12/2026, su richiesta dell utente, "riserva" ha l iniziale minuscola.

## Revisioni del 24/12/2026 (riunione del 18/12/2026, scelte D4 e D7 dell'utente del 24/12/2026)

Fonti: mail di Deloitte del 18/12/2026 ("Nella lista interventi prevedere le singole azioni (es: 29.1 e 29.2)";
trascinamenti nell'impegnato; tipologia di finanziamento e top-up), trascrizione della riunione (punti 6, 11, 12 e 13),
mail del 14/12/2026 (R5). Backend: D-15, D-17 e D-18 di finanziario.

- **Righe d'azione** (D-17, scelta D4): bottone "Mostra le azioni (n)" nella cella dell'intervento; sotto la riga le
  azioni (SRA29.1, SRA29.2...) e "Senza azione o non attribuibile" (impegnato senza azione; domande NO SIGC o SIGC con righe ASR2-20 su piu azioni), rientrate, con domande presentate, i due impegnati (di cui stimato) e
  pagamenti lordi. Dotazione, quota FEASR, stanziato, top-up, rettifiche, netto e residui: "solo per intervento". Le righe
  d'azione non entrano nel totale e seguono il loro intervento nell'ordinamento e nella ricerca (la ricerca trova anche il
  codice dell'azione). Il CSV ha le righe "SRA29.1 (azione)" dopo l'intervento. L'anteprima elenca le azioni.
- **Colonne nuove** (D-18), nel selettore e nascoste all'apertura: Top-up della dotazione; Impegnato di cui top-up;
  Impegnato di cui trascinamenti; Pagamenti lordi di cui trascinamenti; Pagato quota FEASR, quota nazionale, quota
  regionale; Di cui top-up; Di cui aiuti regionali aggiuntivi. Le nove colonne di RF011 restano le prime e nell'ordine del
  requisito; l'anteprima e il CSV hanno tutte le colonne.
- **Filtro anno** (D-15): programma del periodo con "non dipende dall'anno" nell'intestazione; netto delle rettifiche e
  residui "non calcolabile con il filtro anno"; la riga dell'Assistenza tecnica c'e' solo senza filtri (anno compreso,
  D-08 Rev. 1).
- Grafico per intervento invariato (dotazione, impegnato, pagamenti netti); con il filtro anno i pagamenti netti non sono
  calcolabili e il grafico mostra i pagamenti lordi dichiarandolo nel sottotitolo.
