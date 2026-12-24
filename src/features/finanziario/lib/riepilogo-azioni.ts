// riepilogo-azioni.ts — funzioni PURE (zero React) delle righe d'azione del riepilogo (D-17, revisioni del 24/12/2026): la riga
// d'azione sotto il suo intervento, le righe con le azioni aperte, il testo della ricerca e il nome dell'azione. Prima stavano
// nel componente e si provavano solo attraverso la pagina (review step9 del 24/12/2026, J22).
import type { ImportoLike } from '../../../entities/importo';
import { formatNumber } from '../../../shared/lib';

/** Un'azione di una riga del riepilogo (TX-0011 azioni[]), quanto basta qui. */
export interface AzioneLike {
  codiceAzione?: string | null;
  domandePresentate?: number | null;
  impegnatoCofinanziatoFeasr?: ImportoLike | null;
  impegnatoCofinanziatoFeasrENon?: ImportoLike | null;
  impegnatoStimato?: ImportoLike | null;
  pagamentiLordi?: ImportoLike | null;
}

/** Una riga per intervento con le sue azioni. */
export interface InterventoConAzioni<A extends AzioneLike> {
  codiceIntervento?: string;
  azioni?: A[] | null;
}

/** Una riga della tabella: l'intervento, oppure una sua azione (azioneDi). */
export type ConAzione<R, A> = R & { azioneDi?: { padre: R; azione: A } };

/** Il nome dell'azione: il codice, oppure "Senza azione o non attribuibile" (NO SIGC, o SIGC con righe su piu' azioni). */
export function nomeAzione(a: { codiceAzione?: string | null }): string {
  return a.codiceAzione ?? 'Senza azione o non attribuibile';
}

/** "3 domande presentate", "1 domanda presentata"; un numero assente si dichiara, non diventa zero (J27). */
export function testoDomandePresentate(n: number | null | undefined): string {
  if (n == null) return 'domande presentate non disponibili';
  return n === 1 ? '1 domanda presentata' : `${formatNumber(n)} domande presentate`;
}

/** La riga d'azione sotto il suo intervento: i valori dell'azione e il codice dell'intervento (ricerca, ordine). */
export function rigaAzione<A extends AzioneLike, R extends InterventoConAzioni<A>>(padre: R, azione: A): ConAzione<R, A> {
  const riga = {
    codiceIntervento: padre.codiceIntervento,
    domandePresentate: azione.domandePresentate,
    impegnatoCofinanziatoFeasr: azione.impegnatoCofinanziatoFeasr,
    impegnatoCofinanziatoFeasrENon: azione.impegnatoCofinanziatoFeasrENon,
    impegnatoStimato: azione.impegnatoStimato,
    pagamentiLordi: azione.pagamentiLordi,
    azioneDi: { padre, azione },
  };
  // i campi dell'intervento sono tutti facoltativi: la riga d'azione ne porta solo alcuni
  return riga as unknown as ConAzione<R, A>;
}

/** Le righe della tabella: ogni intervento, seguito dalle sue azioni se aperte. */
export function conAzioniAperte<A extends AzioneLike, R extends InterventoConAzioni<A>>(righe: readonly R[], aperte: ReadonlySet<string>): ConAzione<R, A>[] {
  return righe.flatMap((r): ConAzione<R, A>[] => (r.codiceIntervento && aperte.has(r.codiceIntervento) ? [r, ...(r.azioni ?? []).map((a) => rigaAzione<A, R>(r, a))] : [r]));
}

/** Il testo della ricerca: il codice dell'intervento e quelli delle sue azioni (anche per le righe d'azione, che lo seguono). */
export function testoRicercaAzioni<A extends AzioneLike, R extends InterventoConAzioni<A>>(r: ConAzione<R, A>): string {
  const padre: R = r.azioneDi?.padre ?? r;
  return [padre.codiceIntervento ?? '', ...(padre.azioni ?? []).map((a) => a.codiceAzione ?? '')].join(' ');
}
