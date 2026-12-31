// formato.ts — resa PURA dei campi dell'elenco operativo (zero React): importi col motivo dell'assenza (mai uno zero),
// somme del sinottico con le domande senza importo, etichette dei codici del contratto, superfici e responsabile del
// procedimento col loro motivo, atto di concessione ("nessun atto" solo con la fonte attiva, altrimenti l'assenza).
import { ANNO_ASSENTE, ANNO_SENZA, ETICHETTE_ANNUALITA, ETICHETTE_ESITO_PAGAMENTO, ETICHETTE_ESITO_RIGA, ETICHETTE_TIPO_DOMANDA, etichettaTipoDomanda, testoNumeroAnnualita } from '../../../entities/domanda';
import { descriviAssenza, descriviImporto, testoConNota } from '../../../entities/importo';
import type { ImportoLike } from '../../../entities/importo';
import { ettari, formatDate, formatEuro, formatNumber, formatPercentuale, importoBreve, plurale, testoPerimetro } from '../../../shared/lib';
import type { DatoSenzaFonte, Somma } from './dto';

/** Cella di un Importo di una domanda: euro, oppure l'assenza con il motivo ("non valorizzato"). */
export function cellaImporto(importo: ImportoLike | null | undefined): string {
  return descriviImporto(importo).testo;
}

/** L'assenza di un campo della determina, come nella pagina Determine del procedurale (31/12/2026). */
export const NON_INDICATO_NELLA_DETERMINA = 'non indicato nella determina';

/**
 * Cella di un importo di una determina nella scheda (31/12/2026): l'importo, oppure "non indicato nella determina" quando la
 * determina non lo riporta, come nella pagina Determine del procedurale; un altro motivo d'assenza resta quello di cellaImporto.
 */
export function cellaImportoDetermina(importo: ImportoLike | null | undefined): string {
  if (importo?.valore == null && (importo?.motivo == null || importo.motivo === 'NON_VALORIZZATO')) return NON_INDICATO_NELLA_DETERMINA;
  return cellaImporto(importo);
}

/** Importo con la nota dell'assenza, per la scheda e l'anteprima: "non valorizzato (il dato non è presente nella fonte)". */
export function importoConNota(importo: ImportoLike | null | undefined): string {
  return testoConNota(descriviImporto(importo));
}

/**
 * Somma del sinottico o dei totali: il totale delle domande che hanno l'importo e quante non lo hanno (D-05). Il totale e'
 * assente solo se manca su tutte le domande: allora "non valorizzato". `unita`: cosa si conta (domande, righe).
 */
export function testoSomma(somma: Somma | null | undefined, unita: readonly [string, string] = ['domanda', 'domande']): { valore: string; nota?: string } {
  const valore = somma?.totale?.valore != null ? formatEuro(somma.totale.valore) : descriviImporto(somma?.totale).testo;
  const senza = somma?.senzaValore ?? 0;
  return senza > 0 ? { valore, nota: `${plurale(senza, unita[0], unita[1])} senza importo` } : { valore };
}

/**
 * La somma del sinottico in forma compatta su una riga (R09, revisioni del 31/10/2026: "12,3 M€" da un milione in su) col
 * valore pieno per i lettori di schermo e il suggerimento; l'assenza resta col suo motivo.
 */
export function testoSommaCompatta(somma: Somma | null | undefined, unita: readonly [string, string] = ['domanda', 'domande']): { valore: string; pieno?: string; nota?: string } {
  const pieno = testoSomma(somma, unita);
  const v = somma?.totale?.valore;
  return v == null ? pieno : { ...pieno, valore: importoBreve(v), pieno: formatEuro(v) };
}

type SommeDelSinottico = Partial<Record<'richiesto' | 'ammesso' | 'pagato' | 'ancoraDaPagare', Somma | null>>;

/**
 * La nota del riepilogo degli importi (note di revisione del 17/11/2026, punto 6): le somme sono delle domande che hanno
 * l'importo (D-05), quindi la nota dice quante non lo hanno, per importo e solo se ce ne sono (scelta dell'utente del
 * 18/11/2026: mai una somma parziale taciuta). Undefined se tutte le domande hanno i quattro importi.
 */
export function testoSenzaImporto(s: SommeDelSinottico): string | undefined {
  const voci = (
    [
      ['richiesto', s.richiesto],
      ['ammesso', s.ammesso],
      ['pagato', s.pagato],
      ['da pagare', s.ancoraDaPagare],
    ] as const
  ).flatMap(([voce, somma]) => ((somma?.senzaValore ?? 0) > 0 ? [`${voce} ${formatNumber(somma?.senzaValore)}`] : []));
  return voci.length > 0 ? `Somme delle domande con l'importo: senza importo ${voci.join(', ')}` : undefined;
}

/** Un importo in forma compatta col valore pieno (R09); l'assenza col suo motivo. */
export function importoCompatto(importo: ImportoLike | null | undefined): { valore: string; pieno?: string } {
  const v = importo?.valore;
  return v == null ? { valore: cellaImporto(importo) } : { valore: importoBreve(v), pieno: formatEuro(v) };
}

/** Motivo dell'assenza di un aggregato del sinottico (D-05 Rev. 1 del backend): non e' il "non valorizzato" della domanda. */
const MOTIVI_AGGREGATO: Readonly<Record<'liquidato' | 'recuperato', string>> = {
  liquidato: "un pagamento dell'insieme non ha l'importo",
  recuperato: "un recupero dell'insieme non ha l'importo",
};

/**
 * Liquidato o recuperato del sinottico: la somma, oppure "non calcolabile" col motivo dell'aggregato (un elemento
 * dell'insieme senza importo rende assente la somma, D-05 Rev. 1), mai zero (review v1 V-10).
 */
export function testoAggregato(importo: ImportoLike | null | undefined, campo: 'liquidato' | 'recuperato'): { valore: string; pieno?: string; nota?: string } {
  // forma compatta su una riga col valore pieno (R09)
  if (importo?.valore != null) return { valore: importoBreve(importo.valore), pieno: formatEuro(importo.valore) };
  return { valore: 'non calcolabile', nota: MOTIVI_AGGREGATO[campo] };
}

/**
 * Il perimetro della risposta in parole (pill, badge, intestazione dei PNG), con testoPerimetro del kit; null se la
 * risposta non lo porta o ne porta uno sconosciuto. Nome proprio, non quello del kit (review H9 del procedurale: prima un
 * omonimo con un altro contratto e un alias del kit).
 */
export function perimetroDellaRisposta(perimetro: string | null | undefined): string | null {
  return perimetro === 'ADA' || perimetro === 'REGIONALE' ? testoPerimetro(perimetro) : null;
}

/** Quota pagata sull'ammesso (percentuale gia' calcolata dal server), oppure "non calcolabile". */
export function testoQuotaPagata(quota: number | null | undefined): string {
  return quota == null ? 'non calcolabile' : formatPercentuale(quota);
}

/** "Sostegno", "Pagamento"; un codice nuovo resta il codice (vocabolario della domanda, condiviso col procedurale). */
export const etichettaTipo = etichettaTipoDomanda;

const ESITI: Record<string, string> = ETICHETTE_ESITO_RIGA;
/** Esito della riga di elenco; per una domanda chiusa lo dice in testo (non solo col colore). */
export function etichettaEsito(esito: string | null | undefined, domandaCorrente = true): string {
  const e = esito ? (ESITI[esito] ?? esito) : '';
  return domandaCorrente ? e : `${e} (domanda chiusa)`;
}

/**
 * Le annualita' del filtro dell'elenco: quelle del vocabolario della domanda, con "Senza annualità" al posto di "Non
 * classificate" (revisioni della riunione del 18/12/2026, wireframe domande: le NO SIGC non hanno annualita'; stesso valore
 * NON_CLASSIFICATE). Il vocabolario condiviso col finanziario non cambia.
 */
const ANNUALITA_DELL_ELENCO: Readonly<Record<string, string>> = { ...ETICHETTE_ANNUALITA, NON_CLASSIFICATE: 'Senza annualità' };

/** Valori dei filtri codificati del contratto, con l'etichetta da mostrare. */
export const ETICHETTE_VALORI: Partial<Record<string, Record<string, string>>> = {
  tipo: ETICHETTE_TIPO_DOMANDA,
  annualita: ANNUALITA_DELL_ELENCO,
  pagamento: ETICHETTE_ESITO_PAGAMENTO,
  esito: ETICHETTE_ESITO_RIGA,
  anno: { [ANNO_SENZA]: ANNO_ASSENTE.breve },
  stato: { SENZA_STATO: 'Senza stato SIAN' },
  statoProgrammazione: { SENZA_STATO: 'Senza stato area programmazione' },
};

/** Anno di raccolta, oppure "senza anno" (D-09 di finanziario: campagna, altrimenti anno di rilascio). */
export function testoAnno(anno: number | null | undefined): string {
  return anno == null ? ANNO_ASSENTE.breve.toLowerCase() : String(anno);
}

/** "1a annualità", "2a annualità"...: il numero di annualita' della domanda (D-02 Rev. 8), la regola di entities/domanda (J8). */
export { testoNumeroAnnualita } from '../../../entities/domanda';

/**
 * L'annualita' della domanda (revisioni della riunione del 18/12/2026, D-03 Rev. 7): il numero ("1a annualità"), "altre
 * annualità" per una SIGC che non e' la prima ma senza il numero, "senza annualità" altrimenti (le NO SIGC non hanno
 * annualita': conta solo l'anno). Una prima annualita' senza numero e' la 1a, come per il backend.
 */
export function testoAnnualita(d: { numeroAnnualita?: number | null; primaAnnualita?: boolean | null }): string {
  if (d.numeroAnnualita != null) return testoNumeroAnnualita(d.numeroAnnualita);
  if (d.primaAnnualita === true) return testoNumeroAnnualita(1);
  return d.primaAnnualita === false ? 'altre annualità' : 'senza annualità';
}

/** SIGC o NO SIGC della domanda (presenza negli scarichi SIGC, D-12; revisione del procedurale del 22/12/2026, P11). */
export function testoSigc(sigc: boolean | null | undefined): string {
  if (sigc == null) return '';
  return sigc ? 'SIGC' : 'NO SIGC';
}

/**
 * La tipologia di finanziamento col testo della fonte che manda il backend ("Co-Finanziato", "Top-up", "Aiuti regionali
 * aggiuntivi", oppure "Altro (testo della fonte non conservato)": D-03 Rev. 7, D-07 Rev. 3, review step11 J23), "non indicata" senza.
 */
export function testoTipologiaFinanziamento(testo: string | null | undefined): string {
  return testo || 'non indicata';
}

/** La programmazione della riga di elenco col testo della fonte ("PSP Programmazione 2023/2027", ...), "non indicata" senza. */
export function testoProgrammazione(testo: string | null | undefined): string {
  return testo || 'non indicata';
}

/**
 * Un punteggio del report CSR-DS con due decimali ("78,50"), oppure "non valorizzato": le domande SIGC e quelle di
 * pagamento non lo hanno, e non e' mai zero (D-03 Rev. 7 del backend).
 */
export function testoPunteggio(p: DatoSenzaFonte<number> | null | undefined): string {
  return p?.valore == null ? 'non valorizzato' : p.valore.toLocaleString('it-IT', { useGrouping: true, minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Superficie in ettari con la resa unica del kit (ettari: due decimali, "12,40 ha" come il wireframe approvato della scheda;
 * decisione D2 del 22/10/2026), oppure l'assenza col motivo (mai zero).
 */
export function testoSuperficie(s: DatoSenzaFonte<number> | null | undefined): string {
  if (s?.valore != null) return ettari(s.valore);
  return 'non valorizzata';
}

/** Il testo di una cella dell'elenco senza determina aperta (note del 09/12/2026, wireframe domande). */
export const NESSUNA_DETERMINA = 'nessuna determina';

/** Il comparto della domanda, "codice - descrizione" (RF022), "non valorizzato" senza. */
export function testoComparto(d: { compartoCodice?: string | null; compartoDescrizione?: string | null }): string {
  if (!d.compartoCodice) return 'non valorizzato';
  return d.compartoDescrizione ? `${d.compartoCodice} - ${d.compartoDescrizione}` : d.compartoCodice;
}

/**
 * Una cella della determina aperta piu' recente (TX-0056, D-03 Rev. 6): "nessuna determina" senza, "non indicata" se la
 * determina non ha il dato.
 */
export function cellaDetermina(d: { determinaCodice?: string | null }, valore: string | null | undefined): string {
  if (!d.determinaCodice) return NESSUNA_DETERMINA;
  return valore ?? 'non indicata';
}

/**
 * Il responsabile del procedimento come cella dell'elenco (RF023, OP-008): "non esposto" ai profili senza l'area
 * procedurale (anche senza determina: il backend non dice se c'e'), "nessuna determina", altrimenti il nominativo o la
 * sua assenza nella determina.
 */
export function cellaResponsabile(d: { determinaCodice?: string | null; responsabileProcedimento?: DatoSenzaFonte<string> | null }): string {
  if (d.responsabileProcedimento?.motivo === 'NON_ESPOSTO') return 'non esposto';
  if (!d.determinaCodice) return NESSUNA_DETERMINA;
  return d.responsabileProcedimento?.valore ?? NON_INDICATO_NELLA_DETERMINA;
}

/**
 * Nominativo del responsabile del procedimento (OP-008): ai profili senza l'area procedurale il backend lo manda null con
 * NON_ESPOSTO; senza nominativo nella determina, NON_VALORIZZATO.
 */
export function testoResponsabile(r: DatoSenzaFonte<string> | null | undefined): string {
  if (r?.valore) return r.valore;
  if (r?.motivo === 'NON_ESPOSTO') return "riservato ai profili dell'area procedurale";
  return NON_INDICATO_NELLA_DETERMINA;
}

/**
 * L'atto di concessione quando la sua fonte non e' attiva: nessuna domanda del database ha l'atto (TX-0060
 * attoConcessioneDisponibile falso; D4 e D-02 Rev. 5-6 del backend). E' un'assenza con la fonte ATTO_CONCESSIONE, resa
 * come quella di un importo (review delta 21/10 X2, decisione F1 dell'utente).
 */
const ATTO_FONTE_NON_ATTIVA = { motivo: 'FONTE_NON_ATTIVA', fonte: 'ATTO_CONCESSIONE' } as const;

/**
 * Una domanda senza l'atto, secondo `fonteAttiva` (attoConcessioneDisponibile di TX-0060), in tre stati (review delta 21/10
 * passata 2 V1, decisione dell'utente del 21/10/2026). Vero: "nessun atto". Falso: l'assenza con la fonte, "non disponibile
 * (fonte atto di concessione non attiva)", perche' "nessun atto" sarebbe un "no" inventato (F1). Assente, cioe' TX-0060
 * non letto (in attesa, in errore, senza il grant): l'assenza senza motivo, "non disponibile"; lo stato ignoto non vale
 * mai come fonte attiva.
 */
function senzaAtto(fonteAttiva: boolean | undefined): string {
  if (fonteAttiva === true) return 'nessun atto';
  return testoConNota(descriviAssenza(fonteAttiva === false ? ATTO_FONTE_NON_ATTIVA : undefined));
}

/** Atto di concessione: "AC-1 del 01/03/2025", solo il numero, solo la data; senza l'atto vedi senzaAtto. */
export function testoAtto(numero: string | null | undefined, data: string | null | undefined, fonteAttiva?: boolean): string {
  if (numero && data) return `${numero} del ${formatDate(data)}`;
  if (numero) return numero;
  if (data) return `del ${formatDate(data)}`;
  return senzaAtto(fonteAttiva);
}

/**
 * Conteggio dal vivo del pannello dei filtri (review v1 V-03): mentre arriva la risposta dei criteri nuovi (dati
 * precedenti come segnaposto) dice "Conteggio in corso", mai il numero vecchio come se fosse di questi filtri.
 */
export function testoConteggio(n: number | null | undefined, unita: readonly [string, string], { inAggiornamento, inErrore = false }: { inAggiornamento: boolean; inErrore?: boolean }): string {
  if (inAggiornamento) return 'Conteggio in corso…';
  if (n == null) return inErrore ? 'Conteggio non disponibile' : 'Conteggio in corso…';
  return `${formatNumber(n)} ${n === 1 ? unita[0] : unita[1]} con questi filtri`;
}

/** Quota di un importo sull'altro della stessa domanda, in centesimi (es. pagato sull'ammesso); null se uno manca o la
 *  base non e' positiva: non si inventa un rapporto. */
export function quotaSu(parte: ImportoLike | null | undefined, base: ImportoLike | null | undefined): number | null {
  const p = parte?.valore;
  const b = base?.valore;
  if (p == null || b == null || b <= 0) return null;
  return Math.round((p / b) * 1000) / 10;
}
