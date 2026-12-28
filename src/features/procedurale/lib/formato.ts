// formato.ts — testi PURI del procedurale (zero React): pill del perimetro, stati
// vuoti (coi filtri dicono di cambiarli, senza non parlano di filtri; col perimetro ADA dicono la propria area), note
// fisse dei wireframe approvati del 22/10/2026 (regole del dato del backend, D-03, D-04, D-06). Le assenze hanno la resa
// unica dell'entity importo, mai uno zero al posto di un dato senza fonte (anche quella breve, NON_DISPONIBILE_BREVE e
// resaAssenza, prima qui: review del riallineamento FIS-07). Il perimetro in parole e' di shared/lib.
import { testoPerimetro } from '../../../shared/lib';
import type { Perimetro } from './dto';

/**
 * La pill del perimetro della barra, dal perimetro della risposta (REGIONALE o ADA); null finche' non e' arrivata. Le
 * pagine contano domande (TX-0026..TX-0029; le sottofasi, che avevano un perimetro diverso, sono uscite con le note del
 * 09/12/2026, P6).
 */
export function pillPerimetro(perimetro: Perimetro | undefined): string | null {
  if (perimetro === undefined) return null;
  if (perimetro === 'REGIONALE') return `Perimetro: ${testoPerimetro(perimetro)}`;
  return `Perimetro: ${testoPerimetro(perimetro)} (solo le domande della tua ADA)`;
}

/** Il perimetro di una pagina con piu' letture per domanda: quello della prima risposta arrivata (lo stesso per tutte). */
export function perimetroDelle(perimetri: ReadonlyArray<Perimetro | undefined>): Perimetro | undefined {
  return perimetri.find((p) => p !== undefined);
}

/**
 * " nella tua area (perimetro ADA)" col perimetro ADA, altrimenti niente: lo dicono solo i testi delle domande, perche' il
 * perimetro ADA restringe le domande e non gli interventi, che il profilo ADA vede tutti.
 */
export function nellaTuaArea(perimetro: Perimetro | undefined): string {
  return perimetro === 'ADA' ? ' nella tua area (perimetro ADA)' : '';
}

/** Lo stato vuoto di un soggetto che conta domande: "<soggetto> [nella tua area (perimetro ADA)] [per i filtri scelti]." */
export function testoVuoto(soggetto: string, conFiltri: boolean, perimetro?: Perimetro): string {
  return `${soggetto}${nellaTuaArea(perimetro)}${conFiltri ? ' per i filtri scelti' : ''}.`;
}

/**
 * Lo stato vuoto degli interventi, come nei wireframe approvati: "Nessun intervento [per i filtri scelti]." Gli interventi
 * sono dati di programma: le righe mancano solo per i filtri, mai per il perimetro ADA.
 */
export function testoNessunIntervento(conFiltri: boolean): string {
  return `Nessun intervento${conFiltri ? ' per i filtri scelti' : ''}.`;
}

/** "sì" / "no" in testo, mai solo un'icona (attivato, colonne delle determine); il sì facoltativo (es. "sì, corrente"). */
export function siNo(v: boolean, siTesto = 'sì'): string {
  return v ? siTesto : 'no';
}

// ---------------------------------------------------------------- note fisse (regole del dato del backend)

/** Sotto il KPI "di cui non rilasciate" (D-04 Rev. 4). */
export const NOTA_NON_RILASCIATE = 'Con il filtro per stato area programmazione le domande non rilasciate (che non hanno quello stato) contano solo se il filtro chiede le domande senza stato.';

/** Sotto il valore del KPI "Di cui non rilasciate" col filtro anno (D-04 Rev. 7 del backend, wireframe stati del 28/12/2026). */
export const NON_RILASCIATE_CON_ANNO = "con il filtro Anno di raccolta non si contano: non hanno l'anno";

/** Sotto il titolo degli stati di pagamento (D-04). */
export const NOTA_SOLO_CSR_DP = 'Le domande SIGC (ASR2-08, ASR2-20) e le domande minime dei decreti non hanno questi stati e restano fuori.';

/** La regola della differenza tra richiesto e ammesso (D-03 Rev. 5): la calcola il backend (review X4 del 10/12/2026). */
export const NOTA_DIFFERENZA =
  "Differenza tra richiesto e ammesso (RF019): la somma, domanda per domanda, delle sole ammesse che hanno i due importi; può essere diversa da richiesto meno ammesso dei totali.";

/** Regole delle domande ammesse e degli importi (D-03 Rev. 1-5). */
export const NOTA_AMMESSE = `Domanda ammessa = domanda corrente di qualunque tipo con stato area programmazione Ammessa. Importo richiesto e contributo ammesso: della determina corrente, altrimenti della domanda negli scarichi SIAN; un importo non valorizzato non entra nella somma. ${NOTA_DIFFERENZA}`;

/** I file CSV e XLSX sono l'export dell'intero report della card o della tabella (scelta 7 approvata). */
export const NOTA_FILE = 'I file CSV e XLSX contengono tutto il report coi filtri della pagina (tutte le righe e tutte le colonne), non solo quelle trovate dalla ricerca o scelte con Colonne.';


// ---------------------------------------------------------------- revisione del procedurale del 22/12/2026 (P4, P5, P6)

/** Il perimetro dell'intervento in testo: "NO SIGC" per il codice NO_SIGC del backend (P6), gli altri come sono; null se assente. */
export function testoPerimetroIntervento(codice: string | null | undefined): string | null {
  if (codice == null) return null;
  return codice === 'NO_SIGC' ? 'NO SIGC' : codice;
}

/**
 * La riga del totale del backend nelle tabelle per intervento c'e' solo con almeno due interventi nella risposta (P4): con uno
 * coinciderebbe con la sua riga. I file CSV e XLSX la portano sempre.
 */
export function conRigaDelTotale(interventi: number): boolean {
  return interventi >= 2;
}

/** Mentre si cerca, sopra la tabella (P5): il totale e' del backend, di tutti gli interventi dei filtri. */
export const NOTA_TOTALE_RICERCA = 'Il totale resta quello di tutti gli interventi dei filtri, non solo di quelli cercati.';

/** La nota della ricerca di una tabella per intervento: quella del totale (se la riga c'e') e quella dei file. */
export function notaRicercaInterventi(conTotale: boolean): string {
  return conTotale ? `${NOTA_TOTALE_RICERCA} ${NOTA_FILE}` : NOTA_FILE;
}
