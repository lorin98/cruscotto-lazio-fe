// riserva.ts — grafico dell'utilizzo progressivo della riserva (TX-0014), forma A di R18 scelta dall'utente il 01/11/2026:
// linee a gradini dell'utilizzo cumulato per data (asse del tempo), fasce di sfondo con il nome e le date delle fasi
// (accumulo, utilizzo dopo il congelamento al 30/06, residuo dal 01/01), soglie tratteggiate ed etichettate con l'importo,
// ultimo punto di ogni linea etichettato con il valore e la percentuale della sua quota. Revisioni del 15/12/2026 (mail di
// Deloitte / Regione Lazio del 14/12/2026, R4; D-14 del backend): due linee, una per quota (utilizzato della riserva al 5% e del
// residuo al 2%), ognuna dall'inizio della sua finestra a zero, con la sua soglia; la tabella ha riferimento (DGR) e quota. I
// movimenti senza data restano in tabella ("senza data"). Review step9 del 15/12/2026: la linea del 5% c'e' sempre (a zero senza
// utilizzi), date e percentuali dal backend, quota sconosciuta dichiarata, legenda senza selezione.
import type { EChartsOption, LineSeriesOption } from 'echarts';
import {
  COLORI,
  NON_DISPONIBILE,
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
import { UTILIZZATO_QUOTA, calendarioRiserva, dataBreve, finestreUtilizzo, nomeQuota, quotaDiUtilizzo, sogliaResiduo, sogliaRiserva } from '../riserva';
import type { Quota } from '../riserva';

interface Movimento {
  data: string;
  quota: Quota | null;
  riferimento: string;
  importo: number | null;
  cumulato: number | null;
}

type Utilizzo = NonNullable<RiservaLike['utilizzoProgressivo']>[number];
type Finestre = ReturnType<typeof finestreUtilizzo>;

const riferimentoDi = (p: Utilizzo) => p.riferimento ?? 'non indicato';

function movimentiDatati(m: RiservaLike): { datati: Movimento[]; senzaData: Utilizzo[] } {
  const movimenti = m.utilizzoProgressivo ?? [];
  const datati = movimenti.flatMap((p): Movimento[] =>
    p.data ? [{ data: p.data, quota: quotaDiUtilizzo(p.quota), riferimento: riferimentoDi(p), importo: numeroDi(p.importo), cumulato: numeroDi(p.cumulato) }] : [],
  );
  return { datati: datati.sort((a, b) => confronta(a.data, b.data)), senzaData: movimenti.filter((p) => !p.data) };
}

/** Le fasce delle fasi dell'anno n: accumulo e congelamento dal calendario, utilizzo e residuo dalle finestre del backend. */
function fasce(anno: number, f: Finestre) {
  const c = calendarioRiserva(anno);
  const fascia = (nome: string, da: string, a: string, colore: string) => [
    { name: nome, xAxis: da, itemStyle: { color: colore }, label: { formatter: nome, position: 'insideTop' as const, color: COLORI.attenuato } },
    { xAxis: a },
  ];
  return [
    fascia(`Accumulo (${dataBreve(c.inizioAccumulo)} - ${dataBreve(c.congelamento)})`, c.inizioAccumulo, c.congelamento, 'rgba(201, 211, 222, .25)'),
    fascia(`Utilizzo (congelata il ${dataBreve(c.congelamento)})`, f.utilizzoDal, f.utilizzoAl, 'rgba(0, 102, 204, .08)'),
    fascia(`Residuo (dal ${dataBreve(f.residuoDal)})`, f.residuoDal, f.residuoAl, 'rgba(11, 45, 78, .06)'),
  ];
}

interface Soglia {
  valore: number | null;
  nome: string;
}

/** Il testo dell'ultimo punto: il cumulato e la percentuale della quota, quella del backend se c'e' (come riquadri e file). */
function etichettaUltimo(ultimo: number, soglia: Soglia, di: string, delBackend: number | null): string {
  const p = delBackend ?? (soglia.valore != null && soglia.valore > 0 ? percentuale(ultimo, soglia.valore) : null);
  return `${importoBreve(ultimo)}${p == null ? '' : ` (${formatPercentuale(p)} ${di})`}`;
}

/** Colori e simbolo di ogni quota: la riserva come prima (linea blu, soglia ambra), il residuo scuro col rombo (luminanza diversa). */
const STILE: Record<Quota, { linea: string; soglia: string; simbolo: string }> = {
  RISERVA: { linea: COLORI.primario, soglia: COLORI.attenzione, simbolo: 'emptyCircle' },
  RESIDUO: { linea: COLORI.scuro, soglia: COLORI.scuro, simbolo: 'diamond' },
};

function linea(quota: Quota, punti: Array<[string, number | null]>, s: Soglia, ultimo: string, sfondo?: ReturnType<typeof fasce>): LineSeriesOption {
  const stile = STILE[quota];
  // nel grafico il nome corto (la parentesi sta in didascalia, descrizione e lettura): a 390 px non si taglia (review M-06)
  const breve = s.nome.split(' (')[0];
  const soglia =
    s.valore == null
      ? {}
      : { markLine: { silent: true, symbol: 'none' as const, lineStyle: { color: stile.soglia, type: 'dashed' as const }, label: { formatter: `${breve} ${importoBreve(s.valore)}`, position: 'insideEndTop' as const }, data: [{ name: s.nome, yAxis: s.valore }] } };
  const etichette = punti.map(([data, v], k) => (k === punti.length - 1 && v != null ? { value: [data, v], label: { show: true, position: 'top' as const, formatter: ultimo } } : [data, v]));
  return {
    type: 'line',
    name: UTILIZZATO_QUOTA[quota],
    step: 'end',
    connectNulls: false,
    symbol: stile.simbolo,
    areaStyle: { opacity: 0.15 },
    itemStyle: { color: stile.linea },
    lineStyle: { color: stile.linea },
    data: etichette as LineSeriesOption['data'],
    ...(sfondo ? { markArea: { silent: true, data: sfondo as never } } : {}),
    ...soglia,
  };
}

const ultimoValore = (punti: Movimento[]) => [...punti].reverse().map((p) => p.cumulato).find((c): c is number => c != null) ?? null;

/** Le due quote del grafico: soglie, movimenti, ultimo cumulato e percentuale del backend di ciascuna. */
interface Quote {
  s5: Soglia;
  s2: Soglia;
  del5: Movimento[];
  del2: Movimento[];
  u5: number | null;
  u2: number | null;
  p5: number | null;
  p2: number | null;
}

function quote(m: RiservaLike, datati: Movimento[]): Quote {
  const del5 = datati.filter((p) => p.quota === 'RISERVA');
  const del2 = datati.filter((p) => p.quota === 'RESIDUO');
  return {
    s5: sogliaRiserva(m),
    s2: sogliaResiduo(m),
    del5,
    del2,
    u5: ultimoValore(del5),
    u2: ultimoValore(del2),
    p5: numeroDi(m.percentualeUtilizzoRiserva),
    p2: numeroDi(m.percentualeUtilizzoResiduo),
  };
}

const euroOppure = (v: number | null) => (v == null ? NON_DISPONIBILE : formatEuro(v));

/** La tabella equivalente: data, riferimento, quota, importo e cumulato della quota; i movimenti senza data in coda. */
function tabellaUtilizzo(datati: Movimento[], senzaData: Utilizzo[], date: string[], q: Quote) {
  const righe = [
    ...datati.map((p, k) => [date[k], p.riferimento, p.quota ? nomeQuota(p.quota) : nomeQuota('?'), euroOpzionale(p.importo), euroOpzionale(p.cumulato)]),
    ...senzaData.map((p) => ['senza data', riferimentoDi(p), nomeQuota(p.quota), euroOpzionale(p.importo), euroOpzionale(p.cumulato)]),
  ];
  return {
    caption: `Utilizzo progressivo della riserva (${q.s5.nome.toLowerCase()}: ${euroOppure(q.s5.valore)}; residuo del 2% assegnato: ${euroOppure(q.s2.valore)})`,
    colonne: ['Data', 'Riferimento', 'Quota', 'Importo', 'Cumulato della quota'],
    // riferimento e quota sono testi: a sinistra e a capo (review step9 J10)
    colonneTesto: [1, 2],
    righe,
  };
}

/** Le voci omesse dal grafico: movimenti senza data, cumulati assenti, quote sconosciute. */
function omessiUtilizzo(datati: Movimento[], senzaData: Utilizzo[], date: string[]): string[] {
  return [
    ...(senzaData.length > 0 ? [plurale(senzaData.length, 'movimento senza data', 'movimenti senza data')] : []),
    ...datati.flatMap((p, k) => (p.cumulato == null && p.quota ? [`${date[k]}: utilizzo cumulato ${NON_DISPONIBILE}`] : [])),
    ...datati.flatMap((p, k) => (p.quota ? [] : [`${date[k]}: quota non riconosciuta, utilizzo fuori dal grafico`])),
  ];
}

function soglieOmesse(q: Quote): string[] {
  return [
    ...(q.s5.valore == null ? [`Riserva del 5% ${NON_DISPONIBILE}: soglia omessa`] : []),
    ...(q.u2 != null && q.s2.valore == null ? ['Residuo del 2% non assegnato: soglia del residuo omessa'] : []),
  ];
}

/** La descrizione accessibile: per ogni quota l'ultimo cumulato, la percentuale e la soglia; la quota senza utilizzi lo dice. */
function descrizioneUtilizzo(q: Quote, date: string[], omessi: string[]): string {
  const nome5 = q.s5.nome.toLowerCase().replace(' (montante o quota non disponibili)', '');
  const su5 = q.s5.valore == null ? '' : ` su ${nome5} ${importoBreve(q.s5.valore)}`;
  const su2 = q.s2.valore == null ? '' : ` su ${importoBreve(q.s2.valore)} assegnati`;
  const parti = [
    q.u5 == null ? `riserva al 5% nessun utilizzo${su5}` : `riserva al 5% ${etichettaUltimo(q.u5, q.s5, 'della riserva', q.p5)} utilizzati${su5}`,
    ...(q.u2 == null ? [] : [`residuo al 2% ${etichettaUltimo(q.u2, q.s2, 'del residuo', q.p2)} utilizzati${su2}`]),
  ];
  return `Linee a gradini dell'utilizzo cumulato della riserva dal ${date[0]} al ${date[date.length - 1]}: ${parti.join('; ')}.${notaOmessi(omessi)}`;
}

/** I punti di una linea: dall'inizio della sua finestra a zero (se nessun utilizzo e' prima), poi i cumulati (review step9 J11). */
function punti(ms: Movimento[], dal: string, al: string): Array<[string, number | null]> {
  const p = ms.map((x): [string, number | null] => [x.data, x.cumulato]);
  if (p.length === 0) return [[dal, 0], [al, 0]];
  return p[0][0] >= dal ? [[dal, 0], ...p] : p;
}

/** Le linee: la riserva al 5% sempre (a zero senza utilizzi, con le fasce) e il residuo al 2% se ha utilizzi (review step9 J1). */
function serieUtilizzo(q: Quote, f: Finestre, sfondo: ReturnType<typeof fasce>): LineSeriesOption[] {
  const ultimo5 = q.u5 == null ? 'nessun utilizzo' : etichettaUltimo(q.u5, q.s5, 'della riserva', q.p5);
  return [
    linea('RISERVA', punti(q.del5, f.utilizzoDal, f.utilizzoAl), q.s5, ultimo5, sfondo),
    ...(q.del2.length > 0 ? [linea('RESIDUO', punti(q.del2, f.residuoDal, f.residuoAl), q.s2, q.u2 == null ? '' : etichettaUltimo(q.u2, q.s2, 'del residuo', q.p2))] : []),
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
  const cumulati = datati.filter((p) => p.quota).map((p) => p.cumulato);
  if (cumulati.every((c) => c == null)) return nonDisegnabile('nessun utilizzo della riserva registrato', tabella, omessi);
  omessi.push(...soglieOmesse(q));
  const f = finestreUtilizzo(anno, m);
  const serie = serieUtilizzo(q, f, fasce(anno, f));
  const opzioni: EChartsOption = {
    aria: aria(descrizioneUtilizzo(q, date, omessi)),
    tooltip: { trigger: 'axis', valueFormatter: valoreBreve },
    // la legenda nomina le linee senza spegnerle: spegnere il 5% toglierebbe anche fasce e soglia (review step9 J18)
    ...(serie.length > 1 ? { legend: { top: 0, selectedMode: false } } : {}),
    // l'asse copre le fasi dell'anno n (dall'inizio dell'accumulo alla fine del residuo), non i soli movimenti: le fasce si
    // vedono tutte (review J-07)
    xAxis: { type: 'time', min: calendarioRiserva(anno).inizioAccumulo, max: f.residuoAl, axisLabel: { formatter: '{dd}/{MM}/{yyyy}', hideOverlap: true } },
    yAxis: { type: 'value', min: 0, ...massimoAsse(q, cumulati), axisLabel: { formatter: asseImporti } },
    series: serie,
  };
  return { opzioni, tabella, omessi };
}

/**
 * Il testo di lettura sopra il grafico (R18), col testo del wireframe del 15/12/2026: le linee sono gli utilizzi sommati nel
 * tempo, la prima della riserva al 5%, la seconda (se c'e') del residuo al 2% che riparte da zero; ogni linea tratteggiata e' il
 * totale della sua quota. Senza soglia del 5% la lettura non la promette (review M-06).
 */
export function letturaUtilizzoRiserva(m: RiservaLike, anno?: number): string {
  const s5 = sogliaRiserva(m);
  const datati = (m.utilizzoProgressivo ?? []).filter((p) => p.data);
  const residuo = datati.some((p) => p.quota === 'RESIDUO');
  const usato5 = datati.some((p) => quotaDiUtilizzo(p.quota) === 'RISERVA');
  const prima = `la prima della riserva al 5%${tra(s5.valore)}${usato5 ? '' : ', a zero: nessun utilizzo'}`;
  const seconda = residuo ? letturaSeconda(m, anno) : '';
  return `Le linee sono quanto è stato usato, sommato nel tempo: ${prima}${seconda}.${letturaSoglie(s5, residuo)}`;
}

/** " (4,0 M€)" o niente se l'importo manca. */
const tra = (v: number | null) => (v == null ? '' : ` (${importoBreve(v)})`);

/** La seconda linea: il residuo al 2% (col suo importo) che riparte da zero all'inizio della sua finestra. */
function letturaSeconda(m: RiservaLike, anno?: number): string {
  const dal = anno == null ? m.residuoDal : finestreUtilizzo(anno, m).residuoDal;
  return `, la seconda del residuo al 2%${tra(sogliaResiduo(m).valore)}, che riparte da zero${dal ? ` il ${dataBreve(dal)}` : ''}`;
}

/** Le soglie: una per quota con due linee, quella del 5% (o di ripiego) con una; senza soglia la lettura non la promette. */
function letturaSoglie(s5: Soglia, residuo: boolean): string {
  if (s5.valore == null) return ' La soglia della riserva non è disponibile (mancano montante, quota e riserva accumulata).';
  const quale = residuo ? 'Ogni linea tratteggiata è il totale della sua quota' : `La linea tratteggiata è la ${s5.nome.toLowerCase()} (${importoBreve(s5.valore)})`;
  return ` ${quale}: finché la linea resta sotto, c'è ancora disponibilità; oltre, l'utilizzo la supera.`;
}
