// viste.ts — viste per ambito dell'elenco delle domande (D-1 di MIN-20261012, OP-EO-02), PURO: cambiano le colonne della
// tabella, gli indicatori e i grafici del sinottico, mai le righe (stessi criteri, stesso insieme). La vista non e' un
// parametro del contratto: resta nel browser e un link condiviso apre la vista generale.

export type IdVista = 'generale' | 'finanziario' | 'procedurale' | 'fisico' | 'istituzionale';

/** Colonne della tabella delle domande (campi di DomandaElenco, con l'atto di concessione in una colonna sola). */
export type ColonnaDomanda =
  | 'codiceABarre'
  | 'tipo'
  | 'cuaa'
  | 'denominazione'
  | 'codiceIntervento'
  | 'annoRaccolta'
  | 'primaAnnualita'
  | 'sigc'
  | 'statoDescrizione'
  | 'statoProgrammazione'
  | 'attoConcessione'
  | 'anomalie'
  | 'provincia'
  | 'enteDelegato'
  | 'richiesto'
  | 'ammesso'
  | 'pagato'
  | 'ancoraDaPagare'
  | 'liquidato'
  | 'recuperato'
  | 'superficieSostegno'
  | 'superficiePagamento'
  // note del 09/12/2026 (P4, P5, P7): dalla determina aperta piu' recente e il comparto della domanda (TX-0056, D-03 Rev. 6)
  | 'determina'
  | 'dataDetermina'
  | 'comparto'
  | 'responsabile'
  | 'provinciaDetermina'
  | 'adaDetermina'
  // revisioni della riunione del 18/12/2026 (F4, F8; D-03 Rev. 7 del backend): a scelta, nascoste di partenza in ogni vista
  | 'tipologiaFinanziamento'
  | 'punteggioAutovalutazione'
  | 'punteggioIstruttoria';

/** Indicatori del sinottico (campi di SinotticoElenco). */
export type Indicatore =
  | 'domande'
  | 'presentate'
  | 'beneficiari'
  | 'esitiPagamento'
  | 'richiesto'
  | 'ammesso'
  | 'pagato'
  | 'ancoraDaPagare'
  | 'liquidato'
  | 'recuperato'
  | 'quotaPagata'
  // note di revisione del 17/11/2026: le quattro somme della domanda in una card a punti elenco (vista generale)
  | 'riepilogoImporti';

/** Grafici del sinottico (ripartizioni di SinotticoElenco). */
export type GraficoSinottico = 'perStato' | 'perIntervento' | 'perAnno';

/**
 * Card del sinottico a tutta larghezza sotto i grafici (revisioni della riunione del 18/12/2026, F3): domande per anno di
 * raccolta e annualita' (perAnnoAnnualita di TX-0057, D-05 Rev. 4 del backend).
 */
export type CardSinottico = 'perAnnoAnnualita';

export interface Vista {
  id: IdVista;
  etichetta: string;
  colonne: readonly ColonnaDomanda[];
  indicatori: readonly Indicatore[];
  grafici: readonly GraficoSinottico[];
  /** Card a tutta larghezza sotto i grafici (assente = nessuna). */
  card?: readonly CardSinottico[];
}

/** Le cinque viste del wireframe approvato (flusso domande), nell'ordine delle schede. */
export const VISTE: readonly Vista[] = [
  {
    id: 'generale',
    etichetta: 'Generale',
    // note del 09/12/2026 (P4, P5, P7; scelta D4): determina, data, comparto e responsabile dopo lo Stato SIAN
    colonne: ['codiceABarre', 'tipo', 'cuaa', 'denominazione', 'codiceIntervento', 'annoRaccolta', 'statoDescrizione', 'determina', 'dataDetermina', 'comparto', 'responsabile', 'provincia', 'richiesto', 'ammesso', 'pagato'],
    // note di revisione del 17/11/2026 (punto 6): quattro card a punti elenco
    indicatori: ['domande', 'beneficiari', 'esitiPagamento', 'riepilogoImporti'],
    grafici: ['perStato', 'perIntervento'],
    card: ['perAnnoAnnualita'],
  },
  {
    id: 'finanziario',
    etichetta: 'Finanziario',
    colonne: ['codiceABarre', 'denominazione', 'codiceIntervento', 'annoRaccolta', 'primaAnnualita', 'sigc', 'richiesto', 'ammesso', 'pagato', 'ancoraDaPagare', 'liquidato', 'recuperato'],
    indicatori: ['richiesto', 'ammesso', 'pagato', 'ancoraDaPagare', 'liquidato', 'recuperato', 'quotaPagata'],
    // F3: la card per anno e annualita' prende il posto di "Domande per anno di raccolta"
    grafici: [],
    card: ['perAnnoAnnualita'],
  },
  {
    id: 'procedurale',
    etichetta: 'Procedurale',
    // note del 09/12/2026 (P4, P5, P7; scelta D4): tutte e sei le colonne della determina e del comparto
    colonne: ['codiceABarre', 'tipo', 'denominazione', 'codiceIntervento', 'statoDescrizione', 'statoProgrammazione', 'determina', 'dataDetermina', 'comparto', 'responsabile', 'provinciaDetermina', 'adaDetermina', 'attoConcessione', 'anomalie', 'enteDelegato'],
    indicatori: ['domande', 'presentate', 'beneficiari'],
    grafici: ['perStato'],
  },
  {
    id: 'fisico',
    etichetta: 'Fisico',
    colonne: ['codiceABarre', 'denominazione', 'codiceIntervento', 'annoRaccolta', 'superficieSostegno', 'superficiePagamento'],
    indicatori: ['domande', 'beneficiari'],
    grafici: [],
  },
  {
    id: 'istituzionale',
    etichetta: 'Istituzionale',
    colonne: ['codiceABarre', 'tipo', 'denominazione', 'codiceIntervento', 'annoRaccolta', 'primaAnnualita', 'provincia', 'enteDelegato'],
    indicatori: ['domande', 'presentate', 'beneficiari'],
    grafici: ['perIntervento'],
  },
];

/** La vista con quell'id, altrimenti la generale (un valore sconosciuto non rompe la pagina). */
export function vistaDi(id: string | null | undefined): Vista {
  return VISTE.find((v) => v.id === id) ?? VISTE[0];
}

/** Campo dell'ordinamento lato server per ogni colonna ordinabile delle domande (D-04); le altre non si ordinano. */
export const ORDINAMENTO_COLONNA: Partial<Record<ColonnaDomanda, string>> = {
  codiceABarre: 'codiceABarre',
  tipo: 'tipo',
  cuaa: 'cuaa',
  denominazione: 'denominazione',
  codiceIntervento: 'intervento',
  annoRaccolta: 'anno',
  statoDescrizione: 'stato',
  provincia: 'provincia',
  enteDelegato: 'ente',
  richiesto: 'richiesto',
  ammesso: 'ammesso',
  pagato: 'pagato',
  ancoraDaPagare: 'ancoraDaPagare',
  liquidato: 'liquidato',
};

/** Colonne dei pagamenti (campi di PagamentoElenco): visibili di partenza e a scelta dal bottone "Colonne". */
export type ColonnaPagamento =
  | 'decreto'
  | 'dataAutorizzazione'
  | 'codiceABarre'
  | 'cuaa'
  | 'denominazione'
  | 'codiceIntervento'
  | 'esito'
  | 'importoDecretato'
  | 'importoPagato'
  | 'protocollo'
  | 'tipologiaElenco'
  | 'tipologiaPagamento'
  // D-07 Rev. 3 del backend (F4): la tipologia di finanziamento visibile dopo l'Esito, la programmazione a scelta
  | 'tipologiaFinanziamento'
  | 'programmazione'
  | 'tipoDomanda'
  | 'quotaFeasr'
  | 'quotaNazionale'
  | 'quotaRegionale'
  | 'motiviEsclusione';

export const COLONNE_PAGAMENTI_VISIBILI: readonly ColonnaPagamento[] = [
  'decreto',
  'dataAutorizzazione',
  'codiceABarre',
  'cuaa',
  'denominazione',
  'codiceIntervento',
  'esito',
  'tipologiaFinanziamento',
  'importoDecretato',
  'importoPagato',
];
export const COLONNE_PAGAMENTI_A_SCELTA: readonly ColonnaPagamento[] = [
  'protocollo',
  'tipologiaElenco',
  'tipologiaPagamento',
  'programmazione',
  'tipoDomanda',
  'quotaFeasr',
  'quotaNazionale',
  'quotaRegionale',
  'motiviEsclusione',
];

/** Campo dell'ordinamento lato server per le colonne ordinabili dei pagamenti (D-04). */
export const ORDINAMENTO_COLONNA_PAGAMENTI: Partial<Record<ColonnaPagamento, string>> = {
  decreto: 'decreto',
  dataAutorizzazione: 'dataAutorizzazione',
  codiceABarre: 'codiceABarre',
  denominazione: 'denominazione',
  codiceIntervento: 'intervento',
  importoPagato: 'importoPagato',
  importoDecretato: 'importoDecretato',
};
