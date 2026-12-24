// dto.ts — forme minime dei DTO letti dalle funzioni pure (builder dei grafici, aggregati), con i nomi dei campi del contratto. Sono strutturali (i layer puri
// non importano dal confine api/): ui/contratto.ts verifica a compilazione che ogni campo esista nel DTO generato.
import type { ImportoLike } from '../../../entities/importo';

type Importo = ImportoLike | null;

/** Riga di SpesaPerIntervento (TX-0002). */
export interface RigaSpesa {
  codiceIntervento?: string;
  dotazioneSpesaPubblica?: Importo;
  pagamentiTotali?: Importo;
  /** Impegnato di spesa pubblica (rilevato piu' stimato) e la parte stimata: i sei box della panoramica (R03). */
  impegnatoSpesaPubblica?: Importo;
  impegnatoStimato?: Importo;
  /** D-18 (24/12/2026): di cui trascinamenti PSR 2014-2020 dell'impegnato. */
  impegnatoTrascinamenti?: Importo;
  /** D-18: di cui top-up dell'impegnato (la quota impegnata della panoramica lo toglie, decisione D2 del 24/12/2026). */
  impegnatoTopUp?: Importo;
}

/** Riga di RiepilogoFinanziario (TX-0011). */
export interface RigaRiepilogo {
  codiceIntervento?: string;
  dotazioneSpesaPubblica?: Importo;
  risorseQuotaFeasr?: Importo;
  importoStanziato?: Importo;
  impegnatoCofinanziatoFeasr?: Importo;
  impegnatoCofinanziatoFeasrENon?: Importo;
  pagamentiNettoRettifiche?: Importo;
  dotazioneResiduaSuImpegni?: Importo;
  dotazioneResiduaSuPagamenti?: Importo;
  /** Revisioni del 31/10/2026 (R08, R04): pagato lordo, rettifiche da togliere, di cui stimato dell'impegnato. */
  pagamentiLordi?: Importo;
  importoRettifiche?: Importo;
  impegnatoStimato?: Importo;
  /** L'indicatore delle rettifiche (null = fonte non attiva) e le righe: "Con rettifiche" di Tutte le voci (V1-07). */
  conRettifiche?: boolean | null;
  rettifiche?: readonly unknown[] | null;
  /** D-18 (24/12/2026): top-up, trascinamenti, pagato per quota e per tipologia di finanziamento. */
  dotazioneTopUp?: Importo;
  impegnatoTopUp?: Importo;
  impegnatoTrascinamenti?: Importo;
  pagatoQuotaFeasr?: Importo;
  pagatoQuotaNazionale?: Importo;
  pagatoQuotaRegionale?: Importo;
  pagatoTopUp?: Importo;
  pagatoAiutiRegionali?: Importo;
  pagatoTrascinamenti?: Importo;
  /** D-17: le azioni dell'intervento. */
  azioni?: readonly AzioneRiepilogo[];
}

/** Un'azione dell'intervento nel riepilogo (D-17): codice (null = senza azione o non attribuibile) e misure per domanda. */
export interface AzioneRiepilogo {
  codiceAzione?: string | null;
  domandePresentate?: number;
  impegnatoCofinanziatoFeasrENon?: Importo;
  impegnatoStimato?: Importo;
  pagamentiLordi?: Importo;
}

/** Riga di DomandePerAnno (TX-0008): annoRaccolta = campagna, altrimenti anno di rilascio della domanda di sostegno; null senza nessuno dei due. */
export interface RigaDomandeAnno {
  annoRaccolta?: number | null;
  primaAnnualita?: number | null;
  altreAnnualita?: number | null;
  nonClassificate?: number | null;
  totali?: number | null;
}

/** Riga di ImportiPerAnno (TX-0010). */
export interface RigaImportiAnno {
  annoRaccolta?: number | null;
  importoStanziato?: Importo;
  importoAmmesso?: Importo;
  importoDecretato?: Importo;
  domandeSenzaAmmesso?: number | null;
}

/**
 * DomandeSigc (TX-0012): lo stato di pagamento dagli importi della domanda (ASR2-20) in cinque voci esclusive che sommano
 * alle presentate (D-09 Rev. 4).
 */
export interface DomandeSigcLike {
  presentate?: number | null;
  pagate?: number | null;
  pagateInParte?: number | null;
  daPagare?: number | null;
  senzaImporti?: number | null;
  ammessoEPagatoZero?: number | null;
}

/**
 * ImportiSigc (TX-0013): somme per domanda, con ammesso = pagato + ancoraDaPagare - pagatoOltreAmmesso sulle domande con
 * entrambi gli importi; domandeSenza conta le domande senza uno dei tre importi (somme parziali dichiarate).
 */
export interface ImportiSigcLike {
  richiesto?: Importo;
  ammesso?: Importo;
  pagato?: Importo;
  ancoraDaPagare?: Importo;
  pagatoOltreAmmesso?: Importo;
  domandeSenza?: { richiesto?: number | null; ammesso?: number | null; pagato?: number | null } | null;
}

/** ResiduoSuImpegni (TX-0006). */
export interface ResiduoSuImpegniLike {
  dotazioneSpesaPubblica?: Importo;
  importoImpegnato?: Importo;
  dotazioneResidua?: Importo;
  /** Di cui stimato (revisioni del 31/10/2026, R04): il ramo dell'impegnato stimato del flusso. */
  impegnatoStimato?: Importo;
}

/** AvanzamentoPagamenti (TX-0005). */
export interface AvanzamentoPagamentiLike {
  pagamentiTotali?: Importo;
  impegnatoDaPagare?: Importo;
}

/** ResiduoSuPagamenti (TX-0007). */
export interface ResiduoSuPagamentiLike {
  dotazioneSpesaPubblica?: Importo;
  pagamentiNettoRettifiche?: Importo;
  dotazioneResidua?: Importo;
}

/** DistribuzioneDotazione (TX-0003). */
export interface DistribuzioneDotazioneLike {
  dotazioneSpesaPubblica?: Importo;
  quotaFeasr?: Importo;
  quotaNonFeasr?: Importo;
  /** D-18 (24/12/2026): top-up degli interventi (Allegato V del PSP) e totale delle risorse (dotazione + top-up). */
  importoTopUp?: Importo;
  totaleRisorse?: Importo;
}

/** MonitoraggioRiserva (TX-0014): utilizzo progressivo con data ISO AAAA-MM-GG. */
export interface RiservaLike {
  importoAccumulato?: number | null;
  /** Revisioni del 31/10/2026 (R17): montante dei pagamenti, quote della riserva (5%) e del residuo (2%) e loro natura. */
  montantePagamenti?: number | null;
  quotaRiserva?: number | null;
  quotaResiduo?: number | null;
  naturaRiserva?: string | null;
  naturaResiduo?: string | null;
  /**
   * Revisioni del 15/12/2026 (D-14 del backend, mail Deloitte/Regione del 14/12/2026): utilizzi per quota (RISERVA = 5%,
   * RESIDUO = 2%) con il riferimento (DGR) e il cumulato della quota.
   */
  utilizzoProgressivo?: Array<{ data?: string | null; quota?: 'RISERVA' | 'RESIDUO'; riferimento?: string | null; importo?: number | null; cumulato?: number | null }> | null;
  /** Residuo al 2% assegnato e i suoi utilizzi, la soglia della seconda linea del grafico (D-14). */
  importoResiduoDisponibile?: number | null;
  importoUtilizzatoResiduo?: number | null;
  /** Le finestre degli utilizzi dal backend (D-14 d): la fine del residuo dipende da un parametro ed e' la fine dell'asse. */
  utilizzoDal?: string;
  utilizzoAl?: string;
  residuoDal?: string;
  residuoAl?: string;
  /** Percentuali d'uso del backend (0-100, due decimali), le stesse dei riquadri e del file (review step9 J5). */
  percentualeUtilizzoRiserva?: number | null;
  percentualeUtilizzoResiduo?: number | null;
}
