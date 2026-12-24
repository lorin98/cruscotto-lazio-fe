# Judge FE, passata 2 mirata (24/12/2026)

Perimetro: `git diff b96ad6f 4e36ba6`. Contiene le correzioni di J1-J27 dei filoni fin, elenco e proc, e le decisioni
D1-D4 dell'utente delle 14:37:17Z. I wireframe corretti sono stati approvati alle 15:43:45Z (`APPROVAZIONE-2412-C.md`).
La verifica è di un revisore indipendente, in `verifica-passata2.json`.

## Esito dei J

**Chiusi: 25.** J1-J14, J16, J17 e J19-J27, ognuno con file, riga e test. Le decisioni D1-D4 sono rispettate. Le funzioni
spostate in lib (J22-J24) fanno le stesse cose di prima, salvo il titolo di N2.

**Effetto collaterale dichiarato di J7.** Uno stato salvato prima del rilascio riparte con le colonne opzionali nascoste. Il
revisore lo giudica accettabile: lo stato sta solo nella history (non c'è localStorage né sessionStorage), quindi tocca solo
le voci della cronologia aperte prima del rilascio.

**Aperti alla passata 2:** J15 e J18, MINORE.

## Problemi nuovi: accettati con la severità proposta

| Id | Severità | Problema | Esito |
|---|---|---|---|
| J15 | MINORE | Mancano negli uiplan il link `domanda-rettificata` (elenco) e un id proprio per la tabella per intervento (finanziario) | Corretto dopo la passata 2 (1d2d8a1): `elenco-intervento-anno-annualita` nello uiplan e in LINK_ELENCO, `domanda-rettificata` nello uiplan dell'elenco |
| J18 | MINORE | `handover/` e `spec_pins` sono fermi al giro A | Si chiude con l'handover dal BE sigillato, prima dei gate step2-8 |
| N1 | MINORE | La nota "non apribile nell'elenco" compare anche a chi non ha il grant dell'elenco | Corretto (cc07876), con un test senza il grant |
| N3 | MINORE | Il colore fisso delle annualità si ripete dalla 7ª | Corretto (16be6a9): dieci colori distinti, con un test |
| N2 | COSMETICO | Nel dettaglio manca "(Allegato V del PSP)" | Corretto (4ceeb48) |

## Punteggio

`review-score.sh FULL findings-passata2.json`: 0 critici, 0 maggiori, 4 minori, 1 cosmetico. **Score 87 su 80, PASS.**

Dopo le correzioni: vitest 1875/1875, tsc ed eslint puliti.
