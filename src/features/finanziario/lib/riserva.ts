// riserva.ts — resa PURA della riserva al 5% (RF014) allineata al backend: la FASE e' calcolata al giorno della
// consultazione, gli IMPORTI sono quelli dell'istantanea estratta il giorno dataEstrazione (MonitoraggioRiserva).
// Congelato e residuo sono null finche' l'istantanea precede il congelamento (30/06/n+1); il residuo c'e' gia' dal
// congelamento ma diventa disponibile solo dal 01/01/n+2, se la riserva non e' utilizzata tutta entro il 31/12/n+1. Le date
// dei testi sono in gg/mm/aaaa come ogni data del cruscotto (dal 04/11/2026; prima "1/10/2025").
// Date ISO (AAAA-MM-GG): il confronto fra stringhe ISO e' cronologico. Revisioni del 15/12/2026 (mail di Deloitte /
// Regione Lazio del 14/12/2026, R4; D-14 del backend): gli utilizzi si dividono per data fra la riserva al 5% (dal 01/07 al
// 31/12 n+1) e il residuo al 2% (dal 01/01/n+2 alla fine del residuo, che viene dal backend), ognuno con la sua percentuale.
import { arrotondaPercentuale, centesimi, formatDate, formatEuro, formatPercentuale, importoBreve, maiuscolaIniziale, numeroDi, percentuale } from '../../../shared/lib';
import type { RiservaLike } from './dto';

// ---------------------------------------------------------------- montante, riserva 5% e residuo 2% (R17)

/** La natura di un valore della riserva (enum della spec): previsione prima della data, consuntivo dopo. */
export const NATURA_RISERVA: Record<string, string> = { PREVISIONE: 'Previsione', CONSUNTIVO: 'Consuntivo' };

/** Il valore di una quota del montante (montante x quota) al centesimo; null se manca uno dei due. */
function quotaDelMontante(m: RiservaLike, quota: number | null | undefined): number | null {
  const [montante, q] = [numeroDi(m.montantePagamenti), numeroDi(quota)];
  return montante == null || q == null ? null : centesimi(montante * q);
}

/** La riserva del 5% del riquadro R17: montante x quotaRiserva, null senza uno dei due (niente ripieghi: review V1-09). */
export function riservaDelMontante(m: RiservaLike): number | null {
  return quotaDelMontante(m, m.quotaRiserva);
}

/**
 * La soglia del grafico dell'utilizzo col suo nome: la riserva del 5% (montante x quota) o, senza montante o quota, la
 * riserva accumulata, chiamata per quello che e' (review V1-09 e passata 2: mai "Riserva del 5%" su un altro importo).
 */
export function sogliaRiserva(m: RiservaLike): { valore: number | null; nome: string } {
  const riserva = riservaDelMontante(m);
  if (riserva != null) return { valore: riserva, nome: `Riserva del ${testoQuota(m.quotaRiserva, '5%')}` };
  const accumulato = numeroDi(m.importoAccumulato);
  return accumulato == null ? { valore: null, nome: 'Riserva del 5%' } : { valore: accumulato, nome: 'Riserva accumulata (montante o quota non disponibili)' };
}

/** Il valore della soglia del grafico dell'utilizzo (sogliaRiserva). */
export function valoreRiserva(m: RiservaLike): number | null {
  return sogliaRiserva(m).valore;
}

/** Il residuo del 2% (montante x quotaResiduo). */
export function valoreResiduo(m: RiservaLike): number | null {
  return quotaDelMontante(m, m.quotaResiduo);
}

/** "5%" dalla quota del contratto (0.05). */
export function testoQuota(quota: number | null | undefined, ripiego: string): string {
  return quota == null ? ripiego : `${Math.round(quota * 1000) / 10}%`.replace('.', ',');
}

/** Le note dei due riquadri: come si calcola il valore e da quando e' consuntivo (date del calendario dell'anno n). */
export function noteQuoteRiserva(n: number, m: RiservaLike): { riserva: string; residuo: string } {
  const c = calendarioRiserva(n);
  return {
    riserva: `= ${testoQuota(m.quotaRiserva, '5%')} x montante; congelata il ${formatDate(c.congelamento)}: da quella data il valore è consuntivo, prima è una previsione`,
    // come il backend (CalcoloRiserva): il residuo disponibile e' questo importo se la riserva non e' usata tutta, altrimenti zero (review X-07)
    residuo: `= ${testoQuota(m.quotaResiduo, '2%')} x montante; consuntivo dall'inizio della fase di residuo (${formatDate(c.inizioResiduo)}), prima è una previsione. Il residuo 2% qui sotto vale questo importo se la riserva non è stata utilizzata tutta entro il ${formatDate(c.fineUtilizzo)}, altrimenti zero`,
  };
}

/** Fasi della riserva al 5% (enum della spec, RF014). */
export type FaseRiserva = 'NON_INIZIATA' | 'ACCUMULO' | 'UTILIZZO' | 'RESIDUO';

/** Calendario della riserva dell'anno n (date ISO): l'unica fonte delle date delle fasi. */
export function calendarioRiserva(n: number) {
  return {
    inizioAccumulo: `${n}-10-01`,
    congelamento: `${n + 1}-06-30`,
    inizioUtilizzo: `${n + 1}-07-01`,
    fineUtilizzo: `${n + 1}-12-31`,
    inizioResiduo: `${n + 2}-01-01`,
    /** Fine del residuo di default (D-04 Rev. 3 del backend): il valore vero arriva da TX-0014 (residuoAl). */
    fineResiduo: `${n + 2}-12-31`,
  };
}

/** Le date delle due finestre degli utilizzi: quelle del backend (D-14) o, se il contratto non le porta, il calendario. */
export interface FinestreUtilizzo {
  utilizzoDal?: string;
  utilizzoAl?: string;
  residuoDal?: string;
  residuoAl?: string;
}

export function finestreUtilizzo(n: number, d: FinestreUtilizzo) {
  const c = calendarioRiserva(n);
  return {
    utilizzoDal: d.utilizzoDal ?? c.inizioUtilizzo,
    utilizzoAl: d.utilizzoAl ?? c.fineUtilizzo,
    residuoDal: d.residuoDal ?? c.inizioResiduo,
    residuoAl: d.residuoAl ?? c.fineResiduo,
  };
}

// ---------------------------------------------------------------- quote degli utilizzi (D-14; review step9 J7, J12)

/** Le due quote della riserva dell'anno n: il 5% (riserva) e il 2% (residuo). */
export type Quota = 'RISERVA' | 'RESIDUO';

/** Il nome della quota nelle tabelle (colonna Quota). */
export const NOME_QUOTA: Record<Quota, string> = { RISERVA: 'Riserva 5%', RESIDUO: 'Residuo 2%' };

/** Il nome della linea degli utilizzi di ogni quota nel grafico: come i riquadri (review step9 J4). */
export const UTILIZZATO_QUOTA: Record<Quota, string> = { RISERVA: 'Utilizzato riserva 5%', RESIDUO: 'Utilizzato riserva 2%' };

/** La quota di un utilizzo: senza quota (contratto precedente) e' della riserva al 5%; un valore che il contratto non conosce, null. */
export function quotaDiUtilizzo(q: string | null | undefined): Quota | null {
  if (q == null) return 'RISERVA';
  return q === 'RISERVA' || q === 'RESIDUO' ? q : null;
}

/** Il nome di una quota che il contratto non conosce (in tabella e tra le voci omesse dal grafico). */
export const QUOTA_NON_RICONOSCIUTA = 'quota non riconosciuta';

/** Il nome della quota di un utilizzo; una quota sconosciuta lo dice invece di lasciare la cella vuota. */
export function nomeQuota(q: string | null | undefined): string {
  const quota = quotaDiUtilizzo(q);
  return quota ? NOME_QUOTA[quota] : QUOTA_NON_RICONOSCIUTA;
}

/**
 * La percentuale d'uso con una cifra decimale, come dice il wireframe del 15/12/2026 ("nn,n%"), arrotondata una volta sola
 * dagli importi, sulla stessa base del backend; il dato del backend (due decimali) solo senza importi. Riquadri e grafico
 * usano questa (review step9 J5, passata 2 N4: niente doppio arrotondamento, niente due decimali contro il wireframe).
 */
export function percentualeUso(parte: number | null | undefined, base: number | null | undefined, delBackend: number | null | undefined): number | null {
  if (parte != null && base != null && base > 0) return percentuale(parte, base);
  return delBackend == null ? null : arrotondaPercentuale(delBackend);
}

/** La base della percentuale del 5%, come nel backend: la riserva congelata o, prima del congelamento, l'accumulata. */
export function baseRiserva(d: { importoCongelato?: number | null; importoAccumulato?: number | null }): { base: number | null; di: string } {
  const congelata = d.importoCongelato != null;
  return { base: d.importoCongelato ?? d.importoAccumulato ?? null, di: `della riserva ${congelata ? 'congelata' : 'accumulata'}` };
}

/** La soglia del residuo al 2%: il residuo assegnato dal backend (D-14), assente se non c'e' o e' zero. */
export function sogliaResiduo(m: { importoResiduoDisponibile?: number | null }): { valore: number | null; nome: string } {
  const r = numeroDi(m.importoResiduoDisponibile);
  return { valore: r != null && r > 0 ? r : null, nome: 'Residuo del 2% assegnato' };
}

/** "utilizzi dal 01/07/2025 al 31/12/2025". */
export function testoFinestra(dal: string, al: string): string {
  return `utilizzi dal ${formatDate(dal)} al ${formatDate(al)}`;
}

/** "66,7 % della riserva congelata (2,2 M€)" da una percentuale gia' arrotondata (percentualeUso). */
export function testoPercentuale(p: number | null | undefined, di: string, base: number | null | undefined): string | null {
  return p == null || base == null ? null : `${formatPercentuale(p)} ${di} (${importoBreve(base)})`;
}

/** Data ISO nei testi e nelle fasce della riserva, in gg/mm/aaaa come ogni data del cruscotto: 2025-10-01 -> "01/10/2025". */
export function dataBreve(iso: string): string {
  return formatDate(iso);
}

const FASI_RISERVA: Record<FaseRiserva, (n: number) => string> = {
  NON_INIZIATA: (n) => `non iniziata (l'accumulo parte il ${dataBreve(calendarioRiserva(n).inizioAccumulo)})`,
  ACCUMULO: (n) => `accumulo (dal ${dataBreve(calendarioRiserva(n).inizioAccumulo)} al ${dataBreve(calendarioRiserva(n).congelamento)})`,
  UTILIZZO: (n) => `utilizzo (fino al ${dataBreve(calendarioRiserva(n).fineUtilizzo)})`,
  RESIDUO: (n) => `residuo (2% del montante, dal ${dataBreve(calendarioRiserva(n).inizioResiduo)})`,
};

/** Etichetta della fase con le date dell'anno n della riserva. */
export function etichettaFaseRiserva(fase: FaseRiserva | null | undefined, anno: number): string {
  // una fase che il contratto non conosce (nuovo valore dell'enum) resta "non disponibile", non un errore
  return fase && Object.hasOwn(FASI_RISERVA, fase) ? FASI_RISERVA[fase](anno) : 'non disponibile';
}

/** Testo d'aiuto del selettore dell'anno: le fasi in generale o con le date dell'anno scelto. */
export function aiutoRiserva(n?: number): string {
  if (n === undefined) return 'Accumulo dal 1 ottobre n al 30 giugno n+1, utilizzo fino al 31 dicembre n+1, residuo dal 1 gennaio n+2.';
  const c = calendarioRiserva(n);
  return `Per il ${n}: accumulo dal ${dataBreve(c.inizioAccumulo)} al ${dataBreve(c.congelamento)}, utilizzo fino al ${dataBreve(c.fineUtilizzo)}, residuo dal ${dataBreve(c.inizioResiduo)}.`;
}

/** Primo giorno della fase per l'anno n della riserva (null per NON_INIZIATA). */
export function inizioFase(fase: FaseRiserva | null | undefined, n: number): string | null {
  const c = calendarioRiserva(n);
  const inizi: Partial<Record<FaseRiserva, string>> = { ACCUMULO: c.inizioAccumulo, UTILIZZO: c.inizioUtilizzo, RESIDUO: c.inizioResiduo };
  return (fase && inizi[fase]) ?? null;
}

/** Vero se l'istantanea e' stata estratta prima dell'inizio della fase attuale (i suoi valori sono di una fase precedente). */
export function istantaneaAnteriore(fase: FaseRiserva | null | undefined, n: number, dataEstrazione: string | null | undefined): boolean {
  const inizio = inizioFase(fase, n);
  return !!inizio && !!dataEstrazione && dataEstrazione < inizio;
}

const alla = (dataEstrazione: string | null | undefined) => (dataEstrazione ? `all'estrazione del ${formatDate(dataEstrazione)}` : "nell'istantanea");

export function testoCongelato(v: number | null | undefined, n: number, dataEstrazione: string | null | undefined): string {
  return v == null ? `non ancora congelato ${alla(dataEstrazione)}: si congela al ${dataBreve(calendarioRiserva(n).congelamento)}` : formatEuro(v);
}

/**
 * Il residuo al 2% nella tabella dei valori: "previsto" (con la data) prima della sua finestra se e' positivo; le date vengono dal
 * backend (finestre di TX-0014) o, senza, dal calendario (review step9 J3, J6).
 */
export function testoResiduo(v: number | null | undefined, n: number, dataEstrazione: string | null | undefined, oggi: string, finestre: FinestreUtilizzo = {}): string {
  const c = calendarioRiserva(n);
  const f = finestreUtilizzo(n, finestre);
  if (v == null) return `non ancora calcolato ${alla(dataEstrazione)}: si calcola al congelamento del ${dataBreve(c.congelamento)}`;
  if (v > 0 && oggi < f.residuoDal) {
    return `${formatEuro(v)} previsto: disponibile dal ${dataBreve(f.residuoDal)} se la riserva non è utilizzata completamente entro il ${dataBreve(f.utilizzoAl)}`;
  }
  return formatEuro(v);
}

/**
 * Il residuo ancora disponibile (residuo meno i suoi utilizzi, D-14) con le date: previsto prima della finestra del residuo,
 * non piu' utilizzabile dopo la sua fine; assente come il residuo (review step9 J3, J19).
 */
export function testoAncoraDisponibile(d: DatiKpiRiserva, n: number, oggi: string): string {
  const v = d.residuoAncoraDisponibile;
  if (v == null) return testoResiduo(null, n, d.dataEstrazione, oggi, d);
  const date = dateAncoraDisponibile(d, n, oggi);
  return date ? `${formatEuro(v)} ${date}` : formatEuro(v);
}

/** "previsto: disponibile dal ..." prima della finestra del residuo, "finestra del residuo chiusa il ..." dopo la fine, null in mezzo. */
function dateAncoraDisponibile(d: DatiKpiRiserva, n: number, oggi: string): string | null {
  const f = finestreUtilizzo(n, d);
  if ((d.importoResiduoDisponibile ?? 0) > 0 && oggi < f.residuoDal) return `previsto: disponibile dal ${dataBreve(f.residuoDal)}`;
  if (oggi > f.residuoAl) return `finestra del residuo chiusa il ${dataBreve(f.residuoAl)}: non più utilizzabile`;
  return null;
}

/** Vero se l'utilizzato del residuo supera il residuo al 2% assegnato (zero se non ancora assegnato), come l'avviso del backend. */
export function utilizzoOltreResiduo(d: { importoUtilizzatoResiduo?: number | null; importoResiduoDisponibile?: number | null }): boolean {
  return d.importoUtilizzatoResiduo != null && d.importoUtilizzatoResiduo > (d.importoResiduoDisponibile ?? 0);
}

/** Vero se l'utilizzato supera la riserva (congelato, o accumulato prima del congelamento). */
export function utilizzoOltreRiserva(d: { importoUtilizzato?: number | null; importoCongelato?: number | null; importoAccumulato?: number | null }): boolean {
  const riserva = d.importoCongelato ?? d.importoAccumulato;
  return d.importoUtilizzato != null && riserva != null && d.importoUtilizzato > riserva;
}

export interface ValoreKpiRiserva {
  valore: number | null;
  /** Assenza gia' composta (frase con l'iniziale maiuscola), se il valore manca. */
  assente?: string;
  nota?: string;
}

export interface KpiRiserva {
  accumulato: ValoreKpiRiserva;
  congelato: ValoreKpiRiserva;
  /** Utilizzato della riserva al 5%, con percentuale e finestra nella nota. */
  utilizzato: ValoreKpiRiserva & { oltreRiserva: boolean };
  /** Residuo al 2% assegnato. */
  residuo: ValoreKpiRiserva;
  /** Utilizzato del residuo al 2%, con percentuale e finestra nella nota. */
  utilizzatoResiduo: ValoreKpiRiserva & { oltreResiduo: boolean };
  /** Residuo al 2% meno i suoi utilizzi. */
  ancoraDisponibile: ValoreKpiRiserva;
}

/** I dati di TX-0014 che servono ai riquadri della riserva. */
export interface DatiKpiRiserva extends FinestreUtilizzo {
  fase?: FaseRiserva | null;
  dataEstrazione?: string | null;
  importoAccumulato?: number | null;
  importoCongelato?: number | null;
  importoUtilizzato?: number | null;
  importoResiduoDisponibile?: number | null;
  importoUtilizzatoResiduo?: number | null;
  residuoAncoraDisponibile?: number | null;
  percentualeUtilizzoRiserva?: number | null;
  percentualeUtilizzoResiduo?: number | null;
}

function valoreKpi(valore: number | null | undefined, assente: () => string, nota?: string): ValoreKpiRiserva {
  return valore == null ? { valore: null, assente: assente(), nota } : { valore, nota };
}

/** Perche' manca la percentuale del 5%, dai dati: riserva non ancora calcolata, riserva zero o dato non fornito (review step9 J8). */
function senzaPercentualeRiserva(base: number | null | undefined): string {
  if (base == null) return 'percentuale non calcolabile: riserva non ancora disponibile';
  return base === 0 ? 'percentuale non calcolabile: riserva zero' : 'percentuale non disponibile';
}

/** Perche' manca la percentuale del 2%: residuo non ancora assegnato, riserva zero, riserva al 5% utilizzata tutta o dato non fornito. */
function senzaPercentualeResiduo(d: DatiKpiRiserva, anno: number): string {
  const r = d.importoResiduoDisponibile;
  if (r == null) return `percentuale non calcolabile: il residuo si assegna al congelamento del ${dataBreve(calendarioRiserva(anno).congelamento)}`;
  if (r > 0) return 'percentuale non disponibile';
  return (d.importoCongelato ?? d.importoAccumulato) === 0
    ? 'percentuale non calcolabile: riserva zero'
    : 'percentuale non calcolabile: nessun residuo assegnato (riserva al 5% utilizzata tutta)';
}

/** La nota dell'utilizzato del 5%: percentuale sulla riserva (congelata o accumulata), finestra e superamento. */
function notaUtilizzato(d: DatiKpiRiserva, f: ReturnType<typeof finestreUtilizzo>, oltre: boolean): string {
  const { base, di } = baseRiserva(d);
  const quanto = testoPercentuale(percentualeUso(d.importoUtilizzato, base, d.percentualeUtilizzoRiserva), di, base) ?? senzaPercentualeRiserva(base);
  return `${maiuscolaIniziale(quanto)}; ${testoFinestra(f.utilizzoDal, f.utilizzoAl)}${oltre ? '; supera la riserva di questa estrazione' : ''}`;
}

/** La nota dell'utilizzato del 2%: percentuale sul residuo assegnato, finestra e superamento; senza percentuale dice perché. */
function notaUtilizzatoResiduo(d: DatiKpiRiserva, anno: number, f: ReturnType<typeof finestreUtilizzo>, oltre: boolean): string {
  const p = percentualeUso(d.importoUtilizzatoResiduo, d.importoResiduoDisponibile, d.percentualeUtilizzoResiduo);
  const quanto = testoPercentuale(p, 'del residuo', d.importoResiduoDisponibile) ?? senzaPercentualeResiduo(d, anno);
  return `${maiuscolaIniziale(quanto)}; ${testoFinestra(f.residuoDal, f.residuoAl)}${oltre ? '; supera il residuo assegnato' : ''}`;
}

/**
 * I sei KPI della riserva dell'anno n: accumulato, congelato, utilizzato della riserva al 5% e residuo al 2% assegnato, poi
 * utilizzato del residuo e residuo ancora disponibile (D-14). Valori, assenze spiegate (quando ci saranno), percentuali e
 * finestre nelle note, residuo "previsto" fino al 1/1/n+2.
 */
export function kpiRiserva(d: DatiKpiRiserva, anno: number, oggi: string): KpiRiserva {
  const f = finestreUtilizzo(anno, d);
  const oltreRiserva = utilizzoOltreRiserva(d);
  const oltreResiduo = utilizzoOltreResiduo(d);
  // "previsto" solo per un residuo positivo, prima della sua finestra (review step9 J3)
  const previsto = (d.importoResiduoDisponibile ?? 0) > 0 && oggi < f.residuoDal;
  const residuoAssente = () => maiuscolaIniziale(testoResiduo(null, anno, d.dataEstrazione, oggi));
  return {
    accumulato: valoreKpi(d.importoAccumulato, () => 'Non disponibile', `Fase: ${etichettaFaseRiserva(d.fase, anno)}`),
    congelato: valoreKpi(d.importoCongelato, () => maiuscolaIniziale(testoCongelato(null, anno, d.dataEstrazione))),
    utilizzato: { ...valoreKpi(d.importoUtilizzato, () => 'Non disponibile', notaUtilizzato(d, f, oltreRiserva)), oltreRiserva },
    residuo: valoreKpi(
      d.importoResiduoDisponibile,
      residuoAssente,
      `Assegnato se la riserva al 5% non è utilizzata tutta${previsto ? `; previsto: disponibile dal ${dataBreve(f.residuoDal)}` : ''}`,
    ),
    utilizzatoResiduo: { ...valoreKpi(d.importoUtilizzatoResiduo, () => 'Non disponibile', notaUtilizzatoResiduo(d, anno, f, oltreResiduo)), oltreResiduo },
    ancoraDisponibile: valoreKpi(d.residuoAncoraDisponibile, residuoAssente, ['= residuo 2% meno utilizzato riserva 2%', dateAncoraDisponibile(d, anno, oggi)].filter(Boolean).join('; ')),
  };
}
