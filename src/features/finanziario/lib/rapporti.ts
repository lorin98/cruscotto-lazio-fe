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

export const MOTIVO_RAPPORTO_CON_ANNO = 'Non calcolabile con il filtro anno';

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
  return { importo: v - d, percentuale: Math.round(((v - d) / d) * 1000) / 10 };
}

/**
 * La nota dell'eccedenza (wireframe): "L'impegnato supera la dotazione di n,n M euro (+nn,n%): l'eccedenza e' coperta da top-up
 * e risorse regionali; top-up degli interventi selezionati n,n M euro" (senza il grant di TX-0003 non nomina il top-up).
 */
export function notaOltreLaDotazione(soggetto: string, oltre: { importo: number; percentuale: number }, topUp?: ImportoLike | null): string {
  const t = valoreDi(topUp);
  const base = `${soggetto} supera la dotazione di ${importoBreve(oltre.importo)} (+${percentualeUnDecimale(oltre.percentuale)}): l'eccedenza è coperta da top-up e risorse regionali`;
  return t == null ? base : `${base}; top-up degli interventi selezionati ${importoBreve(t)}`;
}

/** L'impegnato ripartito fra la dotazione e quello che sta oltre (top-up ed eccedenza), da TX-0006. */
export interface ImpegnatoSullaDotazione {
  /** La parte dell'impegnato sulla dotazione: la dotazione meno il residuo (tutta la dotazione col residuo negativo). */
  sullaDotazione: number;
  /** Il resto dell'impegnato, oltre la dotazione: il top-up e l'eventuale eccedenza. */
  oltre: number;
  /** Il top-up dell'impegnato, quando il residuo e' positivo (allora e' tutto l'oltre); null altrimenti. */
  topUp: number | null;
}

/**
 * Dal 24/12/2026 il residuo sugli impegni di TX-0006 e' la dotazione meno l'impegnato senza la parte top-up, come nel riepilogo
 * (review step11, J18): l'impegnato sulla dotazione e' quindi la dotazione meno il residuo e il resto dell'impegnato sta oltre
 * la dotazione. Senza top-up il resto e' l'eccedenza dell'impegnato sulla dotazione, come prima. Null se non c'e' niente
 * oltre la dotazione o manca un valore (col filtro anno il residuo non si calcola).
 */
export function impegnatoSullaDotazione(i: ResiduoSuImpegniLike): ImpegnatoSullaDotazione | null {
  const [impegnato, dotazione, residuo] = [valoreDi(i.importoImpegnato), valoreDi(i.dotazioneSpesaPubblica), valoreDi(i.dotazioneResidua)];
  if (impegnato == null || dotazione == null || residuo == null || dotazione <= 0) return null;
  const sullaDotazione = centesimi(dotazione - Math.max(residuo, 0));
  const oltre = centesimi(impegnato - sullaDotazione);
  if (sullaDotazione < 0 || oltre <= 0) return null;
  return { sullaDotazione, oltre, topUp: residuo > 0 ? oltre : null };
}

/** La nota del top-up compreso nell'impegnato: non consuma la dotazione, il residuo si calcola senza (J18). */
export function notaTopUpNellImpegnato(topUp: number): string {
  return `L'impegnato comprende ${importoBreve(topUp)} di top-up (Allegato V del PSP), fuori dalla dotazione: la dotazione residua si calcola senza`;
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
      { type: 'bar', name: 'Dotazione (100%)', stack: 'v', data: [dotazione], itemStyle: { color: COLORI.primario }, label: { show: true, formatter: () => `${importoBreve(dotazione)} (100%)` } },
      { type: 'bar', name: 'Oltre la dotazione', stack: 'v', data: [oltre], itemStyle: { color: COLORI.attenzione }, label: { show: true, formatter: () => `${importoBreve(oltre)} (+${percentualeUnDecimale(percentuale)})` } },
    ],
  };
  return { opzioni, tabella, omessi: [] };
}
