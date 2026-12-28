// annoRaccolta.ts — il filtro per anno di raccolta comune al procedurale e alle superfici del fisico (PURO, zero React;
// revisioni del 28/12/2026: risposta di Deloitte e della Regione alla domanda 6a, "vale per tutti gli ambiti"; D-01 Rev. 3
// di procedurale e D-01 Rev. 4 di fisico). Parametro `anno` ripetibile, anni in alternativa, quattro cifre nella regola
// dell'anno del kit (2000-2100), senza doppioni, in ordine crescente, al piu' MAX_VALORI_PARAMETRO: dall'indirizzo non
// arriva in pagina un valore che il backend rifiuterebbe. Il finanziario ha il suo (lib/filtri, D-15), con la stessa regola.
import { isAnnoValido, leggiRipetuti, scriviRipetuti } from '../../../shared/lib';

/** Parametro dell'anno di raccolta nell'indirizzo e nelle letture. */
export const PARAMETRO_ANNO_RACCOLTA = 'anno';
/** Etichetta del gruppo del pannello e del chip della barra. */
export const ETICHETTA_ANNO_RACCOLTA = 'Anno di raccolta';

/** Un anno di raccolta ammesso dal backend: quattro cifre, 2000-2100. */
export function annoDiRaccoltaValido(valore: string): boolean {
  return /^[0-9]{4}$/.test(valore) && isAnnoValido(Number(valore));
}

/** Gli anni di raccolta dell'indirizzo: validi, senza doppioni, in ordine crescente (vuoto senza filtro). */
export function anniDaRicerca(ricerca: URLSearchParams): string[] {
  return leggiRipetuti(ricerca, PARAMETRO_ANNO_RACCOLTA, annoDiRaccoltaValido).sort();
}

/** La parte dell'indirizzo con gli anni (senza "?"), in ordine crescente; vuota senza anni. */
export function ricercaDegliAnni(anni: readonly string[] | undefined): string {
  return scriviRipetuti([PARAMETRO_ANNO_RACCOLTA], () => [...(anni ?? [])].filter(annoDiRaccoltaValido).sort());
}

/** Il valore del chip della barra: gli anni in ordine, separati da virgola ("2024, 2025"). */
export function testoAnni(anni: readonly string[]): string {
  return [...anni].sort().join(', ');
}

/** Gli anni come numeri, in ordine crescente (per scegliere l'anno piu' recente o la serie). */
export function anniNumerici(anni: readonly string[] | undefined): number[] {
  return (anni ?? []).filter(annoDiRaccoltaValido).map(Number).sort((a, b) => a - b);
}
