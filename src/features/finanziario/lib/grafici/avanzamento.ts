// avanzamento.ts — grafici dell'avanzamento finanziario (RF003-RF007): flusso della dotazione (sankey, con l'impegnato in un solo nodo: rilevato e
// stimato insieme dal 04/11/2026; dall'11/11/2026 il pagato sopra il da pagare), indicatore del
// pagato netto sulla dotazione (dall'11/11/2026 con la dotazione al centro e l'importo netto alla fine dell'arco),
// ciambelle di due parti di un totale (quote FEASR, sezioni RF004-RF007). Ogni valore
// viene dal contratto: nessun residuo ricalcolato nel browser. Col perimetro ADA la dotazione (regionale) non si
// confronta con impegni e pagamenti (dell'area): i grafici che li mettono in rapporto non si disegnano. Note di revisione
// del 17/11/2026: con l'impegnato o lo stanziato oltre la dotazione il grafico non disegnato dice la causa (accade,
// e si compensa fra interventi).
import type { EChartsOption, GaugeSeriesOption, SankeySeriesOption } from 'echarts';
import type { ImportoLike } from '../../../../entities/importo';
import {
  COLORI,
  NON_CALCOLABILE,
  aria,
  centesimi,
  etichettaDato,
  formatEuro,
  formatNumber,
  formatPercentuale,
  graficoDueParti,
  importoBreve,
  nonDisegnabile,
  notaOmessi,
  percentuale,
  tooltipDettaglio,
} from '../../../../shared/lib';
import type { DatiGrafico, MotiviNegativi, TabellaEquivalente } from '../../../../shared/lib';
import type { AvanzamentoPagamentiLike, DistribuzioneDotazioneLike, ResiduoSuImpegniLike, ResiduoSuPagamentiLike } from '../dto';
import { assenzaImporto, cellaImporto, valoreDi } from '../importi';
import { PERIMETRO_ADA } from '../perimetro';
import { ripartizioneImpegnato } from '../rapporti';
import { MOTIVO_ADA_RAPPORTO, SENZA_MOTIVO, TRATTEGGIO } from './spesa';

type Voce = [string, ImportoLike | null | undefined];

// ---------------------------------------------------------------- 1. flusso della dotazione

const MOTIVO_ADA_FLUSSO = "perimetro ADA: la dotazione è regionale, impegni e pagamenti sono dell'area: il flusso non è confrontabile";

interface Collegamento {
  source: string;
  target: string;
  value: number;
  dettaglio: string;
}

function collegamento(source: string, target: string, value: number): Collegamento {
  return { source, target, value, dettaglio: `${source} → ${target}: ${importoBreve(value)}` };
}

/** La dotazione del flusso: quella di TX-0006 se valorizzata, altrimenti quella di TX-0007 (stesso dato di programma). */
function dotazioneFlusso(i: ResiduoSuImpegniLike, r: ResiduoSuPagamentiLike): ImportoLike | null | undefined {
  return valoreDi(i.dotazioneSpesaPubblica) != null ? i.dotazioneSpesaPubblica : (r.dotazioneSpesaPubblica ?? i.dotazioneSpesaPubblica);
}

function tabellaFlusso(i: ResiduoSuImpegniLike, p: AvanzamentoPagamentiLike, r: ResiduoSuPagamentiLike): TabellaEquivalente {
  const voci: Voce[] = [
    ['Dotazione', dotazioneFlusso(i, r)],
    ['Impegnato', i.importoImpegnato],
    ["di cui stimato (previsione sui bandi pluriennali SIGC)", i.impegnatoStimato],
    ['Da impegnare (dotazione residua sugli impegni)', i.dotazioneResidua],
    ["Pagamenti totali sull'impegnato (lordi, elenchi di liquidazione)", p.pagamentiTotali],
    ['Impegnato ancora da pagare', p.impegnatoDaPagare],
    ['Pagamenti al netto delle rettifiche', r.pagamentiNettoRettifiche],
    ['Dotazione residua sui pagamenti', r.dotazioneResidua],
  ];
  return { caption: "Dalla dotazione all'impegnato e al pagato", colonne: ['Voce', 'Importo'], righe: voci.map(([n, x]) => [n, cellaImporto(x, true)]) };
}

type Ramo = [string, string, ImportoLike | null | undefined];

const IMPEGNATO = 'Impegnato';
const DA_IMPEGNARE = 'Da impegnare';
/** Il nodo in ingresso dell'impegnato oltre la dotazione (revisioni del 24/12/2026, punto 15 della riunione del 18/12). */
export const OLTRE_LA_DOTAZIONE = 'Oltre la dotazione';

/**
 * Con una parte dell'impegnato oltre la dotazione la dotazione va all'impegnato per la sua parte (tutta, col da impegnare
 * negativo) e il resto entra nell'impegnato dal nodo "Oltre la dotazione", al posto del "grafico non disponibile" (punto 15).
 * Dal 24/12/2026 il resto comprende il top-up dell'impegnato, che non consuma la dotazione (il residuo di TX-0006 si calcola
 * senza: review step11, J18): col residuo positivo resta anche il ramo del da impegnare. Con un altro ramo negativo no.
 */
function conOltreLaDotazione(rami: readonly Ramo[], impegni: ResiduoSuImpegniLike, dotazione: number | null): Ramo[] {
  const daImpegnare = rami.find(([s, t]) => s === 'Dotazione' && t === DA_IMPEGNARE);
  const impegnato = rami.find(([s, t]) => s === 'Dotazione' && t === IMPEGNATO);
  const altriNegativi = rami.some(([, t, x]) => t !== DA_IMPEGNARE && (valoreDi(x) ?? 0) < 0);
  // la ripartizione di lib/rapporti (J1): la stessa regola del box, della ciambella RF006 e della nota
  const parti = daImpegnare && impegnato && !altriNegativi ? ripartizioneImpegnato({ ...impegni, dotazioneSpesaPubblica: { valore: dotazione, motivo: null, fonte: null } }) : null;
  if (parti === null || parti.oltre <= 0 || daImpegnare === undefined) return [...rami];
  const importo = (valore: number): ImportoLike => ({ valore: centesimi(valore), motivo: null, fonte: null });
  const resto = rami.filter((r) => r !== daImpegnare && r !== impegnato);
  const conResiduo: Ramo[] = (valoreDi(daImpegnare[2]) ?? 0) > 0 ? [daImpegnare] : [];
  return [['Dotazione', IMPEGNATO, importo(parti.sullaDotazione)], [OLTRE_LA_DOTAZIONE, IMPEGNATO, importo(parti.oltre)], ...conResiduo, ...resto];
}

/**
 * I rami del flusso: con gli impegni dalla dotazione all'impegnato e al pagato; senza, dalla dotazione al pagato (TX-0007).
 * L'impegnato e' un solo nodo, rilevato piu' stimato (revisione del 04/11/2026: com'era prima delle revisioni del 31/10); la
 * parte stimata sta nel tooltip del nodo, nella tabella equivalente e nella nota di lettura.
 */
function ramiFlusso(i: ResiduoSuImpegniLike, p: AvanzamentoPagamentiLike, r: ResiduoSuPagamentiLike): { rami: Ramo[]; omessi: string[] } {
  if (valoreDi(i.importoImpegnato) != null) {
    const rami: Ramo[] = [
      ['Dotazione', IMPEGNATO, i.importoImpegnato],
      ['Dotazione', DA_IMPEGNARE, i.dotazioneResidua],
      // il pagato dei pagamenti sull'impegnato e' lordo (elenchi di liquidazione): lo dice (J-06, scelta dell'utente dell'11/11/2026)
      [IMPEGNATO, 'Pagato (lordo)', p.pagamentiTotali],
      [IMPEGNATO, 'Da pagare', p.impegnatoDaPagare],
    ];
    return { rami, omessi: [] };
  }
  const omessi = [`Impegnato ${assenzaImporto(i.importoImpegnato, true)}: il ramo dell'impegnato non si disegna`];
  return { rami: [['Dotazione', 'Pagamenti netti', r.pagamentiNettoRettifiche], ['Dotazione', 'Dotazione residua', r.dotazioneResidua]], omessi };
}

/**
 * Sottotitolo del flusso: dice il ramo disegnato (con l'impegnato, oppure dalla dotazione ai pagamenti netti). Con
 * l'impegnato il testo e' quello delle note di Leonardo del 10/11/2026.
 */
export function sottotitoloFlusso(impegni: ResiduoSuImpegniLike): string {
  if (valoreDi(impegni.importoImpegnato) != null) return 'Ripartizione fra importo impegnato pagato e da pagare e importo da impegnare';
  return `Dalla dotazione ai pagamenti netti e al residuo; impegnato: ${assenzaImporto(impegni.importoImpegnato, true)}`;
}

/** Impegnato oltre la dotazione: il da impegnare (dotazione residua sugli impegni) e' negativo (note di revisione del 17/11/2026). */
export const MOTIVO_IMPEGNATO_OLTRE_DOTAZIONE = "sono presenti valori negativi in quanto l'importo impegnato risulta superiore alla dotazione spesa pubblica";
/** Stanziato oltre la dotazione: il da stanziare e' negativo (note di revisione del 17/11/2026, es. SRG06). */
export const MOTIVO_STANZIATO_OLTRE_DOTAZIONE = "sono presenti valori negativi in quanto l'importo stanziato risulta superiore alla dotazione spesa pubblica";

function motivoFlusso(rami: readonly Ramo[]): string | null {
  // i rami che escono dalla dotazione verso l'impegnato (o i pagamenti netti) e il residuo
  const assenti = rami.filter(([s]) => s === 'Dotazione').slice(0, 2).filter(([, , x]) => valoreDi(x) == null);
  if (assenti.length > 0) return `il flusso richiede ${assenti.map(([, t, x]) => `${t.toLowerCase()}: ${assenzaImporto(x, true)}`).join('; ')}`;
  const negativi = rami.filter(([, , x]) => (valoreDi(x) ?? 0) < 0);
  if (negativi.length === 0) return null;
  // il da impegnare negativo vuol dire l'impegnato oltre la dotazione; se c'e' anche un altro negativo (es. pagato oltre
  // l'impegnato) il motivo specifico non basta: testo generico (review step9 del 18/11/2026, J-11)
  return negativi.every(([, t]) => t === DA_IMPEGNARE) ? MOTIVO_IMPEGNATO_OLTRE_DOTAZIONE : 'valori negativi: il flusso non si può disegnare';
}

/**
 * Flusso della dotazione. Con gli impegni: dotazione -> impegnato / da impegnare (residuo di TX-0006), impegnato ->
 * pagato / da pagare (TX-0005). Senza impegni (fonte non attiva): dotazione -> pagamenti netti / dotazione residua
 * (TX-0007), con il ramo dell'impegnato dichiarato.
 */
export function graficoSankey(impegni: ResiduoSuImpegniLike, pagamenti: AvanzamentoPagamentiLike, residuo: ResiduoSuPagamentiLike = {}, perimetro?: string | null): DatiGrafico {
  const tabella = tabellaFlusso(impegni, pagamenti, residuo);
  if (perimetro === PERIMETRO_ADA) return nonDisegnabile(MOTIVO_ADA_FLUSSO, tabella, []);
  const letti = ramiFlusso(impegni, pagamenti, residuo);
  const omessi = letti.omessi;
  const rami = conOltreLaDotazione(letti.rami, impegni, valoreDi(dotazioneFlusso(impegni, residuo)));
  const motivo = motivoFlusso(rami);
  if (motivo) return nonDisegnabile(motivo, tabella, omessi);
  const collegamenti = rami.flatMap(([s, t, x]) => {
    const v = valoreDi(x);
    if (v == null) omessi.push(`${t} ${assenzaImporto(x, true)}`);
    return v == null ? [] : [collegamento(s, t, v)];
  });
  // la dotazione del contratto; in sua assenza la somma dei rami che ne escono (il flusso e' comunque disegnabile)
  const dotazione = valoreDi(dotazioneFlusso(impegni, residuo)) ?? centesimi(collegamenti.filter((c) => c.source === 'Dotazione').reduce((a, c) => a + c.value, 0));
  const nomi = [...new Set(collegamenti.flatMap((c) => [c.source, c.target]))];
  const entrata = (n: string) => centesimi(collegamenti.filter((c) => c.target === n).reduce((a, c) => a + c.value, 0));
  const uscita = (n: string) => centesimi(collegamenti.filter((c) => c.source === n).reduce((a, c) => a + c.value, 0));
  // un nodo da cui il flusso parte soltanto ("Oltre la dotazione") vale quanto esce: la somma delle entrate darebbe 0
  // (verifica indipendente del Word delle evidenze, 31/12/2026: l'etichetta diceva 0,00 EUR con un'eccedenza di 20,3 M EUR)
  const valoreNodo = (n: string) => (n === 'Dotazione' ? dotazione : collegamenti.some((c) => c.target === n) ? entrata(n) : uscita(n));
  // la parte stimata dell'impegnato nel tooltip del suo nodo (un solo nodo dal 04/11/2026)
  const stimato = valoreDi(impegni.impegnatoStimato);
  const diCuiStimato = (n: string) => (n === IMPEGNATO && stimato != null && stimato > 0 ? `, di cui stimato ${importoBreve(stimato)}` : '');
  // etichetta su due righe (nome, importo): entra a destra dell'ultima colonna anche con "Pagato (lordo)" (verifica a vista
  // dell'11/11/2026: su una riga era tagliata)
  const nodi = nomi.map((n) => ({ name: n, etichetta: `${n}\n${importoBreve(valoreNodo(n))}`, dettaglio: `${n}: ${importoBreve(valoreNodo(n))}${diCuiStimato(n)}`, ...(n === IMPEGNATO ? { itemStyle: { color: COLORI.primario } } : n === OLTRE_LA_DOTAZIONE ? { itemStyle: { color: COLORI.attenzione } } : {}) }));
  const descrizione = `Flusso della dotazione (${importoBreve(dotazione)}): ${collegamenti.map((c) => `${c.target.toLowerCase()} ${importoBreve(c.value)}`).join(', ')}.${notaOmessi(omessi)}`;
  // layoutIterations 0: i nodi di ogni colonna restano nell'ordine dei rami, il pagato sopra il da pagare (note di Leonardo
  // del 10/11/2026: ECharts li riordinava mettendo il da pagare, piu' grande, in alto)
  const serie: SankeySeriesOption = { type: 'sankey', name: 'Flusso della dotazione', data: nodi, links: collegamenti, nodeAlign: 'left', layoutIterations: 0, emphasis: { focus: 'adjacency' }, lineStyle: { color: 'gradient', curveness: 0.5 }, label: { formatter: etichettaDato } };
  return { opzioni: { aria: aria(descrizione), tooltip: { trigger: 'item', formatter: tooltipDettaglio }, series: [serie] }, tabella, omessi };
}

// ---------------------------------------------------------------- 2. indicatore dei pagamenti netti sulla dotazione

/** Titolo e sottotitolo del gauge in Avanzamento e nel dettaglio di un intervento (note di Leonardo del 10/11/2026, J-15). */
export const TITOLO_GAUGE_PAGAMENTI = 'Avanzamento dei pagamenti rispetto alla dotazione';
export const SOTTOTITOLO_GAUGE_PAGAMENTI = 'Percentuale di pagamenti al netto di rettifiche sulla dotazione spesa pubblica';

/** Caption della tabella equivalente e voce della percentuale (frasi, non frammenti: review step9 dell'11/11/2026, J-07). */
const CAPTION_PAGATO_NETTO = 'Pagamenti netti sulla dotazione spesa pubblica';
const VOCE_PERCENTUALE = 'Percentuale della dotazione pagata (netto)';

function motivoGauge(p: number, t: number): string | null {
  if (t <= 0) return 'totale pari a zero o negativo: la percentuale non si può calcolare';
  return p < 0 ? 'valore negativo: la percentuale non si può calcolare' : null;
}

/** Gli estremi dell'arco del gauge, in gradi (0 = ore 3, in senso antiorario). */
const INIZIO_ARCO = 200;
const FINE_ARCO = -20;

/**
 * Dove sta l'etichetta della fine dell'arco (offsetCenter, in % del raggio dal centro): fuori dall'arco, alla fine della
 * parte pagata. L'etichetta e' su due righe e centrata nel suo punto: si allontana di piu' in orizzontale (fianchi
 * dell'arco) che in verticale (sommita'), cosi' non copre l'arco; col raggio al 48 % entra anche a 390 px (J-05).
 */
export function puntoFineArco(valore: number): [string, string] {
  const gradi = INIZIO_ARCO - ((INIZIO_ARCO - FINE_ARCO) * Math.min(Math.max(valore, 0), 100)) / 100;
  const radianti = (gradi * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radianti), Math.sin(radianti)];
  const distanza = 112 + 50 * Math.abs(cos) + 26 * Math.abs(sin);
  return [`${Math.round(cos * distanza)}%`, `${Math.round(-sin * distanza)}%`];
}

/**
 * L'importo dell'etichetta della fine dell'arco, al piu' otto caratteri perche' entri anche a 390 px (J-05): in milioni come
 * nel mock di Leonardo ("134,6 M€"; da 10.000 € con due decimali, "0,19 M€"), sotto in migliaia intere ("9 mila €") o in
 * euro; il valore pieno sta nella tabella equivalente.
 */
export function importoEtichettaGauge(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000) return importoBreve(v);
  if (a >= 10_000) return `${(v / 1_000_000).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M€`;
  if (a >= 1_000) return `${formatNumber(Math.round(v / 1_000))} mila €`;
  return formatEuro(v);
}

/**
 * Il gauge dei pagamenti netti (note di Leonardo del 10/11/2026): al centro la dotazione, alla fine dell'arco blu la
 * percentuale e l'importo dei pagamenti netti. Arco piu' piccolo e piu' in basso per fare posto all'etichetta esterna.
 */
function serieGauge(valore: number, etichetta: string, dotazione: string): GaugeSeriesOption {
  return {
    type: 'gauge',
    name: CAPTION_PAGATO_NETTO,
    min: 0,
    max: 100,
    startAngle: INIZIO_ARCO,
    endAngle: FINE_ARCO,
    radius: '48%',
    center: ['50%', '58%'],
    progress: { show: true, width: 16 },
    itemStyle: { color: COLORI.primario },
    axisLine: { lineStyle: { width: 16, color: [[1, COLORI.neutro]] } },
    pointer: { show: false },
    anchor: { show: false },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: { show: false },
    title: { show: true, offsetCenter: puntoFineArco(valore), color: COLORI.primario, fontSize: 12, fontWeight: 600, lineHeight: 16 },
    detail: {
      offsetCenter: [0, '0%'],
      // "dotazione" e non "dotazione spesa pubblica": a 390 px il testo lungo toccava l'arco (verifica a vista dell'11/11/2026)
      formatter: () => `{v|${dotazione}}\n{n|dotazione}`,
      rich: { v: { fontSize: 22, fontWeight: 700, color: COLORI.testo, lineHeight: 28 }, n: { fontSize: 12, color: COLORI.attenuato, lineHeight: 16 } },
    },
    data: [{ value: valore, name: etichetta }],
  };
}

/** La tabella equivalente del gauge: dotazione, pagamenti netti (con le assenze dichiarate) e la percentuale. */
function tabellaPagatoNetto(pagato: ImportoLike | null | undefined, dotazione: ImportoLike | null | undefined, aggregato: boolean, valore: string): TabellaEquivalente {
  return {
    caption: CAPTION_PAGATO_NETTO,
    colonne: ['Misura', 'Valore'],
    righe: [['Dotazione spesa pubblica', cellaImporto(dotazione, aggregato)], ['Pagamenti al netto delle rettifiche', cellaImporto(pagato, aggregato)], [VOCE_PERCENTUALE, valore]],
  };
}

/**
 * Indicatore dei pagamenti al netto delle rettifiche sulla dotazione (TX-0007, TX-0011): lo stesso netto del residuo
 * sui pagamenti accanto, mai il pagato lordo degli elenchi di liquidazione. Al centro la dotazione, alla fine dell'arco la
 * percentuale con l'importo netto (note di Leonardo del 10/11/2026). Un importo assente rende la percentuale non
 * calcolabile e dice il suo motivo, come le barre dell'intervento; un netto negativo o una dotazione nulla anche.
 * `aggregato`: totale su piu' interventi (TX-0007), false per la riga di un intervento (TX-0011). Col perimetro ADA
 * (pagamenti dell'area su una dotazione regionale) non si disegna e la tabella dice solo che il rapporto non e' confrontabile.
 */
export function graficoPagatoNetto(pagato: ImportoLike | null | undefined, dotazione: ImportoLike | null | undefined, perimetro?: string | null, aggregato = true): DatiGrafico {
  if (perimetro === PERIMETRO_ADA) return nonDisegnabile(MOTIVO_ADA_RAPPORTO, { caption: CAPTION_PAGATO_NETTO, colonne: ['Misura', 'Valore'], righe: [[VOCE_PERCENTUALE, 'non confrontabile (perimetro ADA)']] }, []);
  const [p, t] = [valoreDi(pagato), valoreDi(dotazione)];
  const tabellaCon = (valore: string) => tabellaPagatoNetto(pagato, dotazione, aggregato, valore);
  if (p == null || t == null) {
    const mancanti = [p == null ? `pagamenti netti: ${assenzaImporto(pagato, aggregato)}` : null, t == null ? `dotazione: ${assenzaImporto(dotazione, aggregato)}` : null];
    return nonDisegnabile(`la percentuale richiede pagamenti netti e dotazione; ${mancanti.filter(Boolean).join('; ')}`, tabellaCon(NON_CALCOLABILE), []);
  }
  const motivo = motivoGauge(p, t);
  if (motivo) return nonDisegnabile(motivo, tabellaCon(NON_CALCOLABILE), []);
  const valore = percentuale(p, t);
  const descrizione = `Indicatore da 0 a 100 %: pagamenti al netto delle rettifiche ${formatPercentuale(valore)} della dotazione spesa pubblica, ${importoBreve(p)} su ${importoBreve(t)}.`;
  const opzioni: EChartsOption = { aria: aria(descrizione), series: [serieGauge(valore, `${formatPercentuale(valore)}\n(${importoEtichettaGauge(p)})`, importoBreve(t))] };
  return { opzioni, tabella: tabellaCon(formatPercentuale(valore)), omessi: [] };
}

// ---------------------------------------------------------------- 3. due parti di un totale

/**
 * Ciambella di due parti di un Importo aggregato; `voci` sono le righe della tabella (di norma il totale e le parti);
 * `negativi` il motivo di una parte negativa, per nome (es. il da stanziare quando lo stanziato supera la dotazione).
 */
export function graficoPartiImporto(titolo: string, parti: [Voce, Voce], voci: Voce[], aggregato = true, negativi: MotiviNegativi = {}): DatiGrafico {
  const tabella = { caption: titolo, colonne: ['Voce', 'Importo'], righe: voci.map(([n, x]) => [n, cellaImporto(x, aggregato)]) };
  const [a, b] = parti.map(([nome, x]) => ({ nome, valore: valoreDi(x), assenza: assenzaImporto(x, aggregato) }));
  return graficoDueParti(titolo, [a, b], tabella, negativi);
}

function quotaSullaDotazione(v: number | null, dotazione: number | null): string {
  return v != null && dotazione != null && dotazione > 0 ? formatPercentuale(percentuale(v, dotazione)) : NON_CALCOLABILE;
}

/** Etichetta del top-up nella ciambella e nella tabella (Allegato V del PSP, colonna BILANCIO). */
export const TOP_UP = 'Top-up (Allegato V del PSP)';

/**
 * Ciambella a tre parti (quota FEASR, quota non FEASR, top-up tratteggiato) col totale delle risorse al centro (revisioni del
 * 24/12/2026, D-18, wireframe dotazione): solo con le tre parti valorizzate e non negative. Al centro il totale delle risorse
 * del contratto (totaleRisorse; in sua assenza la somma delle parti); "dotazione X + top-up Y" (review step9, J9) sotto la
 * ciambella, sopra la legenda (31/12/2026: nel foro non ci stava).
 */
function ciambellaConTopUp(parti: [number, number, number], tabella: TabellaEquivalente, d: DistribuzioneDotazioneLike): DatiGrafico {
  const [feasr, nonFeasr, topUp] = parti;
  const totale = valoreDi(d.totaleRisorse) ?? centesimi(feasr + nonFeasr + topUp);
  const dotazione = valoreDi(d.dotazioneSpesaPubblica) ?? centesimi(feasr + nonFeasr);
  const quota = (v: number) => formatPercentuale(percentuale(v, totale));
  const dati = (
    [
      // quote a tinta unita (SENZA_MOTIVO toglie il motivo automatico di aria.decal): il tratteggio distingue solo il top-up (A5)
      ['Quota FEASR', feasr, COLORI.primario, SENZA_MOTIVO],
      ['Quota non FEASR', nonFeasr, COLORI.positivo, SENZA_MOTIVO],
      [TOP_UP, topUp, COLORI.attenzione, TRATTEGGIO],
    ] as const
  ).map(([nome, v, colore, decal]) => ({ value: v, name: nome, itemStyle: { color: colore, ...(decal ? { decal } : {}) }, etichetta: `${importoBreve(v)} (${quota(v)})`, dettaglio: `${nome}: ${importoBreve(v)} (${quota(v)})` }));
  // al centro solo il totale (due righe, come la ciambella a due parti); la scomposizione sotto la ciambella, sopra la
  // legenda: nel foro non ci sta e l'anello la copriva (revisione del Word delle evidenze, 31/12/2026)
  const centro = ['Totale risorse', importoBreve(totale)];
  const scomposizione = `dotazione ${importoBreve(dotazione)} + top-up ${importoBreve(topUp)}`;
  return {
    opzioni: {
      aria: { ...aria(`Risorse tra quota FEASR, quota non FEASR e top-up: totale ${importoBreve(totale)} (dotazione ${importoBreve(dotazione)} e top-up ${importoBreve(topUp)}); ${dati.map((x) => `${x.name} ${x.etichetta}`).join(', ')}.`), decal: { show: true } },
      tooltip: { trigger: 'item', formatter: tooltipDettaglio },
      legend: { bottom: 0 },
      graphic: [
        // il centro della ciambella e' al 45% dell'altezza, come in forme.ts
        // due testi di una riga centrati sullo stesso asse (x = 0, align center): un testo su due righe posizionato con
        // left 'center' terrebbe le righe allineate a sinistra
        {
          type: 'group', left: 'center', top: '39%', silent: true,
          children: centro.map((riga, i) => ({ type: 'text' as const, x: 0, y: i * 19, style: { text: riga, align: 'center' as const, fill: COLORI.testo, fontSize: 14, fontWeight: 600 } })),
        },
        // a meta' fra il fondo della ciambella e la legenda
        { type: 'text', left: 'center', bottom: 30, silent: true, style: { text: scomposizione, align: 'center', fill: COLORI.testo, fontSize: 12 } },
      ],
      series: [{ type: 'pie', name: 'Risorse', radius: ['52%', '78%'], center: ['50%', '45%'], itemStyle: { borderColor: COLORI.superficie, borderWidth: 3 }, label: { formatter: etichettaDato }, data: dati }],
    },
    tabella,
    omessi: [],
  };
}

/**
 * Ciambella della dotazione fra quota FEASR e non FEASR; la tabella porta la dotazione del contratto e l'eventuale scarto.
 * Dal 24/12/2026 (D-18) con un top-up maggiore di zero la ciambella ha tre parti e al centro il totale delle risorse; la
 * tabella porta sempre il top-up (col motivo se la fonte non e' attiva) e il totale delle risorse.
 */
/** Le righe della tabella delle quote: dotazione, quote, l'eventuale scarto e, col contratto D-18, top-up e totale risorse. */
function righeQuote(d: DistribuzioneDotazioneLike, dotazione: number | null, feasr: number | null, nonFeasr: number | null): string[][] {
  const righe = [
    ['Dotazione spesa pubblica', cellaImporto(d.dotazioneSpesaPubblica, true), dotazione != null && dotazione > 0 ? formatPercentuale(100) : NON_CALCOLABILE],
    ['Quota FEASR', cellaImporto(d.quotaFeasr, true), quotaSullaDotazione(feasr, dotazione)],
    ['Quota non FEASR', cellaImporto(d.quotaNonFeasr, true), quotaSullaDotazione(nonFeasr, dotazione)],
  ];
  const scarto = dotazione != null && feasr != null && nonFeasr != null ? centesimi(dotazione - feasr - nonFeasr) : null;
  if (scarto) {
    righe.push(['Scarto fra la dotazione e la somma delle quote', formatEuro(scarto), quotaSullaDotazione(scarto, dotazione)]);
    // con uno scarto le percentuali della ciambella (sulla somma delle quote) non coincidono con quelle della tabella
    righe.push(['Nota', 'il grafico ripartisce la somma delle due quote, la tabella le confronta con la dotazione']);
  }
  if (d.importoTopUp !== undefined) {
    righe.push([TOP_UP, cellaImporto(d.importoTopUp, true), 'oltre la dotazione']);
    righe.push(['Totale risorse (dotazione + top-up)', cellaImporto(d.totaleRisorse, true), '']);
  }
  return righe;
}

/** Le tre parti della ciambella col top-up, se tutte valorizzate e non negative e il top-up e' maggiore di zero. */
function partiConTopUp(feasr: number | null, nonFeasr: number | null, topUp: number | null): [number, number, number] | null {
  if (topUp == null || topUp <= 0 || feasr == null || nonFeasr == null) return null;
  return feasr >= 0 && nonFeasr >= 0 ? [feasr, nonFeasr, topUp] : null;
}

export function graficoQuotaFeasr(d: DistribuzioneDotazioneLike): DatiGrafico {
  const [dotazione, feasr, nonFeasr] = [valoreDi(d.dotazioneSpesaPubblica), valoreDi(d.quotaFeasr), valoreDi(d.quotaNonFeasr)];
  const tabella = { caption: 'Dotazione: quota FEASR e quota non FEASR', colonne: ['Voce', 'Importo', 'Sulla dotazione'], righe: righeQuote(d, dotazione, feasr, nonFeasr) };
  const tre = partiConTopUp(feasr, nonFeasr, valoreDi(d.importoTopUp));
  if (tre) return ciambellaConTopUp(tre, { ...tabella, caption: 'Risorse: quota FEASR, quota non FEASR e top-up' }, d);
  const parti = [
    { nome: 'Quota FEASR', valore: feasr, assenza: assenzaImporto(d.quotaFeasr, true) },
    { nome: 'Quota non FEASR', valore: nonFeasr, assenza: assenzaImporto(d.quotaNonFeasr, true) },
  ] as const;
  return graficoDueParti('Dotazione tra quota FEASR e quota non FEASR', [parti[0], parti[1]], tabella);
}
