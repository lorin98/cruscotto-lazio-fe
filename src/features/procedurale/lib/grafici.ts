// grafici.ts — builder PURI dei grafici del procedurale, dal catalogo dei tipi del kit (ADR 0027): barre orizzontali
// impilate degli stati delle domande (rilasciate e non ancora rilasciate: il segmento delle non rilasciate ha anche un
// motivo a tratteggio, non solo il colore), barre orizzontali dello stato area programmazione, barre
// raggruppate per intervento (importi, ammesse e con atto, domande del riepilogo; zoom oltre 12); le barre delle Unit Amount
// sono del fisico dal 29/10/2026. Ogni grafico ha la tabella equivalente; i valori senza fonte o non valorizzati sono
// omessi e dichiarati col motivo, mai a zero; una fonte non attiva per tutto il grafico lo rende non disponibile, detto
// in testo. Il dato di ogni barra porta il codice del drill-down (intervento, chiave della voce).
import type { BarSeriesOption, EChartsOption } from 'echarts';
import { NON_DISPONIBILE_BREVE, descriviAssenza, testoConNota, testoMotivato } from '../../../entities/importo';
import { COLORI, GRIGLIA_CON_ETICHETTE, MISURA_EURO, MISURA_NUMERI, aria, asseCategorieOrizzontale, barreRaggruppate, formatEuro, formatNumber, nonDisegnabile, notaOmessi, plurale, tooltipDettaglio, valoreInNumero } from '../../../shared/lib';
import type { DatiGrafico, DatoSerie, MisuraBarre, TabellaEquivalente, VoceRaggruppata } from '../../../shared/lib';
import type { RigaAmmesse, RigaRiepilogo } from './dto';
import { SENZA_STATO, rilasciate } from './stati';
import type { VoceDistribuzione } from './stati';

/** Conteggi di domande: i numeri del kit, con la descrizione accessibile che dice cosa contano. */
export const MISURA_DOMANDE: MisuraBarre = { ...MISURA_NUMERI, descrizione: 'numeri di domande' };

const INTERVENTI: [string, string] = ['intervento', 'interventi'];

/** Le domande di una voce in testo: il numero, oppure l'assenza col motivo (mai 0 per una voce senza fonte). */
export function testoDomande(v: VoceDistribuzione): string {
  return v.domande === null ? testoConNota(descriviAssenza(v.assenza)) : formatNumber(v.domande);
}

/** Il di cui non rilasciate in testo: "non disponibile" per la voce senza fonte (scelta 5 approvata). */
export function testoNonRilasciate(v: VoceDistribuzione): string {
  return v.nonRilasciate === null ? NON_DISPONIBILE_BREVE.testo : formatNumber(v.nonRilasciate);
}

/** I testi di un grafico per stato: titolo (descrizione accessibile), didascalia della tabella e intestazione delle voci. */
interface TestiStati {
  titolo: string;
  caption: string;
  voce: string;
}

/** Il totale della distribuzione, ultima riga della tabella equivalente (dal backend, mai sommato qui). */
interface TotaleStati {
  domande: number;
  nonRilasciate?: number;
}

/** La tabella equivalente di un grafico degli stati: voce, domande, di cui non rilasciate; in fondo il totale. */
export function tabellaStati(voci: readonly VoceDistribuzione[], testi: TestiStati, totale?: TotaleStati): TabellaEquivalente {
  const righe = voci.map((v) => [v.etichetta, testoDomande(v), testoNonRilasciate(v)]);
  if (totale) righe.push(['Totale', formatNumber(totale.domande), formatNumber(totale.nonRilasciate ?? 0)]);
  return { caption: testi.caption, colonne: [testi.voce, 'Domande', 'Di cui non rilasciate'], righe };
}

const dato = (v: VoceDistribuzione, valore: number, dettaglio: string): DatoSerie => ({ value: valore, name: v.etichetta, codice: v.chiave, dettaglio });

/** Le due serie impilate: rilasciate e non ancora rilasciate (questa col tratteggio, distinguibile senza il colore). */
function serieStati(voci: readonly VoceDistribuzione[]): BarSeriesOption[] {
  return [
    { type: 'bar', name: 'Rilasciate', stack: 'stati', data: voci.map((v) => dato(v, rilasciate(v) ?? 0, `${v.etichetta}: ${formatNumber(rilasciate(v))} rilasciate`)) },
    {
      type: 'bar',
      name: 'Non ancora rilasciate',
      stack: 'stati',
      itemStyle: { color: COLORI.attenzione, decal: { symbol: 'rect', dashArrayX: [1, 0], dashArrayY: [2, 3], rotation: -0.785 } },
      data: voci.map((v) => dato(v, v.nonRilasciate ?? 0, `${v.etichetta}: ${formatNumber(v.nonRilasciate)} non ancora rilasciate`)),
    },
  ];
}

/** Descrizione accessibile: ogni voce col numero e, se ci sono, le non rilasciate. */
function descrizioneStati(titolo: string, voci: readonly VoceDistribuzione[], omessi: readonly string[]): string {
  const elenco = voci.map((v) => `${v.etichetta} ${formatNumber(v.domande)}${(v.nonRilasciate ?? 0) > 0 ? ` (di cui ${formatNumber(v.nonRilasciate)} non rilasciate)` : ''}`);
  return `${titolo}: barre orizzontali impilate delle domande rilasciate e non ancora rilasciate per ${plurale(voci.length, 'stato', 'stati')}: ${elenco.join(', ')}.${notaOmessi(omessi)}`;
}

/** Barre orizzontali impilate degli stati (voci nell'ordine dato); la voce senza fonte e' omessa e dichiarata. */
export function graficoStati(voci: readonly VoceDistribuzione[], testi: TestiStati, totale?: TotaleStati): DatiGrafico {
  const tabella = tabellaStati(voci, testi, totale);
  const omessi = voci.filter((v) => v.domande === null).map((v) => `${v.etichetta}: ${testoDomande(v)}`);
  const disegnate = voci.filter((v) => v.domande !== null);
  if (disegnate.length === 0) return nonDisegnabile('nessuno stato con le domande', tabella, omessi);
  const opzioni: EChartsOption = {
    aria: aria(descrizioneStati(testi.titolo, disegnate, omessi)),
    legend: {},
    tooltip: { trigger: 'axis', valueFormatter: valoreInNumero },
    grid: GRIGLIA_CON_ETICHETTE,
    xAxis: { type: 'value', min: 0 },
    yAxis: asseCategorieOrizzontale(disegnate.map((v) => v.etichetta)),
    series: serieStati(disegnate),
  };
  return { opzioni, tabella, omessi };
}

/** Caratteri di una riga dell'etichetta di una barra dello stato area programmazione (note del 09/12/2026, P1). */
const CARATTERI_RIGA_AREA = 32;

/**
 * L'etichetta su al piu' due righe di CARATTERI_RIGA_AREA, a capo fra le parole; il resto troncato con i puntini (intera nel
 * tooltip, nel nome accessibile e nella vista Tabella).
 */
export function aDueRighe(testo: string): string {
  const righe: string[] = [];
  for (const intera of testo.split(' ')) {
    const parola = intera.length > CARATTERI_RIGA_AREA ? `${intera.slice(0, CARATTERI_RIGA_AREA - 1)}…` : intera;
    const ultima = righe.at(-1);
    if (ultima !== undefined && ultima.length + 1 + parola.length <= CARATTERI_RIGA_AREA) righe[righe.length - 1] = `${ultima} ${parola}`;
    else righe.push(parola);
  }
  if (righe.length <= 2) return righe.join('\n');
  const seconda = righe.slice(1).join(' ');
  return `${righe[0]}\n${seconda.slice(0, CARATTERI_RIGA_AREA - 1).trimEnd()}…`;
}

/**
 * Barre orizzontali di una sola serie (stato area programmazione): le voci coi numeri, nell'ordine dato. Note del 09/12/2026
 * (P1): l'etichetta sta su al piu' due righe (aDueRighe) e non si sovrappone alle altre; il numero e' a fine barra, l'asse
 * ha poche tacche.
 */
function barreOrizzontali(voci: readonly { etichetta: string; chiave: string; valore: number }[], nome: string, descrizione: string): EChartsOption {
  return {
    aria: aria(descrizione),
    tooltip: { trigger: 'item', formatter: tooltipDettaglio },
    grid: GRIGLIA_CON_ETICHETTE,
    // conteggi: tacche intere (mai 0,5 domande con pochi numeri, review X2)
    xAxis: { type: 'value', min: 0, minInterval: 1, splitNumber: 3, axisLabel: { hideOverlap: true, formatter: (v: number) => formatNumber(v) } },
    // l'asse delle categorie del kit (dall'alto in basso, tutte le etichette), a capo con aDueRighe (review H7)
    yAxis: asseCategorieOrizzontale(voci.map((v) => v.etichetta), aDueRighe),
    series: [
      {
        type: 'bar',
        name: nome,
        label: { show: true, position: 'right', formatter: (p: { value?: unknown }) => formatNumber(Number(p.value ?? 0)) },
        data: voci.map((v): DatoSerie => ({ value: v.valore, name: v.etichetta, codice: v.chiave, dettaglio: `${v.etichetta}: ${formatNumber(v.valore)}` })),
      },
    ],
  };
}

/**
 * Barre dello stato area programmazione: le voci di RF025 e gli stati osservati; il totale in fondo alla tabella. Le domande
 * senza stato (nessuna determina aperta) stanno nella tabella ma non sono una barra: sono quasi tutte le domande e
 * schiacciavano la scala delle altre (note del 09/12/2026, P1); la card le dice in una riga sotto il grafico (CardArea).
 */
export function graficoArea(voci: readonly VoceDistribuzione[], titolo: string, totale?: number): DatiGrafico {
  const righe = voci.map((v) => [v.etichetta, testoDomande(v)]);
  if (totale !== undefined) righe.push(['Totale', formatNumber(totale)]);
  const tabella: TabellaEquivalente = { caption: titolo, colonne: ['Stato area programmazione', 'Domande'], righe };
  const disegnate = voci.flatMap((v) => (v.domande === null || v.chiave === SENZA_STATO ? [] : [{ etichetta: v.etichetta, chiave: v.chiave, valore: v.domande }]));
  if (!disegnate.some((v) => v.valore > 0)) {
    const senza = voci.find((v) => v.chiave === SENZA_STATO)?.domande ?? 0;
    const motivo = senza > 0 ? `${senza === 1 ? "l'unica domanda è senza" : `tutte le ${formatNumber(senza)} domande sono senza`} stato area programmazione (nessuna determina aperta)` : 'nessuna domanda per stato area programmazione';
    return nonDisegnabile(motivo, tabella, []);
  }
  const descrizione = `${titolo}: barre orizzontali per ${plurale(disegnate.length, 'stato', 'stati')}: ${disegnate.map((v) => `${v.etichetta} ${formatNumber(v.valore)}`).join(', ')}.`;
  return { opzioni: barreOrizzontali(disegnate, 'Domande', descrizione), tabella, omessi: [] };
}

/** Un importo (richiesto, ammesso) in testo: l'euro, oppure l'assenza col motivo. */
export function testoImporto(d: { valore?: number | null; motivo?: string | null; fonte?: string | null } | undefined): string {
  return testoMotivato(d, formatEuro);
}

/** Barre raggruppate dell'importo richiesto e del contributo ammesso per intervento (TX-0026); clic: il dettaglio. */
export function graficoImporti(righe: readonly RigaAmmesse[], titolo: string): DatiGrafico {
  const voci: VoceRaggruppata[] = righe.map((r) => ({
    categoria: r.codiceIntervento,
    codice: r.codiceIntervento,
    // note del 09/12/2026 (P3): la terza serie e' la differenza tra richiesto e ammesso del backend (RF019)
    valori: [r.importoRichiesto.valore ?? null, r.contributoAmmesso.valore ?? null, r.deltaRichiestoAmmesso.valore ?? null],
    celle: [testoImporto(r.importoRichiesto), testoImporto(r.contributoAmmesso), testoImporto(r.deltaRichiestoAmmesso)],
  }));
  const definizioni = [
    { nome: 'Importo richiesto', soggetto: 'importo richiesto' },
    { nome: 'Contributo ammesso', soggetto: 'contributo ammesso' },
    { nome: 'Differenza tra richiesto e ammesso', soggetto: 'differenza tra richiesto e ammesso' },
  ];
  const colonne = ['Intervento', 'Importo richiesto', 'Contributo ammesso', 'Differenza tra richiesto e ammesso'];
  return barreRaggruppate(voci, definizioni, { caption: titolo, colonne, titolo, vuoto: 'nessun importo valorizzato', unita: INTERVENTI }, { misura: MISURA_EURO });
}

/** La fonte dell'atto di concessione non e' attiva per nessun intervento (nessun atto nel database: D-03 Rev. 4). */
export function attoSenzaFonte(righe: readonly RigaAmmesse[]): boolean {
  return righe.length > 0 && righe.every((r) => r.conAttoConcessione.motivo === 'FONTE_NON_ATTIVA');
}

/**
 * Barre raggruppate delle domande ammesse e di quelle con atto di concessione per intervento; con la fonte dell'atto non
 * attiva la seconda serie e' omessa e dichiarata una volta (mai a 0), la tabella dice l'assenza in ogni riga.
 */
export function graficoAmmesseConAtto(righe: readonly RigaAmmesse[], titolo: string): DatiGrafico {
  const senzaFonte = attoSenzaFonte(righe);
  const voci: VoceRaggruppata[] = righe.map((r) => ({
    categoria: r.codiceIntervento,
    codice: r.codiceIntervento,
    valori: senzaFonte ? [r.domandeAmmesse] : [r.domandeAmmesse, r.conAttoConcessione.valore ?? null],
    celle: [formatNumber(r.domandeAmmesse), testoMotivato(r.conAttoConcessione, formatNumber)],
  }));
  const ammesse = { nome: 'Domande ammesse', soggetto: 'domande ammesse' };
  const definizioni = senzaFonte ? [ammesse] : [ammesse, { nome: 'Con atto di concessione', soggetto: 'domande con atto di concessione' }];
  const omessi = senzaFonte ? [`Domande con atto di concessione: ${testoMotivato(righe[0].conAttoConcessione, formatNumber)} per tutti gli interventi`] : [];
  return barreRaggruppate(voci, definizioni, { caption: titolo, colonne: ['Intervento', 'Domande ammesse', 'Con atto di concessione'], titolo, vuoto: 'nessun intervento', unita: INTERVENTI }, { omessi, misura: MISURA_DOMANDE });
}

/** Barre raggruppate delle domande di sostegno, di pagamento CSR-DP e ammesse per intervento (TX-0029); clic: il dettaglio. */
export function graficoRiepilogo(righe: readonly RigaRiepilogo[], titolo: string): DatiGrafico {
  const voci: VoceRaggruppata[] = righe.flatMap((r) => {
    const codice = r.ammesse?.codiceIntervento;
    if (codice === undefined) return [];
    const valori = [r.statiSostegno?.totale ?? null, r.statiPagamento?.totale ?? null, r.ammesse?.domandeAmmesse ?? null];
    return [{ categoria: codice, codice, valori, celle: valori.map((v) => (v === null ? NON_DISPONIBILE_BREVE.testo : formatNumber(v))) }];
  });
  const definizioni = [
    { nome: 'Domande di sostegno', soggetto: 'domande di sostegno' },
    { nome: 'Domande di pagamento CSR-DP', soggetto: 'domande di pagamento CSR-DP' },
    { nome: 'Domande ammesse', soggetto: 'domande ammesse' },
  ];
  return barreRaggruppate(voci, definizioni, { caption: titolo, colonne: ['Intervento', 'Domande di sostegno', 'Domande di pagamento', 'Domande ammesse'], titolo, vuoto: 'nessun intervento', unita: INTERVENTI }, { misura: MISURA_DOMANDE });
}
