// voci.ts — testi PURI delle schede di sola lettura (zero React): voci delle anteprime di una riga, badge e sopratitolo
// della testata della scheda, dati della sintesi. I componenti li rendono come liste di definizioni senza logica.
import { formatDate } from '../../../shared/lib';
import type { ImportoLike } from '../../../entities/importo';
import type { Domanda, PagatoPerTranche, Pagamento } from './dto';
import {
  NESSUNA_DETERMINA,
  cellaImporto,
  etichettaEsito,
  etichettaTipo,
  importoConNota,
  perimetroDellaRisposta,
  testoAnnualita,
  testoAnno,
  testoProgrammazione,
  testoPunteggio,
  testoSigc,
  testoTipologiaFinanziamento,
  testoAtto,
  testoComparto,
  testoResponsabile,
  testoSuperficie,
} from './formato';

export type VoceTesto = readonly [termine: string, valore: string];

/** "AZIENDA AGRICOLA ROSSI (RSSMRA80A01H501U)", con la denominazione mancante dichiarata. */
export function testoBeneficiario(r: { denominazione?: string | null; cuaa?: string | null }): string {
  const nome = r.denominazione ?? 'denominazione non valorizzata';
  return r.cuaa ? `${nome} (${r.cuaa})` : nome;
}

/** Stato SIAN in parole (descrizione dell'anagrafica, altrimenti il codice), "senza stato" se manca. */
export function testoStatoSian(d: Pick<Domanda, 'statoDescrizione' | 'statoCodice'>): string {
  return d.statoDescrizione ?? d.statoCodice ?? 'senza stato';
}

export function testoStatoProgrammazione(d: Pick<Domanda, 'statoProgrammazione'>): string {
  return d.statoProgrammazione ?? 'senza stato';
}

/** Voci dell'anteprima di una domanda (drawer della riga). */
export function vociAnteprimaDomanda(d: Domanda): VoceTesto[] {
  return [
    ['Tipo', etichettaTipo(d.tipo)],
    ['Beneficiario', testoBeneficiario(d)],
    // revisioni della riunione del 18/12/2026: "SRA01 - 2025, 1a annualità (SIGC)"
    ['Intervento e anno', `${d.codiceIntervento ?? ''} - ${testoAnno(d.annoRaccolta)}, ${testoAnnualita(d)}${d.sigc == null ? '' : ` (${testoSigc(d.sigc)})`}`],
    ['Stato SIAN e area programmazione', `${testoStatoSian(d)} - ${testoStatoProgrammazione(d)}`],
    ['Ammesso', cellaImporto(d.ammesso)],
    ['Pagato', cellaImporto(d.pagato)],
    ['Ancora da pagare', cellaImporto(d.ancoraDaPagare)],
    ['Anomalie', d.anomalie ? String(d.anomalie) : 'nessuna'],
    // note del 09/12/2026 (P7, scelta D5): il blocco della determina aperta piu' recente e il comparto della domanda
    ['Determina', testoDeterminaAnteprima(d)],
    ['Comparto', testoComparto(d)],
  ];
}

/**
 * La determina aperta piu' recente in una riga dell'anteprima: "G1 del 10/02/2025 - Ammessa; responsabile Funzionario A;
 * provincia LT, ADA ADA LATINA" (wireframe domande del 10/12/2026), "nessuna determina aperta" senza. Il responsabile non
 * esposto (OP-008) non compare.
 */
export function testoDeterminaAnteprima(d: Domanda): string {
  if (!d.determinaCodice) return `${NESSUNA_DETERMINA} aperta`;
  const testa = [d.determinaCodice, d.determinaData ? `del ${formatDate(d.determinaData)}` : null].filter(Boolean).join(' ');
  const parti = [`${testa} - ${testoStatoProgrammazione(d)}`];
  if (d.responsabileProcedimento?.motivo !== 'NON_ESPOSTO') parti.push(`responsabile ${d.responsabileProcedimento?.valore ?? testoResponsabile(d.responsabileProcedimento)}`);
  const luogo = [d.provinciaDetermina ? `provincia ${d.provinciaDetermina}` : null, d.adaDetermina ? `ADA ${d.adaDetermina}` : null].filter(Boolean).join(', ');
  if (luogo) parti.push(luogo);
  return parti.join('; ');
}

/** Voci dell'anteprima di una riga di pagamento; l'esito dice in testo se la domanda e' chiusa. */
export function vociAnteprimaPagamento(p: Pagamento): VoceTesto[] {
  const voci: VoceTesto[] = [
    ['Beneficiario', testoBeneficiario(p)],
    ['Domanda', `${etichettaTipo(p.tipoDomanda)} ${p.codiceABarre ?? ''}, intervento ${p.codiceIntervento ?? ''}`],
    ['Esito', etichettaEsito(p.esito, p.domandaCorrente !== false)],
    ['Data di autorizzazione', formatDate(p.dataAutorizzazione) || 'non indicata'],
    ['Elenco di liquidazione', `${p.decreto ?? ''}, protocollo elenco ${p.protocollo ?? 'non indicato'}, tipologia ${testoTipologia(p)}`],
    // D-07 Rev. 3 (F4 e trascinamenti): "Co-Finanziato - PSP Programmazione 2023/2027"
    ['Finanziamento e programmazione', `${testoTipologiaFinanziamento(p.tipologiaFinanziamento)} - ${testoProgrammazione(p.programmazione)}`],
    ['Decretato', cellaImporto(p.importoDecretato)],
    ['Pagato', cellaImporto(p.importoPagato)],
    ['Quote FEASR, nazionale, regionale', `${cellaImporto(p.quotaFeasr)} - ${cellaImporto(p.quotaNazionale)} - ${cellaImporto(p.quotaRegionale)}`],
  ];
  const motivi = p.motiviEsclusione ?? [];
  return motivi.length > 0 ? [...voci, ['Motivi di esclusione', motivi.join(', ')]] : voci;
}

/** Tipologia dell'elenco e del pagamento della riga, oppure "non indicata" (wireframe dell'anteprima: "tipologia saldo"). */
function testoTipologia(p: Pick<Pagamento, 'tipologiaElenco' | 'tipologiaPagamento'>): string {
  const t = [p.tipologiaElenco, p.tipologiaPagamento].filter(Boolean);
  return t.length > 0 ? t.join(', ') : 'non indicata';
}

/** Badge della testata della scheda (in testo: il colore non e' mai l'unico canale). Il perimetro solo se la risposta lo
 *  porta: mai uno dichiarato per difetto (review v1 A-08). */
export function badgeDellaDomanda(d: Domanda, perimetro: string | null | undefined): string[] {
  const p = perimetroDellaRisposta(perimetro);
  return [
    d.cuaa ? `CUAA ${d.cuaa}` : 'CUAA non valorizzato',
    `Stato SIAN: ${testoStatoSian(d)}`,
    `Area programmazione: ${testoStatoProgrammazione(d)}`,
    testoSigc(d.sigc ?? false),
    // revisioni della riunione del 18/12/2026: "Campagna 2025, 1a annualità" (le NO SIGC hanno l'anno di raccolta)
    `${d.sigc ? 'Campagna' : 'Anno'} ${testoAnno(d.annoRaccolta)}, ${testoAnnualita(d)}`,
    ...(p ? [`Perimetro: ${p}`] : []),
  ];
}

/** "Domanda di pagamento 54230000001 - SRA01 Produzione integrata". */
export function sopratitoloDomanda(d: Domanda, descrizioneIntervento: string | null | undefined): string {
  return `Domanda di ${etichettaTipo(d.tipo).toLowerCase()} ${d.codiceABarre ?? ''} - ${d.codiceIntervento ?? ''} ${descrizioneIntervento ?? ''}`.trim();
}

/**
 * Dati della sintesi della scheda, esclusa la domanda di sostegno (che e' un link). `attoConcessioneDisponibile` di TX-0060:
 * "nessun atto" solo se vero; falso, l'assenza con la fonte (review delta 21/10 X2, F1); assente (TX-0060 non letto) "non
 * disponibile" (passata 2 V1). Vedi testoAtto.
 */
export function vociSintesi(
  d: Domanda,
  scheda: { descrizioneIntervento?: string | null; compartoCodice?: string | null; compartoDescrizione?: string | null; aggregatoComparti?: string | null },
  { attoConcessioneDisponibile }: { attoConcessioneDisponibile?: boolean } = {},
): VoceTesto[] {
  return [
    ['Intervento', `${d.codiceIntervento ?? ''} - ${scheda.descrizioneIntervento ?? 'descrizione non disponibile'}`],
    ['Comparto', scheda.compartoCodice ? `${scheda.compartoCodice} - ${scheda.compartoDescrizione ?? ''}`.trim() : 'non indicato'],
    ['Aggregato dei comparti', scheda.aggregatoComparti ?? 'non indicato'],
    ['Provincia ed ente delegato', `${d.provincia ?? 'non indicata'} - ${d.enteDelegato ?? 'non indicato'}`],
    ['Atto di concessione', testoAtto(d.attoConcessioneNumero, d.attoConcessioneData, attoConcessioneDisponibile)],
    ['Superficie (sostegno / pagamento)', `${testoSuperficie(d.superficieSostegno)} / ${testoSuperficie(d.superficiePagamento)}`],
    ['Importi della domanda', `richiesto ${importoConNota(d.richiesto)}; ammesso ${importoConNota(d.ammesso)}`],
    // revisioni della riunione del 18/12/2026 (F4, F8; D-06 Rev. 3 del backend)
    ['Tipologia di finanziamento', testoTipologiaFinanziamento(d.tipologiaFinanziamento)],
    ["Punteggio dichiarato in autovalutazione / istruttoria di ammissibilità", `${testoPunteggio(d.punteggioAutovalutazione)} / ${testoPunteggio(d.punteggioIstruttoria)}`],
  ];
}

/**
 * Una riga della tabella del pagato per tranche: la voce, i pagamenti e il pagato. Il pagato e' l'Importo del backend (senza
 * valore col motivo resta un'assenza, mai uno zero: review step9 J25); zero solo per una tranche fissa che il backend non manda.
 */
export interface RigaTranche {
  voce: string;
  pagamenti: number;
  pagato: ImportoLike | null | undefined;
}

/** Il pagato di una tranche fissa assente: nessun pagamento, quindi zero euro (non un dato mancante). */
const ZERO: ImportoLike = { valore: 0, motivo: null };

/** Le tre tranche che ci sono sempre, anche a zero (wireframe dettaglio-domanda, M1): il codice in maiuscolo e la voce. */
const TRANCHE_FISSE: ReadonlyArray<readonly [string, string]> = [
  ['ANTICIPO', 'Anticipo'],
  ['SAL', 'Acconti (SAL)'],
  ['SALDO', 'Saldo'],
];

/**
 * Le righe del pagato per tranche (D-06 Rev. 3 del backend): Anticipo, Acconti (SAL) e Saldo sempre, completati con gli zeri
 * (il backend manda solo le tipologie presenti), poi le altre tipologie nell'ordine del backend, poi "tipologia non
 * indicata"; vuoto se la domanda non ha pagamenti (la card lo dice).
 */
export function righeTranche(
  p: PagatoPerTranche | null | undefined,
): { righe: RigaTranche[]; pagamenti: number; totale: ImportoLike | null | undefined } | null {
  const voci = p?.voci ?? [];
  if (voci.length === 0) return null;
  const chiave = (t: string | null | undefined) => (t ?? '').trim().toUpperCase();
  const fisse = TRANCHE_FISSE.map(([codice, voce]) => {
    const v = voci.find((x) => chiave(x.tipologiaPagamento) === codice);
    return v ? { voce, pagamenti: v.pagamenti ?? 0, pagato: v.pagato } : { voce, pagamenti: 0, pagato: ZERO };
  });
  const codiciFissi = new Set(TRANCHE_FISSE.map(([c]) => c));
  const altre = voci
    .filter((x) => x.tipologiaPagamento != null && !codiciFissi.has(chiave(x.tipologiaPagamento)))
    .map((x) => ({ voce: x.tipologiaPagamento ?? '', pagamenti: x.pagamenti ?? 0, pagato: x.pagato }));
  const senza = voci.filter((x) => x.tipologiaPagamento == null).map((x) => ({ voce: 'tipologia non indicata', pagamenti: x.pagamenti ?? 0, pagato: x.pagato }));
  return { righe: [...fisse, ...altre, ...senza], pagamenti: p?.pagamenti ?? 0, totale: p?.totale };
}
