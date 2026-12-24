// grafici/ — builder PURI delle opzioni ECharts dei report del finanziario (UI v2), uno per report, sulle primitive del
// kit (shared/lib/grafici). Ogni builder restituisce le opzioni oppure il motivo per cui il grafico non si disegna, la
// tabella equivalente (sempre) e le voci omesse: un importo assente non diventa mai uno zero, si omette e si dichiara.
// Deterministici: niente orologio ne' casualita'. Per il drill-down i dati per intervento portano il codice.
export type * from '../dto';
export { PAGAMENTI_LORDI, PAGAMENTI_LORDI_BREVE, PAGATO_LORDO_SULLA_DOTAZIONE, TOP_UP_FONTE_NON_ATTIVA, conTopUp, graficoAvanzamento, graficoDotazionePagamenti, graficoFamiglie, notaTopUpBarre } from './spesa';
export type { RigaDotazionePagato } from './spesa';
export { VOCI_DOMANDE_SIGC, graficoDomandeSigc, graficoImportiSigc } from './sigc';
export { ANNUALITA_DOMANDE, CAPTION_CLASSI, CAPTION_IMPORTI_CLASSI, COLONNE_IMPORTI_PER_ANNO, IMPORTI_PER_ANNO, IMPORTI_VOCE, TITOLO_ANNO_DI_RACCOLTA, TITOLO_SENZA_AMMESSO, cellaClasse, cellaTotaleClassi, graficoDomandePerAnno, graficoImportiPerAnno, tabellaImportiPerClasse } from './domande';
export { MOTIVO_IMPEGNATO_OLTRE_DOTAZIONE, MOTIVO_STANZIATO_OLTRE_DOTAZIONE, SOTTOTITOLO_GAUGE_PAGAMENTI, TITOLO_GAUGE_PAGAMENTI, TOP_UP, graficoPagatoNetto, graficoPartiImporto, graficoQuotaFeasr, graficoSankey, sottotitoloFlusso } from './avanzamento';
export { graficoBarreIntervento, sottotitoloBarreIntervento, vociIntervento } from './intervento';
export { graficoUtilizzoRiserva, letturaUtilizzoRiserva } from './riserva';
