# Review step9 FULL, delta "F7: ciambella del top-up" (31/12/2026)

Delta: `git diff 7b68ab7..f95befc`. Feature: finanziario, flusso dotazione-avanzamento.
- Wireframe approvato dall'utente il 31/12/2026 alle 09:17:25Z (tta 54), lint wireframe-v2 pass
  (`lavori/revisioni-cruscotto/2026-12-31-correzioni-word-evidenze/APPROVAZIONE.md`).
- Backend invariato (ec380443): contratto, handover e pin non cambiano.

Origine: rileggendo il Word delle evidenze l'utente ha visto che nella ciambella "Quota FEASR, non FEASR e top-up" il testo al
centro ("Totale risorse / 585,4 M€ / dotazione 579,7 M€ + top-up 5,8 M€") era piu' largo del foro, e l'anello lo copriva.

Lenti (fedelta' al wireframe, architettura FSD, accessibilita', antagonista) e judge: tutte della sessione che ha scritto il
codice, non di revisori separati.

## Fedelta' al wireframe

- Al centro due righe, "Totale risorse" e l'importo, centrate sullo stesso asse.
- La scomposizione "dotazione n,n M€ + top-up n,n M€" e' sotto la ciambella, sopra la legenda, come dice la didascalia del
  wireframe approvato.
- Senza top-up la ciambella resta a due parti (`forme.ts`, non toccato), col totale della dotazione al centro.

## Architettura

- La modifica e' tutta nella lib della feature (`lib/grafici/avanzamento.ts`, `ciambellaConTopUp`), senza React; nessun file
  condiviso toccato.
- Al centro un `group` con due `text` di una riga, a x = 0 con `align: 'center'`. Un solo testo su due righe posizionato con
  `left: 'center'` teneva le righe allineate a sinistra; `textAlign` non e' nei tipi di ECharts 6 e tsc lo rifiuta.
- La scomposizione e' un `text` con `bottom: 30`, a meta' fra il fondo della ciambella (raggio 78% su 340 px, centro al 45%) e la
  legenda.

## Accessibilita'

- Descrizione aria invariata: totale, dotazione, top-up e le tre parti con importo e percentuale.
- La tabella equivalente porta gli stessi valori, con la riga "Totale risorse (dotazione + top-up)".
- Testi del grafico `silent`: non intercettano il puntatore.

## Antagonista

- Foto dell'app locale a 1600 px (scala 2) e della card a 1366 px: nessuna sovrapposizione fra centro, anello, scomposizione e
  legenda.
- PNG scaricato dalla card (intestazione con fonte, filtri, profilo e data): stessa disposizione.
- Test J9 riscritto in modo che fallisca col difetto di prima:
  - al centro un gruppo di due righe, centrate e senza "top-up";
  - la scomposizione in un testo a parte, staccato dal fondo.
- Il test J del 24/12 sul totale delle risorse resta verde.
- vitest di finanziario 569/569, tsc ed eslint puliti.

## Gate

- Gate step2 e step3-7 PASS: `ambiente-prova/log/fe-gate-step2-3112-f7.out` e `fe-gate-step3-7-3112-f7.out`.
- Gate step8 11/11: `ambiente-prova/log/fe-gate-step8-3112-f7.out`.

Passata 1: nessun finding aperto, punteggio 100.
