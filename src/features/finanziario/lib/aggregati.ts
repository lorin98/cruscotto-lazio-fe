// aggregati.ts — totali e indicatori calcolati dal frontend, funzioni PURE (zero React). Regola unica, come quella del
// backend per i totali (SC-FI_DISTRIBUZIONE): niente somme parziali. Se manca anche un solo valore il totale non e'
// calcolabile e lo si dice con gli interventi che mancano; la quota pagata sulla dotazione e' la stessa media
// ponderata del grafico dell'avanzamento (stessi interventi inclusi ed esclusi).
import { totaleMotivato } from '../../../entities/importo';
import type { ImportoLike } from '../../../entities/importo';
import { centesimi, formatEuro, plurale, sommaSeCompleta } from '../../../shared/lib';
import { avanzamentoPonderato } from './avanzamento';
import type { RigaImportiAnno, RigaSpesa } from './dto';
import { assenzaImporto, codiceDi, valoreDi } from './importi';
import { PERIMETRO_ADA } from './perimetro';
import { ripartizioneImpegnato } from './rapporti';

/** Un totale o un indicatore: il valore, oppure null con il motivo (frase completa, con l'iniziale maiuscola). */
export interface Aggregato {
  valore: number | null;
  motivo?: string;
  /** Precisazione sul valore (es. su quanti interventi e' calcolato). */
  nota?: string;
}

/** Somma di numeri solo se ognuno e' noto (del kit: la usano anche le card della Home degli altri ambiti). */
export { sommaSeCompleta };

/**
 * Totale di un Importo per intervento: "non calcolabile" con gli interventi senza valore, mai una somma parziale. La regola
 * e' dell'entity importo (totaleMotivato, comune alla card dell'istituzionale); qui l'insieme vuoto e' non calcolabile.
 */
export function totaleImporti<T extends { codiceIntervento?: string }>(righe: readonly T[], importo: (r: T) => ImportoLike | null | undefined): Aggregato {
  return totaleMotivato(righe, importo, codiceDi, { vuoto: 'non-calcolabile' });
}

/** Quota pagata sulla dotazione (0-100): la media ponderata del grafico; col perimetro ADA non confrontabile. */
export function quotaPagata(righe: readonly RigaSpesa[], perimetro?: string | null): Aggregato {
  if (perimetro === PERIMETRO_ADA) return { valore: null, motivo: "Non confrontabile: dotazione regionale e pagamenti dell'area (perimetro ADA)" };
  const a = avanzamentoPonderato(righe);
  if (a.media == null) return { valore: null, motivo: 'Non calcolabile: nessun intervento con dotazione positiva e pagato valorizzato' };
  const nota = a.omessi.length > 0 ? `media ponderata su ${a.incluse.length} di ${plurale(righe.length, 'intervento', 'interventi')}` : 'media ponderata degli interventi';
  return { valore: a.media, nota };
}

export interface KpiSpesa {
  dotazione: Aggregato;
  pagato: Aggregato;
  quota: Aggregato;
  /** Revisioni del 31/10/2026 (R03): impegnato di spesa pubblica, di cui stimato, e sua quota sulla dotazione. */
  impegnato: Aggregato;
  stimato: Aggregato;
  quotaImpegnata: Aggregato;
  /** D-18 (24/12/2026): di cui trascinamenti PSR 2014-2020 dell'impegnato. */
  trascinamenti: Aggregato;
}

/** Il motivo delle quote sulla dotazione col filtro anno (D-15): la dotazione e' del periodo, impegnato e pagato no. */
export const MOTIVO_QUOTA_CON_ANNO = "Non calcolabile con il filtro anno: la dotazione è dell'intero periodo";

/** La nota del box "Impegnato sulla dotazione" quando l'impegnato comprende un top-up (decisione D2 del 24/12/2026). */
export const NOTA_TOP_UP_QUOTA_IMPEGNATA = 'il top-up ha una dotazione sua, non conta sulla dotazione';

/**
 * Impegnato sulla dotazione (0-100) dagli stessi totali dei box accanto (R03, stessa lettura di TX-0002): solo se impegnato
 * e dotazione sono valorizzati e la dotazione e' positiva; col perimetro ADA non confrontabile, come la quota pagata. Dal
 * 24/12/2026 (decisione D2) senza la parte top-up, con la ripartizione di Dotazione e avanzamento (lib/rapporti, J1): il
 * residuo e' quello del BE, dotazione meno l'impegnato senza top-up; senza la fonte del top-up l'impegnato com'e'.
 */
function quotaImpegnata(impegnato: Aggregato, dotazione: Aggregato, topUp: Aggregato, perimetro?: string | null): Aggregato {
  if (perimetro === PERIMETRO_ADA) return { valore: null, motivo: "Non confrontabile: dotazione regionale e impegni dell'area (perimetro ADA)" };
  const mancanti = [dotazione.valore === null ? 'della dotazione' : null, impegnato.valore === null ? "dell'impegnato" : null].filter((m) => m !== null);
  if (mancanti.length > 0) return { valore: null, motivo: `Non calcolabile: manca il totale ${mancanti.join(' e ')}` };
  const [d, i] = [dotazione.valore as number, impegnato.valore as number];
  if (d <= 0) return { valore: null, motivo: 'Non calcolabile: dotazione pari a zero' };
  const importo = (valore: number): ImportoLike => ({ valore, motivo: null, fonte: null });
  const r = ripartizioneImpegnato({ dotazioneSpesaPubblica: importo(d), importoImpegnato: importo(i), dotazioneResidua: importo(centesimi(d - i + (topUp.valore ?? 0))) });
  if (r === null) return { valore: Math.round((i / d) * 1000) / 10 };
  return r.topUp > 0 ? { valore: r.percentuale, nota: NOTA_TOP_UP_QUOTA_IMPEGNATA } : { valore: r.percentuale };
}

/**
 * Indicatori della panoramica dalle righe di TX-0002. La quota pagata compare solo se entrambi i totali accanto sono
 * calcolabili (wireframe panoramica, review v3 V-05): altrimenti dice quale manca.
 */
export function kpiSpesa(righe: readonly RigaSpesa[], perimetro?: string | null, filtroAnno = false): KpiSpesa {
  const dotazione = totaleImporti(righe, (r) => r.dotazioneSpesaPubblica);
  const pagato = totaleImporti(righe, (r) => r.pagamentiTotali);
  const mancanti = [dotazione.valore === null ? 'della dotazione' : null, pagato.valore === null ? 'dei pagamenti' : null].filter((m) => m !== null);
  const quota =
    righe.length > 0 && perimetro !== PERIMETRO_ADA && mancanti.length > 0
      ? { valore: null, motivo: `Non calcolabile: manca il totale ${mancanti.join(' e ')}` }
      : quotaPagata(righe, perimetro);
  const impegnato = totaleImporti(righe, (r) => r.impegnatoSpesaPubblica);
  const stimato = totaleImporti(righe, (r) => r.impegnatoStimato);
  const trascinamenti = totaleImporti(righe, (r) => r.impegnatoTrascinamenti);
  const topUp = totaleImporti(righe, (r) => r.impegnatoTopUp);
  // con il filtro anno (D-15, wireframe panoramica) le due quote sulla dotazione del periodo non sono calcolabili
  const conAnno = { valore: null, motivo: MOTIVO_QUOTA_CON_ANNO };
  return {
    dotazione,
    pagato,
    quota: filtroAnno ? conAnno : quota,
    impegnato,
    stimato,
    quotaImpegnata: filtroAnno ? conAnno : quotaImpegnata(impegnato, dotazione, topUp, perimetro),
    trascinamenti,
  };
}

/**
 * Cella di un totale di colonna: la somma se ogni riga ha il valore; se nessuna riga lo ha e tutte hanno lo stesso motivo
 * (fonte non attiva, fuori perimetro) quel motivo; altrimenti "non calcolabile" (un dato manca per alcuni interventi).
 */
export function cellaTotale<T>(righe: readonly T[], importo: (r: T) => ImportoLike | null | undefined): string {
  const somma = sommaSeCompleta(righe.map((r) => valoreDi(importo(r))));
  if (somma !== null) return formatEuro(somma);
  const assenti = righe.map(importo);
  const motivi = new Set(assenti.map((i) => i?.motivo ?? null));
  const unico = assenti.every((i) => valoreDi(i) == null) && motivi.size === 1 && !motivi.has('NON_VALORIZZATO') && !motivi.has(null);
  return unico ? assenzaImporto(assenti[0], true) : 'non calcolabile';
}

export interface KpiImportiPerAnno {
  ammesso: Aggregato;
  stanziato: Aggregato & { importo?: ImportoLike | null };
}

/** "2 domande senza importo ammesso: non entrano nella somma": la stessa frase nel KPI e fra le voci omesse del grafico. */
export function testoSenzaAmmesso(n: number): string {
  return `${plurale(n, 'domanda senza importo ammesso', 'domande senza importo ammesso')}: ${n === 1 ? 'non entra' : 'non entrano'} nella somma`;
}

/** Nota sulle domande senza importo ammesso: quante sono (non entrano nella somma) o che il conteggio manca. */
export function notaSenzaAmmesso(righe: readonly RigaImportiAnno[]): string {
  const senza = sommaSeCompleta(righe.map((r) => r.domandeSenzaAmmesso));
  if (senza === null) return 'domande senza importo ammesso: conteggio non disponibile per almeno un anno';
  if (senza === 0) return 'somma degli anni di raccolta';
  return testoSenzaAmmesso(senza);
}

/** KPI della pagina Domande da TX-0010: ammesso e stanziato come somme degli anni, mai parziali. */
export function kpiImportiPerAnno(righe: readonly RigaImportiAnno[]): KpiImportiPerAnno {
  const ammesso = sommaSeCompleta(righe.map((r) => valoreDi(r.importoAmmesso)));
  const stanziato = sommaSeCompleta(righe.map((r) => valoreDi(r.importoStanziato)));
  return {
    ammesso: ammesso === null ? { valore: null, motivo: 'Non calcolabile: manca per almeno un anno di raccolta', nota: notaSenzaAmmesso(righe) } : { valore: ammesso, nota: notaSenzaAmmesso(righe) },
    // senza somma lo stanziato porta l'Importo del primo anno che manca: la tessera ne dice il motivo (fonte non attiva)
    stanziato: stanziato === null ? { valore: null, importo: righe.find((r) => valoreDi(r.importoStanziato) == null)?.importoStanziato } : { valore: stanziato, nota: 'somma degli anni di raccolta' },
  };
}
