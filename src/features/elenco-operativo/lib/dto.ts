// dto.ts — forme minime dei DTO letti dalle funzioni pure, con i nomi dei campi del contratto (TX-0056..TX-0060). Sono
// strutturali (i layer puri non importano dal confine api/): ui/contratto.ts verifica a compilazione che ogni campo
// esista nel DTO generato.
import type { DatoMotivatoLike, ImportoLike } from '../../../entities/importo';

type Importo = ImportoLike | null;

/**
 * Dato col motivo dell'assenza ma senza la fonte: superfici (NON_VALORIZZATO) e responsabile del procedimento (NON_ESPOSTO).
 * E' il DatoMotivatoLike dell'entity con valore e motivo obbligatori (review delta 21/10 passata 2 H3: non piu' omonimo del
 * componente ValoreMotivato di entities/importo).
 */
export type DatoSenzaFonte<T> = Required<Pick<DatoMotivatoLike<T>, 'valore' | 'motivo'>>;

/** Somma di un importo sulle domande che lo hanno, col numero di quelle che non lo hanno (SommaElenco). */
export interface Somma {
  totale?: Importo;
  senzaValore?: number;
}

/** DomandaElenco (D-03): una riga dell'elenco e la domanda della scheda. */
export interface Domanda {
  codiceABarre?: string;
  tipo?: string;
  cuaa?: string | null;
  denominazione?: string | null;
  codiceIntervento?: string;
  annoRaccolta?: number | null;
  primaAnnualita?: boolean | null;
  sigc?: boolean;
  statoCodice?: string | null;
  statoDescrizione?: string | null;
  statoProgrammazione?: string | null;
  provincia?: string | null;
  enteDelegato?: string | null;
  richiesto?: Importo;
  ammesso?: Importo;
  pagato?: Importo;
  ancoraDaPagare?: Importo;
  liquidato?: Importo;
  recuperato?: Importo;
  attoConcessioneNumero?: string | null;
  attoConcessioneData?: string | null;
  anomalie?: number;
  superficieSostegno?: DatoSenzaFonte<number>;
  superficiePagamento?: DatoSenzaFonte<number>;
  // note del 09/12/2026 (P4, P5, P7; D-03 Rev. 6 del backend): la determina aperta piu' recente e il comparto della domanda
  determinaCodice?: string | null;
  determinaData?: string | null;
  responsabileProcedimento?: DatoSenzaFonte<string>;
  provinciaDetermina?: string | null;
  adaDetermina?: string | null;
  compartoCodice?: string | null;
  compartoDescrizione?: string | null;
  // revisioni della riunione del 18/12/2026 (D-03 Rev. 7 del backend): numero di annualita' (null per le NO SIGC), punteggi
  // del report CSR-DS col motivo dell'assenza, codice della tipologia di finanziamento della V30
  numeroAnnualita?: number | null;
  punteggioAutovalutazione?: DatoSenzaFonte<number>;
  punteggioIstruttoria?: DatoSenzaFonte<number>;
  tipologiaFinanziamento?: string | null;
}

/** PagamentoElenco (D-07): una riga corrente degli elenchi di liquidazione. */
export interface Pagamento {
  decreto?: string;
  protocollo?: string | null;
  dataAutorizzazione?: string | null;
  tipologiaElenco?: string | null;
  tipologiaPagamento?: string | null;
  codiceABarre?: string;
  tipoDomanda?: string;
  cuaa?: string | null;
  denominazione?: string | null;
  codiceIntervento?: string;
  esito?: string;
  importoDecretato?: Importo;
  importoPagato?: Importo;
  quotaFeasr?: Importo;
  quotaNazionale?: Importo;
  quotaRegionale?: Importo;
  motiviEsclusione?: string[];
  domandaCorrente?: boolean;
  // D-07 Rev. 3 del backend (review step11 J23): il testo della fonte ("Co-Finanziato", "PSP Programmazione 2023/2027"...), null senza
  tipologiaFinanziamento?: string | null;
  programmazione?: string | null;
}

/** VoceRipartizione: una voce delle ripartizioni del sinottico. */
export interface Voce {
  chiave?: string;
  descrizione?: string | null;
  domande?: number;
}

/**
 * VoceAnnoAnnualita (D-05 Rev. 4 del backend): una voce della ripartizione per anno di raccolta (aaaa o SENZA) e annualita'
 * (il numero, ALTRE o SENZA), con presentate, pagate e somme degli importi.
 */
export interface VoceAnnoAnnualita {
  anno?: string;
  annualita?: string;
  domande?: number;
  presentate?: number;
  pagate?: number;
  richiesto?: Somma;
  ammesso?: Somma;
  pagato?: Somma;
}

/** SinotticoElenco (D-05): aggregati dell'intero insieme filtrato. */
export interface Sinottico {
  domande?: number;
  sostegno?: number;
  pagamento?: number;
  presentate?: number;
  sigc?: number;
  /** Presentate senza presenza SIGC: presentate = sigc + presentateNoSigc (D-05 Rev. 4). */
  presentateNoSigc?: number;
  beneficiari?: number;
  richiesto?: Somma;
  ammesso?: Somma;
  pagato?: Somma;
  ancoraDaPagare?: Somma;
  liquidato?: Importo;
  recuperato?: Importo;
  quotaPagata?: number | null;
  // stato di pagamento: cinque voci esclusive che sommano alle domande (D-05 Rev. 3 del backend)
  pagate?: number;
  pagateInParte?: number;
  daPagare?: number;
  senzaImporti?: number;
  ammessoEPagatoZero?: number;
  perStato?: Voce[];
  perIntervento?: Voce[];
  perAnno?: Voce[];
  perAnnoAnnualita?: VoceAnnoAnnualita[];
}

/** TotaliPagamenti (D-07): totali dell'insieme filtrato dei pagamenti, importi delle righe PAGATA. */
export interface Totali {
  pagate?: number;
  escluse?: number;
  importoDecretato?: Somma;
  importoPagato?: Importo;
  quotaFeasr?: Importo;
  quotaNazionale?: Importo;
  quotaRegionale?: Importo;
}

/** VoceFiltro e StatoSianElenco: un valore dei filtri con la descrizione. */
export interface VoceValore {
  chiave?: string;
  codice?: string;
  descrizione?: string | null;
  /** Solo per gli interventi: SIGC o NO_SIGC (revisioni del 31/10/2026, D-12 Rev.); null se non classificato. */
  perimetro?: string | null;
}

/** ValoriFiltriElenco (D-08): valori dei filtri nel perimetro del chiamante. */
export interface Valori {
  interventi?: VoceValore[];
  obiettiviSpecifici?: VoceValore[];
  obiettiviGenerali?: string[];
  obiettiviPolicy?: string[];
  azioniPortanti?: VoceValore[];
  stati?: VoceValore[];
  statiProgrammazione?: string[];
  province?: string[];
  enti?: string[];
  anni?: number[];
  /** Numeri di annualita' presenti nel perimetro (D-08 Rev. 4). */
  numeriAnnualita?: number[];
  decreti?: string[];
  tipi?: string[];
}

/** TrancheDiPagamento (D-06 Rev. 3): il pagato di una tipologia di pagamento; null = tipologia non indicata. */
export interface Tranche {
  tipologiaPagamento?: string | null;
  pagamenti?: number;
  pagato?: Importo;
}

/** PagatoPerTranche (D-06 Rev. 3): le sole tipologie presenti, col numero dei pagamenti e il totale. */
export interface PagatoPerTranche {
  voci?: Tranche[];
  pagamenti?: number;
  totale?: Importo;
}

/** DomandaRettificata (D-06 Rev. 3): consultabile solo se corrente e nel perimetro; altrimenti il solo codice. */
export interface Rettifica {
  codiceABarre?: string;
  tipo?: string | null;
  consultabile?: boolean;
}

/** DomandaCheRettifica (D-06 Rev. 3): una domanda del perimetro che indica questa come rettificata. */
export interface Riferimento {
  codiceABarre?: string;
  tipo?: string;
}
