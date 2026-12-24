// AvanzamentoReport — report RF004-RF007 (route /finanziario/avanzamento, TX-0004..TX-0007, flusso dotazione-avanzamento v2):
// KPI con l'assenza dichiarata (stanziato e impegnato oggi da fonte non attiva), flusso della dotazione (sankey: con gli
// impegni fino al pagato, senza impegni dalla dotazione al pagato di TX-0007), gauge dei pagamenti al netto delle
// rettifiche (lo stesso netto del residuo sui pagamenti e di RF007, mai il pagato lordo degli elenchi di liquidazione) e
// le quattro sezioni come card con ciambella e tabella equivalente. Ogni sezione ha il suo grant e il suo perimetro
// (RF004 e RF006 regionali, RF005 e RF007 seguono il perimetro ADA); lo stato vuoto viene dalle righe di TX-0002
// (segnale), mai da importi a zero. Le letture stanno nei figli di ConGrant (R-09). Revisioni del 31/10/2026: stanziato dai
// bandi, impegnato con la parte stimata (nota di lettura, ramo stimato nel flusso), gauge "Avanzamento rispetto ai
// pagamenti effettuati" (R15), rettifiche al posto del recuperato e residuo sui pagamenti per intervento (R08). Revisione
// del 04/11/2026: il quarto box e' la dotazione spesa pubblica (il residuo resta nella ciambella e nella tabella di RF007)
// e nel flusso l'impegnato torna un solo nodo. Note di Leonardo del 10/11/2026: titoli e sottotitoli dei sei grafici (i codici
// RF restano per riferimento), nel flusso il pagato sopra il da pagare, gauge con la dotazione al centro. Note di revisione
// del 17/11/2026: il gauge esce (resta nel dettaglio dell'intervento) e il flusso prende tutta la larghezza; titoli e
// sottotitoli nuovi delle quattro ciambelle; con lo stanziato o l'impegnato oltre la dotazione RF004, RF006 e il flusso dicono
// la causa al posto del testo generico. Revisioni del 24/12/2026 (punti 14 e 15 della riunione del 18/12, D-15 e D-18): i
// quattro rapporti sotto i box, l'impegnato o lo stanziato oltre la dotazione come barra impilata con la nota, "di cui
// trascinamenti" nel box dell'impegnato; col filtro anno solo RF005 e "Pagato sull'impegnato", il resto non calcolabile.
import type { ReactNode } from 'react';
import type { ImportoLike } from '../../../entities/importo';
import { nonDisegnabile } from '../../../shared/lib';
import type { DatiGrafico, MotiviNegativi } from '../../../shared/lib';
import { Caricamento, CardGrafico, Griglia, Kpi, VistaQuery } from '../../../shared/ui';
import type { Scaricamento, StatoQuery } from '../../../shared/ui';
import { hasGrant, useAuthStatus } from '../../../shared/api/auth/use-auth-status';
import { useDistribuzioneDotazione, usePagamentiSuImpegnato, useResiduoImpegni, useResiduoPagamenti, useStanziato } from '../api';
import type { ResiduoSuImpegni } from '../api';
import { datiDelReport } from './esportazioni';
import { NON_DIPENDE_DALL_ANNO, conFiltroAnno } from '../lib/filtri';
import type { Filtri } from '../lib/filtri';
import {
  MOTIVO_RAPPORTO_CON_ANNO,
  dotazioneDelloStanziato,
  eccedenzaImpegnato,
  graficoOltreLaDotazione,
  notaImpegnatoSullaDotazione,
  notaOltreLaDotazione,
  oltreLaDotazione,
  percentualeUnDecimale,
  rapporto,
  rapportoImpegnato,
  ripartizioneImpegnato,
  soggettoImpegnato,
} from '../lib/rapporti';
import type { Rapporto } from '../lib/rapporti';
import { valoreDi } from '../lib/importi';
import { MOTIVO_IMPEGNATO_OLTRE_DOTAZIONE, MOTIVO_STANZIATO_OLTRE_DOTAZIONE, PAGAMENTI_LORDI, graficoPartiImporto, graficoSankey, sottotitoloFlusso } from '../lib/grafici';
import { PERIMETRO_ADA, perimetroCombinato } from '../lib/perimetro';
import type { Perimetro } from '../lib/perimetro';
import { GRANT } from '../lib/report';
import { noteDellImpegnato } from '../lib/stima';
import { ConGrant, KpiImporto, NotaStima, diProgramma, erroreGiaMostrato, vuotoConPerimetro } from './comuni';
import { ResiduoPerIntervento } from './rettifiche';
import { useSelezioneSenzaInterventi } from './selezione';
import type { Segnale } from './selezione';

type Voce = [string, ImportoLike | undefined];
const VUOTO = vuotoConPerimetro('Nessun intervento per i filtri scelti.', { programma: true });
// l'importo pagato di TX-0007: lordo, dagli elenchi di liquidazione dei decreti (il netto sottrae le rettifiche, R08)
const PAGATO_LORDO = 'Importo pagato (lordo, elenchi di liquidazione)';
// il titolo del flusso della dotazione (prima "Dove va la dotazione")
const FLUSSO = 'Distribuzione dotazione spesa pubblica';
// i nomi delle parti che il motivo dei negativi riconosce (review step9 del 18/11/2026, J-09): una sola scrittura
const DA_STANZIARE = 'Importo da stanziare';
const DOTAZIONE_RESIDUA = 'Dotazione residua';
// la parte dell'impegnato sulla dotazione quando l'impegnato comprende un top-up (review step11 del 24/12/2026, J18)
const IMPEGNATO_SENZA_TOP_UP = 'Importo impegnato senza top-up';

// ---------------------------------------------------------------- KPI e flussi

// KPI e flussi rileggono (dalla cache) le transazioni delle quattro sezioni: in errore tacciono, l'errore con "Riprova"
// lo dice una volta la sezione della sua transazione (A-07: niente raffica di avvisi uguali)
const silenzioso = erroreGiaMostrato;

/** La nota di un dato di programma col filtro anno: "non dipende dall'anno" (wireframe avanzamento; review step9, J12). */
const conAnno = (nota: string | undefined, filtri: Filtri) => (conFiltroAnno(filtri) ? [nota, NON_DIPENDE_DALL_ANNO].filter(Boolean).join('; ') : nota);

function KpiStanziato({ filtri }: { filtri: Filtri }) {
  return <VistaQuery stato={useStanziato(filtri)} errorePersonalizzato={silenzioso}>{(d) => <KpiImporto etichetta="Importo stanziato" importo={d.importoStanziato} icona="it-card" tono="scuro" nota={conAnno('dai bandi del quadro sinottico (dato regionale)', filtri)} />}</VistaQuery>;
}

function KpiImpegnato({ filtri }: { filtri: Filtri }) {
  return <VistaQuery stato={usePagamentiSuImpegnato(filtri)} errorePersonalizzato={silenzioso}>{(d) => <KpiImporto etichetta="Totale impegnato" importo={d.totaleImpegnato} icona="it-files" tono="blu" nota={noteDellImpegnato(d.impegnatoStimato, d.impegnatoTrascinamenti)} />}</VistaQuery>;
}

/** I due box da TX-0007: il pagato lordo e la dotazione spesa pubblica della selezione (revisione del 04/11/2026: prima il residuo). */
function KpiResiduo({ filtri, voce }: { filtri: Filtri; voce: 'pagato' | 'dotazione' }) {
  return (
    <VistaQuery stato={useResiduoPagamenti(filtri)} errorePersonalizzato={silenzioso}>
      {(d) =>
        voce === 'pagato' ? (
          <KpiImporto etichetta={PAGATO_LORDO} importo={d.importoPagato} icona="it-chart-line" tono="verde" />
        ) : (
          <KpiImporto etichetta={diProgramma('Dotazione spesa pubblica', d.perimetro)} importo={d.dotazioneSpesaPubblica} icona="it-presentation" tono="ambra" nota={conAnno(undefined, filtri)} />
        )
      }
    </VistaQuery>
  );
}

function Indicatori({ filtri }: { filtri: Filtri }) {
  return (
    <Griglia colonne={4}>
      <ConGrant grant={GRANT.stanziato} titolo="Importo stanziato">
        <KpiStanziato filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.pagamentiSuImpegnato} titolo="Totale impegnato">
        <KpiImpegnato filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.residuoPagamenti} titolo={PAGATO_LORDO}>
        <KpiResiduo filtri={filtri} voce="pagato" />
      </ConGrant>
      <ConGrant grant={GRANT.residuoPagamenti} titolo="Dotazione spesa pubblica">
        <KpiResiduo filtri={filtri} voce="dotazione" />
      </ConGrant>
    </Griglia>
  );
}

// ---------------------------------------------------------------- i quattro rapporti (punto 14)

/** Le fonti dei quattro rapporti, sotto il valore (wireframe avanzamento; review step9 del 24/12/2026, J26). */
const FONTI_RAPPORTI = {
  stanziato: 'TX-0004 su TX-0007 (come la ciambella RF004)',
  impegnato: "TX-0006 (come la ciambella RF006); oltre il 100% se l'impegnato supera la dotazione",
  pagatoImpegnato: 'TX-0005: pagamenti totali (lordi) sul totale impegnato (come la ciambella RF005)',
  pagatoDotazione: 'TX-0007: pagamenti al netto delle rettifiche sulla dotazione (come la ciambella RF007)',
} as const;
/** L'etichetta del quarto rapporto, come nel wireframe. */
const PAGATO_SULLA_DOTAZIONE = 'Pagato sulla dotazione';

function KpiRapporto({ etichetta, r, fonte }: { etichetta: string; r: Rapporto; fonte: string }) {
  return <Kpi etichetta={etichetta} icona="it-presentation" tono="blu" valore={r.valore === null ? undefined : percentualeUnDecimale(r.valore)} assente={r.valore === null ? r.motivo : undefined} quota={r.valore === null ? null : r.valore / 100} nota={fonte} />;
}


function RapportoStanziato({ filtri }: { filtri: Filtri }) {
  return <VistaQuery stato={useStanziato(filtri)} errorePersonalizzato={silenzioso}>{(d) => <KpiRapporto etichetta="Stanziato sulla dotazione" r={rapporto(d.importoStanziato, dotazioneDelloStanziato(d), conFiltroAnno(filtri))} fonte={FONTI_RAPPORTI.stanziato} />}</VistaQuery>;
}

function RapportoImpegnato({ filtri }: { filtri: Filtri }) {
  return <VistaQuery stato={useResiduoImpegni(filtri)} errorePersonalizzato={silenzioso}>{(d) => <KpiRapporto etichetta="Impegnato sulla dotazione" r={rapportoImpegnato(d, conFiltroAnno(filtri))} fonte={FONTI_RAPPORTI.impegnato} />}</VistaQuery>;
}

function RapportoPagatoImpegnato({ filtri }: { filtri: Filtri }) {
  // l'unico rapporto che resta col filtro anno: pagato e impegnato sono entrambi degli anni scelti
  return <VistaQuery stato={usePagamentiSuImpegnato(filtri)} errorePersonalizzato={silenzioso}>{(d) => <KpiRapporto etichetta="Pagato sull'impegnato" r={rapporto(d.pagamentiTotali, d.totaleImpegnato)} fonte={FONTI_RAPPORTI.pagatoImpegnato} />}</VistaQuery>;
}

function RapportoNetto({ filtri }: { filtri: Filtri }) {
  return (
    <VistaQuery stato={useResiduoPagamenti(filtri)} errorePersonalizzato={silenzioso}>
      {(d) => <KpiRapporto etichetta={PAGATO_SULLA_DOTAZIONE} r={rapporto(d.pagamentiNettoRettifiche, d.dotazioneSpesaPubblica, conFiltroAnno(filtri))} fonte={FONTI_RAPPORTI.pagatoDotazione} />}
    </VistaQuery>
  );
}

function Rapporti({ filtri }: { filtri: Filtri }) {
  return (
    <Griglia colonne={4}>
      <ConGrant grant={GRANT.stanziato} titolo="Stanziato sulla dotazione">
        <RapportoStanziato filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.residuoImpegni} titolo="Impegnato sulla dotazione">
        <RapportoImpegnato filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.pagamentiSuImpegnato} titolo="Pagato sull'impegnato">
        <RapportoPagatoImpegnato filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.residuoPagamenti} titolo={PAGATO_SULLA_DOTAZIONE}>
        <RapportoNetto filtri={filtri} />
      </ConGrant>
    </Griglia>
  );
}

/**
 * Il top-up degli interventi selezionati (TX-0003, D-18) per la nota dell'eccedenza: si legge solo quando serve (`oltre`: il
 * valore supera la dotazione) e col grant di TX-0003 (senza, la nota non nomina il top-up: wireframe avanzamento); in
 * caricamento o in errore nessun valore.
 */
function useTopUpSelezione(filtri: Filtri, oltre: boolean): ImportoLike | undefined {
  const conGrant = hasGrant(useAuthStatus().data, GRANT.distribuzioneDotazione);
  const d = useDistribuzioneDotazione(filtri, conGrant && oltre).data;
  return conGrant && oltre ? d?.importoTopUp : undefined;
}

/** Vero se l'impegnato senza top-up della lettura in cache di TX-0006 supera la dotazione (flusso e RF006; J1). */
function useImpegnatoOltre(filtri: Filtri): boolean {
  const d = useResiduoImpegni(filtri).data;
  return d !== undefined && eccedenzaImpegnato(ripartizioneImpegnato(d), d.dotazioneSpesaPubblica) !== null;
}

/** La nota del flusso: la stessa di RF006 (eccedenza e top-up compreso nell'impegnato, J1); niente col filtro anno. */
function notaDelFlusso(i: ResiduoSuImpegni, filtroAnno: boolean, topUp?: ImportoLike): string | undefined {
  return filtroAnno ? undefined : notaImpegnatoSullaDotazione(i, topUp);
}

function FlussoDotazione({ filtri }: { filtri: Filtri }) {
  const topUp = useTopUpSelezione(filtri, useImpegnatoOltre(filtri));
  const impegni = useResiduoImpegni(filtri);
  const pagamenti = usePagamentiSuImpegnato(filtri);
  const residuo = useResiduoPagamenti(filtri);
  return (
    <VistaQuery stato={impegni} errorePersonalizzato={silenzioso}>
      {(i) => (
        <VistaQuery stato={pagamenti} errorePersonalizzato={silenzioso}>
          {(p) => (
            <VistaQuery stato={residuo} errorePersonalizzato={silenzioso}>
              {(r) => (
                <CardGrafico
                  titolo={FLUSSO}
                  sottotitolo={sottotitoloFlusso(i)}
                  dati={conMotivoAnno(graficoSankey(i, p, r, perimetroCombinato([i.perimetro, p.perimetro, r.perimetro])), conFiltroAnno(filtri))}
                  nota={notaDelFlusso(i, conFiltroAnno(filtri), topUp)}
                  fonte="Fonte: TX-0006 (impegni), TX-0005 (pagamenti sull'impegnato), TX-0007 (residuo sui pagamenti)"
                  altezza="alto"
                />
              )}
            </VistaQuery>
          )}
        </VistaQuery>
      )}
    </VistaQuery>
  );
}

/** Il flusso della dotazione a tutta larghezza (note di revisione del 17/11/2026: il gauge accanto non c'e' piu'). */
function Flussi({ filtri }: { filtri: Filtri }) {
  return (
    <Griglia colonne={1}>
      {/* il flusso combina impegni (TX-0006), pagamenti sull'impegnato (TX-0005) e residuo sui pagamenti (TX-0007) */}
      <ConGrant grant={[GRANT.residuoImpegni, GRANT.pagamentiSuImpegnato, GRANT.residuoPagamenti]} titolo={FLUSSO}>
        <FlussoDotazione filtri={filtri} />
      </ConGrant>
    </Griglia>
  );
}

/**
 * KPI e flussi seguono il segnale di TX-0002 come le quattro sezioni: in attesa un solo caricamento, con la selezione
 * vuota niente (lo stato vuoto lo dicono le sezioni), mai gli zeri del backend (R-15). Le loro letture sono le stesse
 * delle sezioni (stessa chiave di cache): montarle dopo il segnale non aggiunge richieste.
 */
function IndicatoriEFlussi({ filtri }: { filtri: Filtri }) {
  const segnale = useSelezioneSenzaInterventi(filtri);
  if (segnale === 'vuota') return null;
  if (segnale === 'in-attesa') return <Caricamento />;
  return (
    <>
      <Indicatori filtri={filtri} />
      <Rapporti filtri={filtri} />
      <Flussi filtri={filtri} />
      <NotaStimaImpegnato filtri={filtri} />
    </>
  );
}

/** La nota di lettura dell'impegnato (stimaImpegni di TX-0005, dalla cache): solo con il grant, in silenzio sugli errori. */
function NotaStimaImpegnato({ filtri }: { filtri: Filtri }) {
  const conGrant = hasGrant(useAuthStatus().data, GRANT.pagamentiSuImpegnato);
  return conGrant ? <LetturaNotaStima filtri={filtri} /> : null;
}

function LetturaNotaStima({ filtri }: { filtri: Filtri }) {
  return (
    <VistaQuery stato={usePagamentiSuImpegnato(filtri)} errorePersonalizzato={silenzioso}>
      {(d) => <NotaStima stima={d.stimaImpegni} />}
    </VistaQuery>
  );
}

// ---------------------------------------------------------------- le quattro sezioni

/** Col filtro anno il grafico non si disegna (la dotazione e i residui sono del periodo): resta la tabella dei valori disponibili. */
function conMotivoAnno(dati: DatiGrafico, filtroAnno: boolean): DatiGrafico {
  return filtroAnno ? nonDisegnabile(MOTIVO_RAPPORTO_CON_ANNO.toLowerCase(), dati.tabella, dati.omessi) : dati;
}

/** Un valore oltre la dotazione (stanziato, impegnato senza top-up): il nome, l'importo, la dotazione e l'eccedenza. */
interface OltreDotazione {
  nome: string;
  soggetto: string;
  valore: number;
  dotazione: number;
  eccedenza: { importo: number; percentuale: number };
}

/** Il grafico della sezione: la ciambella, oppure la barra oltre la dotazione (punto 15), oppure il motivo del filtro anno. */
function datiDellaSezione(titoloGrafico: string, base: DatiGrafico, oltre: OltreDotazione | null, filtroAnno: boolean, topUp?: ImportoLike): { dati: DatiGrafico; nota?: string } {
  if (filtroAnno) return { dati: conMotivoAnno(base, true) };
  if (!oltre) return { dati: base };
  return {
    dati: graficoOltreLaDotazione(titoloGrafico, oltre.nome, oltre.valore, oltre.dotazione),
    nota: notaOltreLaDotazione(oltre.soggetto, oltre.eccedenza, topUp),
  };
}

function Parti<T extends { perimetro?: Perimetro }>(props: {
  titolo: string;
  grafico: string;
  stato: StatoQuery<T>;
  segnale: Segnale;
  parti: (d: T) => [Voce, Voce];
  voci: (d: T) => Voce[];
  fonte: string;
  /** CSV e XLSX della TX della sezione. */
  scaricamenti: Scaricamento[];
  misto?: boolean;
  /** Il motivo di una parte negativa, per nome (stanziato o impegnato oltre la dotazione). */
  negativi?: MotiviNegativi;
  /** Il valore oltre la dotazione, se c'e': la barra impilata al posto della ciambella (24/12/2026, punto 15). */
  oltre?: (d: T) => OltreDotazione | null;
  /** Col filtro anno la sezione non si disegna (RF004, RF006, RF007; D-15). */
  filtroAnno?: boolean;
  /** Il top-up degli interventi selezionati (TX-0003) per la nota dell'eccedenza; assente senza il grant. */
  topUp?: ImportoLike;
  /** La nota della sezione al posto di quella dell'eccedenza (RF006: la stessa del flusso, J1); niente col filtro anno. */
  nota?: (d: T) => string | undefined;
}) {
  const { titolo, grafico, stato, segnale, parti, voci, fonte, scaricamenti, misto = false, negativi, oltre, filtroAnno = false, topUp, nota: notaDi } = props;
  return (
    <VistaQuery stato={stato} inAttesa={segnale === 'in-attesa'} eVuoto={() => segnale === 'vuota'} vuoto={VUOTO}>
      {(d) => {
        const titoloGrafico = `${titolo}, ${grafico.charAt(0).toLowerCase()}${grafico.slice(1)}`;
        const { dati, nota } = datiDellaSezione(titoloGrafico, graficoPartiImporto(titoloGrafico, parti(d), voci(d), true, negativi), oltre ? oltre(d) : null, filtroAnno, topUp);
        const notaSezione = filtroAnno || !notaDi ? nota : notaDi(d);
        return (
          <CardGrafico
            titolo={titolo}
            sottotitolo={misto && d.perimetro === PERIMETRO_ADA ? `${grafico}. La dotazione è regionale, i pagamenti sono della tua area: non confrontabili.` : grafico}
            dati={dati}
            nota={notaSezione}
            fonte={`${fonte} · Perimetro ${d.perimetro ?? 'non indicato'}`}
            scaricamenti={scaricamenti}
          />
        );
      }}
    </VistaQuery>
  );
}

type PropsSezione = { filtri: Filtri; titolo: string };

/** Lo stanziato oltre la dotazione di TX-0004, se c'e' (RF004, punto 15). */
function oltreDelloStanziato(d: { importoStanziato?: ImportoLike; importoDaStanziare?: ImportoLike }): OltreDotazione | null {
  const dotazione = dotazioneDelloStanziato(d);
  const eccedenza = oltreLaDotazione(d.importoStanziato, dotazione);
  return eccedenza ? { nome: 'Importo stanziato', soggetto: 'Lo stanziato', valore: valoreDi(d.importoStanziato) as number, dotazione: valoreDi(dotazione) as number, eccedenza } : null;
}

function Stanziato({ filtri, titolo }: PropsSezione) {
  const parti = (d: { importoStanziato?: ImportoLike; importoDaStanziare?: ImportoLike }): [Voce, Voce] => [['Importo stanziato', d.importoStanziato], [DA_STANZIARE, d.importoDaStanziare]];
  const stanziato = useStanziato(filtri);
  const topUp = useTopUpSelezione(filtri, stanziato.data !== undefined && oltreDelloStanziato(stanziato.data) !== null);
  return (
    <Parti titolo={titolo} grafico="Suddivisione della dotazione fra importo stanziato e da stanziare" stato={stanziato} segnale={useSelezioneSenzaInterventi(filtri)} parti={parti} voci={parti} fonte="Fonte: TX-0004"
      scaricamenti={datiDelReport(titolo, 'stanziato', filtri)} negativi={{ [DA_STANZIARE]: MOTIVO_STANZIATO_OLTRE_DOTAZIONE }} filtroAnno={conFiltroAnno(filtri)} topUp={topUp}
      oltre={oltreDelloStanziato} />
  );
}

function PagamentiSuImpegnato({ filtri, titolo }: PropsSezione) {
  return (
    <Parti titolo={titolo} grafico="Suddivisione dell'importo impegnato fra pagamenti totali e ancora da pagare" stato={usePagamentiSuImpegnato(filtri)} segnale={useSelezioneSenzaInterventi(filtri)} fonte="Fonte: TX-0005"
      scaricamenti={datiDelReport(titolo, 'pagamentiSuImpegnato', filtri)}
      parti={(d) => [[PAGAMENTI_LORDI, d.pagamentiTotali], ['Impegnato ancora da pagare', d.impegnatoDaPagare]]}
      voci={(d) => [['Totale impegnato', d.totaleImpegnato], [PAGAMENTI_LORDI, d.pagamentiTotali], ['Impegnato ancora da pagare', d.impegnatoDaPagare]]} />
  );
}

const importoDi = (valore: number): ImportoLike => ({ valore, motivo: null, fonte: null });

/**
 * Le parti della ciambella RF006 dalla ripartizione di lib/rapporti (J1): l'impegnato e la dotazione residua; con un top-up
 * nell'impegnato (che non consuma la dotazione: il residuo di TX-0006 si calcola senza, J18) la parte dell'impegnato e' quella
 * senza top-up, cosi' le due parti fanno la dotazione e la quota e' quella del box.
 */
function partiDelResiduo(d: ResiduoSuImpegni): [Voce, Voce] {
  const r = ripartizioneImpegnato(d);
  const impegnato: Voce = r && r.topUp > 0 ? [IMPEGNATO_SENZA_TOP_UP, importoDi(r.senzaTopUp)] : ['Importo impegnato', d.importoImpegnato];
  return [impegnato, [DOTAZIONE_RESIDUA, d.dotazioneResidua]];
}

/** La tabella della ciambella RF006: col top-up nell'impegnato anche il di cui top-up e l'impegnato senza (J18). */
function vociDelResiduo(d: ResiduoSuImpegni): Voce[] {
  const r = ripartizioneImpegnato(d);
  const conTopUp: Voce[] = r && r.topUp > 0 ? [['di cui top-up (fuori dalla dotazione)', importoDi(r.topUp)], [IMPEGNATO_SENZA_TOP_UP, importoDi(r.senzaTopUp)]] : [];
  return [['Dotazione spesa pubblica', d.dotazioneSpesaPubblica], ['Importo impegnato', d.importoImpegnato], ...conTopUp, [DOTAZIONE_RESIDUA, d.dotazioneResidua]];
}

/** L'impegnato senza top-up oltre la dotazione, se c'e' (RF006: la barra solo con l'eccedenza, J1). */
function oltreDellImpegnato(d: ResiduoSuImpegni): OltreDotazione | null {
  const r = ripartizioneImpegnato(d);
  const eccedenza = eccedenzaImpegnato(r, d.dotazioneSpesaPubblica);
  if (!r || !eccedenza) return null;
  return { nome: r.topUp > 0 ? IMPEGNATO_SENZA_TOP_UP : 'Importo impegnato', soggetto: soggettoImpegnato(r), valore: r.senzaTopUp, dotazione: valoreDi(d.dotazioneSpesaPubblica) as number, eccedenza };
}

function ResiduoImpegni({ filtri, titolo }: PropsSezione) {
  const topUp = useTopUpSelezione(filtri, useImpegnatoOltre(filtri));
  return (
    <Parti titolo={titolo} grafico="Suddivisione della dotazione fra importo impegnato e dotazione residua" stato={useResiduoImpegni(filtri)} segnale={useSelezioneSenzaInterventi(filtri)} fonte="Fonte: TX-0006"
      scaricamenti={datiDelReport(titolo, 'residuoImpegni', filtri)} negativi={{ [DOTAZIONE_RESIDUA]: MOTIVO_IMPEGNATO_OLTRE_DOTAZIONE }} filtroAnno={conFiltroAnno(filtri)} topUp={topUp}
      oltre={oltreDellImpegnato} parti={partiDelResiduo} voci={vociDelResiduo} nota={(d) => notaImpegnatoSullaDotazione(d, topUp)} />
  );
}

function ResiduoPagamenti({ filtri, titolo }: PropsSezione) {
  return (
    <Parti titolo={titolo} grafico="Suddivisione della dotazione fra pagamenti al netto delle rettifiche e dotazione residua" stato={useResiduoPagamenti(filtri)} segnale={useSelezioneSenzaInterventi(filtri)} misto fonte="Fonte: TX-0007"
      scaricamenti={datiDelReport(titolo, 'residuoPagamenti', filtri)} filtroAnno={conFiltroAnno(filtri)}
      parti={(d) => [['Pagamenti al netto delle rettifiche', d.pagamentiNettoRettifiche], ['Dotazione residua', d.dotazioneResidua]]}
      voci={(d) => [
        [diProgramma('Dotazione spesa pubblica', d.perimetro), d.dotazioneSpesaPubblica], [PAGATO_LORDO, d.importoPagato], ['Rettifiche', d.importoRettifiche],
        ['Pagamenti al netto delle rettifiche', d.pagamentiNettoRettifiche], ['Dotazione residua', d.dotazioneResidua],
      ]} />
  );
}

const SEZIONI: { titolo: string; grant: string; Componente: (p: PropsSezione) => ReactNode }[] = [
  // titoli delle note di revisione del 17/11/2026, coi codici RF in coda (scelta dell'utente dell'11/11/2026)
  { titolo: 'Importo stanziato rispetto alla dotazione (RF004)', grant: GRANT.stanziato, Componente: Stanziato },
  { titolo: "Pagamenti rispetto all'importo impegnato (RF005)", grant: GRANT.pagamentiSuImpegnato, Componente: PagamentiSuImpegnato },
  { titolo: 'Importo impegnato rispetto alla dotazione (RF006)', grant: GRANT.residuoImpegni, Componente: ResiduoImpegni },
  { titolo: 'Pagamenti rispetto alla dotazione (RF007)', grant: GRANT.residuoPagamenti, Componente: ResiduoPagamenti },
];

/** Il residuo sui pagamenti per intervento (RF007, R08), dalla stessa lettura di TX-0007 della sezione. */
function ResiduoInterventi({ filtri }: { filtri: Filtri }) {
  const segnale = useSelezioneSenzaInterventi(filtri);
  const stato = useResiduoPagamenti(filtri);
  // con la selezione vuota lo dicono le quattro sezioni: qui niente (review V1-06)
  if (segnale === 'vuota') return null;
  return (
    <VistaQuery stato={stato} inAttesa={segnale === 'in-attesa'} errorePersonalizzato={silenzioso}>
      {(d) => <ResiduoPerIntervento d={d} filtri={filtri} />}
    </VistaQuery>
  );
}

export function AvanzamentoReport({ filtri }: { filtri: Filtri }) {
  return (
    <>
      <IndicatoriEFlussi filtri={filtri} />
      <Griglia>
        {SEZIONI.map(({ titolo, grant, Componente }) => (
          <ConGrant key={grant} grant={grant} titolo={titolo}>
            <Componente filtri={filtri} titolo={titolo} />
          </ConGrant>
        ))}
      </Griglia>
      <ConGrant grant={GRANT.residuoPagamenti} titolo="Dotazione residua sui pagamenti per intervento (RF007)">
        <ResiduoInterventi filtri={filtri} />
      </ConGrant>
    </>
  );
}
