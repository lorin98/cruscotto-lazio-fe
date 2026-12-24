// importo.ts — funzioni PURE sull'Importo dei report e sugli altri dati col motivo dell'assenza (zero React). Il backend
// porta il valore (l'importo al centesimo, un conteggio, un si'/no) oppure null con il motivo dell'assenza (schemi Importo,
// ConteggioFinanziario, SiNoFinanziario delle spec: FONTE_NON_ATTIVA con la fonte attesa, NON_VALORIZZATO,
// FUORI_PERIMETRO; nei report istituzionali anche ANNO_NON_CONSERVATO e FONTE_AMBIGUA, testi approvati coi wireframe
// dell'istituzionale il 22/10/2026, OP-IS-08). Regola di resa: un dato assente non e' mai uno zero ne' un "no"; l'assenza
// si dice sempre allo stesso modo, qualunque sia il tipo del valore (review delta 21/10 H1).
import { formatEuro, maiuscolaIniziale, numeroDi, plurale, sommaSeCompleta } from '../../../shared/lib';

/**
 * Forma strutturale di un dato col motivo dell'assenza (Importo, ConteggioFinanziario, SiNoFinanziario della spec; il
 * client generato si importa solo dai wrapper api/): il valore, oppure null col motivo e, con FONTE_NON_ATTIVA, la fonte.
 */
export interface DatoMotivatoLike<T> {
  valore?: T | null;
  motivo?: string | null;
  fonte?: string | null;
}

/** Forma strutturale dell'Importo della spec: un dato motivato in euro. */
export type ImportoLike = DatoMotivatoLike<number>;

export interface ImportoResa {
  disponibile: boolean;
  /** Testo della cella: l'importo formattato, oppure lo stato dell'assenza (anche di un dato motivato non in euro). */
  testo: string;
  /** Spiegazione dell'assenza (fonte attesa, perimetro), da mostrare accanto o come descrizione. */
  nota?: string;
}

// Fonti attese che il backend puo' dichiarare con FONTE_NON_ATTIVA: tutti i valori dell'enum FonteAttesa di ARSCSR
// (la spec non porta l'enum su Importo.fonte: un codice nuovo resta leggibile come codice, vedi etichettaFonte).
const FONTI: Record<string, string> = {
  IMPEGNI: 'impegni',
  QUADRO_SINOTTICO: 'quadro sinottico',
  // RIPARTO_STATO_REGIONE e VINCOLO_LEADER non escono piu' dalle revisioni del 31/10/2026 (X3, R21); RETTIFICHE: il report
  // dei recuperi e delle variazioni (R08)
  RETTIFICHE: 'rettifiche',
  PREVISIONE_PAGAMENTO: 'previsione di pagamento',
  REGOLA_N2: 'regola n+2 e vincolo di pagamento entro ottobre',
  LEGAME_AZIONI_PORTANTI: 'legame interventi - azioni portanti',
  AVVISI_SMP: 'avvisi SMP',
  CONCESSIONI_SMP: 'concessioni SMP',
  QUANTITA_RICHIESTA_PREMIO: 'quantità richiesta a premio',
  ATTO_CONCESSIONE: 'atto di concessione',
  PAGATO_PER_UNIT_AMOUNT: 'pagato per Unit Amount',
  SOTTOFASI_DOMANDA: 'sottofasi della domanda',
  DOMANDE_IN_COMPILAZIONE: 'domande in compilazione',
  VALORE_COMPARTO: 'valore del comparto',
  CONSISTENZA_ZOOTECNICA: 'consistenza zootecnica',
  MISURE_AGRICOLE: 'misure agricole',
  INTERVENTI_SETTORIALI: 'interventi settoriali',
  CSR_CON_SGR: 'CSR con SGR',
  // revisioni del 24/12/2026 (D-18 del finanziario): top-up dell'Allegato V del PSP, impegni dei trascinamenti PSR 2014-2020,
  // tipologia di finanziamento delle righe d'impegno e di pagamento
  TOP_UP: 'top-up (Allegato V del PSP)',
  IMPEGNI_TRASCINAMENTI: 'impegni dei trascinamenti PSR 2014-2020',
  TIPOLOGIA_FINANZIAMENTO: 'tipologia di finanziamento',
};

/** Etichetta leggibile di una fonte attesa; un codice non noto resta il codice (mai una stringa vuota). */
export function etichettaFonte(codice: string | null | undefined): string {
  if (!codice) return 'non indicata';
  return FONTI[codice] ?? codice;
}

/**
 * Resa dell'assenza di un dato motivato, qualunque sia il tipo del valore: lo stato col motivo e la fonte attesa.
 * `aggregato`: il dato e' un totale su piu' interventi o domande. Per il backend un totale e' NON_VALORIZZATO quando manca
 * anche per un solo intervento o una sola domanda (niente somme parziali): non e' "assente nella fonte", e' non calcolabile.
 */
// Le rese dei motivi che non dipendono dalla fonte ne' dall'aggregato (una Map: nessuna chiave ereditata dall'oggetto).
const RESE_DEI_MOTIVI: ReadonlyMap<string, ImportoResa> = new Map<string, ImportoResa>([
  ['FUORI_PERIMETRO', { disponibile: false, testo: 'fuori perimetro', nota: 'non visibile nel perimetro del profilo' }],
  // TX-0016: l'avviso SMP non SIGC e' uno per intervento e porta i dati del file piu' recente (D-05 Rev. 2 del backend)
  ['ANNO_NON_CONSERVATO', { disponibile: false, testo: "non disponibile per l'anno scelto", nota: "l'avviso porta i dati del file più recente" }],
  // TX-0016 e TX-0017: la stessa riga di output e' in entrambi i monitoraggi, mai lo stesso valore nei due (D-04 Rev. 2)
  ['FONTE_AMBIGUA', { disponibile: false, testo: 'non attribuibile', nota: 'riga presente sia nel monitoraggio SIGC sia nel non SIGC' }],
  // finanziario dal 24/12/2026 (D-15): residui, rettifiche e netto misti col periodo non si danno per gli anni scelti
  ['NON_CALCOLABILE_CON_FILTRO_ANNO', { disponibile: false, testo: 'non calcolabile con il filtro anno', nota: 'il dato mescola anni diversi: togli il filtro per anno di raccolta per vederlo' }],
]);

export function descriviAssenza(dato: Pick<DatoMotivatoLike<unknown>, 'motivo' | 'fonte'> | null | undefined, aggregato = false): ImportoResa {
  switch (dato?.motivo) {
    case 'FONTE_NON_ATTIVA':
      // la fonte attesa, se il backend la dichiara ("fonte impegni non attiva")
      return { disponibile: false, testo: 'non disponibile', nota: dato.fonte ? `fonte ${etichettaFonte(dato.fonte)} non attiva` : 'fonte non attiva' };
    case 'NON_VALORIZZATO':
      return aggregato
        ? { disponibile: false, testo: 'non calcolabile', nota: 'manca per almeno un intervento della selezione: vedi il riepilogo per intervento' }
        : { disponibile: false, testo: 'non valorizzato', nota: 'il dato non è presente nella fonte' };
    default:
      return RESE_DEI_MOTIVI.get(dato?.motivo ?? '') ?? { disponibile: false, testo: 'non disponibile' };
  }
}

/**
 * Una voce senza fonte in breve, dove la nota o la colonna accanto dice gia' il motivo (scelte 5 e 8 approvate: "non
 * disponibile"). Prima copiata nel procedurale e nel fisico (review del riallineamento FIS-07).
 */
export const NON_DISPONIBILE_BREVE: ImportoResa = { disponibile: false, testo: 'non disponibile' };

/** La resa di un'assenza: breve con FONTE_NON_ATTIVA quando il motivo e' detto altrove, altrimenti completa (descriviAssenza). */
export function resaAssenza(dato: Pick<DatoMotivatoLike<unknown>, 'motivo' | 'fonte'> | null | undefined, breveSenzaFonte: boolean): ImportoResa {
  return breveSenzaFonte && dato?.motivo === 'FONTE_NON_ATTIVA' ? NON_DISPONIBILE_BREVE : descriviAssenza(dato);
}

/**
 * La resa in testo con la nota fra parentesi, per le voci, i testi e i motivi dei grafici: "non disponibile (fonte impegni
 * non attiva)"; senza nota il solo testo. Una sola forma testuale dell'assenza per tutte le feature (review delta 21/10
 * passata 2 H3); la forma a badge e' AssenzaMotivata.
 */
export function testoConNota(r: ImportoResa): string {
  return r.nota ? `${r.testo} (${r.nota})` : r.testo;
}

/** Resa di un Importo: l'euro formattato, oppure la sua assenza (descriviAssenza; `aggregato` come li'). */
export function descriviImporto(importo: ImportoLike | null | undefined, aggregato = false): ImportoResa {
  if (importo?.valore != null) return { disponibile: true, testo: formatEuro(importo.valore) };
  return descriviAssenza(importo, aggregato);
}

/**
 * Un dato motivato in testo: il valore reso, oppure l'assenza col motivo fra parentesi (testoConNota), per le celle delle
 * tabelle equivalenti e le voci. Prima nel lib dell'istituzionale; lo usa anche il procedurale.
 */
export function testoMotivato<T>(dato: DatoMotivatoLike<T> | null | undefined, resa: (v: T) => string, aggregato = false): string {
  return dato?.valore != null ? resa(dato.valore) : testoConNota(descriviAssenza(dato, aggregato));
}

/**
 * L'assenza in una frase, per i KPI: "Non valorizzato: il dato non è presente nella fonte" (`aggregato` come in
 * descriviAssenza). Prima nel lib dell'istituzionale e, scritta di nuovo, nei KPI degli importi del finanziario.
 */
export function assenzaInFrase(dato: Pick<DatoMotivatoLike<unknown>, 'motivo' | 'fonte'> | null | undefined, aggregato = false): string {
  const r = descriviAssenza(dato, aggregato);
  return `${maiuscolaIniziale(r.testo)}${r.nota ? `: ${r.nota}` : ''}`;
}

/** Un totale su piu' interventi: il valore, oppure null col motivo in una frase. */
export interface TotaleMotivato {
  valore: number | null;
  motivo?: string;
}

interface RegoleTotale {
  /** Cosa vale l'insieme senza righe: lo zero vero (un conteggio di domande che non ci sono) o non calcolabile. */
  vuoto: 'zero' | 'non-calcolabile';
  /** Se mancano tutti per lo stesso motivo, aggiungerlo alla frase ("; non attribuibile (...)"). */
  conMotivo?: boolean;
}

/**
 * Totale di un dato motivato fra gli interventi, mai una somma parziale (regola dei totali del backend, SC-FI_DISTRIBUZIONE):
 * la somma al centesimo se ogni riga ha il valore; altrimenti null con "Non calcolabile: manca per 2 interventi (SRA01,
 * SRA16)" (i codici fino a tre). Prima scritta nel finanziario (totaleImporti) e, di nuovo, nella card dell'istituzionale
 * (review H4 della card della Home): l'insieme vuoto lo decide chi chiama.
 */
export function totaleMotivato<T>(righe: readonly T[], dato: (r: T) => DatoMotivatoLike<number> | null | undefined, codice: (r: T) => string, regole: RegoleTotale): TotaleMotivato {
  if (righe.length === 0) return regole.vuoto === 'zero' ? { valore: 0 } : { valore: null, motivo: 'Non calcolabile: nessun intervento nella selezione' };
  const somma = sommaSeCompleta(righe.map((r) => numeroDi(dato(r)?.valore)));
  if (somma !== null) return { valore: somma };
  const mancanti = righe.filter((r) => numeroDi(dato(r)?.valore) === null);
  const codici = mancanti.length <= 3 ? ` (${mancanti.map(codice).join(', ')})` : '';
  const motivi = new Set(mancanti.map((r) => dato(r)?.motivo ?? null));
  const motivo = regole.conMotivo && motivi.size === 1 ? `; ${testoConNota(descriviAssenza(dato(mancanti[0])))}` : '';
  return { valore: null, motivo: `Non calcolabile: manca per ${plurale(mancanti.length, 'intervento', 'interventi')}${codici}${motivo}` };
}
