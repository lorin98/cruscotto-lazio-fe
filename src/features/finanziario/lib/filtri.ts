// filtri.ts — funzioni PURE della feature finanziario (zero React): filtri di RF001 nell'indirizzo della pagina, le loro
// etichette e i chip, anni consultabili, parametri di pagina.
// I filtri vivono nella query string (uiplan: la pagina dei filtri li applica, ogni report li legge e li mostra). I cinque
// filtri del programma (intervento, OS, OG, OP, azione portante) sono gli stessi del fisico: formato, lettura, scrittura,
// etichette e chip stanno in entities/filtri e qui si riesportano, cosi' i moduli della feature non cambiano.
import {
  CHIAVI_FILTRO,
  filtriDaRicerca as filtriProgrammaDaRicerca,
  filtriNellaBarra as filtriProgrammaNellaBarra,
  ricercaDaFiltri as ricercaDaFiltriProgramma,
} from '../../../entities/filtri';
import type { Filtri as FiltriProgramma, FiltroNellaBarra } from '../../../entities/filtri';
import { anniProposti, isAnnoValido, leggiRipetuti, scriviRipetuti } from '../../../shared/lib';

export { CHIAVI_FILTRO, ETICHETTE_FILTRO, MAX_VALORI_FILTRO, senzaAzioneSeNonDisponibile, valoreFiltroValido } from '../../../entities/filtri';
export type { ChiaveFiltro } from '../../../entities/filtri';

// --- filtro per anno di raccolta (revisioni del 24/12/2026, R5 della mail del 14/12/2026, scelta D7; D-15 del backend): solo
// nel finanziario. Parametro `anno` ripetibile (anni in alternativa), nell'indirizzo accanto ai filtri del programma e
// conservato fra le pagine del finanziario; va a TX-0002..TX-0013 e ai loro file. Non filtra i dati di programma (dotazione,
// quote, top-up, stanziato del periodo); con un anno residui, rettifiche e netto sono "non calcolabile con il filtro anno".

/** Parametro dell'anno di raccolta. */
export const PARAMETRO_ANNO = 'anno';
/** Etichetta del gruppo del pannello e del chip della barra. */
export const ETICHETTA_ANNO = 'Anno di raccolta';
/** Testo dei dati di programma col filtro anno. */
export const NON_DIPENDE_DALL_ANNO = "non dipende dall'anno";

/** Un anno di raccolta ammesso dal backend: quattro cifre, con la regola dell'anno del kit (2000-2100; review step9, J21). */
export function annoRaccoltaValido(v: string): boolean {
  return /^[0-9]{4}$/.test(v) && isAnnoValido(Number(v));
}

/** I filtri del finanziario: quelli del programma (con SIGC) e gli anni di raccolta. */
export type Filtri = FiltriProgramma & { anno?: string[] };

/** Filtri dalla query string: programma, SIGC e anni di raccolta validi, in ordine crescente. */
export function filtriDaRicerca(ricerca: string | URLSearchParams): Filtri {
  const p = typeof ricerca === 'string' ? new URLSearchParams(ricerca) : ricerca;
  const filtri: Filtri = filtriProgrammaDaRicerca(p);
  const anni = leggiRipetuti(p, PARAMETRO_ANNO, annoRaccoltaValido).sort();
  if (anni.length > 0) filtri.anno = anni;
  return filtri;
}

/** Query string dei filtri (senza "?"): programma, SIGC, poi gli anni di raccolta. */
export function ricercaDaFiltri(filtri: Filtri): string {
  const anni = scriviRipetuti([PARAMETRO_ANNO], () => [...(filtri.anno ?? [])].sort());
  return [ricercaDaFiltriProgramma(filtri), anni].filter(Boolean).join('&');
}

/** La parte dell'indirizzo che resta passando da una pagina all'altra del finanziario: i filtri, anno compreso. */
export function ricercaDeiFiltriFinanziari(ricerca: string): string {
  return ricercaDaFiltri(filtriDaRicerca(ricerca));
}

/** Gli anni di raccolta scelti (vuoto senza filtro anno). */
export function anniScelti(filtri: Filtri): string[] {
  return filtri.anno ?? [];
}

/** Vero se il filtro anno e' attivo: i valori misti col periodo sono "non calcolabile con il filtro anno". */
export function conFiltroAnno(filtri: Filtri): boolean {
  return anniScelti(filtri).length > 0;
}

/**
 * Le voci della barra: quelle del programma e un solo chip per gli anni di raccolta scelti ("Anno di raccolta 2024, 2025"),
 * la cui x li toglie tutti (wireframe panoramica; review step9 del 24/12/2026, J13).
 */
export function filtriNellaBarra(filtri: Filtri): FiltroNellaBarra<Filtri>[] {
  const anni = anniScelti(filtri);
  if (anni.length === 0) return filtriProgrammaNellaBarra(filtri);
  const senza: Filtri = { ...filtri };
  delete senza.anno;
  return [...filtriProgrammaNellaBarra(filtri), { chiave: PARAMETRO_ANNO, etichetta: ETICHETTA_ANNO, valore: anni.join(', '), dimensione: null, senza }];
}

// anno della riserva: la regola dell'anno dei parametri del contratto (shared/lib/anni), la stessa della campagna del
// fisico
export { isAnnoValido } from '../../../shared/lib';

// Periodo di programmazione CSR 2023-2027 con la regola n+2: la riserva riguarda gli anni 2023-2029. L'esercizio della
// verifica SMP SIGC (TX-0015) e' dell'istituzionale dal riallineamento degli ambiti del 29/10/2026.
const PRIMO_ANNO_CSR = 2023;
const ULTIMO_ANNO_RISERVA = 2029;

/** Anni della riserva per il selettore; un anno valido gia' scelto (es. dall'indirizzo) resta sempre selezionabile. */
export function anniDellaRiserva(corrente?: number): number[] {
  return anniProposti(PRIMO_ANNO_CSR, ULTIMO_ANNO_RISERVA, corrente);
}

/**
 * L'anno n della riserva: un parametro di pagina suo, distinto dal filtro per anno di raccolta (`anno`, D-15). Il menu non lo
 * porta alle altre pagine e la riserva non legge il filtro anno (review step9 del 24/12/2026, J2; sigc.md: "non usa il filtro
 * anno, ha il suo anno n").
 */
export const PARAMETRO_ANNO_RISERVA = 'annoRiserva';

/**
 * Parametri di pagina (non filtri) che restano nell'indirizzo quando i filtri cambiano e che il menu non porta fra le pagine:
 * l'anno n della riserva e la scheda del dettaglio dell'intervento (cosi' tornando indietro dall'elenco operativo la scheda si
 * ritrova). `anno` e' il filtro per anno di raccolta, scritto coi filtri (D-15).
 */
export const PARAMETRI_DI_PAGINA = [PARAMETRO_ANNO_RISERVA, 'scheda'] as const;

/** Imposta (o toglie, con null) un parametro di pagina, lasciando gli altri. */
export function conParametroDiPagina(ricerca: URLSearchParams, chiave: (typeof PARAMETRI_DI_PAGINA)[number], valore: string | null): URLSearchParams {
  const nuova = new URLSearchParams(ricerca);
  if (valore === null) nuova.delete(chiave);
  else nuova.set(chiave, valore);
  return nuova;
}

/** Query string con i filtri dati (anno di raccolta compreso) e i parametri di pagina della ricerca corrente (scheda). */
export function ricercaConParametri(ricercaCorrente: string, filtri: Filtri): string {
  const corrente = new URLSearchParams(ricercaCorrente);
  const pagina = new URLSearchParams();
  for (const k of PARAMETRI_DI_PAGINA) {
    const v = corrente.get(k);
    if (v) pagina.set(k, v);
  }
  return [ricercaDaFiltri(filtri), pagina.toString()].filter(Boolean).join('&');
}

/**
 * Nessun filtro: nessun valore nei cinque filtri del programma (intervento, OS, OG, OP, azione portante) e "Tutti" nel controllo
 * SIGC. Solo cosi' il riepilogo mostra la dotazione dell'Assistenza tecnica (AT001), che non appartiene a nessun insieme
 * filtrato: richiesta dell'utente del 10/12/2026, scelta D7 (D-08 Rev. 1 del backend, stessa regola nei file).
 */
export function senzaFiltri(filtri: Filtri): boolean {
  // anno compreso (revisioni del 24/12/2026, wireframe del riepilogo): la riga dell'Assistenza tecnica c'e' solo senza filtri
  return CHIAVI_FILTRO.every((k) => (filtri[k] ?? []).length === 0) && filtri.sigc === undefined && !conFiltroAnno(filtri);
}
