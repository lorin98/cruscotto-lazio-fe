# Judge FE, passata 2 mirata (15/12/2026)

Perimetro: `git diff 2b467bf 2cdf364`, cioè le correzioni di J1-J19. La verifica è di un revisore indipendente, in
`verifica-passata2.json`. Esito: **J1-J19 tutti CHIUSI**, con evidenza su file e riga.

## Finding nuovi, tutti accettati

| id | severità | finding | decisione |
|----|-----------|---------|-----------|
| N1 | MINORE | lettura al plurale con una linea sola | accettato: con una linea sola, il testo a una linea |
| N2 | MINORE | accumulata chiamata "riserva al 5%" nella lettura; "nessun utilizzo" con utilizzi senza cumulato | accettato: l'importo del 5% si dice solo se è montante × quota; il ripiego è nominato; "utilizzo cumulato non disponibile" |
| N3 | MINORE | percentuale dell'ultimo punto del 5% su una base diversa dalla soglia, senza dirlo | accettato: la percentuale dei riquadri, con la base detta |
| N4 | MINORE | due decimali contro il wireframe approvato ("nn,n%") | accettato, vedi sotto |
| N5 | MINORE | test del grafico che passerebbero anche col codice di prima (J6, J11, J13) | accettato: date del backend spostate apposta, colori esatti |
| N6 | MINORE | `colonneTesto` senza test di resa | accettato: test nel kit e nella pagina |
| N7 | MINORE | dati di test impossibili nei casi nuovi dei riquadri | accettato: casi separati e coerenti |
| N8 | COSMETICO | sentinella `nomeQuota('?')` | accettato: quota grezza nel movimento, costante unica |

### N4

Il fix di J5 chiedeva i due decimali del backend: correggeva il doppio arrotondamento, ma andava contro il wireframe che l'utente
ha approvato il 15/12. Vince il wireframe.
- Una cifra decimale, con un solo arrotondamento fatto sugli importi, sulla stessa base del backend.
- Il dato del backend si usa solo se mancano gli importi.
- Riquadri e grafico usano la stessa funzione, `percentualeUso`.

Il file scaricato resta con i due decimali di D-14. Si aggiunge al punto aperto X5: etichette e formati dell'export rispetto
alla pagina.

Nessun finding contestato.

## Punteggio

Punteggio meccanico: `review-score.sh FULL`, su `../delta-revisioni-1512-2026-12-15-findings-passata2.json`.
- 0 CRITICO, 0 MAGGIORE, 7 MINORE, 1 COSMETICO;
- **score 78, FAIL**: la soglia è 80.

Tutti gli N sono corretti nel commit 122749a: tsc ed eslint puliti, vitest 1795/1795. Segue la passata 3 mirata.
