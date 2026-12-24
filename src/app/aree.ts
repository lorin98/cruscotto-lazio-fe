// aree.ts — catalogo unico degli ambiti del cruscotto (review step9 H-22): la Home (home.tsx) e il menu laterale
// (menu.tsx) lo iterano, invece di scrivere ciascuno a mano le aree. Le pagine di un'area e la loro visibilita' per
// grant (solo UX, l'enforcement resta del backend) le espone il barrel della feature; le route restano in
// route-table.json. Una nuova area si aggiunge qui con le funzioni del suo barrel. Col procedurale (23/10/2026) i quattro
// ambiti sono tutti realizzati: il meccanismo delle aree "presto" (senza link) e' stato tolto (review H8 del procedurale).
// Gli ambiti sono quattro (finanziario, fisico, procedurale, istituzionale), ognuno col suo colore; i dati del primo
// pilastro (Extra CSR) non hanno un ambito nel frontend (scelta dell'utente del 12/10/2026). Le card descrivono il
// contenuto reale delle feature (decisione G1 dell'utente del 21/10/2026): ogni pagina sta nella feature della sua slice.
// Dal 26/10/2026 (decisione dell'utente, OP-FIS-10, OP-PR-10, OP-IS-11) ogni ambito mostra i suoi numeri chiave nella card,
// come il finanziario: l'Anteprima della feature, coi grant delle sue letture.
import type { ComponentType, ReactNode } from 'react';
import { ricercaDeiSoliFiltri } from '../entities/filtri';
import { pagineVisibili as pagineElenco } from '../features/elenco-operativo';
import { AnteprimaFinanziario, pagineVisibili as pagineFinanziario, ricercaDeiFiltriFinanziari } from '../features/finanziario';
import { AnteprimaFisico, pagineVisibili as pagineFisico } from '../features/fisico';
import { AnteprimaIstituzionale, pagineVisibili as pagineIstituzionale, ricercaConservata as ricercaIstituzionale } from '../features/istituzionale';
import { AnteprimaProcedurale, pagineVisibili as pagineProcedurale, ricercaConservata as ricercaProcedurale } from '../features/procedurale';
import type { NomeIcona } from '../shared/ui';

/**
 * L'ordine dei quattro ambiti nella Home e nel menu, fisso: un'area che si realizza non cambia di posto. E' anche la sola
 * fonte delle chiavi degli ambiti (review H9): un'area con una chiave fuori di qui non compila.
 */
const ORDINE_AMBITI = ['finanziario', 'fisico', 'procedurale', 'istituzionale'] as const;

/** La chiave di uno dei quattro ambiti del cruscotto. */
export type ChiaveAmbito = (typeof ORDINE_AMBITI)[number];

/** Una pagina di un'area, come la espone il barrel della feature. */
export interface PaginaArea {
  percorso: string;
  /** Voce breve del menu laterale. */
  voceMenu: string;
  /** La voce del menu e' corrente anche nei sottopercorsi (es. /procedurale/determine/<codice>); di norma solo sul percorso. */
  conSottopercorsi?: boolean;
  /** La voce non porta la parte dell'indirizzo che l'area conserva (es. le determine di una domanda: nessun filtro). */
  senzaRicercaConservata?: boolean;
}

/** Colore dell'ambito nella Home (classi ui-ambito--<tono> di tema.css). */
export type TonoArea = 'blu' | 'verde' | 'arancio' | 'viola';

/** Cio' che serve alla card della Home e alla voce del menu di un'area. */
export interface SchedaArea {
  /** Identificativo stabile (chiavi React, id del DOM). */
  chiave: string;
  titolo: string;
  /** Testo della card dell'area nella Home. */
  descrizione: string;
  icona: NomeIcona;
  tono: TonoArea;
  /** Cosa si trova nell'area (requisiti dell'ambito), in breve: la card lo elenca. */
  contenuti: readonly string[];
}

/** Un ambito: la chiave e' una delle quattro dell'ordine fisso. */
type DiAmbito<A extends SchedaArea> = A & { chiave: ChiaveAmbito };

export interface Area extends SchedaArea {
  /** Pagine dell'area visibili per i grant dell'utente, nell'ordine del menu: la prima e' l'ingresso dalla Home. */
  pagineVisibili: (haGrant: (grant: string) => boolean) => PaginaArea[];
  /** Parte dell'indirizzo (senza "?") che resta passando da una pagina all'altra dell'area: per esempio i filtri. */
  ricercaConservata?: (search: string) => string;
  /** Numeri chiave dell'area nella card della Home (letture con i grant dell'utente); senza i grant, `altrimenti`. */
  Anteprima?: ComponentType<{ altrimenti: ReactNode }>;
}

export const AREE: readonly DiAmbito<Area>[] = [
  {
    chiave: 'finanziario',
    titolo: 'Finanziario',
    descrizione: 'Dotazione, pagamenti, domande e SIGC per intervento, con il dettaglio di ogni intervento.',
    icona: 'it-chart-line',
    tono: 'blu',
    // la verifica SMP SIGC (TX-0015) e' dell'istituzionale dal riallineamento degli ambiti del 29/10/2026 (OP-FE-10)
    contenuti: ['Dotazione, impegni e pagamenti per intervento', 'Domande e importi per anno di raccolta', 'SIGC e riserva di efficacia'],
    pagineVisibili: pagineFinanziario,
    // dal 24/12/2026 anche l'anno di raccolta (D-15), solo nel finanziario
    ricercaConservata: ricercaDeiFiltriFinanziari,
    Anteprima: AnteprimaFinanziario,
  },
  {
    // G1 col riallineamento degli ambiti (verbale del 29/10/2026, dossier del 30/10/2026): output regionale programmato e
    // realizzato (TX-0017), superfici ammissibili (TX-0018) e pagamenti per Unit Amount (TX-0030); le determine di una
    // domanda sono del procedurale. Le tre pagine hanno gli stessi filtri dei report fisici, che restano passando dall'una
    // all'altra (scelta 4, come nel finanziario; la campagna resta solo nelle superfici). Il dettaglio dell'intervento non
    // e' una voce di menu: ci si arriva dai drawer dei report. I numeri della card restano quelli delle superfici (scelta 3).
    chiave: 'fisico',
    titolo: 'Fisico',
    // R20 (revisioni del 31/10/2026): testo sotto ~90 caratteri approvato dall'utente il 01/11/2026
    descrizione: 'Output regionale, superfici ammissibili e pagamenti per Unit Amount, per intervento.',
    icona: 'it-map-marker',
    tono: 'verde',
    contenuti: [
      'Output regionale programmato e realizzato per intervento e anno',
      'Superfici ammissibili di sostegno e di pagamento per intervento e campagna',
      'Verifica incrociata fra superficie di pagamento e di sostegno',
      'Pagamenti per Unit Amount',
    ],
    pagineVisibili: pagineFisico,
    ricercaConservata: ricercaDeiSoliFiltri,
    Anteprima: AnteprimaFisico,
  },
  {
    // G1: stati delle domande di sostegno e di pagamento (TX-0027, TX-0028), domande ammesse con atto e contributo
    // (TX-0026), riepilogo (TX-0029) e determine di una domanda (TX-0020, dal fisico col
    // riallineamento degli ambiti del 29/10/2026; le Unit Amount, TX-0030, sono del fisico), coi valori dei filtri della
    // slice (TX-0024, TX-0025); i criteri dei report restano passando da una pagina all'altra, non vanno alle determine
    // (senza filtri). Il dettaglio dell'intervento non e' una voce di menu: ci si arriva dai report. Testo della card dal
    // dossier dei wireframe (home.html del flusso panoramica approvata il 30/10/2026, OP-PR-10, OP-PR-13).
    chiave: 'procedurale',
    titolo: 'Procedurale',
    // R20 (revisioni del 31/10/2026), senza le sottofasi dalle note del 09/12/2026 (P6, home.html approvata il 10/12/2026)
    descrizione: 'Stati delle domande e domande ammesse, con riepilogo per intervento e determine.',
    icona: 'it-file-signed',
    tono: 'arancio',
    contenuti: ['Stati delle domande', 'Domande ammesse con atto di concessione e contributo', 'Riepilogo per intervento', 'Determine di una domanda'],
    pagineVisibili: pagineProcedurale,
    ricercaConservata: ricercaProcedurale,
    Anteprima: AnteprimaProcedurale,
  },
  {
    // G1 e riallineamento degli ambiti (29/10/2026): verifica SMP non SIGC (TX-0016) e verifica SMP SIGC (TX-0015, dal
    // finanziario); l'output regionale (TX-0017) e' del fisico. I due report hanno gli stessi filtri, che restano passando
    // dall'uno all'altro (anno ed esercizio no). Il dettaglio dell'intervento non e' una voce di menu: ci si arriva dai
    // report. Testi della card dal dossier dei wireframe del 30/10/2026; l'Anteprima e' una tabella a confronto non SIGC e
    // SIGC (rework 2 del 31/10/2026).
    chiave: 'istituzionale',
    titolo: 'Istituzionale',
    descrizione: 'Dati ASR SIGC e non SIGC per intervento, da confrontare con SMP - Data Platform.',
    icona: 'it-pa',
    tono: 'viola',
    contenuti: ['Verifica SMP dei dati ASR non SIGC', 'Verifica SMP dei dati ASR SIGC per esercizio finanziario'],
    pagineVisibili: pagineIstituzionale,
    ricercaConservata: ricercaIstituzionale,
    Anteprima: AnteprimaIstituzionale,
  },
];

/**
 * Strumenti trasversali agli ambiti (OP-EO-04): l'elenco operativo delle domande e dei pagamenti. Non sono un ambito
 * (la griglia della Home resta di quattro): menu e Home li mostrano in una sezione propria.
 */
export const STRUMENTI: readonly Area[] = [
  {
    chiave: 'elenco-operativo',
    titolo: 'Elenco operativo',
    descrizione: 'Tutte le domande e i pagamenti del tuo perimetro: filtri liberi, sinottico e totali sempre aggiornati, scheda di ogni domanda.',
    icona: 'it-list',
    tono: 'blu',
    contenuti: ['Domande di sostegno e di pagamento con il beneficiario', 'Pagamenti degli elenchi di liquidazione', 'Scheda della domanda con determine, pagamenti e recuperi'],
    pagineVisibili: pagineElenco,
  },
];

/** I quattro ambiti nell'ordine del catalogo (finanziario, fisico, procedurale, istituzionale). */
export const AMBITI: readonly DiAmbito<Area>[] = [...AREE].sort((a, b) => ORDINE_AMBITI.indexOf(a.chiave) - ORDINE_AMBITI.indexOf(b.chiave));

/** Le aree (o gli strumenti) con almeno una pagina visibile per i grant dell'utente, ognuna con le sue pagine visibili. */
export function areeVisibili(haGrant: (grant: string) => boolean, aree: readonly Area[] = AREE): { area: Area; pagine: PaginaArea[] }[] {
  return aree.map((area) => ({ area, pagine: area.pagineVisibili(haGrant) })).filter((a) => a.pagine.length > 0);
}
