// programma.ts — funzioni PURE dei filtri sulle dimensioni del programma (zero React): intervento, obiettivo specifico,
// generale e di policy, azione portante. Sono gli stessi cinque parametri ripetibili per i report del finanziario (RF001,
// TX-0002..TX-0014) e per le superfici del fisico (TX-0018: "filtri come nei report finanziari", SC-FS_FILTRI); la
// verifica SMP SIGC (TX-0015) li usa dall'istituzionale. Formato ammesso, lettura e scrittura nell'indirizzo, etichette,
// chip. Prima stavano nel lib del finanziario; il fisico li usa uguali, quindi sono qui (il finanziario li riesporta dal
// suo lib/filtri). Dalle revisioni del 31/10/2026 (R01) i criteri portano anche il filtro SIGC (`sigc`, un valore solo,
// fuori dai chip: e' il controllo della barra), che i report prendono come parametro accanto ai cinque.
import { MAX_VALORI_PARAMETRO, PARAMETRO_SIGC, leggiRipetuti, scriviRipetuti, sigcDaRicerca } from '../../../shared/lib';
import type { FiltroSigc, ValoreSigc } from '../../../shared/lib';

export const CHIAVI_FILTRO = ['intervento', 'os', 'og', 'op', 'azione'] as const;
export type ChiaveFiltro = (typeof CHIAVI_FILTRO)[number];
/**
 * Stessa forma dei parametri dei report: ogni filtro del programma e' ripetibile; `sigc` e' il filtro SIGC ('true' SIGC,
 * 'false' NO SIGC, assente tutti: l'enum di stringhe dei contratti).
 */
export type Filtri = Partial<Record<ChiaveFiltro, string[]>> & { sigc?: ValoreSigc };

/** Una voce di un filtro: il valore da rimandare e la descrizione, se c'e' (forma di VoceFiltro di TX-0001 e TX-0060). */
export interface VoceLike {
  chiave?: string;
  descrizione?: string | null;
  /** Solo per gli interventi (dal 31/10/2026): la classificazione SIGC o NO_SIGC; null se non classificato. */
  perimetro?: string | null;
}

/** I valori dei gruppi del pannello, nella forma comune di FiltriFinanziari (TX-0001) e ValoriFiltriElenco (TX-0060). */
export interface ValoriProgramma {
  interventi?: VoceLike[];
  obiettiviSpecifici?: VoceLike[];
  obiettiviGenerali?: string[];
  obiettiviPolicy?: string[];
  azioniPortanti?: VoceLike[];
  legameAzioniDisponibile?: boolean;
}

// Formato ammesso per ogni filtro (valori reali: SRA01, OS-AKIS, OG1, OP2, azione 3) e tetto di valori per chiave del
// backend (ParametriGrezzi.MAX_VALORI). Un valore fuori formato viene scartato: dall'indirizzo non arriva in pagina testo
// arbitrario (A-11), e il backend lo rifiuterebbe comunque.
const FORMATI: Record<ChiaveFiltro, RegExp> = {
  intervento: /^[A-Z]{2,4}[0-9]{2,3}$/,
  os: /^[A-Z0-9][A-Z0-9-]{0,15}$/,
  // il backend espone OG e OP atomici (OG1..OG3, OG-AKIS, OP1..OP5): solo codici, niente testo libero (R-12)
  og: /^OG[0-9A-Z-]{1,10}$/,
  op: /^OP[0-9A-Z-]{1,10}$/,
  azione: /^[0-9]{1,6}$/,
};
export const MAX_VALORI_FILTRO = MAX_VALORI_PARAMETRO;

export function valoreFiltroValido(chiave: ChiaveFiltro, valore: string): boolean {
  return FORMATI[chiave].test(valore);
}

/**
 * Filtri dalla query string: chiavi note, valori nel formato ammesso, senza doppioni, al piu' MAX_VALORI_FILTRO; il filtro
 * SIGC solo se 'true' o 'false'.
 */
export function filtriDaRicerca(ricerca: string | URLSearchParams): Filtri {
  const p = typeof ricerca === 'string' ? new URLSearchParams(ricerca) : ricerca;
  const filtri: Filtri = {};
  for (const chiave of CHIAVI_FILTRO) {
    const valori = leggiRipetuti(p, chiave, (v) => valoreFiltroValido(chiave, v));
    if (valori.length > 0) filtri[chiave] = valori;
  }
  const sigc = sigcDaRicerca(p);
  if (sigc !== undefined) filtri.sigc = sigc;
  return filtri;
}

/** Query string dei filtri (senza "?"), nel formato atteso dal backend: chiave ripetuta per ogni valore, poi `sigc`. */
export function ricercaDaFiltri(filtri: Filtri): string {
  const programma = scriviRipetuti(CHIAVI_FILTRO, (chiave) => filtri[chiave as ChiaveFiltro]);
  const sigc = filtri.sigc === undefined ? '' : `${PARAMETRO_SIGC}=${filtri.sigc}`;
  return [programma, sigc].filter(Boolean).join('&');
}

/**
 * I soli filtri del programma di una query string (senza "?"), validi e nell'ordine delle chiavi, col filtro SIGC (R01): la
 * parte che resta passando dal menu da un report all'altro di un'area (finanziario, istituzionale; review H7
 * dell'istituzionale).
 */
export function ricercaDeiSoliFiltri(ricerca: string): string {
  return ricercaDaFiltri(filtriDaRicerca(ricerca));
}

/** Toglie il filtro per azione portante quando il backend dichiara che il legame non c'e' (OP-002). */
export function senzaAzioneSeNonDisponibile<F extends Filtri>(filtri: F, legameDisponibile: boolean): F {
  if (legameDisponibile || !filtri.azione) return filtri;
  const resto: F = { ...filtri };
  delete resto.azione;
  return resto;
}

/** Etichette dei filtri, le stesse nella barra (forma breve) e nel pannello (forma estesa). */
export const ETICHETTE_FILTRO: Record<ChiaveFiltro, { breve: string; estesa: string }> = {
  intervento: { breve: 'Intervento', estesa: 'Intervento' },
  os: { breve: 'OS', estesa: 'Obiettivo specifico (OS)' },
  og: { breve: 'OG', estesa: 'Obiettivo generale (OG)' },
  op: { breve: 'OP', estesa: 'Obiettivo di policy (OP)' },
  azione: { breve: 'Azione portante', estesa: 'Azione portante' },
};

/** Un filtro attivo: chiave, valore ed etichetta breve. */
export interface FiltroAttivo {
  chiave: ChiaveFiltro;
  valore: string;
  etichetta: string;
}

/** I filtri attivi, nell'ordine delle chiavi. */
export function filtriAttivi(filtri: Filtri): FiltroAttivo[] {
  return CHIAVI_FILTRO.flatMap((chiave) => (filtri[chiave] ?? []).map((valore) => ({ chiave, valore, etichetta: ETICHETTE_FILTRO[chiave].breve })));
}

/** I filtri senza un valore (un chip tolto); una chiave rimasta senza valori sparisce. */
export function senzaValore<F extends Filtri>(filtri: F, chiave: ChiaveFiltro, valore: string): F {
  const resto = (filtri[chiave] ?? []).filter((v) => v !== valore);
  const nuovi: F = { ...filtri };
  if (resto.length > 0) nuovi[chiave] = resto;
  else delete nuovi[chiave];
  return nuovi;
}

/**
 * Un criterio attivo della barra dei filtri: chiave stabile, etichetta breve, valore, la dimensione del programma (null per
 * un criterio della pagina, es. la campagna del fisico) e i criteri senza di lui (il chip tolto).
 */
export interface FiltroNellaBarra<F> {
  chiave: string;
  etichetta: string;
  valore: string;
  dimensione: ChiaveFiltro | null;
  senza: F;
}

/** I filtri del programma attivi come voci della barra, nell'ordine delle chiavi: un chip per valore. */
export function filtriNellaBarra<F extends Filtri>(filtri: F): FiltroNellaBarra<F>[] {
  return filtriAttivi(filtri).map((f) => ({ chiave: `${f.chiave}:${f.valore}`, etichetta: f.etichetta, valore: f.valore, dimensione: f.chiave, senza: senzaValore(filtri, f.chiave, f.valore) }));
}

/** Testo del chip del filtro per azione portante quando il legame interventi - azioni non c'e' (non si applica). */
export const AZIONE_NON_APPLICATA = 'non applicato: il legame con le azioni portanti viene da una fonte non attiva';

/**
 * La descrizione dell'intervento fra le voci dei filtri (TX-0001, TX-0060), se lette e se c'e'. Prima nel lib del fisico;
 * la usano anche la testata e il drawer dell'istituzionale e il titolo del dettaglio del finanziario.
 */
export function descrizioneIntervento(voci: readonly VoceLike[] | undefined, codice: string): string | undefined {
  return voci?.find((v) => v.chiave === codice)?.descrizione ?? undefined;
}

/**
 * Il tipo dell'intervento dalle voci dei filtri (TX-0001, TX-0024, TX-0060: VoceFiltro.perimetro), come lo dice l'utente:
 * "SIGC", "NO SIGC", null se l'intervento non e' classificato o le voci non ci sono. La pill della testata dei dettagli
 * (revisioni del 31/10/2026, F5: i dettagli non hanno il filtro SIGC, dicono il tipo).
 */
export function tipoIntervento(voci: readonly VoceLike[] | undefined, codice: string): FiltroSigc | null {
  const perimetro = voci?.find((v) => v.chiave === codice)?.perimetro;
  return perimetro === 'SIGC' ? 'SIGC' : perimetro === 'NO_SIGC' ? 'NO SIGC' : null;
}

/**
 * Le voci del pannello dei filtri: quelle lette (TX-0060, decisione G2), oppure, senza il grant o con la lettura in errore,
 * i soli codici degli interventi della risposta del report (gli obiettivi e le azioni non hanno voci). Prima nel lib del
 * fisico; il pannello comune (PannelloFiltriProgramma) la usa per il fisico e l'istituzionale.
 */
export function vociDelPannello(valori: ValoriProgramma | undefined, codiciRisposta: readonly string[]): ValoriProgramma {
  return valori ?? { interventi: codiciRisposta.map((chiave) => ({ chiave })) };
}

/**
 * Il codice dell'intervento dal percorso di un dettaglio (/<area>/interventi/:codice) o da una risposta che lo usera' in
 * un indirizzo, nel formato del filtro intervento (SRA01, SRD04): un valore diverso (anche con '/', '..' o spazi) e' null
 * e nessuna lettura ne' link parte. Prima nel lib dell'istituzionale; lo usa anche il procedurale.
 */
export function codiceDelPercorso(parametro: string | null | undefined): string | null {
  return typeof parametro === 'string' && valoreFiltroValido('intervento', parametro) ? parametro : null;
}

/**
 * La riga dell'intervento in una risposta per intervento (il dettaglio legge col solo intervento della route). Prima in
 * shared/lib (dal lib dell'istituzionale): conosce il campo codiceIntervento, quindi sta qui (review H2 del procedurale).
 */
export function rigaDellIntervento<R extends { codiceIntervento?: string }>(righe: readonly R[] | undefined, codice: string): R | undefined {
  return righe?.find((r) => r.codiceIntervento === codice);
}

// --- famiglie di intervento (revisioni del 24/12/2026, F1 e scelta D3 dell'utente: mail di Deloitte del 18/12/2026, "Filtro
// per famiglia di intervento"). La famiglia e' il prefisso del codice (SRA, SRB, SRC, SRD, SRE, SRG, SRH): nessun parametro
// nuovo, la scelta resta intervento=..., quindi vale per pagine, file e drill-down senza toccare il backend. La famiglia non
// coincide con SIGC / NO SIGC.

/** La famiglia di un codice che non comincia con lettere seguite da cifre. */
export const FAMIGLIA_ALTRO = 'Altro';

const PREFISSO_FAMIGLIA = /^([A-Za-z]+)\d/;

/**
 * La famiglia di un intervento: le lettere iniziali del codice seguite da cifre (SRA01 -> SRA, AT001 -> AT); un altro codice
 * finisce in "Altro". L'unica regola per il pannello dei filtri, la barra e la treemap del finanziario (review step9 del
 * 24/12/2026, J19).
 */
export function famigliaIntervento(codice: string): string {
  const trovato = PREFISSO_FAMIGLIA.exec(codice.trim());
  return trovato ? trovato[1].toUpperCase() : FAMIGLIA_ALTRO;
}

/** Gli interventi delle voci per famiglia, nell'ordine delle voci (le famiglie in ordine alfabetico). */
export function interventiPerFamiglia(voci: readonly VoceLike[] | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const v of voci ?? []) {
    if (!v.chiave) continue;
    const f = famigliaIntervento(v.chiave);
    out.set(f, [...(out.get(f) ?? []), v.chiave]);
  }
  return new Map([...out.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

/** Lo stato della casella di una famiglia: tutti, nessuno o una parte (stato misto) dei suoi interventi scelti. */
export function sceltaFamiglia(codici: readonly string[], scelti: readonly string[]): 'tutti' | 'nessuno' | 'parte' {
  const n = codici.filter((c) => scelti.includes(c)).length;
  return n === 0 ? 'nessuno' : n === codici.length ? 'tutti' : 'parte';
}

/** I scelti con tutta la famiglia (`tutta` vero) o senza nessuno dei suoi interventi. */
export function conFamiglia(scelti: readonly string[], codici: readonly string[], tutta: boolean): string[] {
  const senza = scelti.filter((c) => !codici.includes(c));
  return tutta ? [...senza, ...codici] : senza;
}

/**
 * Le voci della barra con le famiglie intere in un solo chip (F1): "Famiglia SRA" "tutti gli interventi (n)", la cui x li toglie
 * tutti; una famiglia scelta solo in parte resta coi chip dei singoli interventi. Senza le voci degli interventi (lettura dei
 * valori assente o in errore) la barra resta com'e'. Una famiglia di un solo intervento resta il chip dell'intervento.
 */
export function conFamiglieNellaBarra<F extends Filtri>(voci: FiltroNellaBarra<F>[], filtri: F, interventi: readonly VoceLike[] | undefined): FiltroNellaBarra<F>[] {
  const scelti = filtri.intervento ?? [];
  if (!interventi || scelti.length < 2) return voci;
  const intere = [...interventiPerFamiglia(interventi).entries()].filter(([, codici]) => codici.length > 1 && sceltaFamiglia(codici, scelti) === 'tutti');
  if (intere.length === 0) return voci;
  const out: FiltroNellaBarra<F>[] = [];
  const fatte = new Set<string>();
  for (const v of voci) {
    const famiglia = v.dimensione === 'intervento' ? intere.find(([, codici]) => codici.includes(v.valore)) : undefined;
    if (!famiglia) {
      out.push(v);
      continue;
    }
    const [nome, codici] = famiglia;
    if (fatte.has(nome)) continue;
    fatte.add(nome);
    const resto = conFamiglia(scelti, codici, false);
    const senza: F = { ...filtri };
    if (resto.length > 0) senza.intervento = resto;
    else delete senza.intervento;
    out.push({ chiave: `famiglia:${nome}`, etichetta: `Famiglia ${nome}`, valore: `tutti gli interventi (${codici.length})`, dimensione: 'intervento', senza });
  }
  return out;
}
