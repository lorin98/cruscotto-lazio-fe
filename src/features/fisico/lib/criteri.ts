// criteri.ts — i criteri delle superfici nell'indirizzo della pagina (PURO): i cinque filtri del programma, gli stessi dei
// report finanziari (entities/filtri: SC-FS_FILTRI "filtri come nei report finanziari"), e dal 28/12/2026 l'anno di
// raccolta (`anno`, ripetibile, anni in alternativa: D-01 Rev. 4 del backend, wireframe superfici approvato il 28/12/2026;
// assente = tutte le campagne presenti). Sostituisce la campagna a un solo anno: un indirizzo salvato con `campagna=` apre la
// pagina senza filtro per anno (il parametro non e' piu' nel contratto e il backend lo rifiuterebbe). Sono gli url_params
// della route /fisico/superfici dello uiplan: dall'indirizzo arrivano solo valori nel formato ammesso, e cosi' si
// riscrivono. Per l'output regionale e le Unit Amount (dal 29/10/2026) i soli filtri del programma, azione portante compresa
// (dal 30/10/2026 anche le Unit Amount, SC-FS_UNIT_AMOUNT_AZIONE); per il dettaglio dell'intervento il solo intervento.
import {
  CHIAVI_FILTRO,
  ETICHETTA_ANNO_RACCOLTA,
  PARAMETRO_ANNO_RACCOLTA,
  anniDaRicerca,
  anniNumerici,
  filtriDaRicerca,
  filtriNellaBarra,
  ricercaDaFiltri,
  ricercaDegliAnni,
} from '../../../entities/filtri';
import type { ChiaveFiltro, Filtri, FiltroNellaBarra } from '../../../entities/filtri';
import { isAnnoValido, righeSigc } from '../../../shared/lib';

/** Criteri di TX-0018: i filtri del programma e gli anni di raccolta (assenti = tutte le campagne presenti). */
export interface Criteri extends Filtri {
  anno?: string[];
}

/** Un anno di un testo (il clic su un punto della serie): quattro cifre di un anno 2000-2100, altrimenti nessuno. */
export function campagnaDaTesto(testo: string | null | undefined): number | undefined {
  const t = testo?.trim() ?? '';
  if (!/^\d{4}$/.test(t)) return undefined;
  const anno = Number(t);
  return isAnnoValido(anno) ? anno : undefined;
}

/** Criteri dalla query string: i filtri del programma (formato, doppioni e tetto come nel finanziario) e gli anni validi. */
export function criteriDaRicerca(ricerca: string | URLSearchParams): Criteri {
  const p = typeof ricerca === 'string' ? new URLSearchParams(ricerca) : ricerca;
  const anni = anniDaRicerca(p);
  return anni.length === 0 ? filtriDaRicerca(p) : { ...filtriDaRicerca(p), anno: anni };
}

/** I criteri della pagina delle superfici aperta senza filtri: la card della Home legge con questi, nella stessa cache. */
export function criteriSenzaFiltri(): Criteri {
  return criteriDaRicerca('');
}

/** Query string dei criteri (senza "?"): i filtri ripetuti come li vuole il backend, poi gli anni in ordine crescente. */
export function ricercaDaCriteri(criteri: Criteri): string {
  return [ricercaDaFiltri(criteri), ricercaDegliAnni(criteri.anno)].filter(Boolean).join('&');
}

/** I criteri con gli anni dati (vuoto o undefined = tutte le campagne). */
export function conAnni(criteri: Criteri, anni: readonly (string | number)[] | undefined): Criteri {
  const resto: Criteri = { ...criteri };
  delete resto.anno;
  const scelti = [...new Set((anni ?? []).map(String))].sort();
  return scelti.length === 0 ? resto : { ...resto, anno: scelti };
}

/** Gli anni del filtro come numeri, in ordine crescente (vuoto senza filtro). */
export function anniDelFiltro(criteri: Criteri): number[] {
  return anniNumerici(criteri.anno);
}

/** I criteri del dettaglio dell'intervento: il solo intervento della route (le tre letture e i loro file). */
export function criteriDellIntervento(codice: string): Filtri {
  return { intervento: [codice] };
}

/** I criteri con il solo intervento dato al posto di quelli scelti ("Mostra solo SRB01" dell'anteprima). */
export function soloIntervento(criteri: Criteri, codice: string): Criteri {
  return { ...criteri, intervento: [codice] };
}

/** Un criterio attivo della barra (entities/filtri): l'anno non e' una dimensione del programma (dimensione null). */
export type CriterioAttivo = FiltroNellaBarra<Criteri>;

/** I criteri attivi nell'ordine della barra: i filtri del programma, poi un chip per anno ("Anno di raccolta: 2024"). */
export function criteriAttivi(criteri: Criteri): CriterioAttivo[] {
  const anni = criteri.anno ?? [];
  return [
    ...filtriNellaBarra(criteri),
    ...anni.map((a) => ({
      chiave: `${PARAMETRO_ANNO_RACCOLTA}:${a}`,
      etichetta: ETICHETTA_ANNO_RACCOLTA,
      valore: a,
      dimensione: null,
      senza: conAnni(criteri, anni.filter((x) => x !== a)),
    })),
  ];
}

/** "Etichetta: valore" di ogni criterio, per l'intestazione del PNG dei grafici (filtri applicati, NFR-50). */
export function testiCriteri(criteri: Criteri): string[] {
  // il filtro SIGC non e' un chip ma e' un filtro applicato (review J-03)
  return [...criteriAttivi(criteri).map((c) => `${c.etichetta}: ${c.valore}`), ...righeSigc(criteri.sigc)];
}

/** Vero se c'e' almeno un filtro del programma (l'anno escluso): serve a dire se il vuoto dipende dai filtri. */
export function conFiltriDelProgramma(criteri: Criteri): boolean {
  return CHIAVI_FILTRO.some((k: ChiaveFiltro) => (criteri[k] ?? []).length > 0);
}
