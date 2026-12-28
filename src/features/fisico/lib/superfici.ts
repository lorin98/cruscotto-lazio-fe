// superfici.ts — conti PURI sulla risposta di TX-0018 (zero React): campagne presenti, campagna di riferimento, totali di
// una campagna, righe della tabella, interventi senza superfici. Regole del backend (D-01): le superfici di campagne
// diverse NON si sommano (un impegno pluriennale ripete la stessa DS in piu' campagne), dentro una campagna si' (ogni
// domanda e' di un solo intervento, quindi la somma fra interventi non conta due volte). Il report e' completo (nessuna
// paginazione lato server): i KPI e i totali per campagna sono somme delle righe della stessa campagna.
import { centesimi, percentuale } from '../../../shared/lib';
import type { CampagnaSuperficie, InterventoSuperficie } from './dto';

/** Le campagne presenti nella risposta, dalla piu' recente. */
export function campagnePresenti(righe: readonly InterventoSuperficie[]): number[] {
  return [...new Set(righe.flatMap((r) => r.campagne.map((c) => c.anno)))].sort((a, b) => b - a);
}

/**
 * La campagna di riferimento di KPI, barre per intervento e verifica incrociata (scelta di disegno approvata il
 * 22/10/2026; dal 28/12/2026 con l'anno di raccolta a scelta multipla): la piu' recente presente nella risposta, che col
 * filtro Anno di raccolta ha le sole campagne scelte (D-01 Rev. 4 del backend), cioe' la piu' recente fra gli anni scelti
 * con superfici. Senza superfici: la piu' recente degli anni scelti, null senza filtro.
 */
export function campagnaDiRiferimento(righe: readonly InterventoSuperficie[], anniFiltro: readonly number[]): number | null {
  const presenti = campagnePresenti(righe).filter((a) => anniFiltro.length === 0 || anniFiltro.includes(a));
  return presenti[0] ?? (anniFiltro.length === 0 ? null : Math.max(...anniFiltro));
}

/** La campagna `anno` di un intervento, se ha domande con superfici in quella campagna. */
export function campagnaDi(riga: InterventoSuperficie, anno: number): CampagnaSuperficie | undefined {
  return riga.campagne.find((c) => c.anno === anno);
}

/** Somme di una campagna fra gli interventi che la hanno. */
export interface TotaliCampagna {
  anno: number;
  /** Interventi con superfici nella campagna. */
  interventi: number;
  domandePagamento: number;
  domandeSostegno: number;
  sostegniDiscordanti: number;
  superficieDs: number;
  superficieDp: number;
  differenzaDpDs: number;
  domandeDpOltreDs: number;
}

function somma(campagne: readonly CampagnaSuperficie[], anno: number): TotaliCampagna {
  const tot = (leggi: (c: CampagnaSuperficie) => number) => campagne.reduce((acc, c) => acc + leggi(c), 0);
  return {
    anno,
    interventi: campagne.length,
    domandePagamento: tot((c) => c.domandePagamento),
    domandeSostegno: tot((c) => c.domandeSostegno),
    sostegniDiscordanti: tot((c) => c.sostegniDiscordanti),
    superficieDs: centesimi(tot((c) => c.superficieDs)),
    superficieDp: centesimi(tot((c) => c.superficieDp)),
    differenzaDpDs: centesimi(tot((c) => c.differenzaDpDs)),
    domandeDpOltreDs: tot((c) => c.domandeDpOltreDs),
  };
}

/** I totali della campagna `anno` sulle righe date; null se nessun intervento ha superfici in quella campagna. */
export function totaliCampagna(righe: readonly InterventoSuperficie[], anno: number): TotaliCampagna | null {
  const campagne = righe.flatMap((r) => r.campagne.filter((c) => c.anno === anno));
  return campagne.length === 0 ? null : somma(campagne, anno);
}

/** I totali di ogni campagna presente, in ordine crescente (la serie per campagna) o decrescente (il piede della tabella). */
export function totaliPerCampagna(righe: readonly InterventoSuperficie[], ordine: 'crescente' | 'decrescente' = 'crescente'): TotaliCampagna[] {
  const anni = campagnePresenti(righe);
  const ordinati = ordine === 'crescente' ? [...anni].reverse() : anni;
  return ordinati.map((anno) => totaliCampagna(righe, anno)).filter((t): t is TotaliCampagna => t !== null);
}

/** Quota (centesimi, arrotondata) delle domande con DP oltre la DS sulle domande di pagamento; null senza domande. */
export function quotaDpOltreDs(t: Pick<TotaliCampagna, 'domandeDpOltreDs' | 'domandePagamento'>): number | null {
  return t.domandePagamento > 0 ? percentuale(t.domandeDpOltreDs, t.domandePagamento) : null;
}

/**
 * Perche' un intervento manca dai grafici della campagna: nessuna superficie in nessuna campagna (risposta letta senza il
 * filtro Anno di raccolta: intervento non a superficie o NO SIGC), superfici solo in altre campagne della risposta, oppure
 * nessuna superficie negli anni filtrati. Con il filtro la risposta ha le sole superfici di quegli anni e NON_VALORIZZATO
 * per ogni altro intervento scelto, anche se ne ha in altre campagne (SC-FS_SUPERFICIE_CAMPAGNA): mai "in nessuna campagna".
 */
export type MotivoSenzaSuperfici = 'nessuna-campagna' | 'non-in-campagna' | 'campagna-filtrata';

export interface InterventoSenzaSuperfici {
  codice: string;
  motivo: MotivoSenzaSuperfici;
}

/** Il motivo per un intervento senza superfici nella campagna; `anniRisposta`: gli anni della risposta (vuoto = tutte). */
export function motivoSenzaSuperfici(riga: InterventoSuperficie, anniRisposta: readonly number[]): MotivoSenzaSuperfici {
  if (riga.campagne.length > 0) return 'non-in-campagna';
  return anniRisposta.length === 0 ? 'nessuna-campagna' : 'campagna-filtrata';
}

/** Gli interventi fuori dai grafici della campagna `anno`, nell'ordine della risposta (codice). */
export function senzaSuperfici(righe: readonly InterventoSuperficie[], anno: number, anniRisposta: readonly number[]): InterventoSenzaSuperfici[] {
  return righe.filter((r) => campagnaDi(r, anno) === undefined).map((r) => ({ codice: r.codiceIntervento, motivo: motivoSenzaSuperfici(r, anniRisposta) }));
}

/** Una riga della tabella: un intervento in una campagna, oppure l'intervento senza superfici (campagna null). */
export interface RigaSuperficie {
  chiave: string;
  codiceIntervento: string;
  campagna: CampagnaSuperficie | null;
  /** Motivo dell'assenza della riga senza campagna (NON_VALORIZZATO). */
  motivo: string | null;
  /** Gli anni della risposta (vuoto = letta senza il filtro Anno di raccolta): dicono il testo della riga senza superfici. */
  anniRisposta: readonly number[];
}

/** Una riga per intervento e campagna (come il file CSV e XLSX di D-06); un intervento senza superfici ha una riga sola. */
export function righeTabella(righe: readonly InterventoSuperficie[], anniRisposta: readonly number[]): RigaSuperficie[] {
  const riga = (r: InterventoSuperficie, c: CampagnaSuperficie | null): RigaSuperficie => ({
    chiave: c ? `${r.codiceIntervento}:${c.anno}` : r.codiceIntervento,
    codiceIntervento: r.codiceIntervento,
    campagna: c,
    motivo: c ? null : (r.motivo ?? 'NON_VALORIZZATO'),
    anniRisposta,
  });
  return righe.flatMap((r) => (r.campagne.length === 0 ? [riga(r, null)] : r.campagne.map((c) => riga(r, c))));
}

/** Le campagne dell'anteprima: quella di riferimento, le altre dalla piu' recente e quella della quantita' a premio. */
export interface CampagneDellAnteprima {
  riferimento: CampagnaSuperficie | undefined;
  altre: CampagnaSuperficie[];
  /** La campagna da cui leggere la quantita' richiesta a premio: quella di riferimento, altrimenti la piu' recente. */
  premio: CampagnaSuperficie | undefined;
}

export function campagneDellAnteprima(riga: InterventoSuperficie, campagna: number | null): CampagneDellAnteprima {
  const riferimento = campagna === null ? undefined : campagnaDi(riga, campagna);
  const altre = riga.campagne.filter((c) => c !== riferimento).sort((a, b) => b.anno - a.anno);
  return { riferimento, altre, premio: riferimento ?? altre[0] };
}

/** Le righe della tabella riportate agli interventi (per i totali sulle righe trovate dalla ricerca). */
export function interventiDelleRighe(righe: readonly RigaSuperficie[]): InterventoSuperficie[] {
  const perCodice = new Map<string, CampagnaSuperficie[]>();
  for (const r of righe) {
    const campagne = perCodice.get(r.codiceIntervento) ?? [];
    if (r.campagna) campagne.push(r.campagna);
    perCodice.set(r.codiceIntervento, campagne);
  }
  return [...perCodice].map(([codiceIntervento, campagne]) => ({ codiceIntervento, campagne, motivo: campagne.length === 0 ? 'NON_VALORIZZATO' : null }));
}

/**
 * Cosa mostra la pagina: nessun intervento per i filtri; interventi ma nessuna superficie negli anni di raccolta della
 * risposta (o in nessuna campagna, senza filtro Anno di raccolta): mai una pagina di zeri; altrimenti i dati della campagna
 * di riferimento.
 */
export type EsitoSuperfici = { tipo: 'nessun-intervento' } | { tipo: 'senza-superfici'; anni: readonly number[] } | { tipo: 'dati'; campagna: number };

export function esitoSuperfici(righe: readonly InterventoSuperficie[], anniFiltro: readonly number[]): EsitoSuperfici {
  if (righe.length === 0) return { tipo: 'nessun-intervento' };
  const campagna = campagnaDiRiferimento(righe, anniFiltro);
  if (campagna === null || totaliCampagna(righe, campagna) === null) return { tipo: 'senza-superfici', anni: anniFiltro };
  return { tipo: 'dati', campagna };
}
