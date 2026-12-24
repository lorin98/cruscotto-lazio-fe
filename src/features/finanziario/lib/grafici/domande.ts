// domande.ts — grafici delle domande per anno di raccolta (TX-0008: barre impilate per annualita') e degli importi per
// anno (TX-0010: linee dello stanziato, dell'ammesso e del decretato). Anno di raccolta = campagna, altrimenti anno di
// rilascio della domanda di sostegno; le domande senza nessuno dei due sono la categoria "senza anno di raccolta", in
// coda. Una serie senza alcun valore (fonte non attiva) non si disegna e si dichiara una volta. L'importo ammesso
// dell'anno e' una somma per domanda: NON_VALORIZZATO = nessuna domanda dell'anno ha l'ammesso (D-09 del backend), e si
// rende come il dato assente nella fonte, non come un totale per intervento che manca.
import type { BarSeriesOption, EChartsOption, LineSeriesOption } from 'echarts';
import type { ImportoLike } from '../../../../entities/importo';
import {
  NON_DISPONIBILE,
  aria,
  asseImporti,
  nonDisegnabile,
  notaOmessi,
  numeroDi,
  numeroOpzionale,
  plurale,
  valoreBreve,
  valoreInNumero,
} from '../../../../shared/lib';
import type { DatiGrafico, TabellaEquivalente } from '../../../../shared/lib';
import { sommaSeCompleta, testoSenzaAmmesso } from '../aggregati';
import type { RigaDomandeAnno, RigaImportiAnno } from '../dto';
import { annoDiRaccolta } from '../formato';
import { assenzaImporto, cellaImporto, perAnno, valoreDi } from '../importi';
import { ETICHETTE_ANNUALITA } from '../../../../entities/domanda';
import type { Annualita } from '../../../../entities/domanda';
import { ETICHETTE_MISURA, classiPresenti, conClassi, domandeDellaClasse, etichettaVoce, ordineVoce } from '../annualita';
import type { AnnualitaLike, ClasseDomande, MisuraDomande } from '../annualita';

// ---------------------------------------------------------------- 1. domande per anno di raccolta

/** Dato di un segmento di Domande per anno di raccolta: il valore e i codici del drill-down (lib/link-elenco li legge). */
export interface DatoSegmentoAnno {
  value: number;
  /** Annualita' della serie (senza le classi del backend). */
  codice?: Annualita;
  /** Chiave della classe di annualita' della serie (D-16: lib/annualita). */
  classe?: string;
  /** Anno di raccolta; null = le domande senza anno (SENZA). */
  anno: number | null;
}

/** Una riga di TX-0008 con le classi di annualita' (D-16). */
type RigaConClassi = RigaDomandeAnno & { annualita?: readonly AnnualitaLike[] };

/** La cella di una classe: presentate e, fra parentesi, con pagamento (wireframe domande del 24/12/2026); "-" se assente. */
export function cellaClasse(voci: readonly AnnualitaLike[] | undefined, c: ClasseDomande): string {
  const presentate = domandeDellaClasse(voci, c.chiave, 'presentate');
  return presentate === null ? '-' : `${numeroOpzionale(presentate)} (${numeroOpzionale(domandeDellaClasse(voci, c.chiave, 'conPagamento'))})`;
}

/** Le domande con pagamento di una riga (somma delle classi); null senza classi. */
function conPagamentoDellaRiga(r: RigaConClassi): number | null {
  return (r.annualita ?? []).length === 0 ? null : (r.annualita ?? []).reduce((s, a) => s + (a.conPagamento ?? 0), 0);
}

/** La cella del totale dell'anno: presentate e, fra parentesi, con pagamento. */
export function cellaTotaleClassi(r: RigaConClassi): string {
  return `${numeroOpzionale(r.totali)} (${numeroOpzionale(conPagamentoDellaRiga(r))})`;
}

/** Titolo della tabella per classe (con il formato delle celle). */
export const CAPTION_CLASSI = "Domande per anno di raccolta e annualità: presentate e, fra parentesi, con pagamento";

/**
 * Barre impilate per classe di annualita' (D-16): 1a..5a e oltre, non classificate, "NO SIGC: domanda unica"; un colore per
 * classe nell'ordine delle annualita', legenda sempre visibile. `misura`: presentate o con pagamento (interruttore).
 */
function graficoPerClasse(ordinate: RigaConClassi[], categorie: string[], misura: MisuraDomande): DatiGrafico {
  const classi = classiPresenti(ordinate);
  const tabella = {
    caption: CAPTION_CLASSI,
    // il totale dopo l'anno, come la tabella di dettaglio del wireframe domande (review step9 del 24/12/2026, J27)
    colonne: ['Anno di raccolta', 'Totale', ...classi.map((c) => c.nome)],
    righe: ordinate.map((r, k) => [categorie[k], cellaTotaleClassi(r), ...classi.map((c) => cellaClasse(r.annualita, c))]),
  };
  const serie: BarSeriesOption[] = classi.map((c) => ({
    type: 'bar',
    name: c.nome,
    stack: 'domande',
    itemStyle: { color: c.colore },
    data: ordinate.map((r): DatoSegmentoAnno | null => {
      const v = domandeDellaClasse(r.annualita, c.chiave, misura);
      return v == null ? null : { value: v, classe: c.chiave, anno: r.annoRaccolta ?? null };
    }) as BarSeriesOption['data'],
  }));
  if (!serie.some((s) => (s.data ?? []).some((v) => v != null && (v as DatoSegmentoAnno).value > 0))) {
    return nonDisegnabile(misura === 'presentate' ? 'nessuna domanda per anno di raccolta' : 'nessuna domanda con pagamento', tabella, []);
  }
  const totale = misura === 'presentate' ? sommaSeCompleta(ordinate.map((r) => r.totali)) : sommaSeCompleta(ordinate.map(conPagamentoDellaRiga));
  const soggetto = misura === 'presentate' ? 'domande presentate' : 'domande con pagamento';
  const descrizione =
    `Barre impilate delle ${soggetto} per anno di raccolta (${categorie.join(', ')}) e annualità: ${classi.map((c) => c.nome.toLowerCase()).join(', ')}` +
    `${totale == null ? '' : `; ${plurale(totale, misura === 'presentate' ? 'domanda' : 'domanda con pagamento', misura === 'presentate' ? 'domande' : 'domande con pagamento')} in tutto`}.`;
  const opzioni: EChartsOption = {
    aria: aria(descrizione),
    legend: { show: true },
    tooltip: { trigger: 'axis', valueFormatter: valoreInNumero },
    xAxis: { type: 'category', data: categorie, axisLabel: { interval: 0, hideOverlap: false } },
    yAxis: { type: 'value', name: ETICHETTE_MISURA[misura] },
    series: serie,
  };
  return { opzioni, tabella, omessi: [] };
}

/** Gli importi di una voce di TX-0008 (anno e annualita'): una sola definizione per la pagina Domande e il dettaglio (J16). */
export const IMPORTI_VOCE = [
  { campo: 'importoRichiesto', titolo: 'Importo richiesto' },
  { campo: 'importoAmmesso', titolo: 'Importo ammesso' },
  { campo: 'importoPagato', titolo: 'Importo pagato' },
] as const satisfies readonly { campo: keyof AnnualitaLike; titolo: string }[];

/** Titolo della tabella degli importi per anno e annualita' del dettaglio dell'intervento (J16). */
export const CAPTION_IMPORTI_CLASSI = 'Domande e importi per anno di raccolta e annualità: presentate, con pagamento, richiesto, ammesso e pagato';

/**
 * La tabella per anno e annualita' con presentate, con pagamento, richiesto, ammesso e pagato (wireframe panoramica/intervento:
 * "La tabella equivalente ha anno per classe con presentate, con pagamento, richiesto, ammesso e pagato"; review step9 del
 * 24/12/2026, J16): una riga per voce, anni in ordine (senza anno in coda), annualita' per numero; null senza voci.
 */
export function tabellaImportiPerClasse(righe: readonly RigaConClassi[]): TabellaEquivalente | null {
  const voci = perAnno(righe).flatMap((r) => [...(r.annualita ?? [])].sort((a, b) => ordineVoce(a) - ordineVoce(b)).map((v) => ({ anno: r.annoRaccolta ?? null, v })));
  if (voci.length === 0) return null;
  return {
    caption: CAPTION_IMPORTI_CLASSI,
    colonne: ['Anno di raccolta', 'Annualità', 'Presentate', 'Con pagamento', ...IMPORTI_VOCE.map((i) => i.titolo)],
    // l'annualita' e' un testo, allineato a sinistra
    colonneTesto: [1],
    righe: voci.map(({ anno, v }) => [annoDiRaccolta(anno), etichettaVoce(v), numeroOpzionale(v.presentate), numeroOpzionale(v.conPagamento), ...IMPORTI_VOCE.map((i) => cellaImporto(v[i.campo]))]),
  };
}

/**
 * Le annualita' di TX-0008, unica tabella per le serie del grafico e per le colonne della tabella (ui/colonneAnno): il
 * `codice` e' il valore del parametro annualita' dell'elenco operativo e va nel dato di ogni segmento (drill-down).
 */
export const ANNUALITA_DOMANDE = [
  { codice: 'PRIMA', nome: ETICHETTE_ANNUALITA.PRIMA, campo: 'primaAnnualita' },
  { codice: 'ALTRE', nome: ETICHETTE_ANNUALITA.ALTRE, campo: 'altreAnnualita' },
  { codice: 'NON_CLASSIFICATE', nome: ETICHETTE_ANNUALITA.NON_CLASSIFICATE, campo: 'nonClassificate' },
] as const satisfies readonly { codice: Annualita; nome: string; campo: string }[];

/**
 * Barre impilate delle domande per anno di raccolta (senza anno in coda): per classe di annualita' quando il backend le da'
 * (D-16), altrimenti prima annualita', altre, non classificate.
 */
export function graficoDomandePerAnno(righe: RigaConClassi[], misura: MisuraDomande = 'presentate'): DatiGrafico {
  const ordinate = perAnno(righe);
  const categorie = ordinate.map((r) => annoDiRaccolta(r.annoRaccolta));
  if (conClassi(ordinate)) return graficoPerClasse(ordinate, categorie, misura);
  const tabella = {
    caption: 'Domande per anno di raccolta',
    colonne: ['Anno di raccolta', ...ANNUALITA_DOMANDE.map((a) => a.nome), 'Totale'],
    righe: ordinate.map((r, k) => [categorie[k], ...ANNUALITA_DOMANDE.map((a) => numeroOpzionale(r[a.campo])), numeroOpzionale(r.totali)]),
  };
  if (ordinate.length === 0) return nonDisegnabile('nessuna domanda per anno di raccolta', tabella, []);
  const omessi: string[] = [];
  const serie: BarSeriesOption[] = ANNUALITA_DOMANDE.map((def) => ({
    type: 'bar',
    name: def.nome,
    stack: 'domande',
    data: ordinate.map((r, k): DatoSegmentoAnno | null => {
      const v = numeroDi(r[def.campo]);
      if (v == null) omessi.push(`${categorie[k]}, ${def.nome.toLowerCase()}: numero di domande ${NON_DISPONIBILE}`);
      return v == null ? null : { value: v, codice: def.codice, anno: r.annoRaccolta ?? null };
    }) as BarSeriesOption['data'],
  }));
  if (!serie.some((s) => (s.data ?? []).some((v) => v != null))) return nonDisegnabile('nessun numero di domande valorizzato', tabella, omessi);
  const totale = sommaSeCompleta(ordinate.map((r) => r.totali));
  const descrizione =
    `Barre impilate delle domande per anno di raccolta (${categorie.join(', ')}): prima annualità, altre annualità e non classificate` +
    `${totale == null ? '' : `; ${plurale(totale, 'domanda', 'domande')} in tutto`}.${notaOmessi(omessi)}`;
  const opzioni: EChartsOption = { aria: aria(descrizione), legend: {}, tooltip: { trigger: 'axis', valueFormatter: valoreInNumero }, xAxis: { type: 'category', data: categorie, axisLabel: { interval: 0, hideOverlap: false } }, yAxis: { type: 'value' }, series: serie };
  return { opzioni, tabella, omessi };
}

// ---------------------------------------------------------------- 2. importi per anno di raccolta

/**
 * Gli importi per anno di raccolta: una sola definizione per le linee del grafico, la vista Tabella e la tabella di dettaglio
 * (review step9 dell'11/11/2026, J-09). `titolo`: l'intestazione delle due tabelle; `aggregato`: resa di NON_VALORIZZATO.
 * Scelta dell'utente dell'11/11/2026: "non valorizzato" (dato assente nella fonte) per tutti e tre, come lo stanziato per
 * anno del wireframe domande; prima stanziato e decretato erano resi come totali ("non calcolabile").
 */
export const IMPORTI_PER_ANNO = [
  { nome: 'Importo stanziato', titolo: 'Importo stanziato', campo: 'importoStanziato', aggregato: false },
  { nome: 'Importo ammesso', titolo: 'Importo ammesso', campo: 'importoAmmesso', aggregato: false },
  { nome: 'Importo decretato', titolo: 'Importo decretato (elenchi di liquidazione)', campo: 'importoDecretato', aggregato: false },
] as const;
const IMPORTI = IMPORTI_PER_ANNO;

/** Le intestazioni della prima e dell'ultima colonna delle due tabelle di Importi per anno. */
export const TITOLO_ANNO_DI_RACCOLTA = 'Anno di raccolta';
export const TITOLO_SENZA_AMMESSO = 'Domande senza importo ammesso';

function lineaImporti(def: (typeof IMPORTI)[number], righe: readonly RigaImportiAnno[], categorie: readonly string[], omessi: string[]): LineSeriesOption | null {
  const importi: Array<ImportoLike | null | undefined> = righe.map((r) => r[def.campo]);
  const valori = importi.map(valoreDi);
  const soggetto = def.nome.toLowerCase();
  if (valori.every((v) => v == null)) {
    // una serie tutta assente (es. fonte non attiva) si dichiara una volta, con il motivo del primo anno
    omessi.push(`${def.nome}: ${assenzaImporto(importi[0], def.aggregato)} per tutti gli anni`);
    return null;
  }
  valori.forEach((v, k) => {
    if (v == null) omessi.push(`${categorie[k]}: ${soggetto} ${assenzaImporto(importi[k], def.aggregato)}`);
  });
  return { type: 'line', name: def.nome, connectNulls: false, data: valori };
}

/**
 * Colonne della tabella equivalente di Importi per anno (dopo quella dell'anno): titolo e testo della cella. Una sola
 * definizione per la tabella generata dal grafico e per quella con i link all'elenco operativo (review v4 V-06): con o senza
 * il grant la vista Tabella ha le stesse intestazioni e gli stessi testi. Dall'11/11/2026 (note di Leonardo del 10/11) le
 * intestazioni sono quelle della tabella di dettaglio della pagina.
 */
export const COLONNE_IMPORTI_PER_ANNO: readonly { titolo: string; cella: (r: RigaImportiAnno) => string }[] = [
  ...IMPORTI_PER_ANNO.map((d) => ({ titolo: d.titolo, cella: (r: RigaImportiAnno) => cellaImporto(r[d.campo], d.aggregato) })),
  { titolo: TITOLO_SENZA_AMMESSO, cella: (r) => numeroOpzionale(r.domandeSenzaAmmesso) },
];

/** Linee degli importi per anno di raccolta; i punti assenti sono vuoti (mai zero) e dichiarati, come le domande senza ammesso. */
export function graficoImportiPerAnno(righe: RigaImportiAnno[]): DatiGrafico {
  const ordinate = perAnno(righe);
  const categorie = ordinate.map((r) => annoDiRaccolta(r.annoRaccolta));
  const tabella = {
    caption: 'Importi per anno di raccolta: stanziato, ammesso e decretato',
    colonne: [TITOLO_ANNO_DI_RACCOLTA, ...COLONNE_IMPORTI_PER_ANNO.map((c) => c.titolo)],
    righe: ordinate.map((r, k) => [categorie[k], ...COLONNE_IMPORTI_PER_ANNO.map((c) => c.cella(r))]),
  };
  if (ordinate.length === 0) return nonDisegnabile('nessun importo per anno di raccolta', tabella, []);
  const omessi: string[] = [];
  const serie = IMPORTI.map((def) => lineaImporti(def, ordinate, categorie, omessi)).filter((s): s is LineSeriesOption => s != null);
  if (serie.length === 0) return nonDisegnabile('nessun importo valorizzato per anno di raccolta', tabella, omessi);
  const senzaAmmesso = sommaSeCompleta(ordinate.map((r) => r.domandeSenzaAmmesso));
  if (senzaAmmesso) omessi.push(testoSenzaAmmesso(senzaAmmesso));
  const descrizione = `Linee ${serie.map((s) => `dell'${String(s.name).toLowerCase()}`).join(' e ')} per anno di raccolta (${categorie.join(', ')}), importi in euro.${notaOmessi(omessi)}`;
  const opzioni: EChartsOption = {
    aria: aria(descrizione),
    legend: {},
    tooltip: { trigger: 'axis', valueFormatter: valoreBreve },
    dataZoom: [{ type: 'inside' }],
    xAxis: { type: 'category', data: categorie, axisLabel: { interval: 0, hideOverlap: false } },
    yAxis: { type: 'value', axisLabel: { formatter: asseImporti } },
    series: serie,
  };
  return { opzioni, tabella, omessi };
}
