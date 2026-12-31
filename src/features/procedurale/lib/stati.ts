// stati.ts — le distribuzioni per stato come DATI (PURO, zero React): le voci di SR-01 della domanda di sostegno
// (TX-0027) e di pagamento (TX-0028) nell'ordine del backend, poi gli altri stati per codice; le voci dello stato area
// programmazione (TX-0029: le dieci di RF025, gli stati osservati, le domande senza stato). Per ogni voce le domande, il
// di cui non rilasciate e la parte rilasciata, quella che l'elenco operativo puo' aprire (D-04 Rev. 5, OP-PR-08). Una
// voce senza fonte (IN_COMPILAZIONE con FONTE_NON_ATTIVA DOMANDE_IN_COMPILAZIONE) ha domande e di cui non rilasciate null:
// il DTO porta 0 nel di cui, che per una voce senza fonte non ha significato (scelta 5 approvata il 22/10/2026).
// Poi le intestazioni brevi delle colonne, i KPI della pagina degli stati, la tabella per intervento e i messaggi di stato
// del suo filtro sulla voce.
import { confronta, formatNumber, maiuscolaIniziale, plurale } from '../../../shared/lib';
import type { AltroStato, Distribuzione, RigaStati, Stati, TipoDomanda, VoceStato } from './dto';

/** La chiave della voce delle domande senza stato area programmazione (TX-0025, voceProgrammazione dell'elenco). */
export const SENZA_STATO = 'SENZA_STATO';
/** La voce senza stato nelle distribuzioni dell'area programmazione (la risposta porta il solo numero). */
const TESTO_SENZA_STATO = 'Senza stato area programmazione (nessuna determina valida)';

/** Una voce di una distribuzione, come la rendono grafici, tabelle e drawer. */
export interface VoceDistribuzione {
  /** Chiave del drill-down: il nome stabile della voce (RILASCIATO), il codice dell'altro stato, SENZA_STATO. */
  chiave: string;
  etichetta: string;
  /** null = voce senza fonte: mai uno 0. */
  domande: number | null;
  /** Di cui non rilasciate; null con la voce senza fonte. */
  nonRilasciate: number | null;
  /** Il motivo dell'assenza di una voce senza fonte (motivo e fonte del DTO). */
  assenza?: { motivo: string | null; fonte: string | null };
  /** Uno stato fuori catalogo (codice SIAN o codice osservato dell'anagrafica). */
  altro: boolean;
}

function daVoce(v: VoceStato): VoceDistribuzione {
  if (v.domande === null) return { chiave: v.stato, etichetta: maiuscolaIniziale(v.descrizione), domande: null, nonRilasciate: null, assenza: { motivo: v.motivo, fonte: v.fonte }, altro: false };
  return { chiave: v.stato, etichetta: maiuscolaIniziale(v.descrizione), domande: v.domande, nonRilasciate: v.domandeNonRilasciate, altro: false };
}

const perCodice = (altri: readonly AltroStato[]) => [...altri].sort((a, b) => confronta(a.codice, b.codice));

/** Le voci degli stati della domanda: le voci di SR-01 nell'ordine del backend, poi gli altri stati per codice. */
export function vociDegliStati(d: Distribuzione | undefined): VoceDistribuzione[] {
  if (!d) return [];
  const altri = perCodice(d.altriStati).map((a) => ({ chiave: a.codice, etichetta: `Altro stato: ${a.codice} (codice SIAN fuori catalogo)`, domande: a.domande, nonRilasciate: a.domandeNonRilasciate, altro: true }));
  return [...d.voci.map(daVoce), ...altri];
}

/** Le voci dello stato area programmazione: le dieci di RF025, gli stati osservati per codice, le domande senza stato. */
export function vociDellArea(d: Distribuzione | undefined): VoceDistribuzione[] {
  if (!d) return [];
  const osservati = perCodice(d.altriStati).map((a) => ({
    chiave: a.codice,
    // note del 09/12/2026 (P1): in minuscolo con l'iniziale maiuscola e "(fuori catalogo)", per stare su una riga del grafico
    etichetta: `${a.descrizione ? maiuscolaIniziale(a.descrizione.toLowerCase()) : a.codice} (fuori catalogo)`,
    domande: a.domande,
    nonRilasciate: 0,
    altro: true,
  }));
  const senza: VoceDistribuzione = { chiave: SENZA_STATO, etichetta: TESTO_SENZA_STATO, domande: d.senzaStato, nonRilasciate: 0, altro: false };
  return [...d.voci.map(daVoce), ...osservati, senza];
}

/** La parte rilasciata della voce (domande meno di cui non rilasciate): quella che l'elenco apre; null senza fonte. */
export function rilasciate(v: VoceDistribuzione): number | null {
  return v.domande === null || v.nonRilasciate === null ? null : v.domande - v.nonRilasciate;
}

// Intestazioni brevi delle colonne della tabella per intervento (wireframe stati: "Autorizzazione ente"), per le voci col
// testo lungo; il nome accessibile resta la descrizione completa di SR-01 (WCAG 2.5.3: contiene il testo breve).
const BREVI: Readonly<Record<string, string>> = {
  IN_ISTRUTTORIA_ENTE_COMPETENTE: 'In istruttoria',
  ISTRUTTORIA_AMMISSIBILE: 'Ammissibile al finanziamento',
  ISTRUTTORIA_NON_AMMISSIBILE: 'Non ammissibile al finanziamento',
  ESITO_POSITIVO_TUTTE_LE_MISURE: 'Esito positivo su tutte le misure',
  PROPOSTA_DA_REVISIONARE: 'Da revisionare',
  PROPOSTA_AUTORIZZAZIONE_ENTE: 'Autorizzazione ente',
};

/** Il titolo breve della colonna di una voce: quello noto se e' parte della descrizione, altrimenti la descrizione. */
export function titoloBreve(v: Pick<VoceStato, 'stato' | 'descrizione'>): string {
  const breve = BREVI[v.stato];
  return breve && v.descrizione.toLowerCase().includes(breve.toLowerCase()) ? breve : maiuscolaIniziale(v.descrizione);
}

/** Il nome del tipo di domanda nei testi: "di sostegno", "di pagamento". */
export function diTipo(tipo: TipoDomanda): string {
  return tipo === 'SOSTEGNO' ? 'di sostegno' : 'di pagamento';
}

/** Gli altri stati di una distribuzione in breve: "SOSPESA 1; X 2", oppure "nessuno". */
export function testoAltriStati(d: Distribuzione | undefined): string {
  const altri = perCodice(d?.altriStati ?? []);
  return altri.length === 0 ? 'nessuno' : altri.map((a) => `${a.codice} ${formatNumber(a.domande)}`).join('; ');
}

/** La voce di SR-01 di una distribuzione (la riga di un intervento), per la cella della sua colonna. */
export function voceDi(d: Distribuzione | undefined, stato: string): VoceStato | undefined {
  return d?.voci.find((v) => v.stato === stato);
}

/** Le righe della tabella per intervento, nell'ordine del backend (per codice). */
export function righeStati(d: Stati): (RigaStati & { codiceIntervento: string })[] {
  return (d.righe ?? []).filter((r): r is RigaStati & { codiceIntervento: string } => typeof r.codiceIntervento === 'string');
}

/** La distribuzione vuota: nessuna domanda per i filtri (anche senza righe), lo dice lo stato vuoto della pagina. */
export function senzaDomande(d: Pick<Stati, 'righe' | 'totale'>): boolean {
  return (d.righe ?? []).length === 0 || (d.totale?.totale ?? 0) === 0;
}

/** Le righe degli interventi con domande nella voce data (clic su una barra della pagina degli stati: filtro della tabella). */
export function righeConLaVoce<R extends RigaStati>(righe: readonly R[], chiave: string): R[] {
  return righe.filter((r) => (vociDegliStati(r.stati).find((v) => v.chiave === chiave)?.domande ?? 0) > 0);
}

/**
 * Il messaggio di stato della voce scelta (clic sulla barra o "Filtra la tabella"): la tabella per intervento sta dopo la
 * card e il focus resta sul pulsante, quindi la regione di stato della pagina dice la voce e quante righe restano
 * (WCAG 4.1.3, come il filtro dal grafico dell'elenco operativo).
 */
export function testoFiltroDellaVoce(etichetta: string, n: number): string {
  return `Tabella per intervento filtrata sulla voce ${etichetta}: ${plurale(n, 'intervento', 'interventi')}.`;
}

/** Il messaggio di stato quando la voce scelta sparisce dalla risposta (altri filtri) e il filtro della tabella si toglie. */
export const VOCE_TOLTA = 'Filtro della voce tolto: la voce non è più nella risposta coi filtri scelti.';

/**
 * La riga sotto il grafico dello stato area programmazione (note del 09/12/2026, P1): le domande senza stato non sono una barra
 * ma ci sono, nella vista Tabella e nei file; nessuna riga se non ce ne sono.
 */
export function notaSenzaStato(voci: readonly VoceDistribuzione[]): string | undefined {
  const senza = voci.find((v) => v.chiave === SENZA_STATO)?.domande ?? 0;
  if (senza <= 0) return undefined;
  const una = senza === 1;
  return `${plurale(senza, 'domanda', 'domande')} senza stato area programmazione (nessuna determina valida): ${una ? 'non disegnata, è' : 'non disegnate, sono'} nella vista Tabella e nei file.`;
}

/**
 * La riga sotto le tabelle degli stati di sostegno e di pagamento quando ci sono domande in stati SIAN fuori dal catalogo di
 * SR-01 (note del 09/12/2026, P2: la colonna "Altri stati" e' tolta): quante e con quali codici; nessuna riga altrimenti.
 */
export function notaAltriStati(totale: Distribuzione | undefined): string | undefined {
  const altri = totale?.altriStati ?? [];
  if (altri.length === 0) return undefined;
  const n = altri.reduce((s, a) => s + a.domande, 0);
  const resto = `${n === 1 ? 'è compresa nel totale e nel grafico, non ha una colonna' : 'sono comprese nel totale e nel grafico, non hanno una colonna'}: il numero per intervento è nell'anteprima della riga e nei file`;
  return `${plurale(n, 'domanda', 'domande')} ${altri.length === 1 ? 'in uno stato SIAN' : 'in stati SIAN'} fuori dal catalogo di SR-01 (${testoAltriStati(totale)}): ${resto}.`;
}


/**
 * La frase della card di sintesi degli stati nella panoramica (revisione del procedurale del 22/12/2026, P2, scelta D5): il
 * totale e il di cui non rilasciate del tipo. Con una voce senza fonte (In compilazione con FONTE_NON_ATTIVA) il di cui non
 * ha significato e la frase lo dice, mai uno 0.
 */
export function fraseSintesiStati(tipo: TipoDomanda, totale: Distribuzione | undefined): string {
  const t = FRASI_SINTESI[tipo];
  const senzaFonte = (totale?.voci ?? []).some((v) => v.domande === null);
  const diCui = senzaFonte ? 'di cui non rilasciate: non disponibile (fonte non attiva)' : `di cui ${formatNumber(totale?.domandeNonRilasciate ?? 0)} non ancora rilasciate${t.nonRilasciate}`;
  return `${plurale(totale?.totale ?? 0, 'domanda', 'domande')} ${diTipo(tipo)}${t.fonte}, ${diCui}${t.coda}.`;
}

/** Le parti della frase di sintesi che dipendono dal tipo. */
const FRASI_SINTESI: Readonly<Record<TipoDomanda, { fonte: string; nonRilasciate: string; coda: string }>> = {
  SOSTEGNO: { fonte: '', nonRilasciate: ' (in compilazione o stampate)', coda: '' },
  PAGAMENTO: { fonte: ' (CSR-DP)', nonRilasciate: '', coda: '; le domande SIGC non hanno questi stati' },
};
