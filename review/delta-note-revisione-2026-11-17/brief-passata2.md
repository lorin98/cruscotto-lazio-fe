# Review step9 FULL sul delta delle note di revisione del 17/11/2026, passata 2 MIRATA (verifica delle correzioni + Judge)

Stessa forma della passata 2 mirata dell'11/11 (`review/delta-note-leonardo-2026-11-10/brief-passata2.md`): un verificatore
controlla che ogni finding della passata 1 sia chiuso davvero e che le correzioni non abbiano rotto altro; poi il Judge
ricalcola i finding e il verdetto con `review-score.sh FULL`. Valgono il brief della passata 1 (`brief-comune.md`) e le regole
che richiama.

## Ingresso
- Finding della passata 1: `review/delta-note-revisione-2026-11-17/findings-passata1.json` (J-01..J-13; resoconto del Judge in
  `judge-passata1.md`: FAIL 71, 0 CRITICO, 0 MAGGIORE).
- Correzioni: `git diff d197113 HEAD -- src tests wireframes uiplan.json` (commit 8f61b37 wireframe panoramica riapprovato e
  uiplan, 7f17d44 codice e test).
- Esiti gia' misurati (non rilanciarli): tsc ed eslint puliti, vitest 1769/1769.

## Scelte dell'utente del 18/11/2026 (NON sono finding)
- J-02: titolo "Domande SIGC: presentate e stato di pagamento" e fonte "Fonte: TX-0012, importi della domanda", wireframe
  panoramica RIAPPROVATO alle 10:09:55Z (tta 74 s); sottotitolo della pagina SIGC "Domande presentate e stato di pagamento;
  importi dal richiesto all'ancora da pagare.".
- J-05: l'uiplan.json non passa uiplan-validate solo per il pin del contratto dell'handover (spec nuova del backend copiata
  prima dell'handover formale, che si registra dopo il sigillo del backend): atteso, non e' un finding di questa passata.
- J-07: il suggerimento (title) del valore compatto sta sull'elemento del valore e non piu' sul paragrafo della tessera.
- J-03: il pannello del finanziario si chiude anche con Azzera (come con Applica): scelta della passata 1.

## Compito del verificatore
Per ogni J-01..J-13: chiuso / parzialmente chiuso / aperto, con file:riga e una riga di motivo; poi le regressioni nuove
introdotte dalle correzioni (solo difetti concreti, con anti-inflation), in particolare: `PaginaFinanziario.tsx` col
`usePannelloConFocus` (apertura dalla barra e dallo stato vuoto, focus, chiusura con Esc), `Kpi.tsx` senza `righe` (nessun
chiamante rimasto nemmeno in altri ambiti), `ValoreCompatto` nella tessera (resa identica per le tessere esistenti con e senza
unita'), voci "non disponibile". SOLA LETTURA; NON lanciare build, test o vite. Output:
`review/delta-note-revisione-2026-11-17/verifica-passata2.json`, array di oggetti
`{"id","stato":"chiuso|parziale|aperto|nuovo","severity","file","titolo","evidenza","fix"}` (per i chiusi severity e fix possono
mancare).
