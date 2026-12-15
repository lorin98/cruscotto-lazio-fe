# Judge FE, passata 3 mirata (15/12/2026)

## Perimetro ed esito

Perimetro: `git diff 29d9552 122749a`, cioè le correzioni di N1-N8 della passata 2. La verifica è di un revisore indipendente,
in `verifica-passata3.json`.

Esito: **N1-N8 tutti CHIUSI**, con evidenza su file e riga:
- N4: `percentualeUso` arrotonda una volta sola, a una cifra decimale, partendo dagli importi sulla base di D-14 (c). La usano
  riquadri e grafico.
- N3: l'ultimo punto del 5% nomina la sua base.

## Finding nuovi, tutti accettati

| id | severità | finding | decisione |
|----|-----------|---------|-----------|
| M1 | MINORE | test nuovi non discriminanti (backend uguale agli importi nel 2%; asserzione su un punto nullo; ramo `''` senza effetti) | accettato. Backend volutamente diverso nel grafico e nei riquadri del 2%, più il caso col solo backend; asserzione tolta e ramo morto eliminato |
| M2 | COSMETICO | commenti fermi a J5 | accettato. Commenti allineati a `percentualeUso` |
| M3 | COSMETICO | ripiego della lettura con parentesi annidate e deciso dal nome della soglia | accettato. Testo piano, ripiego deciso da `riservaDelMontante` |

Nessun finding contestato.

Note del revisore che non sono finding, lasciate come sono:
- la descrizione accessibile apre con "Linee a gradini" anche con una linea sola: era già così prima di questo giro;
- la base della percentuale del 5% è nominata senza il suo importo, come chiedeva il Judge;
- la percentuale del grafico si calcola sull'ultimo cumulato, che con i dati di D-14 coincide con l'utilizzato.

## Punteggio

Punteggio meccanico: `review-score.sh FULL`, su `../delta-revisioni-1512-2026-12-15-findings-passata3.json`.
- 0 CRITICO, 0 MAGGIORE, 1 MINORE, 2 COSMETICO;
- **score 95, verdict pass**.

I tre finding sono corretti nello stesso giro: test mirati verdi, tsc ed eslint puliti.

## Esito dello step9

Lo step9 del giro A è **PASS**.

Punti aperti per l'utente, in sospeso e fuori dal codice:
- **X5:** etichette e formati dell'export di TX-0014 rispetto alla pagina. L'export ha le voci di D-14 (e) e percentuali a due
  decimali; la pagina segue il wireframe, con una cifra decimale.
