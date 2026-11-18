# Review step9 FULL sul delta delle note di revisione del 17/11/2026 (giro del 18/11/2026), passata 1

Stessa forma della review FULL sul delta dell'11/11 (`review/delta-note-leonardo-2026-11-10/brief-comune.md`, che rimanda alle
sezioni "Riferimenti" e "Regole" di `review/revisioni-2026-10-31/review/brief-comune.md`): valgono anche qui salvo perimetro,
cartella di output e scelte sotto. Intensita' FULL (feature con authz e scoping). Feature: finanziario ed elenco-operativo; il
kit cambia (tessera Kpi con le voci a punti, motivo delle parti negative nelle ciambelle, pannello comune dei filtri con Azzera
immediato) e tocca anche fisico, istituzionale e procedurale.

Repo frontend: `C:/Users/lorin/Desktop/Lorenzo/sian-ng/progetti/arsial/arsial-cruscotto/cruscotto-lazio-fe`. Backend di
riferimento: `../cruscotto-lazio-be` (contratti `openapi/openapi-finanziario.json` e `openapi-elenco-operativo.json`, decisioni
D-09 Rev. 4 di finanziario, D-02 Rev. 7 e D-05 Rev. 3 di elenco-operativo, commit bf6e72b e a4bef6a). Note di partenza:
`../../Note revisione cruscotto_17112026.docx` (testo estratto in `../../analisi-2026-11-18/note-17112026.txt`, resa con le
annotazioni sugli screenshot in `../../analisi-2026-11-18/note-17112026.pdf`), piano e scelte in
`../../analisi-2026-11-18/PIANO-NOTE-17112026.md`.

## Cosa e' cambiato (perimetro: `git diff 7c8e696 HEAD`, a meno di stati e report dei gate)
- 3855824: wireframe approvati (panoramica con il dettaglio, dotazione-avanzamento, riepilogo, sigc, elenco-operativo/domande;
  lint wireframe-v2 pass x5) e step1 registrato.
- d12bcc6 kit: `shared/ui/kpi/Kpi.tsx` (prop `elenco`, `ValoreEdElenco`, `PuntiKpi`), `shared/ui/tema.css` (`.ui-kpi__punti`),
  `shared/lib/grafici/forme.ts` (`MotiviNegativi` in `graficoDueParti`), `entities/filtri/ui/PannelloFiltriProgramma.tsx`
  (Azzera applica subito), `entities/domanda/lib/vocabolario.ts` (cinque esiti).
- be6aa88 finanziario: `PannelloFiltri.tsx` (Azzera), `AvanzamentoReport.tsx` (gauge tolto, flusso a tutta larghezza, titoli e
  sottotitoli, motivi negativi di RF004/RF006), `lib/grafici/avanzamento.ts` (`motivoFlusso`, costanti dei motivi),
  `RiepilogoReport.tsx` e `DotazioneReport.tsx` (niente avviso e niente "(alla dotazione)"; `AvvisoImpegnati.tsx` e
  `lib/impegnati.ts` eliminati), `Panoramica.tsx`, `SigcReport.tsx`, `DettaglioIntervento.tsx`, `lib/grafici/sigc.ts`
  (`VOCI_DOMANDE_SIGC` a sei voci), `lib/dto.ts`, mock d'esempio, contratto in `specs/` e `handover/`.
- 550fe16 elenco operativo: `SinotticoDomande.tsx` (Panoramica domande, card a punti elenco, nota delle somme parziali),
  `lib/viste.ts` (vista generale a quattro card), `lib/dto.ts`, mock; pannelli di procedurale, fisico e istituzionale.
- ca79ac8 e 74f886c: test (nuovo `tests/note-revisione-20261117.test.tsx`) ed etichetta delle pagate allineata all'export.

## Scelte approvate dall'utente (18/11/2026), NON sono finding (segnala solo se il codice le tradisce)
- Azzera applica subito in tutti gli ambiti (come l'elenco operativo), senza nota; il pannello si chiude come con "Applica".
- Gauge tolto da Avanzamento (resta nel dettaglio dell'intervento); Sankey a tutta larghezza.
- Titoli RF004-RF007 delle note con i codici RF in coda; sottotitolo di RF007 sui pagamenti al netto delle rettifiche.
- "Grafico non disponibile: sono presenti valori negativi in quanto l'importo impegnato/stanziato risulta superiore alla
  dotazione spesa pubblica" (prefisso uguale in tutta l'app; iniziale minuscola dopo i due punti) solo quando la parte negativa
  e' quella dovuta all'impegnato/stanziato oltre la dotazione; gli altri negativi tengono il testo generico.
- Voci esclusive delle pagate (D-09 Rev. 4) ovunque: Panoramica, pagina SIGC, dettaglio; quinta voce "Ammesso e pagato a zero";
  nessuna spiegazione sotto le tabelle SIGC.
- Panoramica domande: quattro card nella vista generale; "Riepilogo degli importi" con la riga delle domande senza importo solo
  se ce ne sono; le altre viste tengono i loro indicatori.
- Riepilogo: niente "(alla dotazione)" e niente avviso (il tetto resta nel backend).

## Punti da valutare
- Coerenza fra wireframe approvati e codice; testi visibili, aria e tabelle equivalenti dei grafici cambiati.
- Kpi con `elenco`: a11y (elenco vero, valore pieno per i lettori di schermo nelle somme compatte), tessere esistenti invariate.
- Azzera immediato: focus e chiusura del pannello, filtro SIGC della barra non toccato, nessuna doppia navigazione.
- Link "Apri nell'elenco" e clic sulle barre SIGC con i valori nuovi del filtro (PAGATA_IN_PARTE, AMMESSO_E_PAGATO_ZERO).
- Residui del vecchio significato (pagate e da pagare sovrapposte, sinottico, gauge in Avanzamento) in codice, test, mock e
  documenti del repo.

Esiti gia' misurati (non rilanciarli): tsc ed eslint puliti, vitest 1769/1769. NON lanciare build, test o dev server.
Output: `review/delta-note-revisione-2026-11-17/<lente>-passata1.json` (unico file che puoi scrivere), array di oggetti
`{"id","severity":"CRITICO|MAGGIORE|MINORE|COSMETICO","feature","titolo","file","riga","evidenza","fix"}` con id prefissati dalla
lente (V, H, A; X per l'antagonista).
