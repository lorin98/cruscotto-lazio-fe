// dto.ts — forme minime dei DTO letti dalle funzioni pure del procedurale, con i nomi dei campi del contratto
// (TX-0024..TX-0029; TX-0030 e' del fisico dal 29/10/2026, TX-0031 e TX-0032 sono uscite il 10/12/2026) e TX-0020 (dal fisico). Sono strutturali (i layer puri non importano dal confine api/): ui/contratto.ts verifica a
// compilazione che ogni campo esista nel DTO generato, cosi' un campo rinominato nella spec ferma la compilazione invece
// di sparire in pagina. I conteggi e gli importi col motivo dell'assenza (ConteggioProcedurale, QuantitaProcedurale,
// Importo) sono DatoMotivatoLike dell'entity importo: il valore, oppure null col motivo (FONTE_NON_ATTIVA con la fonte
// attesa, NON_VALORIZZATO). Molti campi sono facoltativi nella spec: le funzioni pure li leggono come tali.
import type { DatoMotivatoLike } from '../../../entities/importo';
import type { UltimoDato } from '../../../shared/lib';

/** Perimetro di una risposta: REGIONALE, oppure ADA per le domande di un profilo ADA (i dati di programma restano regionali). */
export type Perimetro = 'REGIONALE' | 'ADA';
export type TipoDomanda = 'SOSTEGNO' | 'PAGAMENTO';

/** Un conteggio o un importo col motivo dell'assenza. */
export type Dato = DatoMotivatoLike<number>;

/** VoceStato: una voce di SR-01 col nome stabile; domande null con FONTE_NON_ATTIVA (IN_COMPILAZIONE senza fonte). */
export interface VoceStato {
  stato: string;
  descrizione: string;
  domande: number | null;
  domandeNonRilasciate: number;
  motivo: string | null;
  fonte: string | null;
}

/** AltroStato: uno stato che nessuna voce del catalogo abbina, col suo codice. */
export interface AltroStato {
  codice: string;
  descrizione: string | null;
  domande: number;
  domandeNonRilasciate: number;
}

/** DistribuzioneStati: le voci, gli altri stati, il totale e il di cui non rilasciate (senza stato: area programmazione). */
export interface Distribuzione {
  voci: VoceStato[];
  altriStati: AltroStato[];
  totale: number;
  domandeNonRilasciate: number;
  senzaStato: number;
}

/** StatiDomandeRiga di TX-0027 e TX-0028. */
export interface RigaStati {
  codiceIntervento?: string;
  stati?: Distribuzione;
}

/** StatiDomande di TX-0027 e TX-0028: una riga per intervento selezionato e il totale. */
export interface Stati {
  perimetro?: Perimetro;
  tipoDomanda?: TipoDomanda;
  righe?: RigaStati[];
  totale?: Distribuzione;
  /** NON_FILTRABILE_PER_ANNO col filtro anno: le domande non rilasciate non si contano (D-04 Rev. 7); null senza. */
  motivoNonRilasciate?: string | null;
}

/** DomandeAmmesseRiga di TX-0026. */
export interface RigaAmmesse {
  codiceIntervento: string;
  perimetroIntervento: string | null;
  attivato: boolean;
  domandeAmmesse: number;
  conAttoConcessione: Dato;
  importoRichiesto: Dato;
  contributoAmmesso: Dato;
  /** Richiesto meno ammesso delle ammesse con i due importi, sommato dal backend (RF019, D-03 Rev. 5). */
  deltaRichiestoAmmesso: Dato;
}

/** DomandeAmmesseTotale di TX-0026. */
export interface TotaleAmmesse {
  domandeAmmesse?: number;
  conAttoConcessione?: Dato;
  importoRichiesto?: Dato;
  contributoAmmesso?: Dato;
  deltaRichiestoAmmesso?: Dato;
  interventiAttivati?: number;
  interventiPerimetroUfficiale?: number;
}

/** DomandeAmmesse di TX-0026. */
export interface Ammesse {
  perimetro?: Perimetro;
  righe?: RigaAmmesse[];
  totale?: TotaleAmmesse;
}

/** RiepilogoProceduraleRiga di TX-0029: le misure di TX-0026 e le tre distribuzioni dell'intervento. */
export interface RigaRiepilogo {
  ammesse?: RigaAmmesse;
  statiAreaProgrammazione?: Distribuzione;
  statiSostegno?: Distribuzione;
  statiPagamento?: Distribuzione;
}

/** RiepilogoProceduraleTotale di TX-0029. */
export interface TotaleRiepilogo {
  ammesse?: TotaleAmmesse;
  statiAreaProgrammazione?: Distribuzione;
  statiSostegno?: Distribuzione;
  statiPagamento?: Distribuzione;
}

/** RiepilogoProcedurale di TX-0029. */
export interface Riepilogo {
  perimetro?: Perimetro;
  righe?: RigaRiepilogo[];
  totale?: TotaleRiepilogo;
  /** Come negli stati: NON_FILTRABILE_PER_ANNO col filtro anno (D-04 Rev. 7); null senza. */
  motivoNonRilasciate?: string | null;
}

/** StatoAreaProgrammazione di TX-0025: chiave da rimandare in ?stato=, descrizione, origine. */
export interface StatoArea {
  chiave: string;
  descrizione: string;
  origine: 'CATALOGO' | 'OSSERVATO' | 'SENZA_STATO';
}

/** StatiAreaProgrammazione di TX-0025. */
export interface ValoriStatiArea {
  perimetro?: 'REGIONALE';
  valori?: StatoArea[];
}

/** FiltriProcedurali di TX-0024: i valori dei filtri del programma e l'ultimo dato sincronizzato per flusso. */
export interface ValoriFiltri {
  perimetro?: 'REGIONALE';
  interventi?: { chiave?: string; descrizione?: string | null }[];
  obiettiviSpecifici?: { chiave?: string; descrizione?: string | null }[];
  obiettiviGenerali?: string[];
  obiettiviPolicy?: string[];
  ultimiDatiSincronizzati?: UltimoDato[];
  /** Gli anni di raccolta delle domande correnti, in ordine crescente (D-01 Rev. 3): le voci del filtro anno. */
  anniRaccolta?: number[];
}

/** Tipologia di una determina (D-13 del backend): dagli stati area programmazione di tutte le sue righe aperte. */
export type TipologiaDetermina = 'PRESENTAZIONE' | 'ISTRUTTORIA' | 'PRESENTAZIONE_E_ISTRUTTORIA' | 'AMMISSIBILITA' | 'ALTRO_ATTO';

/**
 * DeterminaDellaDomanda di TX-0020 (determine di una domanda, dal fisico col riallineamento degli ambiti del 29/10/2026;
 * a schede dal 24/12/2026, D-13): la tipologia dell'atto e, dalla riga della domanda, stato assegnato (codice), contributi,
 * responsabile del procedimento e ADA.
 */
export interface Determina {
  codice: string;
  data: string;
  fonteStatoAreaProgrammazione: boolean;
  fonteComparto: boolean;
  tipologia: TipologiaDetermina;
  statoAssegnato: string | null;
  contributoRichiesto: Dato;
  contributoAmmesso: Dato;
  responsabileProcedimento: string | null;
  adaRiferimento: string | null;
}

/** Un campo della domanda col motivo dell'assenza (protocollo AGEA, data di presentazione). */
export interface TestoMotivato {
  valore: string | null;
  motivo: string | null;
}

/**
 * DetermineDomanda di TX-0020: la determina corrente (oppure null con NON_VALORIZZATO), le determine valide (riga aperta),
 * il perimetro della risposta (REGIONALE, oppure ADA per il profilo ADA: le sole domande della sua area) e, dal 24/12/2026 (D-13),
 * protocollo AGEA e data di presentazione della domanda (CSR-DS; NON_VALORIZZATO se non li ha).
 */
export interface Determine {
  codiceABarre: string;
  tipoDomanda: string;
  domandaChiusa: boolean;
  perimetro: Perimetro;
  protocolloAgea: TestoMotivato;
  dataPresentazione: TestoMotivato;
  corrente: { valore: Determina | null; motivo: string | null };
  elenco: Determina[];
}
