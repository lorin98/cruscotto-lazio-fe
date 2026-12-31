// rapporti.ts — funzioni PURE della feature finanziario (zero React): i quattro rapporti dell'avanzamento e il grafico
// "oltre la dotazione" (revisioni del 24/12/2026, riunione del 18/12/2026 punti 14 e 15; wireframe dotazione-avanzamento).
// Ogni rapporto e' la percentuale della sua ciambella, dagli stessi importi gia' letti (TX-0004..TX-0007), con una cifra
// decimale; col filtro anno solo "Pagato sull'impegnato" (gli altri hanno la dotazione del periodo o un residuo, D-15).
// Con l'impegnato o lo stanziato oltre la dotazione la ciambella diventa una barra impilata: la dotazione (100%) e
// l'eccedenza, in colore di avviso, con importo e percentuale.
import type { EChartsOption } from 'echarts';
import type { ImportoLike } from '../../../entities/importo';
import { COLORI, aria, centesimi, formatEuro, importoBreve } from '../../../shared/lib';
import type { DatiGrafico } from '../../../shared/lib';
import type { ResiduoSuImpegniLike } from './dto';
import { valoreDi } from './importi';

/** Un rapporto: la percentuale (una cifra decimale) oppure il motivo per cui non c'e'. */
export interface Rapporto {
  valore: number | null;
  motivo?: string;
}

// il testo completo del wireframe avanzamento (review step9 del 24/12/2026, J26)
export const MOTIVO_RAPPORTO_CON_ANNO = 'Non calcolabile con il filtro anno: la dotazione e lo stanziato sono del periodo, impegnato e pagamenti degli anni scelti';

/** Una percentuale con una cifra decimale sempre (wireframe: "una cifra decimale"): "25,0 %", "62,5 %". */
export function percentualeUnDecimale(v: number): string {
  return `${v.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

/** Numeratore su denominatore in percentuale, arrotondato a una cifra decimale; il motivo se manca un importo o il denominatore e' zero. */
export function rapporto(numeratore: ImportoLike | null | undefined, denominatore: ImportoLike | null | undefined, filtroAnno = false): Rapporto {
  if (filtroAnno) return { valore: null, motivo: MOTIVO_RAPPORTO_CON_ANNO };
  const n = valoreDi(numeratore);
  const d = valoreDi(denominatore);
  if (n == null || d == null) return { valore: null, motivo: 'Non calcolabile: manca un importo' };
  if (d <= 0) return { valore: null, motivo: 'Non calcolabile: denominatore pari a zero' };
  return { valore: Math.round((n / d) * 1000) / 10 };
}

/** Il testo di un rapporto: "62,5%" oppure il motivo. */
export function testoRapporto(r: Rapporto): string {
  return r.valore === null ? (r.motivo ?? 'non calcolabile') : percentualeUnDecimale(r.valore);
}

/** L'eccedenza sulla dotazione (importo e percentuale), se il valore supera la dotazione positiva; null altrimenti. */
export function oltreLaDotazione(valore: ImportoLike | null | undefined, dotazione: ImportoLike | null | undefined): { importo: number; percentuale: number } | null {
  const v = valoreDi(valore);
  const d = valoreDi(dotazione);
  if (v == null || d == null || d <= 0 || v <= d) return null;
  return eccedenzaSu(v - d, d);
}

/**
 * La nota dell'eccedenza (wireframe): "L'impegnato supera la dotazione di n,n M euro (+nn,n%): l'eccedenza e' coperta da top-up
 * e risorse regionali; top-up degli interventi selezionati n,n M euro" (senza il grant di TX-0003 non nomina il top-up).
 */
export function notaOltreLaDotazione(soggetto: string, oltre: { importo: number; percentuale: number }, topUp?: ImportoLike | null): string {
  const t = valoreDi(topUp);
  const base = `${soggetto} supera la dotazione di ${importoBreve(oltre.importo)} (+${percentualeUnDecimale(oltre.percentuale)}): l'eccedenza può essere coperta da top-up e risorse regionali`;
  // senza la fonte del top-up lo dice (wireframe avanzamento; review step9, J11); tace solo senza il grant di TX-0003
  if (t == null) return topUp?.motivo === 'FONTE_NON_ATTIVA' ? `${base}; top-up: fonte non attiva` : base;
  return `${base}; dotazione top-up degli interventi selezionati ${importoBreve(t)}`;
}

/** La dotazione di TX-0004 (stanziato + da stanziare: il da stanziare e' dotazione - stanziato), se entrambi valorizzati (J22). */
export function dotazioneDelloStanziato(d: { importoStanziato?: ImportoLike | null; importoDaStanziare?: ImportoLike | null }): ImportoLike | undefined {
  const [s, ds] = [valoreDi(d.importoStanziato), valoreDi(d.importoDaStanziare)];
  return s == null || ds == null ? undefined : { valore: centesimi(s + ds), motivo: null, fonte: null };
}

/** L'eccedenza sulla dotazione positiva: importo e percentuale con una cifra decimale. */
function eccedenzaSu(importo: number, dotazione: number): { importo: number; percentuale: number } {
  return { importo, percentuale: Math.round((importo / dotazione) * 1000) / 10 };
}

/**
 * L'impegnato di TX-0006 ripartito rispetto alla dotazione (review step9 del 24/12/2026, J1). Il residuo del BE e' la dotazione
 * meno l'impegnato senza la parte top-up (J18, come il riepilogo): da qui, e solo da qui, vengono il box "Impegnato sulla
 * dotazione", la ciambella o la barra RF006, la nota dell'eccedenza e i rami del flusso.
 */
export interface RipartizioneImpegnato {
  /** L'impegnato senza top-up: la dotazione meno il residuo (oltre la dotazione col residuo negativo). */
  senzaTopUp: number;
  /** La parte dell'impegnato sulla dotazione: la dotazione meno il residuo positivo (tutta la dotazione con residuo <= 0). */
  sullaDotazione: number;
  /** L'eccedenza dell'impegnato senza top-up sulla dotazione: meno il residuo negativo, altrimenti 0. Solo allora la barra. */
  eccedenza: number;
  /** Il top-up compreso nell'impegnato: l'impegnato meno quello senza top-up (0 senza top-up, anche con residuo 0). */
  topUp: number;
  /** Quello che entra nell'impegnato da oltre la dotazione: eccedenza e top-up (il nodo "Oltre la dotazione" del flusso). */
  oltre: number;
  /** L'impegnato senza top-up sulla dotazione, una cifra decimale: il box e la quota della ciambella (oltre 100 con l'eccedenza). */
  percentuale: number;
}

/**
 * La ripartizione dell'impegnato (J1). Null se manca un valore (col filtro anno il residuo non si calcola), se la dotazione non
 * e' positiva o se i dati non tornano (residuo che vorrebbe piu' impegnato di quello letto, cioe' un top-up negativo): allora
 * restano i valori del contratto, l'impegnato com'e'.
 */
export function ripartizioneImpegnato(i: ResiduoSuImpegniLike): RipartizioneImpegnato | null {
  const [impegnato, dotazione, residuo] = [valoreDi(i.importoImpegnato), valoreDi(i.dotazioneSpesaPubblica), valoreDi(i.dotazioneResidua)];
  if (impegnato == null || dotazione == null || residuo == null || dotazione <= 0) return null;
  const senzaTopUp = centesimi(dotazione - residuo);
  const topUp = centesimi(impegnato - senzaTopUp);
  if (topUp < 0) return null;
  const eccedenza = centesimi(Math.max(0, -residuo));
  return { senzaTopUp, sullaDotazione: centesimi(senzaTopUp - eccedenza), eccedenza, topUp, oltre: centesimi(eccedenza + topUp), percentuale: eccedenzaSu(senzaTopUp, dotazione).percentuale };
}

/** Il box "Impegnato sulla dotazione": la quota della ciambella RF006 (senza top-up, J1); senza ripartizione l'impegnato com'e'. */
export function rapportoImpegnato(i: ResiduoSuImpegniLike, filtroAnno = false): Rapporto {
  if (filtroAnno) return { valore: null, motivo: MOTIVO_RAPPORTO_CON_ANNO };
  const r = ripartizioneImpegnato(i);
  return r ? { valore: r.percentuale } : rapporto(i.importoImpegnato, i.dotazioneSpesaPubblica);
}

/** L'eccedenza dell'impegnato senza top-up (la barra RF006 e la nota), se c'e'. */
export function eccedenzaImpegnato(r: RipartizioneImpegnato | null, dotazione: ImportoLike | null | undefined): { importo: number; percentuale: number } | null {
  const d = valoreDi(dotazione);
  return r && d != null && r.eccedenza > 0 ? eccedenzaSu(r.eccedenza, d) : null;
}

/** Chi supera la dotazione nella nota: l'impegnato senza top-up, se ne comprende uno (J1). */
export function soggettoImpegnato(r: RipartizioneImpegnato | null): string {
  return r && r.topUp > 0 ? "L'impegnato senza top-up" : "L'impegnato";
}

/**
 * La nota dell'impegnato rispetto alla dotazione, la stessa per il flusso e per RF006 (J1): l'eccedenza dell'impegnato senza
 * top-up (col top-up degli interventi selezionati) e il top-up compreso nell'impegnato; niente se non c'e' ne' l'una ne' l'altro.
 */
export function notaImpegnatoSullaDotazione(i: ResiduoSuImpegniLike, topUpSelezione?: ImportoLike | null): string | undefined {
  const r = ripartizioneImpegnato(i);
  const eccedenza = eccedenzaImpegnato(r, i.dotazioneSpesaPubblica);
  const note = [eccedenza ? notaOltreLaDotazione(soggettoImpegnato(r), eccedenza, topUpSelezione) : null, r && r.topUp > 0 ? notaTopUpNellImpegnato(r.topUp) : null];
  const testo = note.filter(Boolean).join('. ');
  return testo === '' ? undefined : testo;
}

/** La nota del top-up compreso nell'impegnato: non consuma la dotazione, il residuo si calcola senza (J18). */
export function notaTopUpNellImpegnato(topUp: number): string {
  return `L'impegnato comprende ${importoBreve(topUp)} di top-up, fuori dalla dotazione: la dotazione residua si calcola senza il top-up`;
}

/**
 * Barra impilata della dotazione (100%) e dell'eccedenza oltre la dotazione (colore di avviso), al posto della ciambella che
 * avrebbe una parte negativa. La tabella equivalente porta dotazione, valore ed eccedenza.
 */
export function graficoOltreLaDotazione(titolo: string, nomeValore: string, valore: number, dotazione: number): DatiGrafico {
  const oltre = valore - dotazione;
  const percentuale = Math.round((oltre / dotazione) * 1000) / 10;
  const tabella = {
    caption: titolo,
    colonne: ['Voce', 'Importo', 'Sulla dotazione'],
    righe: [
      ['Dotazione spesa pubblica', formatEuro(dotazione), percentualeUnDecimale(100)],
      [nomeValore, formatEuro(valore), percentualeUnDecimale(Math.round((valore / dotazione) * 1000) / 10)],
      ['Oltre la dotazione', formatEuro(oltre), `+${percentualeUnDecimale(percentuale)}`],
    ],
  };
  const opzioni: EChartsOption = {
    aria: aria(`${titolo}: ${nomeValore.toLowerCase()} ${importoBreve(valore)}, oltre la dotazione di ${importoBreve(oltre)} (+${percentualeUnDecimale(percentuale)}).`),
    legend: { bottom: 0 },
    tooltip: { trigger: 'item' },
    xAxis: { type: 'value', axisLabel: { formatter: (v: number) => importoBreve(v) } },
    yAxis: { type: 'category', data: [nomeValore] },
    series: [
      {
        type: 'bar',
        name: 'Dotazione (100%)',
        stack: 'v',
        data: [dotazione],
        itemStyle: { color: COLORI.primario },
        label: { show: true, formatter: () => `${importoBreve(dotazione)} (100%)` },
        // la linea della dotazione segnata (wireframe avanzamento, J26)
        markLine: { silent: true, symbol: 'none', lineStyle: { color: COLORI.testo, type: 'solid', width: 2 }, label: { formatter: 'dotazione' }, data: [{ xAxis: dotazione }] },
      },
      { type: 'bar', name: 'Oltre la dotazione', stack: 'v', data: [oltre], itemStyle: { color: COLORI.attenzione }, label: { show: true, formatter: () => `${importoBreve(oltre)} (+${percentualeUnDecimale(percentuale)})` } },
    ],
  };
  return { opzioni, tabella, omessi: [] };
}
