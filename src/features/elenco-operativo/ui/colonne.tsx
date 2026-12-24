// colonne — colonne delle due tabelle dell'interrogazione (wireframe domande e pagamenti): titolo, resa della cella dai
// formati puri di lib/ (un importo assente dice il motivo, mai zero) e campo dell'ordinamento lato server (D-04). Le viste
// per ambito scelgono quali colonne mostrare (lib/viste), qui solo come si rendono. L'atto di concessione senza la sua
// fonte (TX-0060) e' un'assenza con la fonte, in testo come le altre assenze della tabella (testoAtto), mai "nessun atto".
import { formatDate, formatNumber } from '../../../shared/lib';
import type { ColonnaServer } from '../../../shared/ui';
import type { DomandaElenco, PagamentoElenco } from '../api';
import {
  cellaDetermina,
  cellaImporto,
  cellaResponsabile,
  etichettaEsito,
  etichettaTipo,
  testoAnno,
  testoAnnualita,
  testoAtto,
  testoComparto,
  testoProgrammazione,
  testoPunteggio,
  testoSigc,
  testoSuperficie,
  testoTipologiaFinanziamento,
} from '../lib/formato';
import { COLONNE_PAGAMENTI_A_SCELTA, COLONNE_PAGAMENTI_VISIBILI, ORDINAMENTO_COLONNA, ORDINAMENTO_COLONNA_PAGAMENTI } from '../lib/viste';
import type { ColonnaDomanda, ColonnaPagamento } from '../lib/viste';

type Def<T> = Omit<ColonnaServer<T>, 'chiave' | 'ordinamento'>;

const DOMANDE: Record<ColonnaDomanda, Def<DomandaElenco>> = {
  codiceABarre: { titolo: 'Codice a barre', resa: (d) => d.codiceABarre ?? '' },
  tipo: { titolo: 'Tipo', resa: (d) => etichettaTipo(d.tipo) },
  cuaa: { titolo: 'CUAA', resa: (d) => d.cuaa ?? 'non valorizzato' },
  denominazione: { titolo: 'Denominazione', resa: (d) => d.denominazione ?? 'non valorizzata' },
  codiceIntervento: { titolo: 'Intervento', resa: (d) => d.codiceIntervento ?? '' },
  annoRaccolta: { titolo: 'Anno', resa: (d) => testoAnno(d.annoRaccolta) },
  // revisioni della riunione del 18/12/2026: il numero di annualita' (F3) e SIGC o NO SIGC per domanda (P11)
  primaAnnualita: { titolo: 'Annualità', resa: (d) => testoAnnualita(d) },
  sigc: { titolo: 'SIGC/NO SIGC', resa: (d) => testoSigc(d.sigc) },
  statoDescrizione: { titolo: 'Stato SIAN', resa: (d) => d.statoDescrizione ?? d.statoCodice ?? 'senza stato' },
  statoProgrammazione: { titolo: 'Stato area programmazione', resa: (d) => d.statoProgrammazione ?? 'senza stato' },
  attoConcessione: { titolo: 'Atto di concessione', resa: (d) => testoAtto(d.attoConcessioneNumero, d.attoConcessioneData) },
  anomalie: { titolo: 'Anomalie', numerica: true, resa: (d) => formatNumber(d.anomalie ?? 0) },
  provincia: { titolo: 'Provincia', resa: (d) => d.provincia ?? '' },
  enteDelegato: { titolo: 'Ente delegato', resa: (d) => d.enteDelegato ?? '' },
  richiesto: { titolo: 'Richiesto', numerica: true, resa: (d) => cellaImporto(d.richiesto) },
  ammesso: { titolo: 'Ammesso', numerica: true, resa: (d) => cellaImporto(d.ammesso) },
  pagato: { titolo: 'Pagato', numerica: true, resa: (d) => cellaImporto(d.pagato) },
  ancoraDaPagare: { titolo: 'Ancora da pagare', numerica: true, resa: (d) => cellaImporto(d.ancoraDaPagare) },
  liquidato: { titolo: 'Liquidato', numerica: true, resa: (d) => cellaImporto(d.liquidato) },
  recuperato: { titolo: 'Recuperato', numerica: true, resa: (d) => cellaImporto(d.recuperato) },
  superficieSostegno: { titolo: 'Superficie di sostegno', numerica: true, resa: (d) => testoSuperficie(d.superficieSostegno) },
  superficiePagamento: { titolo: 'Superficie di pagamento', numerica: true, resa: (d) => testoSuperficie(d.superficiePagamento) },
  // note del 09/12/2026 (P4, P5, P7): non ordinabili (nessun campo in ORDINAMENTO_COLONNA)
  determina: { titolo: 'Determina', resa: (d) => cellaDetermina(d, d.determinaCodice) },
  dataDetermina: { titolo: 'Data determina', resa: (d) => cellaDetermina(d, d.determinaData ? formatDate(d.determinaData) : null) },
  comparto: { titolo: 'Comparto', resa: (d) => testoComparto(d) },
  responsabile: { titolo: 'Responsabile del procedimento', resa: (d) => cellaResponsabile(d) },
  provinciaDetermina: { titolo: 'Provincia della determina', resa: (d) => cellaDetermina(d, d.provinciaDetermina) },
  adaDetermina: { titolo: 'ADA della determina', resa: (d) => cellaDetermina(d, d.adaDetermina) },
  // F4, F8 (D-03 Rev. 7): non ordinabili; il punteggio assente dice "non valorizzato", mai zero
  tipologiaFinanziamento: { titolo: 'Tipologia di finanziamento', resa: (d) => testoTipologiaFinanziamento(d.tipologiaFinanziamento) },
  punteggioAutovalutazione: { titolo: 'Punteggio dichiarato in autovalutazione', numerica: true, resa: (d) => testoPunteggio(d.punteggioAutovalutazione) },
  punteggioIstruttoria: { titolo: "Punteggio istruttoria di ammissibilità", numerica: true, resa: (d) => testoPunteggio(d.punteggioIstruttoria) },
};

/**
 * Cella dell'atto di concessione: senza l'atto e senza la fonte (review delta 21/10 X2, F1) l'assenza con la fonte, in
 * testo come le altre assenze della tabella e come la sintesi della scheda (review delta 21/10 passata 2 V4).
 */
const resaAtto = (fonteAttiva: boolean | undefined) => (d: DomandaElenco) => testoAtto(d.attoConcessioneNumero, d.attoConcessioneData, fonteAttiva);

/**
 * Colonne delle domande per la vista per ambito: quelle della vista, nel suo ordine e visibili (la prima, intestazione di
 * riga, fissa), poi le altre colonne di DomandaElenco nascoste, che l'utente mostra dal bottone "Colonne" (RA002: scelta
 * delle colonne visibili; review v1 V-01). La vista e' l'insieme di partenza, non un limite. `attoConcessioneDisponibile`:
 * quello di TX-0060, assente finche' non e' letto (in attesa, in errore, senza il grant): allora l'atto mancante dice
 * "non disponibile", mai "nessun atto" (testoAtto; review delta 21/10 passata 2 V1).
 */
export function colonneDomande(chiavi: readonly ColonnaDomanda[], { attoConcessioneDisponibile }: { attoConcessioneDisponibile?: boolean } = {}): ColonnaServer<DomandaElenco>[] {
  const def: Record<ColonnaDomanda, Def<DomandaElenco>> = { ...DOMANDE, attoConcessione: { ...DOMANDE.attoConcessione, resa: resaAtto(attoConcessioneDisponibile) } };
  const visibili = chiavi.map((chiave, k) => ({ chiave, ordinamento: ORDINAMENTO_COLONNA[chiave], ...def[chiave], ...(k === 0 ? { fissa: true } : { nascosta: false }) }));
  const altre = (Object.keys(def) as ColonnaDomanda[])
    .filter((c) => !chiavi.includes(c))
    .map((chiave) => ({ chiave, ordinamento: ORDINAMENTO_COLONNA[chiave], ...def[chiave], nascosta: true }));
  return [...visibili, ...altre];
}

/** Titolo della colonna di un campo dell'ordinamento lato server (l'ordinamento attivo si dichiara col titolo). */
export function titoloDelCampo(elenco: 'domande' | 'pagamenti', campo: string): string {
  if (elenco === 'domande') {
    const c = (Object.keys(ORDINAMENTO_COLONNA) as ColonnaDomanda[]).find((k) => ORDINAMENTO_COLONNA[k] === campo);
    return c ? DOMANDE[c].titolo : campo;
  }
  const c = (Object.keys(ORDINAMENTO_COLONNA_PAGAMENTI) as ColonnaPagamento[]).find((k) => ORDINAMENTO_COLONNA_PAGAMENTI[k] === campo);
  return c ? PAGAMENTI[c].titolo : campo;
}

const PAGAMENTI: Record<ColonnaPagamento, Def<PagamentoElenco>> = {
  decreto: { titolo: 'Decreto', resa: (p) => p.decreto ?? '' },
  dataAutorizzazione: { titolo: 'Data di autorizzazione', resa: (p) => formatDate(p.dataAutorizzazione) },
  codiceABarre: { titolo: 'Codice a barre', resa: (p) => p.codiceABarre ?? '' },
  cuaa: { titolo: 'CUAA', resa: (p) => p.cuaa ?? 'non valorizzato' },
  denominazione: { titolo: 'Denominazione', resa: (p) => p.denominazione ?? 'non valorizzata' },
  codiceIntervento: { titolo: 'Intervento', resa: (p) => p.codiceIntervento ?? '' },
  esito: { titolo: 'Esito', resa: (p) => etichettaEsito(p.esito, p.domandaCorrente !== false) },
  importoDecretato: { titolo: 'Decretato', numerica: true, resa: (p) => cellaImporto(p.importoDecretato) },
  importoPagato: { titolo: 'Pagato', numerica: true, resa: (p) => cellaImporto(p.importoPagato) },
  protocollo: { titolo: 'Protocollo elenco', resa: (p) => p.protocollo ?? '' },
  tipologiaElenco: { titolo: 'Tipologia di elenco', resa: (p) => p.tipologiaElenco ?? '' },
  tipologiaPagamento: { titolo: 'Tipologia di pagamento', resa: (p) => p.tipologiaPagamento ?? '' },
  tipologiaFinanziamento: { titolo: 'Tipologia di finanziamento', resa: (p) => testoTipologiaFinanziamento(p.tipologiaFinanziamento) },
  programmazione: { titolo: 'Programmazione', resa: (p) => testoProgrammazione(p.programmazione) },
  tipoDomanda: { titolo: 'Tipo di domanda', resa: (p) => etichettaTipo(p.tipoDomanda) },
  quotaFeasr: { titolo: 'Quota FEASR', numerica: true, resa: (p) => cellaImporto(p.quotaFeasr) },
  quotaNazionale: { titolo: 'Quota nazionale', numerica: true, resa: (p) => cellaImporto(p.quotaNazionale) },
  quotaRegionale: { titolo: 'Quota regionale', numerica: true, resa: (p) => cellaImporto(p.quotaRegionale) },
  motiviEsclusione: { titolo: 'Motivi di esclusione', resa: (p) => (p.motiviEsclusione ?? []).join(', ') },
};

/** Colonne dei pagamenti: quelle visibili di partenza (la prima fissa) e quelle a scelta dal bottone "Colonne". */
export function colonnePagamenti(): ColonnaServer<PagamentoElenco>[] {
  const visibili = COLONNE_PAGAMENTI_VISIBILI.map((chiave, k) => ({ chiave, ordinamento: ORDINAMENTO_COLONNA_PAGAMENTI[chiave], ...PAGAMENTI[chiave], ...(k === 0 ? { fissa: true } : { nascosta: false }) }));
  const aScelta = COLONNE_PAGAMENTI_A_SCELTA.map((chiave) => ({ chiave, ordinamento: ORDINAMENTO_COLONNA_PAGAMENTI[chiave], ...PAGAMENTI[chiave], nascosta: true }));
  return [...visibili, ...aScelta];
}
