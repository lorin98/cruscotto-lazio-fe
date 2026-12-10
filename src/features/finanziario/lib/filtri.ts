// filtri.ts — funzioni PURE della feature finanziario (zero React): filtri di RF001 nell'indirizzo della pagina, le loro
// etichette e i chip, anni consultabili, parametri di pagina.
// I filtri vivono nella query string (uiplan: la pagina dei filtri li applica, ogni report li legge e li mostra). I cinque
// filtri del programma (intervento, OS, OG, OP, azione portante) sono gli stessi del fisico: formato, lettura, scrittura,
// etichette e chip stanno in entities/filtri e qui si riesportano, cosi' i moduli della feature non cambiano.
import { CHIAVI_FILTRO, ricercaDaFiltri } from '../../../entities/filtri';
import { anniProposti } from '../../../shared/lib';
import type { Filtri } from '../../../entities/filtri';

export {
  CHIAVI_FILTRO,
  ETICHETTE_FILTRO,
  MAX_VALORI_FILTRO,
  filtriDaRicerca,
  ricercaDaFiltri,
  senzaAzioneSeNonDisponibile,
  valoreFiltroValido,
} from '../../../entities/filtri';
export type { ChiaveFiltro, Filtri } from '../../../entities/filtri';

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
 * Parametri di pagina (non filtri) che restano nell'indirizzo quando i filtri cambiano: anno della riserva, scheda del
 * dettaglio dell'intervento (cosi' tornando indietro dall'elenco operativo la scheda si ritrova).
 */
export const PARAMETRI_DI_PAGINA = ['anno', 'scheda'] as const;

/** Imposta (o toglie, con null) un parametro di pagina, lasciando gli altri. */
export function conParametroDiPagina(ricerca: URLSearchParams, chiave: (typeof PARAMETRI_DI_PAGINA)[number], valore: string | null): URLSearchParams {
  const nuova = new URLSearchParams(ricerca);
  if (valore === null) nuova.delete(chiave);
  else nuova.set(chiave, valore);
  return nuova;
}

/** Query string con i filtri dati e i parametri di pagina della ricerca corrente (anno della riserva, scheda). */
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
  return CHIAVI_FILTRO.every((k) => (filtri[k] ?? []).length === 0) && filtri.sigc === undefined;
}
