// riserva.ts — grafico dell'utilizzo progressivo della riserva (TX-0014), forma A di R18 scelta dall'utente il 01/11/2026:
// linee a gradini dell'utilizzo cumulato per data (asse del tempo), fasce di sfondo con il nome e le date delle fasi
// (accumulo, utilizzo dopo il congelamento al 30/06, residuo dal 01/01), soglie tratteggiate ed etichettate con l'importo,
// ultimo punto di ogni linea etichettato con il valore e la percentuale della sua quota. Revisioni del 15/12/2026 (mail di
// Deloitte / Regione Lazio del 14/12/2026, R4; D-14 del backend): due linee, una per quota (riserva al 5%, residuo al 2%, che
// riparte da zero il 01/01/n+2) con la loro soglia; la tabella ha riferimento (DGR) e quota. I movimenti senza data restano in
// tabella ("senza data").
import type { EChartsOption, LineSeriesOption } from 'echarts';
import {
  COLORI,
  NON_DISPONIBILE,
  PALETTE,
  aria,
  asseImporti,
  confronta,
  formatDate,
  formatEuro,
  formatPercentuale,
  importoBreve,
  nonDisegnabile,
  notaOmessi,
  numeroDi,
  percentuale,
  plurale,
  valoreBreve,
} from '../../../../shared/lib';
import type { DatiGrafico } from '../../../../shared/lib';
import type { RiservaLike } from '../dto';
import { euroOpzionale } from '../formato';
import { calendarioRiserva, dataBreve, sogliaRiserva } from '../riserva';

type Quota = 'RISERVA' | 'RESIDUO';

/** Il nome della quota nelle legende e nelle tabelle. */
export const NOME_QUOTA: Record<Quota, string> = { RISERVA: 'Riserva 5%', RESIDUO: 'Residuo 2%' };

interface Movimento {
  data: string;
  quota: Quota;
  riferimento: string;
  importo: number | null;
  cumulato: number | null;
}

type Utilizzo = NonNullable<RiservaLike['utilizzoProgressivo']>[number];

const riferimentoDi = (p: Utilizzo) => p.riferimento ?? 'non indicato';
// un utilizzo senza quota (contratto precedente) e' della riserva al 5%: la sola quota che esisteva
const quotaDi = (p: Utilizzo): Quota => p.quota ?? 'RISERVA';

function movimentiDatati(m: RiservaLike): { datati: Movimento[]; senzaData: Utilizzo[] } {
  const movimenti = m.utilizzoProgressivo ?? [];
  const datati = movimenti.flatMap((p): Movimento[] =>
    p.data ? [{ data: p.data, quota: quotaDi(p), riferimento: riferimentoDi(p), importo: numeroDi(p.importo), cumulato: numeroDi(p.cumulato) }] : [],
  );
  return { datati: datati.sort((a, b) => confronta(a.data, b.data)), senzaData: movimenti.filter((p) => !p.data) };
}

/** Fine dell'asse e della fascia del residuo: la fine del residuo del backend o il calendario di default. */
function fineResiduo(m: RiservaLike, anno: number): string {
  return m.residuoAl ?? calendarioRiserva(anno).fineResiduo;
}

/** Le fasce delle fasi dell'anno n (date ISO del calendario della riserva). */
function fasce(anno: number, fine: string) {
  const c = calendarioRiserva(anno);
  const fascia = (nome: string, da: string, a: string, colore: string) => [
    { name: nome, xAxis: da, itemStyle: { color: colore }, label: { formatter: nome, position: 'insideTop' as const, color: COLORI.attenuato } },
    { xAxis: a },
  ];
  return [
    fascia(`Accumulo (${dataBreve(c.inizioAccumulo)} - ${dataBreve(c.congelamento)})`, c.inizioAccumulo, c.congelamento, 'rgba(201, 211, 222, .25)'),
    fascia(`Utilizzo (congelata il ${dataBreve(c.congelamento)})`, c.inizioUtilizzo, c.fineUtilizzo, 'rgba(0, 102, 204, .08)'),
    fascia(`Residuo (dal ${dataBreve(c.inizioResiduo)})`, c.inizioResiduo, fine, 'rgba(178, 107, 0, .08)'),
  ];
}

interface Soglia {
  valore: number | null;
  nome: string;
}

/** La soglia del residuo al 2%: il residuo assegnato dal backend (D-14), assente se non c'e' o e' zero. */
function sogliaResiduo(m: RiservaLike): Soglia {
  const r = numeroDi(m.importoResiduoDisponibile);
  return { valore: r != null && r > 0 ? r : null, nome: 'Residuo del 2% assegnato' };
}

/** Il testo dell'ultimo punto di una linea: il cumulato e la percentuale della sua quota. */
function etichettaUltimo(ultimo: number, soglia: Soglia, di: string): string {
  return `${importoBreve(ultimo)}${soglia.valore != null && soglia.valore > 0 ? ` (${formatPercentuale(percentuale(ultimo, soglia.valore))} ${di})` : ''}`;
}

/** Colori della linea e della soglia di ogni quota: la riserva come prima (linea blu, soglia ambra), il residuo in viola. */
const COLORE: Record<Quota, { linea: string; soglia: string }> = {
  RISERVA: { linea: COLORI.primario, soglia: COLORI.attenzione },
  RESIDUO: { linea: PALETTE[3], soglia: PALETTE[3] },
};

function linea(quota: Quota, punti: Array<[string, number | null]>, s: Soglia, ultimo: string, sfondo?: ReturnType<typeof fasce>): LineSeriesOption {
  const colore = COLORE[quota];
  // nel grafico il nome corto (la parentesi sta in didascalia, descrizione e lettura): a 390 px non si taglia (review M-06)
  const breve = s.nome.split(' (')[0];
  const soglia =
    s.valore == null
      ? {}
      : { markLine: { silent: true, symbol: 'none' as const, lineStyle: { color: colore.soglia, type: 'dashed' as const }, label: { formatter: `${breve} ${importoBreve(s.valore)}`, position: 'insideEndTop' as const }, data: [{ name: s.nome, yAxis: s.valore }] } };
  const etichette = punti.map(([data, v], k) => (k === punti.length - 1 && v != null ? { value: [data, v], label: { show: true, position: 'top' as const, formatter: ultimo } } : [data, v]));
  return {
    type: 'line',
    name: NOME_QUOTA[quota],
    step: 'end',
    connectNulls: false,
    areaStyle: { opacity: 0.15 },
    itemStyle: { color: colore.linea },
    lineStyle: { color: colore.linea },
    data: etichette as LineSeriesOption['data'],
    ...(sfondo ? { markArea: { silent: true, data: sfondo as never } } : {}),
    ...soglia,
  };
}

const ultimoValore = (punti: Movimento[]) => [...punti].reverse().map((p) => p.cumulato).find((c): c is number => c != null) ?? null;

/** Le due quote del grafico: soglie, movimenti e ultimo cumulato di ciascuna. */
interface Quote {
  s5: Soglia;
  s2: Soglia;
  del5: Movimento[];
  del2: Movimento[];
  u5: number | null;
  u2: number | null;
}

function quote(m: RiservaLike, datati: Movimento[]): Quote {
  const del5 = datati.filter((p) => p.quota === 'RISERVA');
  const del2 = datati.filter((p) => p.quota === 'RESIDUO');
  return { s5: sogliaRiserva(m), s2: sogliaResiduo(m), del5, del2, u5: ultimoValore(del5), u2: ultimoValore(del2) };
}

const euroOppure = (v: number | null) => (v == null ? NON_DISPONIBILE : formatEuro(v));

/** La tabella equivalente: data, riferimento, quota, importo e cumulato della quota; i movimenti senza data in coda. */
function tabellaUtilizzo(datati: Movimento[], senzaData: Utilizzo[], date: string[], q: Quote) {
  const righe = [
    ...datati.map((p, k) => [date[k], p.riferimento, NOME_QUOTA[p.quota], euroOpzionale(p.importo), euroOpzionale(p.cumulato)]),
    ...senzaData.map((p) => ['senza data', riferimentoDi(p), NOME_QUOTA[quotaDi(p)], euroOpzionale(p.importo), euroOpzionale(p.cumulato)]),
  ];
  return {
    caption: `Utilizzo progressivo della riserva (${q.s5.nome.toLowerCase()}: ${euroOppure(q.s5.valore)}; residuo del 2% assegnato: ${euroOppure(q.s2.valore)})`,
    colonne: ['Data', 'Riferimento', 'Quota', 'Importo del movimento', 'Cumulato della quota'],
    righe,
  };
}

/** Le voci omesse dal grafico: movimenti senza data, cumulati assenti e, se c'e' una linea da disegnare, le soglie mancanti. */
function omessiUtilizzo(datati: Movimento[], senzaData: Utilizzo[], date: string[]): string[] {
  return [
    ...(senzaData.length > 0 ? [plurale(senzaData.length, 'movimento senza data', 'movimenti senza data')] : []),
    ...datati.flatMap((p, k) => (p.cumulato == null ? [`${date[k]}: utilizzo cumulato ${NON_DISPONIBILE}`] : [])),
  ];
}

function soglieOmesse(q: Quote): string[] {
  return [
    ...(q.s5.valore == null ? [`Riserva del 5% ${NON_DISPONIBILE}: soglia omessa`] : []),
    ...(q.u2 != null && q.s2.valore == null ? ['Residuo del 2% non assegnato: soglia del residuo omessa'] : []),
  ];
}

/** La descrizione accessibile: per ogni quota l'ultimo cumulato, la percentuale e la soglia. */
function descrizioneUtilizzo(q: Quote, date: string[], omessi: string[]): string {
  const nome5 = q.s5.nome.toLowerCase().replace(' (montante o quota non disponibili)', '');
  const su5 = q.s5.valore == null ? '' : ` su ${nome5} ${importoBreve(q.s5.valore)}`;
  const su2 = q.s2.valore == null ? '' : ` su ${importoBreve(q.s2.valore)} assegnati`;
  const parti = [
    ...(q.u5 == null ? [] : [`riserva al 5% ${etichettaUltimo(q.u5, q.s5, 'della riserva')} utilizzati${su5}`]),
    ...(q.u2 == null ? [] : [`residuo al 2% ${etichettaUltimo(q.u2, q.s2, 'del residuo')} utilizzati${su2}`]),
  ];
  return `Linee a gradini dell'utilizzo cumulato della riserva dal ${date[0]} al ${date[date.length - 1]}: ${parti.join('; ')}.${notaOmessi(omessi)}`;
}

/** Le linee: la riserva al 5% (anche vuota se non c'e' nessuna quota nota) e il residuo al 2% se ha utilizzi; le fasce sulla prima. */
function serieUtilizzo(q: Quote, sfondo: ReturnType<typeof fasce>): LineSeriesOption[] {
  const punti = (ms: Movimento[]) => ms.map((p): [string, number | null] => [p.data, p.cumulato]);
  const ultimo = (u: number | null, s: Soglia, di: string) => (u == null ? '' : etichettaUltimo(u, s, di));
  const conRiserva = q.del5.length > 0 || q.del2.length === 0;
  return [
    ...(conRiserva ? [linea('RISERVA', punti(q.del5), q.s5, ultimo(q.u5, q.s5, 'della riserva'), sfondo)] : []),
    ...(q.del2.length > 0 ? [linea('RESIDUO', punti(q.del2), q.s2, ultimo(q.u2, q.s2, 'del residuo'), conRiserva ? undefined : sfondo)] : []),
  ];
}

/** Il massimo dell'asse: le soglie disegnate e i cumulati (calcolato qui: le funzioni delle opzioni non catturano dati). */
function massimoAsse(q: Quote, cumulati: Array<number | null>): { max?: number } {
  const soglie = [q.s5.valore, q.u2 == null ? null : q.s2.valore].filter((v): v is number => v != null);
  return soglie.length === 0 ? {} : { max: Math.max(...soglie, ...cumulati.filter((c): c is number => c != null)) };
}

/**
 * Linee a gradini dell'utilizzo cumulato della riserva dell'anno `anno` per data, una per quota, con le fasi sullo sfondo, la
 * soglia della riserva del 5% (montante x quota; in sua assenza la riserva accumulata) e quella del residuo al 2% assegnato.
 */
export function graficoUtilizzoRiserva(m: RiservaLike, anno: number): DatiGrafico {
  const { datati, senzaData } = movimentiDatati(m);
  const date = datati.map((p) => formatDate(p.data));
  const q = quote(m, datati);
  const tabella = tabellaUtilizzo(datati, senzaData, date, q);
  const omessi = omessiUtilizzo(datati, senzaData, date);
  const cumulati = datati.map((p) => p.cumulato);
  if (cumulati.every((c) => c == null)) return nonDisegnabile('nessun utilizzo della riserva registrato', tabella, omessi);
  omessi.push(...soglieOmesse(q));
  const fine = fineResiduo(m, anno);
  const serie = serieUtilizzo(q, fasce(anno, fine));
  const opzioni: EChartsOption = {
    aria: aria(descrizioneUtilizzo(q, date, omessi)),
    tooltip: { trigger: 'axis', valueFormatter: valoreBreve },
    ...(serie.length > 1 ? { legend: { top: 0 } } : {}),
    // l'asse copre le fasi dell'anno n (dall'inizio dell'accumulo alla fine del residuo), non i soli movimenti: le fasce si
    // vedono tutte (review J-07)
    xAxis: { type: 'time', min: calendarioRiserva(anno).inizioAccumulo, max: fine, axisLabel: { formatter: '{dd}/{MM}/{yyyy}', hideOverlap: true } },
    yAxis: { type: 'value', min: 0, ...massimoAsse(q, cumulati), axisLabel: { formatter: asseImporti } },
    series: serie,
  };
  return { opzioni, tabella, omessi };
}

/** Il testo di lettura sopra il grafico (R18): le linee, le soglie e cosa vuol dire superarle. */
export function letturaUtilizzoRiserva(m: RiservaLike): string {
  const s = sogliaRiserva(m);
  const residuo = (m.utilizzoProgressivo ?? []).some((p) => p.quota === 'RESIDUO');
  const s2 = sogliaResiduo(m);
  const seconda = residuo
    ? ` La seconda linea è il residuo al 2%, che riparte da zero il 01/01${s2.valore == null ? '' : `; la sua linea tratteggiata è il residuo assegnato (${importoBreve(s2.valore)})`}.`
    : '';
  // senza soglia il grafico non disegna la linea tratteggiata: la lettura non la promette (review M-06)
  if (s.valore == null) return `La linea è quanto della riserva al 5% è stato usato, sommato nel tempo. La soglia della riserva non è disponibile (mancano montante, quota e riserva accumulata).${seconda}`;
  const soglia = `la ${s.nome.toLowerCase()} (${importoBreve(s.valore)})`;
  return `La linea è quanto della riserva al 5% è stato usato, sommato nel tempo. La linea tratteggiata è ${soglia}: finché la linea resta sotto, c'è ancora riserva; oltre, l'utilizzo la supera.${seconda}`;
}
