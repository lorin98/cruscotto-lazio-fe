// entities/filtri — public API (barrel): i filtri sulle dimensioni del programma (intervento, OS, OG, OP, azione portante)
// comuni ai report del finanziario, del fisico e dell'istituzionale (lib nell'indirizzo, regola dell'azione senza legame
// e bozza del pannello, gruppi del pannello, pannello con le voci di TX-0060, pannello della pagina col focus dopo
// "Applica i filtri"), i valori dei filtri letti da TX-0060 dell'elenco operativo, condivisi dalle feature che ne
// compongono il pannello (elenco operativo, fisico, istituzionale), l'impaginazione dei report coi filtri del programma
// nella barra (istituzionale e fisico, review del riallineamento FIS-05) e la pagina del dettaglio dell'intervento col
// codice del percorso non valido (istituzionale e procedurale).
export { useValoriFiltri } from './api';
export type { ValoriFiltriElenco, VoceFiltro } from './api';
export {
  AZIONE_NON_APPLICATA,
  CHIAVI_FILTRO,
  ETICHETTE_FILTRO,
  MAX_VALORI_FILTRO,
  codiceDelPercorso,
  conFamiglia,
  conFamiglieNellaBarra,
  descrizioneIntervento,
  FAMIGLIA_ALTRO,
  famigliaIntervento,
  filtriAttivi,
  filtriDaRicerca,
  filtriNellaBarra,
  interventiPerFamiglia,
  ricercaDaFiltri,
  ricercaDeiSoliFiltri,
  rigaDellIntervento,
  sceltaFamiglia,
  senzaAzioneSeNonDisponibile,
  senzaValore,
  tipoIntervento,
  valoreFiltroValido,
  vociDelPannello,
} from './lib/programma';
export type { ChiaveFiltro, Filtri, FiltroAttivo, FiltroNellaBarra, ValoriProgramma } from './lib/programma';
export {
  ETICHETTA_ANNO_RACCOLTA,
  PARAMETRO_ANNO_RACCOLTA,
  annoDiRaccoltaValido,
  anniDaRicerca,
  anniNumerici,
  ricercaDegliAnni,
  testoAnni,
} from './lib/annoRaccolta';
export { GruppiProgramma } from './ui/GruppiProgramma';
export { GruppoAnnoRaccolta } from './ui/GruppoAnnoRaccolta';
export type { PropsGruppoAnnoRaccolta } from './ui/GruppoAnnoRaccolta';
export { ID_TITOLO_INTERVENTO, InterventoNonValido } from './ui/InterventoNonValido';
export { PaginaReportProgramma } from './ui/PaginaReportProgramma';
export type { PaginaDelReport, RispostaReportProgramma } from './ui/PaginaReportProgramma';
export { PannelloFiltriProgramma } from './ui/PannelloFiltriProgramma';
export type { PropsPannelloProgramma } from './ui/PannelloFiltriProgramma';
export { useBozzaFiltri, useFiltriProgrammaNellIndirizzo } from './ui/useFiltriProgrammaNellIndirizzo';
export type { LetturaValoriFiltri, ParametriFiltriNellIndirizzo } from './ui/useFiltriProgrammaNellIndirizzo';
export { usePannelloConFocus } from './ui/usePannelloConFocus';
export { ValoriFiltriNonDisponibili } from './ui/ValoriFiltriNonDisponibili';
export type { PannelloAperto } from './ui/usePannelloConFocus';
