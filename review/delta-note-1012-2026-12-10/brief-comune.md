# Review step9 FULL sul delta delle note del 09/12/2026 sul procedurale e dei fix del finanziario (giro del 10/12/2026), passata 1

Stessa forma della review FULL sul delta del 18/11 (`review/delta-note-revisione-2026-11-17/brief-comune.md`, che rimanda alle
sezioni "Riferimenti" e "Regole" di `review/revisioni-2026-10-31/review/brief-comune.md`): valgono anche qui salvo perimetro,
cartella di output e scelte sotto. Intensita' FULL (feature con authz e scoping). Feature: procedurale, elenco-operativo e
finanziario; il kit cambia (`CardGrafico` con la prop `nota`) e tocca tutte le pagine che lo usano.

Repo frontend: `C:/Users/lorin/Desktop/Lorenzo/sian-ng/progetti/arsial/arsial-cruscotto/cruscotto-lazio-fe`. Backend di
riferimento: `../cruscotto-lazio-be` (contratti `openapi/openapi-procedurale.json`, `openapi-elenco-operativo.json` e
`openapi-finanziario.json`; decisioni D-03 Rev. 5-6 e D-09 Rev. 3 di elenco-operativo e procedurale, D-08 Rev. 1 di
finanziario in `datamodel/<slice>-decisions.json`; scenari in `acceptance/<slice>-scenarios.json`; commit c26da93, 696a240,
eed3cee e le correzioni 04b3fa7). Note di partenza: `../../Note cruscotto-ambito procedurale_09122026.docx` (testo estratto e
immagini in `../../analisi-2026-12-10/note-procedurale/note-09122026.txt` e `docx-estratto/`), piano e scelte in
`../../analisi-2026-12-10/note-procedurale/PIANO-NOTE-09122026.md` e `APPROVAZIONE-1012.md`.

## Cosa e' cambiato (perimetro: `git diff 931e171 HEAD`, a meno di stati e report dei gate)
- 6709ce7: wireframe approvati (procedurale: panoramica, stati, ammesse, riepilogo, determine; sottofasi tolte; elenco-operativo
  domande; finanziario riepilogo e menu) e step1 registrato.
- 30a7d08 finanziario: F1 `lib/filtri.ts` (`senzaFiltri`), `RiepilogoReport.tsx` (riga "Dotazione assistenza tecnica (AT001,
  intero programma)" in piede solo senza alcun filtro, compreso SIGC/NO SIGC e intervento); F2 voce di menu "SIGC: Riserva di
  efficacia" (`report.ts`).
- 0afb471 procedurale: P1 grafico "Domande per stato area programmazione" (`CardGrafico` prop `nota`, `lib/grafici.ts`
  `graficoArea` senza la barra SENZA_STATO e `barreOrizzontali` con etichette su due righe, `lib/stati.ts` `notaSenzaStato`);
  P2 tabelle degli stati senza le colonne "Altri stati" (`TabellaStatiInterventi.tsx`, nota sotto la tabella); P3 differenza
  tra richiesto e ammesso (RF019: `lib/dto.ts`, `lib/kpi.ts`, `lib/grafici.ts`, `TabellaAmmesse.tsx`, `TabellaRiepilogo.tsx`);
  P6 sottofasi tolte (pagina, route, voce di menu, grant, ui, lib, contratto, esportazioni, test).
- 2544ebb elenco-operativo: P4/P5/P7 colonne Determina, Data determina, Comparto, Responsabile del procedimento (vista generale)
  e anche provincia/ADA della determina (vista procedurale); "non esposto" se NON_ESPOSTO; limite d'export 1.666 righe;
  anteprima con la determina e il link "Determine della domanda" (solo con determina e grant del procedurale); uiplan.
- 681190b: `tests/note-procedurale-20261209.test.tsx` (F1, F2, P1-P7).

## Scelte approvate dall'utente (10/12/2026, 11:54:51Z), NON sono finding (segnala solo se il codice le tradisce)
- Elenco operativo: quattro colonne nuove nella vista generale (Determina, Data determina, Comparto, Responsabile del
  procedimento), sei nella vista procedurale (anche provincia e ADA della determina); valori dalla determina APERTA piu'
  recente (li calcola il backend).
- Responsabile del procedimento: "non esposto" ai profili senza csr.tx-0024.read (OP-008), anche senza determina.
- La differenza tra richiesto e ammesso la calcola il backend (somma per domanda delle sole ammesse con i due importi), anche
  nei file; il FE non la ricalcola dai totali.
- La riga AT nel riepilogo del finanziario con nessun filtro e basta: qualunque filtro la toglie, anche SIGC o NO SIGC.
- Le sottofasi escono dal frontend (pagina, menu, link); gli endpoint del backend restano.
- "Altri stati": nessuna colonna, una nota sotto la tabella dice quali stati sono compresi nel totale.

## Punti da valutare
- Coerenza fra wireframe approvati e codice; testi visibili, aria e tabelle equivalenti dei grafici cambiati (P1, P3).
- Residui delle sottofasi (route, link, grant, test, mock, documenti del repo, uiplan) e delle colonne "Altri stati".
- Responsabile: nessun nominativo mostrato o esportato ai profili senza area procedurale; link alle determine gated.
- Riga AT: assente con ogni filtro (anche dopo Azzera e coi filtri dall'URL), presente senza filtri.
- Export dell'elenco: colonne e limite coerenti col backend (30 colonne, 1.666 righe).

Esiti gia' misurati (non rilanciarli): tsc ed eslint puliti, vitest 1768/1768 (81 file). NON lanciare build, test o dev server
(gira un gate Maven sul backend e l'app locale e' accesa). Output: `review/delta-note-1012-2026-12-10/<lente>-passata1.json`
(unico file che puoi scrivere), array di oggetti `{"id","severity":"CRITICO|MAGGIORE|MINORE|COSMETICO","feature","titolo",
"file","riga","evidenza","fix"}` con id prefissati dalla lente (V, H, A; X per l'antagonista).

## Passata 2 MIRATA (10/12/2026)
Perimetro: `git diff a751fe9 8daa47a` (correzioni dei finding accettati in `findings-passata1.json`, J1-J24; Judge in
`judge-passata1.md`). J2 (handover, spec_pins, scenari e manifest) e J8 (residui nel wireframe approvato) sono rinviati per
procedura: non vanno riaperti, salvo che le correzioni li peggiorino. Un revisore solo: per ogni altro J dire se e' chiuso
(con l'evidenza su file e riga) e cercare i problemi NUOVI introdotti dalle correzioni (testi visibili, a11y, kit condiviso
`CardGrafico` e `asseCategorieOrizzontale` usati da altre feature, test che passano per la ragione sbagliata). Esiti gia'
misurati: tsc ed eslint puliti; vitest dei due file toccati 59/59 e suite intera 1777/1778 prima dell'ultimo allineamento di
`tests/app-aree.test.tsx` (il test fissava i grant delle sottofasi). Stesse regole della passata 1 (sola lettura, niente
build, test o dev server). Output: `review/delta-note-1012-2026-12-10/verifica-passata2.json`, array di oggetti {"id": "J<n>"
oppure "N<n>", "esito": "CHIUSO"|"APERTO" (solo per J), "severity" (solo per N e per un J aperto), "titolo", "file", "riga",
"evidenza", "fix"}.
