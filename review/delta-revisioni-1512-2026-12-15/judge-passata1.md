# Judge FE, passata 1 (15/12/2026)

## Esito delle lenti

| Lente | Finding |
|---|---|
| V | 2 MAGGIORE, 11 MINORE, 1 COSMETICO |
| H | 1 MAGGIORE, 7 MINORE, 2 COSMETICO |
| A | 1 MAGGIORE, 5 MINORE, 1 COSMETICO |
| Antagonista | 2 MAGGIORE, 8 MINORE, 1 COSMETICO |

Le lenti confermano senza difetti:
- autorizzazione invariata: route-table, grant e menu non toccati; `check-ui-authz` e `fe-project-check` passano;
- nessuna iniezione: il riferimento della DGR esce solo come testo React, mai in ECharts;
- preferenze delle colonne salvate: chiave `protocollo` invariata;
- elenco operativo coerente coi wireframe;
- kit condiviso non toccato.

Le quattro lenti segnalano lo stesso MAGGIORE: il caso "solo utilizzi del residuo".

## Accettati

I finding accettati sono 19, raggruppati per contenuto ed elencati in `findings-passata1.json`. Tutti riguardano il
finanziario.

| J | Severità | Origine | Contenuto |
|---|---|---|---|
| J1 | MAGGIORE | H1, A1, V1, X1 | Solo utilizzi del residuo |
| J2 | MAGGIORE | V2 | Test delle finestre con le date di default |
| J3 | MINORE | X2 | Ancora disponibile e date |
| J4 | MINORE | X3 | Nomi delle serie |
| J5 | MINORE | H4, V12, X4 | Percentuali fra le viste |
| J6 | MINORE | H2, V6, X9 | Date dal backend |
| J7 | MINORE | H3 | Regole della quota in un punto |
| J8 | MINORE | A4, V5, X9 | Motivo della percentuale assente |
| J9 | MINORE | H5, H8, V8, X10 | Campi nello uiplan e controlli di contratto |
| J10 | MINORE | H6, A5, X11, V14 | Colonne di testo |
| J11 | MINORE | H7, A2, V4, X7 | Linee che partono da zero |
| J12 | MINORE | A3 | Quota sconosciuta |
| J13 | MINORE | A6, H9 | Colori e simboli |
| J14 | MINORE | V3 | Test degli avvisi di pagina |
| J15 | MINORE | V7, H10 | Dati di test coerenti |
| J16 | MINORE | V10, V11, V13 | Test mancanti |
| J17 | MINORE | X6, V14 | Testi del wireframe |
| J18 | MINORE | X8 | Legenda |
| J19 | COSMETICO | A7 | Spiegazione nella tabella dei valori |

## Respinti o rinviati

**X5 (etichette dell'export diverse dalla pagina).** Non si corregge nel codice.
- L'export segue D-14 (e), approvata: voce "Utilizzato residuo 2%", quota "5% o 2%", colonna "Cumulato".
- La pagina segue il wireframe approvato: "Utilizzato riserva 2%", "Riserva 5%" e "Residuo 2%".
- Allinearli cambia un artefatto approvato. È un punto aperto per l'utente, con una nuova approvazione.

**V9 (spec_pins e .spec-lock sull'handover del 17/11).** Non è un difetto del codice: lo risolve il passo di handover-refresh
e pin dello uiplan del flusso green-fe, dopo il sigillo del backend in questo giro.

## Punteggio

`review-score.sh FULL`: crit 0, magg 2, minori 16, cosmetici 1. Punteggio **21, FAIL**.

Seguono la correzione di tutti i J e la passata 2 mirata.
