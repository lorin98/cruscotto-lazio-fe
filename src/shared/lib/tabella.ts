// tabella.ts — operazioni PURE della tabella interattiva (ricerca, ordinamento, paginazione). Zero React: la
// TabellaInterattiva di shared/ui le compone. I valori assenti (null) vanno sempre in fondo, in qualunque verso.

export type Verso = 'crescente' | 'decrescente';
export type ValoreOrdinabile = string | number | null | undefined;

/** Righe il cui testo di ricerca contiene il testo cercato (senza distinguere maiuscole e accenti). */
export function filtraRighe<T>(righe: readonly T[], cercato: string, testoDi: (r: T) => string): T[] {
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = norm(cercato.trim());
  return q ? righe.filter((r) => norm(testoDi(r)).includes(q)) : [...righe];
}

/** Ordinamento stabile; numeri come numeri, testo in ordine alfabetico italiano; null/undefined in fondo. */
export function ordinaRighe<T>(righe: readonly T[], valoreDi: (r: T) => ValoreOrdinabile, verso: Verso): T[] {
  const segno = verso === 'crescente' ? 1 : -1;
  return righe
    .map((r, i) => ({ r, i, v: valoreDi(r) }))
    .sort((a, b) => {
      const an = a.v == null, bn = b.v == null;
      if (an || bn) return an === bn ? a.i - b.i : an ? 1 : -1;
      const c = typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : String(a.v).localeCompare(String(b.v), 'it', { numeric: true });
      return c !== 0 ? c * segno : a.i - b.i;
    })
    .map((x) => x.r);
}

export function numeroPagine(totale: number, perPagina: number): number {
  return Math.max(1, Math.ceil(totale / Math.max(1, perPagina)));
}

/** La pagina richiesta (da 0), riportata nell'intervallo valido. */
export function paginaDi<T>(righe: readonly T[], pagina: number, perPagina: number): { righe: T[]; pagina: number; pagine: number } {
  const pagine = numeroPagine(righe.length, perPagina);
  const p = Math.min(Math.max(0, pagina), pagine - 1);
  return { righe: righe.slice(p * perPagina, (p + 1) * perPagina), pagina: p, pagine };
}

export interface Ordine {
  chiave: string;
  verso: Verso;
}

/** Ordine dopo il clic su una colonna: sulla stessa si inverte il verso, una nuova parte dal decrescente. */
export function versoSuccessivo(ordine: Ordine, chiave: string): Ordine {
  if (ordine.chiave !== chiave) return { chiave, verso: 'decrescente' };
  return { chiave, verso: ordine.verso === 'crescente' ? 'decrescente' : 'crescente' };
}

/** Valore di aria-sort di una colonna. */
export function ariaSort(ordine: Ordine, chiave: string): 'ascending' | 'descending' | 'none' {
  if (ordine.chiave !== chiave) return 'none';
  return ordine.verso === 'crescente' ? 'ascending' : 'descending';
}

/** Didascalia con il conteggio delle righe, la ricerca e, se le righe si aprono, come aprirle. */
export function didascalia(caption: string, righe: number, cercato: string, apribile: boolean): string {
  const conteggio = righe === 1 ? '1 riga' : `${righe} righe`;
  const ricerca = cercato.trim() ? ` per «${cercato.trim()}»` : '';
  return `${caption}: ${conteggio}${ricerca}.${apribile ? ' Clic o Invio su una riga per aprirla.' : ''}`;
}

/** Insieme delle colonne nascoste dopo aver mostrato o nascosto una colonna. */
export function conColonna(nascoste: ReadonlySet<string>, chiave: string, visibile: boolean): Set<string> {
  const n = new Set(nascoste);
  if (visibile) n.delete(chiave);
  else n.add(chiave);
  return n;
}

/** Righe per pagina offerte dalla paginazione lato server: le sole che un indirizzo puo' chiedere (review v2 H-07). */
export const DIMENSIONI_PAGINA = [10, 25, 50, 100] as const;

/** Pagine da mostrare (da 0): la prima, l'ultima e due per parte attorno alla corrente; null = salto ("…"). */
export function finestraPagine(corrente: number, pagine: number): Array<number | null> {
  if (pagine <= 7) return Array.from({ length: pagine }, (_, k) => k);
  const vicine = new Set([0, pagine - 1, corrente - 2, corrente - 1, corrente, corrente + 1, corrente + 2].filter((p) => p >= 0 && p < pagine));
  const ordinate = [...vicine].sort((a, b) => a - b);
  const out: Array<number | null> = [];
  ordinate.forEach((p, k) => {
    if (k > 0 && p - ordinate[k - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
}

// ---------------------------------------------------------------- colonne salvate e colonne nuove

/** Una colonna quanto basta alla regola delle colonne salvate: la chiave e se nasce nascosta. */
export interface ColonnaNota {
  chiave: string;
  nascosta?: boolean;
}

/** La firma delle colonne da salvare con le nascoste: le chiavi di tutte le colonne che la tabella conosceva. */
export function firmaColonne(colonne: readonly ColonnaNota[]): string[] {
  return colonne.map((c) => c.chiave);
}

/**
 * Le colonne nascoste da cui ripartire (review step9 del 24/12/2026, J7): senza uno stato salvato quelle che nascono nascoste;
 * con uno stato salvato le sue nascoste piu' le colonne nate nascoste che la firma salvata non conosceva (aggiunte dopo, o
 * tutte se lo stato e' di prima della firma). Cosi' una colonna nuova "nascosta all'apertura" non diventa visibile per uno
 * stato salvato prima del rilascio, dopo un ritorno indietro o una ricarica. La usano la tabella interattiva e l'elenco.
 */
export function nascosteConColonneNuove(nascosteSalvate: readonly string[] | undefined, firmaSalvata: readonly string[] | undefined, colonne: readonly ColonnaNota[]): string[] {
  const iniziali = colonne.filter((c) => c.nascosta).map((c) => c.chiave);
  if (nascosteSalvate === undefined) return iniziali;
  const note = new Set(firmaSalvata ?? []);
  return [...new Set([...nascosteSalvate, ...iniziali.filter((k) => !note.has(k))])];
}
