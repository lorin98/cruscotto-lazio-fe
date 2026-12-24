// contratto.ts — controlli STATICI (solo tipi, nessun codice a runtime) tra le forme scritte a mano nei layer puri
// (lib/dto.ts) e i DTO della spec sigillata di TX-0056..TX-0060: se la spec rinomina un campo, la compilazione fallisce
// invece di mostrare "non disponibile" ovunque. Sta in ui/ perche' i layer puri non importano dal confine api/.
import type {
  DomandaCheRettifica,
  DomandaElenco,
  DomandaRettificata,
  PagamentoElenco,
  PagatoPerTranche as PagatoPerTrancheDto,
  PunteggioElenco,
  ResponsabileProcedimento,
  SinotticoElenco,
  SommaElenco,
  SuperficieElenco,
  TotaliPagamenti,
  TrancheDiPagamento,
  ValoriFiltriElenco,
  VoceAnnoAnnualita as VoceAnnoAnnualitaDto,
  VoceFiltro,
  VoceRipartizione,
} from '../api';
import type {
  DatoSenzaFonte,
  Domanda,
  Pagamento,
  PagatoPerTranche,
  Rettifica,
  Riferimento,
  Sinottico,
  Somma,
  Totali,
  Tranche,
  Valori,
  Voce,
  VoceAnnoAnnualita,
  VoceValore,
} from '../lib/dto';

type Uguali<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
/** Ogni campo della forma scritta a mano esiste nel DTO (la forma puo' leggerne solo una parte). */
type Contenuta<Forma, Dto> = [Exclude<keyof Forma, keyof Dto>] extends [never] ? true : false;

export const CONTRATTO_DOMANDA: Contenuta<Domanda, DomandaElenco> = true;
export const CONTRATTO_PAGAMENTO: Contenuta<Pagamento, PagamentoElenco> = true;
export const CONTRATTO_SINOTTICO: Contenuta<Sinottico, SinotticoElenco> = true;
export const CONTRATTO_SOMMA: Contenuta<Somma, SommaElenco> = true;
export const CONTRATTO_TOTALI: Contenuta<Totali, TotaliPagamenti> = true;
export const CONTRATTO_VOCE: Contenuta<Voce, VoceRipartizione> = true;
export const CONTRATTO_VALORI: Contenuta<Valori, ValoriFiltriElenco> = true;
export const CONTRATTO_VOCE_FILTRO: Contenuta<VoceFiltro, VoceValore> = true;
export const CONTRATTO_SUPERFICIE: Uguali<keyof SuperficieElenco, keyof DatoSenzaFonte<number>> = true;
export const CONTRATTO_RESPONSABILE: Uguali<keyof ResponsabileProcedimento, keyof DatoSenzaFonte<string>> = true;
// revisioni della riunione del 18/12/2026 (D-03 Rev. 7, D-05 Rev. 4, D-06 Rev. 3 del backend)
export const CONTRATTO_PUNTEGGIO: Uguali<keyof PunteggioElenco, keyof DatoSenzaFonte<number>> = true;
export const CONTRATTO_VOCE_ANNO_ANNUALITA: Contenuta<VoceAnnoAnnualita, VoceAnnoAnnualitaDto> = true;
export const CONTRATTO_TRANCHE: Contenuta<Tranche, TrancheDiPagamento> = true;
export const CONTRATTO_PAGATO_PER_TRANCHE: Contenuta<PagatoPerTranche, PagatoPerTrancheDto> = true;
export const CONTRATTO_RETTIFICA: Contenuta<Rettifica, DomandaRettificata> = true;
export const CONTRATTO_RIFERIMENTO: Contenuta<Riferimento, DomandaCheRettifica> = true;
