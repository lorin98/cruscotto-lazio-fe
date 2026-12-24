// annualita.ts — funzioni PURE della feature finanziario (zero React): le classi di annualita' delle domande per anno di
// raccolta (TX-0008, D-16 del backend; revisioni del 24/12/2026, mail di Deloitte del 18/12/2026: "per ogni intervento, va
// distinto per anno di raccolta il numero di domande e gli importi per ogni annualita'; per le misure NO SIGC che non hanno
// impegni pluriennali prevedere solo il riferimento dell'anno senza distinzione di annualita'").
// Il backend da' una voce per classe presente: ANNUALITA col numero (1 = prima), NON_CLASSIFICATA (SIGC senza numero),
// DOMANDA_UNICA (domanda di sostegno NO SIGC). Il grafico e le tabelle raggruppano dalla quinta in poi ("5a annualità e
// oltre"); la tabella per intervento mostra il numero com'e'.
import type { ImportoLike } from '../../../entities/importo';
import { COLORI } from '../../../shared/lib';
import { MAX_NUMERO_ANNUALITA, testoNumeroAnnualita } from '../../../entities/domanda';
import { valoreDi } from './importi';

/** Una voce di classe di TX-0008 (DomandePerAnnualita), quanto basta qui. */
export interface AnnualitaLike {
  classe?: string;
  numero?: number | null;
  presentate?: number | null;
  conPagamento?: number | null;
  importoRichiesto?: ImportoLike | null;
  importoAmmesso?: ImportoLike | null;
  importoPagato?: ImportoLike | null;
}

/** Da quale numero le annualita' sono raggruppate ("5a annualità e oltre"). */
export const ULTIMA_CLASSE_NUMERATA = 5;
/** Il numero d'annualita' piu' alto ammesso dal filtro dell'elenco operativo: la costante del contratto (J21). */
export { MAX_NUMERO_ANNUALITA } from '../../../entities/domanda';

/** Le domande mostrate: tutte le presentate o quelle con almeno un pagamento, anche in parte (interruttore del grafico). */
export type MisuraDomande = 'presentate' | 'conPagamento';
export const ETICHETTE_MISURA: Readonly<Record<MisuraDomande, string>> = { presentate: 'Presentate', conPagamento: 'Con pagamento' };

/** Una classe del grafico: chiave stabile (va nel dato del segmento per il drill-down), nome, colore. */
export interface ClasseDomande {
  chiave: string;
  nome: string;
  classe: 'ANNUALITA' | 'NON_CLASSIFICATA' | 'DOMANDA_UNICA';
  /** Numero della classe (1..ULTIMA_CLASSE_NUMERATA); null per le altre due. */
  numero: number | null;
  colore: string;
}

// scala sequenziale per i numeri (dal chiaro allo scuro del primario), grigio per le non classificate, un colore distinto
// per la domanda unica (scelta del wireframe domande del 24/12/2026)
const SCALA = ['#9cc3ec', '#5d9fe0', COLORI.primario, '#004c99', COLORI.scuro];

/** Le classi nell'ordine delle annualita': 1a..5a e oltre, non classificate, "NO SIGC: domanda unica". */
export const CLASSI_DOMANDE: readonly ClasseDomande[] = [
  ...SCALA.map((colore, k): ClasseDomande => {
    const numero = k + 1;
    return { chiave: String(numero), nome: numero === ULTIMA_CLASSE_NUMERATA ? `${testoNumeroAnnualita(numero)} e oltre` : testoNumeroAnnualita(numero), classe: 'ANNUALITA', numero, colore };
  }),
  { chiave: 'NON_CLASSIFICATA', nome: 'Non classificate', classe: 'NON_CLASSIFICATA', numero: null, colore: COLORI.neutro },
  { chiave: 'DOMANDA_UNICA', nome: 'NO SIGC: domanda unica', classe: 'DOMANDA_UNICA', numero: null, colore: COLORI.attenzione },
];

/** La classe del grafico di una voce del backend; null per una voce non riconosciuta. */
export function classeDi(a: AnnualitaLike): ClasseDomande | null {
  if (a.classe === 'ANNUALITA') {
    if (typeof a.numero !== 'number' || !Number.isInteger(a.numero) || a.numero < 1) return null;
    return CLASSI_DOMANDE[Math.min(a.numero, ULTIMA_CLASSE_NUMERATA) - 1] ?? null;
  }
  return CLASSI_DOMANDE.find((c) => c.classe === a.classe && c.numero === null) ?? null;
}

/** L'etichetta di una voce col suo numero vero (tabella per intervento): "7a annualità", "Non classificate"... */
export function etichettaVoce(a: AnnualitaLike): string {
  if (a.classe === 'ANNUALITA' && typeof a.numero === 'number') return testoNumeroAnnualita(a.numero);
  return classeDi(a)?.nome ?? 'classe non riconosciuta';
}

/** Il numero di domande di una classe (somma delle voci raggruppate); null se nessuna voce della riga e' di quella classe. */
export function domandeDellaClasse(voci: readonly AnnualitaLike[] | undefined, chiave: string, misura: MisuraDomande): number | null {
  const della = (voci ?? []).filter((a) => classeDi(a)?.chiave === chiave);
  if (della.length === 0) return null;
  return della.reduce((s, a) => s + (a[misura] ?? 0), 0);
}

/** Le classi presenti in almeno una riga, nell'ordine delle annualita'. */
export function classiPresenti(righe: readonly { annualita?: readonly AnnualitaLike[] }[]): ClasseDomande[] {
  const chiavi = new Set(righe.flatMap((r) => (r.annualita ?? []).map((a) => classeDi(a)?.chiave).filter((c): c is string => c !== undefined)));
  return CLASSI_DOMANDE.filter((c) => chiavi.has(c.chiave));
}

/** Vero se il backend da' le classi (D-16): almeno una riga con le voci di annualita'. */
export function conClassi(righe: readonly { annualita?: readonly AnnualitaLike[] }[]): boolean {
  return righe.some((r) => (r.annualita ?? []).length > 0);
}

/** I numeri d'annualita' di una classe per il filtro dell'elenco: la quinta e oltre sono 5..10. */
export function numeriDellaClasse(c: ClasseDomande): number[] {
  if (c.numero === null) return [];
  if (c.numero < ULTIMA_CLASSE_NUMERATA) return [c.numero];
  return Array.from({ length: MAX_NUMERO_ANNUALITA - ULTIMA_CLASSE_NUMERATA + 1 }, (_, k) => ULTIMA_CLASSE_NUMERATA + k);
}

/** Una riga della tabella per intervento: intervento, anno e voce di classe del backend (il numero vero, senza raggruppare). */
export interface RigaInterventoAnno {
  chiave: string;
  codiceIntervento: string;
  annoRaccolta: number | null;
  voce: AnnualitaLike;
}

/** Le righe della tabella "Domande per intervento, anno e annualita'" da TX-0008 perIntervento (D-16; J22). */
export function righeInterventoAnno(d: { perIntervento?: readonly { codiceIntervento?: string; annoRaccolta?: number | null; annualita?: readonly AnnualitaLike[] }[] | null }): RigaInterventoAnno[] {
  return (d.perIntervento ?? []).flatMap((p) =>
    (p.annualita ?? []).map((voce) => ({
      chiave: `${p.codiceIntervento ?? ''}|${p.annoRaccolta ?? 'senza'}|${voce.classe ?? ''}|${voce.numero ?? ''}`,
      codiceIntervento: p.codiceIntervento ?? '',
      annoRaccolta: p.annoRaccolta ?? null,
      voce,
    })),
  );
}

/** Ordine della voce nella colonna Annualita': il numero, poi le classi senza numero nell'ordine di CLASSI_DOMANDE (J22). */
export function ordineVoce(v: AnnualitaLike): number {
  if (v.classe === 'ANNUALITA') return v.numero ?? 0;
  const k = CLASSI_DOMANDE.findIndex((c) => c.classe === v.classe && c.numero === null);
  return k < 0 ? 1000 : 100 + k;
}

/** La classe dalla sua chiave (dato del segmento cliccato); undefined per una chiave sconosciuta. */
export function classeDallaChiave(chiave: unknown): ClasseDomande | undefined {
  return typeof chiave === 'string' ? CLASSI_DOMANDE.find((c) => c.chiave === chiave) : undefined;
}

/** Un importo della voce come numero (null se assente), per l'ordinamento della tabella per intervento. */
export function importoDellaVoce(a: AnnualitaLike, campo: 'importoRichiesto' | 'importoAmmesso' | 'importoPagato'): number | null {
  return valoreDi(a[campo]);
}
