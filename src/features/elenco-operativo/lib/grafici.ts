// grafici.ts — builder PURI dei grafici dell'elenco operativo (contratto DatiGrafico del kit): ripartizioni del sinottico
// (domande per stato SIAN, per intervento, per anno di raccolta: TX-0057) e la cascata dall'ammesso al pagato della scheda
// (TX-0058). Il clic su una barra aggiunge il filtro corrispondente: la barra porta il valore del filtro come codice, e le
// voci che il filtro non accetta (ALTRI) non hanno codice e restano a parte. SENZA_STATO si filtra come le altre (stato=
// SENZA_STATO, D-02 Rev. 1 del backend; review v1 V-08, OP-EO-06 chiuso).
import { ANNO_ASSENTE, ANNO_SENZA } from '../../../entities/domanda';
import { testoNumeroAnnualita } from '../../../entities/domanda';
import type { BarSeriesOption, EChartsOption } from 'echarts';
import {
  COLORI,
  PALETTE,
  asseCategorieOrizzontale,
  aria,
  centesimi,
  formatEuro,
  descrizioneCascata,
  nonDisegnabile,
  opzioniCascata,
  plurale,
  valoreInNumero,
  zoomSeMolti,
} from '../../../shared/lib';
import type { DatiGrafico, DatoSerie, PassoCascata, TabellaEquivalente } from '../../../shared/lib';
import type { NomeFiltro } from './criteri';
import type { Domanda, Somma, Voce, VoceAnnoAnnualita } from './dto';
import { cellaImporto, testoSenzaImporto } from './formato';

export type Ripartizione = 'perStato' | 'perIntervento' | 'perAnno';

interface TestiRipartizione {
  titolo: string;
  caption: string;
  colonna: string;
  /** La colonna dentro una frase ("Filtra per stato SIAN ...": la sigla resta maiuscola, review v2 V-06). */
  nellaFrase: string;
  unita: [string, string];
  /** Filtro che il clic aggiunge. */
  filtro: NomeFiltro;
  orizzontale: boolean;
}

export const TESTI_RIPARTIZIONE: Record<Ripartizione, TestiRipartizione> = {
  perStato: { titolo: 'Domande per stato SIAN', caption: 'Domande per stato SIAN', colonna: 'Stato SIAN', nellaFrase: 'stato SIAN', unita: ['stato', 'stati'], filtro: 'stato', orizzontale: true },
  perIntervento: { titolo: 'Domande per intervento', caption: 'Domande per intervento', colonna: 'Intervento', nellaFrase: 'intervento', unita: ['intervento', 'interventi'], filtro: 'intervento', orizzontale: false },
  perAnno: { titolo: 'Domande per anno di raccolta', caption: 'Domande per anno di raccolta', colonna: 'Anno di raccolta', nellaFrase: 'anno di raccolta', unita: ['anno', 'anni'], filtro: 'anno', orizzontale: false },
};

/** Voci che il filtro del grafico non accetta: si mostrano, ma il clic non filtra. */
const NON_FILTRABILI: Record<Ripartizione, ReadonlySet<string>> = {
  perStato: new Set(['ALTRI']),
  perIntervento: new Set(['ALTRI']),
  perAnno: new Set(['ALTRI']),
};

/** Nome della voce sul grafico e nella tabella: "SRA01", "Rilasciato", "2025", "senza anno", "altre voci (8)". */
export function nomeVoce(r: Ripartizione, v: Voce): string {
  const chiave = v.chiave ?? '';
  if (chiave === ANNO_SENZA) return ANNO_ASSENTE.breve.toLowerCase();
  if (chiave === 'SENZA_STATO') return 'senza stato SIAN';
  if (chiave === 'ALTRI') return v.descrizione ?? 'altre voci';
  if (r === 'perStato') return v.descrizione ?? chiave;
  return chiave;
}

/** Valore del filtro che il clic sulla voce aggiunge, oppure undefined se la voce non si filtra. */
export function filtroDellaVoce(r: Ripartizione, v: Voce): string | undefined {
  const chiave = v.chiave ?? '';
  return chiave && !NON_FILTRABILI[r].has(chiave) ? chiave : undefined;
}

/** Valore del filtro portato dalla barra cliccata (solo dal codice del dato: una voce senza codice non filtra mai, nemmeno
 *  col suo nome, a differenza di codiceDalClic del kit). */
export function filtroDalClic(p: { data?: unknown }): string | undefined {
  const dato = p.data;
  if (typeof dato !== 'object' || dato === null) return undefined;
  const codice: unknown = (dato as { codice?: unknown }).codice;
  return typeof codice === 'string' && codice !== '' ? codice : undefined;
}

/** Grafico a barre di una ripartizione del sinottico; la tabella equivalente porta tutte le voci, anche le non filtrabili. */
export function graficoRipartizione(r: Ripartizione, voci: readonly Voce[] | undefined): DatiGrafico {
  const t = TESTI_RIPARTIZIONE[r];
  const elenco = voci ?? [];
  const tabella: TabellaEquivalente = {
    caption: t.caption,
    colonne: [t.colonna, 'Domande'],
    righe: elenco.map((v) => [r === 'perIntervento' && v.descrizione && v.chiave !== 'ALTRI' ? `${v.chiave} ${v.descrizione}` : nomeVoce(r, v), valoreInNumero(v.domande ?? 0)]),
  };
  if (elenco.length === 0) return nonDisegnabile('nessuna domanda con questi filtri', tabella, []);
  const categorie = elenco.map((v) => nomeVoce(r, v));
  const dati = elenco.map(
    (v, k): DatoSerie => ({
      value: v.domande ?? 0,
      name: categorie[k],
      codice: filtroDellaVoce(r, v),
      dettaglio: `${categorie[k]}: ${plurale(v.domande ?? 0, 'domanda', 'domande')}`,
      ...(filtroDellaVoce(r, v) ? {} : { itemStyle: { color: COLORI.neutro } }),
    }),
  );
  const totale = elenco.reduce((s, v) => s + (v.domande ?? 0), 0);
  const descrizione = `${t.titolo}: ${plurale(elenco.length, t.unita[0], t.unita[1])}, ${plurale(totale, 'domanda', 'domande')} in tutto.`;
  const serie: BarSeriesOption = { type: 'bar', name: 'Domande', data: dati };
  // tutte le etichette (R02): le barre orizzontali (stati SIAN) con l'asse comune, alte quanto serve
  const verticale = { type: 'category' as const, data: categorie, axisLabel: { interval: 0, rotate: categorie.length > 8 ? 45 : 0 } };
  const opzioni: EChartsOption = {
    aria: aria(descrizione),
    tooltip: { trigger: 'item', valueFormatter: valoreInNumero },
    ...(t.orizzontale ? {} : zoomSeMolti(categorie.length)),
    xAxis: t.orizzontale ? { type: 'value' } : verticale,
    yAxis: t.orizzontale ? asseCategorieOrizzontale(categorie) : { type: 'value' },
    series: [serie],
  };
  return { opzioni, tabella, omessi: [] };
}

function tabellaAmmessoPagato(d: Domanda): TabellaEquivalente {
  return {
    caption: "Dall'ammesso al pagato",
    colonne: ['Voce', 'Importo'],
    righe: [
      ['Ammesso', cellaImporto(d.ammesso)],
      ['Pagato', cellaImporto(d.pagato)],
      ['Ancora da pagare', cellaImporto(d.ancoraDaPagare)],
    ],
  };
}

/** Perche' la cascata non si disegna (ammesso o pagato assenti, importi negativi), null se si disegna. */
function motivoSenzaCascata(d: Domanda, ammesso: number | null, pagato: number | null): string | null {
  if (ammesso == null || pagato == null) {
    const mancanti = [ammesso == null ? `ammesso ${cellaImporto(d.ammesso)}` : null, pagato == null ? `pagato ${cellaImporto(d.pagato)}` : null];
    return `la cascata richiede ammesso e pagato; ${mancanti.filter(Boolean).join(', ')}`;
  }
  return ammesso < 0 || pagato < 0 ? 'importi negativi: la cascata non si può disegnare' : null;
}

const valoreDi = (importo: Domanda['ammesso']): number | null => importo?.valore ?? null;

function passiCascata(ammesso: number, pagato: number, residuo: number | null): PassoCascata[] {
  const passi: PassoCascata[] = [
    { nome: 'Ammesso', valore: ammesso, base: 0, colore: COLORI.scuro },
    // pagato oltre l'ammesso: la barra parte da zero (non c'e' una base negativa)
    { nome: 'Pagato', valore: pagato, base: pagato <= ammesso ? centesimi(ammesso - pagato) : 0, colore: COLORI.positivo },
  ];
  if (residuo != null) passi.push({ nome: 'Ancora da pagare', valore: residuo, base: 0, colore: COLORI.attenzione });
  return passi;
}

/** Cascata della scheda: ammesso -> pagato -> ancora da pagare. Senza ammesso o pagato resta la tabella con il motivo. */
export function graficoAmmessoPagato(d: Domanda): DatiGrafico {
  const tabella = tabellaAmmessoPagato(d);
  const ammesso = valoreDi(d.ammesso);
  const pagato = valoreDi(d.pagato);
  const motivo = motivoSenzaCascata(d, ammesso, pagato);
  if (motivo !== null || ammesso == null || pagato == null) return nonDisegnabile(motivo ?? 'la cascata non si può disegnare', tabella, []);
  const passi = passiCascata(ammesso, pagato, valoreDi(d.ancoraDaPagare));
  return { opzioni: opzioniCascata(passi, descrizioneCascata("Dall'ammesso al pagato", passi, [])), tabella, omessi: [] };
}

// ---------------------------------------------------------------- domande per anno di raccolta e annualita' (F3)

/** Annualita' senza numero della ripartizione perAnnoAnnualita (D-05 Rev. 4 del backend). */
export const ANNUALITA_ALTRE = 'ALTRE';
export const ANNUALITA_SENZA = 'SENZA';

/** "1a annualità", "altre annualità", "senza annualità (NO SIGC: solo l'anno)"; `breve` senza la spiegazione. */
export function nomeAnnualita(chiave: string | undefined, breve = false): string {
  if (chiave === ANNUALITA_ALTRE) return 'altre annualità';
  if (chiave === ANNUALITA_SENZA || !chiave) return breve ? 'senza annualità' : "senza annualità (NO SIGC: solo l'anno)";
  return /^\d+$/.test(chiave) ? testoNumeroAnnualita(Number(chiave)) : chiave;
}

/** L'anno di raccolta della voce: "2025", oppure "senza anno". */
export function nomeAnno(anno: string | undefined): string {
  return !anno || anno === ANNO_SENZA ? ANNO_ASSENTE.breve.toLowerCase() : anno;
}

/** I filtri che il clic su una voce aggiunge: l'anno, e il numero di annualita' oppure annualita=ALTRE o NON_CLASSIFICATE. */
export function filtriDellaVoceAnnualita(v: VoceAnnoAnnualita): Array<{ nome: NomeFiltro; valore: string }> {
  const anno = { nome: 'anno' as const, valore: v.anno || ANNO_SENZA };
  const a = v.annualita ?? ANNUALITA_SENZA;
  if (/^\d+$/.test(a)) return [anno, { nome: 'numeroAnnualita', valore: a }];
  return [anno, { nome: 'annualita', valore: a === ANNUALITA_ALTRE ? 'ALTRE' : 'NON_CLASSIFICATE' }];
}

/**
 * L'ordine canonico delle annualita' (wireframe domande; review step9 J14): i numeri crescenti, poi le altre annualita', poi
 * le domande senza annualita'; non l'ordine di prima apparizione nei dati.
 */
export function confrontaAnnualita(a: string, b: string): number {
  const posto = (x: string) => (/^\d+$/.test(x) ? Number(x) : x === ANNUALITA_ALTRE ? 1000 : 1001);
  return posto(a) - posto(b);
}

/**
 * Dieci colori distinti per i numeri di annualita' 1-10 (il massimo del filtro): i sei della PALETTE condivisa, poi quattro
 * tonalita' in piu' (contrasto almeno 3:1 sul bianco). Cosi' nello stesso grafico impilato la 7a non ripete la 1a (review
 * step9 passata 2, N3); il blu scuro resta delle altre annualita', il grigio delle senza.
 */
const COLORI_NUMERI = [...PALETTE.slice(0, 6), '#a0522d', '#d81b60', '#5d4037', '#827717'];

/** Il colore fisso di un'annualita' (non cambia coi dati): un colore per numero, il blu scuro per le altre, il grigio per le senza. */
export function coloreAnnualita(a: string): string {
  if (a === ANNUALITA_ALTRE) return COLORI.scuro;
  if (!/^\d+$/.test(a)) return PALETTE[PALETTE.length - 1];
  return COLORI_NUMERI[(Number(a) - 1) % COLORI_NUMERI.length];
}

/** Il codice di un segmento (anno e annualita'), letto dal clic: le chiavi della voce, separate da una barra verticale. */
export const codiceVoceAnnualita = (v: VoceAnnoAnnualita) => `${v.anno ?? ANNO_SENZA}|${v.annualita ?? ANNUALITA_SENZA}`;

/** La voce di un codice di segmento (vedi codiceVoceAnnualita), se c'e'. */
export function voceDelCodice(voci: readonly VoceAnnoAnnualita[], codice: string): VoceAnnoAnnualita | undefined {
  return voci.find((v) => codiceVoceAnnualita(v) === codice);
}

/**
 * La nota della card per anno e annualita' (review step9 J23): la frase del riepilogo degli importi ({@link testoSenzaImporto})
 * sulle domande senza richiesto, ammesso o pagato di tutte le voci; undefined se non ce ne sono.
 */
export function notaSenzaImportoDelleVoci(voci: readonly VoceAnnoAnnualita[]): string | undefined {
  const senza = (campo: 'richiesto' | 'ammesso' | 'pagato'): Somma => ({ senzaValore: voci.reduce((s, v) => s + (v[campo]?.senzaValore ?? 0), 0) });
  return testoSenzaImporto({ richiesto: senza('richiesto'), ammesso: senza('ammesso'), pagato: senza('pagato') });
}

/** La somma di una voce in tabella: euro, oppure l'assenza col motivo (la nota dice quante domande non l'hanno). */
const sommaInTabella = (s: Somma | undefined) => (s?.totale?.valore != null ? formatEuro(s.totale.valore) : cellaImporto(s?.totale));

/**
 * Barre impilate delle domande per anno di raccolta (una barra per anno, nell'ordine del server) e annualita' (un segmento
 * per annualita': numeri crescenti, poi altre, poi senza annualita'); la tabella equivalente ha una riga per voce con
 * presentate, pagate e importi (wireframe domande, revisioni del 24/12/2026).
 */
export function graficoAnnoAnnualita(voci: readonly VoceAnnoAnnualita[] | undefined): DatiGrafico {
  const elenco = voci ?? [];
  const tabella: TabellaEquivalente = {
    caption: "Domande per anno di raccolta e annualità: una riga per anno e annualità dell'insieme filtrato",
    colonne: ['Anno di raccolta', 'Annualità', 'Domande', 'Presentate', 'Pagate', 'Richiesto', 'Ammesso', 'Pagato'],
    righe: elenco.map((v) => [
      nomeAnno(v.anno),
      nomeAnnualita(v.annualita),
      valoreInNumero(v.domande ?? 0),
      valoreInNumero(v.presentate ?? 0),
      valoreInNumero(v.pagate ?? 0),
      sommaInTabella(v.richiesto),
      sommaInTabella(v.ammesso),
      sommaInTabella(v.pagato),
    ]),
  };
  if (elenco.length === 0) return nonDisegnabile('nessuna domanda con questi filtri', tabella, []);
  const anni = [...new Set(elenco.map((v) => v.anno ?? ANNO_SENZA))];
  const annualita = [...new Set(elenco.map((v) => v.annualita ?? ANNUALITA_SENZA))].sort(confrontaAnnualita);
  const categorie = anni.map(nomeAnno);
  const serie: BarSeriesOption[] = annualita.map((a) => ({
    type: 'bar',
    name: nomeAnnualita(a, true),
    stack: 'annualita',
    itemStyle: { color: coloreAnnualita(a) },
    data: anni.map((anno, k): DatoSerie | null => {
      const v = elenco.find((x) => (x.anno ?? ANNO_SENZA) === anno && (x.annualita ?? ANNUALITA_SENZA) === a);
      if (!v) return null;
      return { value: v.domande ?? 0, name: categorie[k], codice: codiceVoceAnnualita(v), dettaglio: `${categorie[k]}, ${nomeAnnualita(a, true)}: ${plurale(v.domande ?? 0, 'domanda', 'domande')}` };
    }) as BarSeriesOption['data'],
  }));
  const totale = elenco.reduce((s, v) => s + (v.domande ?? 0), 0);
  const descrizione = `Barre impilate delle domande per anno di raccolta (${categorie.join(', ')}) e annualità: ${plurale(totale, 'domanda', 'domande')} in tutto.`;
  const opzioni: EChartsOption = {
    aria: aria(descrizione),
    legend: {},
    tooltip: { trigger: 'item', valueFormatter: valoreInNumero },
    xAxis: { type: 'category', data: categorie, axisLabel: { interval: 0 } },
    yAxis: { type: 'value' },
    series: serie,
  };
  return { opzioni, tabella, omessi: [] };
}
