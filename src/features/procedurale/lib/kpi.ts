// kpi.ts — i KPI del procedurale come DATI (PURO, zero React; al piu' quattro per pagina, solo totali dei DTO):
// domande ammesse, con atto di concessione, contributo ammesso col richiesto e interventi attivati (TX-0026: panoramica,
// pagina delle ammesse, dettaglio dell'intervento con la sua riga), domande e di cui non rilasciate (TX-0027, TX-0028:
// pagine degli stati, dettaglio). Un dato senza fonte e' l'assenza in una frase (mai uno 0); la quota del contributo
// sul richiesto c'e' solo se entrambi sono valorizzati. Ogni KPI che apre l'elenco porta il link dello uiplan: chi lo
// rende ne controlla il grant di arrivo.
import { assenzaInFrase, testoMotivato } from '../../../entities/importo';
import { formatNumber, formatPercentuale, importoBreve, importoKpi, percentuale, plurale } from '../../../shared/lib';
import { apreConAtto, apreLeAmmesse, VOCE_AMMESSA } from './collegamenti';
import type { IdLinkElenco, PuntoElenco } from './collegamenti';
import type { CriteriProcedurali } from './criteri';
import type { Dato, Distribuzione, RigaAmmesse, TipoDomanda, TotaleAmmesse } from './dto';
import { NOTA_NON_RILASCIATE } from './formato';
import { diTipo } from './stati';

export type ChiaveKpi = 'ammesse' | 'conAtto' | 'contributo' | 'interventi' | 'domande' | 'nonRilasciate';

/** Etichette dei KPI di TX-0026: le stesse nella panoramica, nelle ammesse, nel dettaglio e nella card della Home. */
export const ETICHETTE_KPI = { ammesse: 'Domande ammesse', contributo: 'Contributo ammesso', interventi: 'Interventi attivati' } as const;

/** Il link verso l'elenco di un KPI: il link dello uiplan, il punto e la descrizione del nome accessibile. */
interface LinkKpi {
  id: IdLinkElenco;
  punto: PuntoElenco;
  descrizione: string;
}

export interface KpiProcedurale {
  chiave: ChiaveKpi;
  etichetta: string;
  valore?: string;
  /** Il valore pieno della forma compatta (R09). */
  valorePieno?: string;
  assente?: string;
  nota?: string;
  elenco?: LinkKpi;
}

/** Il valore pieno di un importo per il KPI (R09); niente senza valore. */
function pienoDi(d: Dato | undefined): Pick<KpiProcedurale, 'valorePieno'> {
  return { valorePieno: importoKpi(d?.valore).valorePieno };
}

/** Il valore o l'assenza in una frase di un dato motivato. */
function valoreOAssenza(d: Dato | undefined, resa: (v: number) => string): Pick<KpiProcedurale, 'valore' | 'assente'> {
  return d?.valore != null ? { valore: resa(d.valore) } : { assente: assenzaInFrase(d) };
}

/**
 * "su importo richiesto 1,5 M€: 53,3 %" con entrambi valorizzati, altrimenti il richiesto (o la sua assenza); poi, se il
 * backend la porta valorizzata, "differenza tra richiesto e ammesso 0,2 M€" (RF019, note del 09/12/2026 P3: la somma per
 * domanda del backend, non richiesto meno contributo del totale, che comprende domande con un solo importo).
 */
export function notaContributo(richiesto: Dato | undefined, contributo: Dato | undefined, delta?: Dato): string {
  const r = richiesto?.valore;
  const c = contributo?.valore;
  const quota = r != null && c != null && r > 0 ? `su importo richiesto ${importoBreve(r)}: ${formatPercentuale(percentuale(c, r))}` : `importo richiesto: ${testoMotivato(richiesto, importoBreve)}`;
  return delta?.valore != null ? `${quota}; differenza tra richiesto e ammesso ${importoBreve(delta.valore)}` : quota;
}

/**
 * Gli interventi con domande ammesse e contributo assente: il contributo del totale del backend somma i soli valorizzati
 * (SC-PC_AMMESSE), quindi non li comprende (decisione D1 dell'utente del 26/10/2026, review della card della Home).
 */
export function interventiSenzaContributo(righe: readonly RigaAmmesse[]): string[] {
  return righe.filter((r) => r.domandeAmmesse > 0 && r.contributoAmmesso.valore == null).map((r) => r.codiceIntervento);
}

/** "manca il contributo di 2 interventi (SRA01, SRA16)", coi codici fino a tre; vuoto senza interventi. */
export function testoSenzaContributo(codici: readonly string[]): string {
  if (codici.length === 0) return '';
  const elenco = codici.length <= 3 ? ` (${codici.join(', ')})` : '';
  return `manca il contributo di ${plurale(codici.length, 'intervento', 'interventi')}${elenco}`;
}

/** Dove aprono i KPI delle ammesse e dell'atto: la pagina (coi filtri) o il dettaglio (l'intervento della route). */
interface Contesto {
  criteri: CriteriProcedurali;
  /** I due link dello uiplan della pagina, ammesse e con atto. */
  link: { ammesse: IdLinkElenco; conAtto: IdLinkElenco };
  /** L'intervento del dettaglio, nel punto del link e nei nomi accessibili. */
  intervento?: string;
  /** Gli interventi del totale senza contributo (D1): la panoramica li dice nella nota del contributo. */
  senzaContributo?: readonly string[];
  /** Senza la differenza tra richiesto e ammesso nella nota del contributo: il dettaglio dell'intervento (wireframe approvato). */
  senzaDifferenza?: boolean;
}

const dellIntervento = (codice: string | undefined) => (codice ? ` di ${codice}` : '');

function kpiAmmesse(t: TotaleAmmesse, x: Contesto): KpiProcedurale {
  const n = t.domandeAmmesse;
  return {
    chiave: 'ammesse',
    etichetta: ETICHETTE_KPI.ammesse,
    valore: formatNumber(n),
    nota: 'stato area programmazione Ammessa, domande di ogni tipo',
    ...(apreLeAmmesse(x.criteri, n) ? { elenco: { id: x.link.ammesse, punto: { voceProgrammazione: VOCE_AMMESSA, intervento: x.intervento }, descrizione: `le domande ammesse${dellIntervento(x.intervento)}` } } : {}),
  };
}

function kpiConAtto(t: TotaleAmmesse, x: Contesto): KpiProcedurale {
  return {
    chiave: 'conAtto',
    etichetta: 'Domande con atto di concessione',
    ...valoreOAssenza(t.conAttoConcessione, formatNumber),
    nota: "domande di sostegno con numero o data dell'atto nel report CSR-DS",
    ...(apreConAtto(t.conAttoConcessione) ? { elenco: { id: x.link.conAtto, punto: { concessione: true, intervento: x.intervento }, descrizione: `le domande di sostegno con atto di concessione${dellIntervento(x.intervento)}` } } : {}),
  };
}

/** I tre KPI delle domande ammesse (dal totale della pagina o dalla riga dell'intervento del dettaglio). */
export function kpiDelleAmmesse(t: TotaleAmmesse, x: Contesto): KpiProcedurale[] {
  return [
    kpiAmmesse(t, x),
    kpiConAtto(t, x),
    // R09: il compatto col valore pieno accessibile
    { chiave: 'contributo', etichetta: ETICHETTE_KPI.contributo, ...valoreOAssenza(t.contributoAmmesso, importoBreve), ...pienoDi(t.contributoAmmesso), nota: [notaContributo(t.importoRichiesto, t.contributoAmmesso, x.senzaDifferenza ? undefined : t.deltaRichiestoAmmesso), testoSenzaContributo(x.senzaContributo ?? [])].filter(Boolean).join('; ') },
  ];
}

/** Interventi attivati sul perimetro ufficiale (gli interventi selezionati, AT001 esclusa). */
export function kpiInterventi(t: TotaleAmmesse): KpiProcedurale {
  return {
    chiave: 'interventi',
    etichetta: ETICHETTE_KPI.interventi,
    valore: `${formatNumber(t.interventiAttivati)} su ${formatNumber(t.interventiPerimetroUfficiale)}`,
    nota: 'con almeno una domanda di sostegno, sul perimetro ufficiale (interventi selezionati, AT001 esclusa)',
  };
}

/** I due KPI della pagina degli stati: le domande del tipo e il di cui non rilasciate, con la regola del filtro per stato. */
export function kpiDegliStati(totale: Distribuzione | undefined, tipo: TipoDomanda, conStato: boolean): KpiProcedurale[] {
  const nota = tipo === 'SOSTEGNO' ? "in compilazione o stampate, non ancora nell'elenco operativo" : "non ancora nell'elenco operativo";
  return [
    { chiave: 'domande', etichetta: `Domande ${diTipo(tipo)}`, valore: formatNumber(totale?.totale), nota: `${tipo === 'PAGAMENTO' ? 'CSR-DP: ' : ''}voci, altri stati e domande non rilasciate comprese` },
    { chiave: 'nonRilasciate', etichetta: 'Di cui non rilasciate', valore: formatNumber(totale?.domandeNonRilasciate), nota: conStato ? `${nota}. ${NOTA_NON_RILASCIATE}` : nota },
  ];
}

/**
 * Il quarto KPI del dettaglio: le domande di sostegno dell'intervento, col di cui non rilasciate e le domande di pagamento;
 * senza il grant degli stati di sostegno le sole domande di pagamento; senza nessuno dei due, nessun KPI.
 */
export function kpiDomandeDellIntervento(sostegno: Distribuzione | undefined, pagamento: Distribuzione | undefined): KpiProcedurale | null {
  const diCui = (d: Distribuzione) => `di cui non rilasciate ${formatNumber(d.domandeNonRilasciate)}`;
  if (sostegno) return { chiave: 'domande', etichetta: 'Domande di sostegno', valore: formatNumber(sostegno.totale), nota: pagamento ? `${diCui(sostegno)}; domande di pagamento ${formatNumber(pagamento.totale)}` : diCui(sostegno) };
  return pagamento ? { chiave: 'domande', etichetta: 'Domande di pagamento', valore: formatNumber(pagamento.totale), nota: diCui(pagamento) } : null;
}
