// link-elenco.ts — funzioni PURE della feature finanziario (zero React): indirizzi del drill-down verso l'elenco operativo
// (uiplan links[] con target_feature elenco-operativo, ADR 0028 §7; D-2 di MIN-20261012).
// Ogni link porta i filtri correnti del finanziario piu' i criteri del punto cliccato, limitati ai parametri che il link
// dichiara nello uiplan (`query`, sottoinsieme degli url_params della route dell'elenco): un parametro non dichiarato
// non esce mai, anche se il chiamante lo passa. Dalle revisioni del 31/10/2026 i filtri correnti comprendono il filtro SIGC
// (R01, F2): l'elenco lo legge con lo stesso significato (per intervento, D-12 Rev.) e mostra lo stesso insieme del dato.
// Dalle revisioni del 24/12/2026 anche l'anno di raccolta (D-15): l'anno scelto passa come `anno` (parametro gia'
// dell'elenco), ma se il punto cliccato e' di un anno vale quello; i link del dettaglio dell'intervento, che non usa il
// filtro anno (F5), non lo portano. Le classi di annualita' (D-16) passano col numero (`numeroAnnualita`, D-02 Rev. 8
// dell'elenco) e i filtri correnti, senza un SIGC forzato (il numero vale gia' solo per le SIGC); la domanda unica NO SIGC col
// criterio delle domande di sostegno dell'elenco (tipo=SOSTEGNO); le non classificate non si aprono (decisione D1 del
// 24/12/2026: l'elenco non ha un filtro esatto per le SIGC senza numero). Review step9 del 24/12/2026, J3.

import { ANNO_SENZA, ETICHETTE_ANNUALITA, ETICHETTE_ESITO_PAGAMENTO, GRANT_DELLA_PAGINA, PERCORSO_ELENCO_DOMANDE, PERCORSO_ELENCO_PAGAMENTI } from '../../../entities/domanda';
import type { Annualita, DestinazioneElenco, EsitoPagamentoDomanda, EsitoRigaElenco, TipoDellaDomanda } from '../../../entities/domanda';
import { scriviRipetuti } from '../../../shared/lib';
import type { FiltroSigc } from '../../../shared/lib';
import { MAX_NUMERO_ANNUALITA, classeDallaChiave, classeDi, numeriDellaClasse } from './annualita';
import type { AnnualitaLike, ClasseDomande } from './annualita';
import { CHIAVI_FILTRO, valoreFiltroValido, type Filtri } from './filtri';

/** Criteri del punto cliccato, nei valori dei parametri di TX-0056/TX-0059 (descrizioni della spec dell'elenco). */
export interface CriteriLink {
  presentata?: boolean;
  /** true: solo le SIGC; false: solo le altre (la domanda unica NO SIGC); assente: il filtro SIGC corrente. */
  sigc?: boolean;
  /** Anno di raccolta; null = la barra delle domande senza anno (SENZA). Prevale sull'anno scelto nei filtri. */
  anno?: (number | null)[];
  annualita?: Annualita[];
  /** Numeri dell'annualita' d'impegno (D-02 Rev. 8 dell'elenco, 1-10). */
  numeroAnnualita?: number[];
  /** Tipo della domanda (SOSTEGNO: la domanda unica NO SIGC, D-16; J3). */
  tipo?: TipoDellaDomanda[];
  pagamento?: EsitoPagamentoDomanda[];
  esito?: EsitoRigaElenco[];
  /** Intervento della riga o del dettaglio: sostituisce il filtro per intervento corrente. */
  intervento?: string;
}

/** Criteri del punto cliccato come valori dei parametri (vuoto = parametro assente). */
function valoriDeiCriteri(c: CriteriLink): Record<string, string[]> {
  return {
    presentata: c.presentata ? ['true'] : [],
    sigc: c.sigc === undefined ? [] : [String(c.sigc)],
    anno: (c.anno ?? []).map((a) => (a === null ? ANNO_SENZA : String(a))),
    annualita: [...(c.annualita ?? [])],
    numeroAnnualita: (c.numeroAnnualita ?? []).map(String),
    tipo: [...(c.tipo ?? [])],
    pagamento: [...(c.pagamento ?? [])],
    esito: [...(c.esito ?? [])],
  };
}

/** Valori dei parametri dei filtri correnti: programma, SIGC e anno di raccolta (D-15). */
function parametriDeiFiltri(filtri: Filtri): Record<string, string[]> {
  const p: Record<string, string[]> = {};
  for (const chiave of [...CHIAVI_FILTRO, 'anno'] as const) {
    const valori = filtri[chiave];
    if (valori && valori.length > 0) p[chiave] = [...valori];
  }
  if (filtri.sigc !== undefined) p.sigc = [filtri.sigc];
  return p;
}

/**
 * Valori dei parametri: filtri correnti (gia' validati da filtriDaRicerca) e criteri del punto cliccato; l'anno del punto
 * cliccato, se c'e', sostituisce l'anno di raccolta scelto.
 */
export function parametriLink(filtri: Filtri, criteri: CriteriLink = {}): Record<string, string[]> {
  const p = parametriDeiFiltri(filtri);
  if (criteri.intervento !== undefined) {
    // un codice fuori formato non entra nell'indirizzo; il filtro corrente decade comunque (il clic e' su quell'intervento)
    delete p.intervento;
    if (valoreFiltroValido('intervento', criteri.intervento)) p.intervento = [criteri.intervento];
  }
  for (const [chiave, valori] of Object.entries(valoriDeiCriteri(criteri))) if (valori.length > 0) p[chiave] = valori;
  return p;
}

/**
 * Indirizzo del link: destinazione e query string con i soli parametri dichiarati dal link (nell'ordine di `query`),
 * chiave ripetuta per ogni valore, senza doppioni, al piu' MAX_VALORI_PARAMETRO valori per chiave (shared/lib).
 */
export function indirizzoLink(
  destinazione: DestinazioneElenco,
  query: readonly string[],
  parametri: Record<string, string[]>,
): string {
  const s = scriviRipetuti(query, (chiave) => parametri[chiave]);
  return s ? `${destinazione}?${s}` : destinazione;
}

// ---------------------------------------------------------------- i 12 link dello uiplan (verbatim)

interface DefinizioneLink {
  destinazione: DestinazioneElenco;
  query: readonly string[];
}

const FILTRI_CORRENTI = ['intervento', 'os', 'og', 'op', 'azione'] as const;
/** I filtri correnti col filtro SIGC, per i link che non lo fissano (gli elenchi SIGC lo hanno gia' in testa). */
const CORRENTI_E_SIGC = [...FILTRI_CORRENTI, 'sigc'] as const;
// dal 24/12/2026 i link dei report filtrati portano anche l'anno di raccolta scelto (in coda, dove il link non ha gia' anno)
const DOMANDE: DestinazioneElenco = PERCORSO_ELENCO_DOMANDE;

/** I link dello uiplan del finanziario verso l'elenco operativo: destinazione e `query` copiati da `links[]`. */
export const LINK_ELENCO = {
  'elenco-presentate-panoramica': { destinazione: DOMANDE, query: ['presentata', ...CORRENTI_E_SIGC, 'anno'] },
  // dal dettaglio senza sigc: il dettaglio non applica il filtro SIGC (F5; review A-08, V1-03)
  'elenco-presentate-intervento': { destinazione: DOMANDE, query: ['presentata', ...FILTRI_CORRENTI] },
  // le classi di annualita' del dettaglio: il numero o il tipo della domanda unica (D-16, J3), senza SIGC (F5, OP-FE-11)
  'elenco-anno-intervento': { destinazione: DOMANDE, query: ['presentata', 'anno', 'annualita', 'numeroAnnualita', 'tipo', ...FILTRI_CORRENTI] },
  'elenco-sigc-intervento': { destinazione: DOMANDE, query: ['sigc', 'pagamento', ...FILTRI_CORRENTI] },
  'elenco-presentate-riga': { destinazione: DOMANDE, query: ['presentata', 'intervento', 'anno'] },
  'elenco-pagamenti-riga': { destinazione: PERCORSO_ELENCO_PAGAMENTI, query: ['esito', 'intervento', 'anno'] },
  'elenco-presentate-domande': { destinazione: DOMANDE, query: ['presentata', ...CORRENTI_E_SIGC, 'anno'] },
  'elenco-prima-annualita': { destinazione: DOMANDE, query: ['presentata', 'annualita', ...CORRENTI_E_SIGC, 'anno'] },
  'elenco-anno-annualita': { destinazione: DOMANDE, query: ['presentata', 'anno', 'annualita', 'numeroAnnualita', 'tipo', ...CORRENTI_E_SIGC] },
  // le righe di Domande per intervento, anno e annualita': stessa query, con l'intervento della riga (wireframe domande, J15)
  'elenco-intervento-anno-annualita': { destinazione: DOMANDE, query: ['presentata', 'anno', 'annualita', 'numeroAnnualita', 'tipo', ...CORRENTI_E_SIGC] },
  'elenco-anno': { destinazione: DOMANDE, query: ['presentata', 'anno', ...CORRENTI_E_SIGC] },
  'elenco-sigc': { destinazione: DOMANDE, query: ['sigc', 'pagamento', ...FILTRI_CORRENTI, 'anno'] },
  'elenco-sigc-importi': { destinazione: DOMANDE, query: ['sigc', ...FILTRI_CORRENTI, 'anno'] },
} as const satisfies Record<string, DefinizioneLink>;

export type IdLinkElenco = keyof typeof LINK_ELENCO;

/**
 * Grant VERBATIM della lettura che apre ogni destinazione (authz-catalog: TX-0056 l'elenco delle domande, TX-0059 quello
 * dei pagamenti): il link si mostra solo a chi lo ha, come la voce del menu. Gate di UX: il backend ridecide (403).
 */
export const GRANT_DESTINAZIONE: Readonly<Record<DestinazioneElenco, string>> = GRANT_DELLA_PAGINA;

/** Grant richiesto dal link. */
export function grantDelLink(id: IdLinkElenco): string {
  return GRANT_DESTINAZIONE[LINK_ELENCO[id].destinazione];
}

/**
 * Indirizzo del link `id` con i filtri correnti e i criteri del punto cliccato. Fail-closed: null se un criterio non si
 * puo' esprimere (criteri null: es. le non classificate, D1; un intervento fuori formato), mai un link verso un insieme piu'
 * largo di quello che dichiara.
 */
export function indirizzoDelLink(id: IdLinkElenco, filtri: Filtri, criteri: CriteriLink | null = {}): string | null {
  if (criteri === null) return null;
  if (criteri.intervento !== undefined && !valoreFiltroValido('intervento', criteri.intervento)) return null;
  const l: DefinizioneLink = LINK_ELENCO[id];
  return indirizzoLink(l.destinazione, l.query, parametriLink(filtri, criteri));
}

// ---------------------------------------------------------------- clic sui grafici

/**
 * Codici del contratto dei link nei dati dei grafici: i builder (lib/grafici) mettono nel dato del punto il codice
 * dell'annualita' (e l'anno) o della voce SIGC, e il clic si legge da li', mai dall'etichetta visibile della serie ne'
 * dall'ordine delle righe.
 */
const ANNUALITA_VALIDE: ReadonlySet<string> = new Set(Object.keys(ETICHETTE_ANNUALITA));

/** Codice della voce delle presentate fra le voci delle domande SIGC (le altre voci sono gli esiti del pagamento). */
export const VOCE_PRESENTATE = 'PRESENTATE';

/**
 * Esito del pagamento di una voce delle domande SIGC (codici di VOCI_DOMANDE_SIGC): i codici degli esiti dell'entity,
 * piu' le presentate, che non ne hanno. Derivato dal vocabolario: nessun codice riscritto qui (review v4 H-06).
 */
const PAGAMENTO_DELLA_VOCE: ReadonlyMap<string, EsitoPagamentoDomanda | null> = new Map<string, EsitoPagamentoDomanda | null>([
  [VOCE_PRESENTATE, null],
  ...(Object.keys(ETICHETTE_ESITO_PAGAMENTO) as EsitoPagamentoDomanda[]).map((e): [string, EsitoPagamentoDomanda] => [e, e]),
]);

/**
 * Criteri del clic su un segmento di Domande per anno di raccolta: le domande presentate dell'anno e dell'annualita' del
 * dato cliccato (codice PRIMA/ALTRE/NON_CLASSIFICATE senza le classi del backend, altrimenti la chiave della classe, D-16).
 * Null (nessun link) per un clic fuori dai dati, su un dato senza codici riconosciuti o sulle non classificate (D1).
 */
export function criteriDomandePerAnno(clic: { data?: unknown }): CriteriLink | null {
  const d = clic.data;
  if (typeof d !== 'object' || d === null) return null;
  const { codice, classe, anno } = d as { codice?: unknown; classe?: unknown; anno?: unknown };
  if (anno !== null && !(typeof anno === 'number' && Number.isInteger(anno))) return null;
  const c = classeDallaChiave(classe);
  if (c) return criteriAnnoClasse(anno, c);
  if (typeof codice !== 'string' || !ANNUALITA_VALIDE.has(codice)) return null;
  return criteriAnnoAnnualita(anno, codice as Annualita);
}

/** La nota delle non classificate al posto del link (decisione D1 dell'utente del 24/12/2026). */
export const NOTA_NON_APRIBILE = "non apribile nell'elenco: l'elenco non ha un filtro esatto per le domande senza numero di annualità";

/** Vero se la classe non si apre nell'elenco: le non classificate (D1). */
export function classeNonApribile(classe: ClasseDomande | null | undefined): boolean {
  return classe?.classe === 'NON_CLASSIFICATA';
}

/**
 * Criteri di una cella per anno e classe di annualita' (D-16, J3) coi filtri correnti: le SIGC col numero (la quinta e oltre:
 * 5..10; il numero vale gia' solo per le SIGC, nessun SIGC forzato), la domanda unica NO SIGC col criterio delle domande di
 * sostegno dell'elenco (tipo=SOSTEGNO); senza classe tutto l'anno. Null per le non classificate (D1: nessun link).
 */
export function criteriAnnoClasse(anno: number | null | undefined, classe?: ClasseDomande): CriteriLink | null {
  const base: CriteriLink = { presentata: true, anno: [anno ?? null] };
  if (!classe) return base;
  if (classe.classe === 'ANNUALITA') return { ...base, numeroAnnualita: numeriDellaClasse(classe) };
  return classe.classe === 'DOMANDA_UNICA' ? { ...base, tipo: ['SOSTEGNO'] } : null;
}

/**
 * Criteri di una voce della tabella per intervento (il numero vero, senza raggruppare): la voce numerata apre esattamente il
 * suo numero, se l'elenco lo puo' filtrare (1..MAX_NUMERO_ANNUALITA); la domanda unica come sopra. Null (nessun link,
 * fail-closed) per una voce non riconosciuta, un numero fuori dal filtro dell'elenco o le non classificate (D1).
 */
export function criteriVoceAnno(anno: number | null | undefined, voce: AnnualitaLike): CriteriLink | null {
  const classe = classeDi(voce);
  if (classe === null) return null;
  if (classe.classe !== 'ANNUALITA') return criteriAnnoClasse(anno, classe);
  const n = voce.numero as number;
  return n <= MAX_NUMERO_ANNUALITA ? { presentata: true, anno: [anno ?? null], numeroAnnualita: [n] } : null;
}

/**
 * Nel dettaglio dell'intervento (OP-FE-11) una classe si apre solo se coincide con la classificazione dell'intervento: le
 * annualita' numerate per un intervento SIGC, la domanda unica per un intervento NO SIGC; senza classe (il totale) sempre.
 */
export function classeApribileNelDettaglio(classe: ClasseDomande | null | undefined, tipoIntervento: FiltroSigc | null): boolean {
  if (!classe) return true;
  if (classe.classe === 'ANNUALITA') return tipoIntervento === 'SIGC';
  return classe.classe === 'DOMANDA_UNICA' && tipoIntervento === 'NO SIGC';
}

/**
 * Criteri di una cella di Domande per anno (barra o cella della tabella): le domande presentate dell'anno (null = senza
 * anno, SENZA) e, se data, dell'annualita'; senza annualita' tutto l'anno (la cella del totale).
 */
export function criteriAnnoAnnualita(anno: number | null | undefined, annualita?: Annualita): CriteriLink {
  return { presentata: true, anno: [anno ?? null], ...(annualita ? { annualita: [annualita] } : {}) };
}

/**
 * Criteri di una voce delle domande SIGC (barra o riga della tabella), dal codice della voce: le SIGC, con l'esito del
 * pagamento della voce. Null per un codice sconosciuto (nessun link, mai tutte le domande).
 */
export function criteriVoceSigc(codice: string | undefined): CriteriLink | null {
  if (codice === undefined || !PAGAMENTO_DELLA_VOCE.has(codice)) return null;
  const pagamento = PAGAMENTO_DELLA_VOCE.get(codice);
  return { sigc: true, ...(pagamento ? { pagamento: [pagamento] } : {}) };
}

/** Una cella di Domande per anno: l'annualita' (senza le classi del backend) o la classe (D-16); vuota = tutto l'anno. */
export interface CellaDomandeAnno {
  annualita?: Annualita;
  classe?: ClasseDomande;
}

/** Criteri di una cella di Domande per anno, con l'annualita' o con la classe; null per le non classificate (D1). */
export function criteriCellaAnno(anno: number | null | undefined, cella: CellaDomandeAnno = {}): CriteriLink | null {
  return cella.classe ? criteriAnnoClasse(anno, cella.classe) : criteriAnnoAnnualita(anno, cella.annualita);
}
