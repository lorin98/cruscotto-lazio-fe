// RiservaReport — pattern DS "report" (route /finanziario/sigc/riserva, TX-0014/RF014, wireframe riserva.html): fase e
// valori della riserva al 5% dell'anno n con le date dell'anno scelto, utilizzo progressivo (linea + tabella). Il dato
// e' regionale e l'endpoint non accetta i filtri del finanziario (OP-FE-03): la pagina lo dice invece di mostrare filtri
// che non si applicano. Il 404 NOT_FOUND (anno senza movimenti) e' uno stato vuoto spiegato, non un errore. Come nel
// backend la fase e' calcolata al giorno della consultazione, gli importi sono quelli dell'istantanea alla data di
// estrazione: la tabella lo dichiara e avvisa se l'istantanea precede la fase attuale (lib/riserva.ts). UI v2 (wireframe
// riserva v2): quattro KPI (accumulato, congelato, utilizzato, residuo), linea dell'utilizzo cumulato con zoom e la
// riserva accumulata come riferimento, voci di contorno in tabella. Revisioni del 31/10/2026, forme A scelte dall'utente il
// 01/11/2026: R17 blocco "Montante e riserve" (montante in alto, riserva del 5% e residuo del 2% in due riquadri col badge
// Consuntivo o Previsione), R18 linea a gradini con le fasi, la soglia della riserva e il testo di lettura sopra. Il filtro
// SIGC non si applica (F4): la pagina non ha la barra dei filtri. Revisioni del 15/12/2026 (mail di Deloitte / Regione Lazio
// del 14/12/2026, R4; D-14 del backend, wireframe riserva.html): sei riquadri (accumulato, congelato, utilizzato della riserva
// al 5% con percentuale e finestra, residuo al 2%, utilizzato del residuo con percentuale e finestra, residuo ancora
// disponibile), utilizzo progressivo a due linee e tabella con riferimento e quota. Review step9 del 15/12/2026: titoli e fonti
// del wireframe, riferimento e quota come testi (TabellaStatica), finestre del backend anche nella tabella dei valori; percentuali
// con una cifra decimale dagli importi, come il wireframe (lib/riserva, percentualeUso).
import { ValoreImporto } from '../../../entities/importo';
import { formatDate, importoKpi, testoOpzionale } from '../../../shared/lib';
import { CardGrafico, Griglia, Kpi, PulsantiScarica, Sezione, TabellaStatica, TabellaVoci, VistaQuery, Vuoto } from '../../../shared/ui';
import type { ColonnaStatica, Scaricamento } from '../../../shared/ui';
import { esportaRiserva, rispostaRiservaAssente, useRiserva } from '../api';
import type { MonitoraggioRiserva, UtilizzoRiserva } from '../api';
import { scaricamentiDati } from './esportazioni';
import { euroOpzionale } from '../lib/formato';
import { graficoUtilizzoRiserva, letturaUtilizzoRiserva } from '../lib/grafici';
import {
  NATURA_RISERVA,
  aiutoRiserva,
  etichettaFaseRiserva,
  istantaneaAnteriore,
  kpiRiserva,
  nomeQuota,
  noteQuoteRiserva,
  riservaDelMontante,
  testoAncoraDisponibile,
  testoCongelato,
  testoQuota,
  testoResiduo,
  utilizzoOltreResiduo,
  utilizzoOltreRiserva,
  valoreResiduo,
} from '../lib/riserva';
import type { ValoreKpiRiserva } from '../lib/riserva';
import { PerimetroSezione } from './comuni';
import { SelettoreAnno } from './SelettoreAnno';

/** Data di oggi (locale) in forma ISO AAAA-MM-GG, confrontabile con le date del contratto. */
function oggiIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// riferimento (testo libero della DGR) e quota sono testi, a sinistra; importi a destra (review step9 J10)
const COLONNE_UTILIZZO: ColonnaStatica<UtilizzoRiserva>[] = [
  { chiave: 'data', titolo: 'Data', resa: (u) => formatDate(u.data) || 'senza data' },
  { chiave: 'riferimento', titolo: 'Riferimento', resa: (u) => u.riferimento ?? 'non indicato' },
  { chiave: 'quota', titolo: 'Quota', resa: (u) => nomeQuota(u.quota) },
  { chiave: 'importo', titolo: 'Importo', resa: (u) => euroOpzionale(u.importo), numerica: true },
  { chiave: 'cumulato', titolo: 'Cumulato della quota', resa: (u) => euroOpzionale(u.cumulato), numerica: true },
];

// forma compatta col valore pieno accessibile (R09)
const importo = (v: ValoreKpiRiserva) => importoKpi(v.valore);

/**
 * I sei valori della riserva come KPI (wireframe riserva.html del 15/12/2026): riserva al 5% (accumulato, congelato,
 * utilizzato) e residuo al 2% (assegnato, utilizzato, ancora disponibile); un valore che non c'e' ancora dice quando ci sara'
 * (lib/riserva, kpiRiserva).
 */
function KpiRiserva({ d, anno }: { d: MonitoraggioRiserva; anno: number }) {
  const k = kpiRiserva(d, anno, oggiIso());
  return (
    <Sezione titolo="Riserva al 5% e residuo al 2%: importi e utilizzi" livello={3}>
      <Griglia colonne={4}>
        <Kpi etichetta="Importo accumulato" icona="it-card" tono="scuro" {...importo(k.accumulato)} assente={k.accumulato.assente} nota={k.accumulato.nota} />
        <Kpi etichetta="Importo congelato" icona="it-presentation" tono="blu" {...importo(k.congelato)} assente={k.congelato.assente} nota={k.congelato.nota} />
        <Kpi etichetta="Utilizzato riserva 5%" icona="it-chart-line" tono={k.utilizzato.oltreRiserva ? 'ambra' : 'verde'} {...importo(k.utilizzato)} assente={k.utilizzato.assente} nota={k.utilizzato.nota} />
        <Kpi etichetta="Residuo 2%" icona="it-calendar" tono="ambra" {...importo(k.residuo)} assente={k.residuo.assente} nota={k.residuo.nota} />
      </Griglia>
      <Griglia>
        <Kpi etichetta="Utilizzato riserva 2%" icona="it-chart-line" tono={k.utilizzatoResiduo.oltreResiduo ? 'ambra' : 'verde'} {...importo(k.utilizzatoResiduo)} assente={k.utilizzatoResiduo.assente} nota={k.utilizzatoResiduo.nota} />
        <Kpi etichetta="Residuo 2% ancora disponibile" icona="it-calendar" tono="scuro" {...importo(k.ancoraDisponibile)} assente={k.ancoraDisponibile.assente} nota={k.ancoraDisponibile.nota} />
      </Griglia>
    </Sezione>
  );
}

/** R17: il montante dei pagamenti in alto, la riserva del 5% e il residuo del 2% in due riquadri con la loro natura. */
function MontanteERiserve({ d, anno }: { d: MonitoraggioRiserva; anno: number }) {
  const note = noteQuoteRiserva(anno, d);
  const [riserva, residuo] = [riservaDelMontante(d), valoreResiduo(d)];
  const euro = (v: number | null) => importoKpi(v);
  return (
    <Sezione titolo={`Montante e riserve dell'anno ${anno}`} livello={3}>
      <Griglia colonne={4}>
        <Kpi etichetta={`Montante dei pagamenti dell'anno ${anno}`} icona="it-card" tono="scuro" {...euro(d.montantePagamenti ?? null)} assente={d.montantePagamenti == null ? 'Non disponibile' : undefined} nota="base di calcolo di entrambe le riserve" />
      </Griglia>
      <Griglia>
        <Kpi etichetta={`Riserva di efficacia (${testoQuota(d.quotaRiserva, '5%')})`} badge={NATURA_RISERVA[d.naturaRiserva ?? '']} icona="it-presentation" tono="blu" {...euro(riserva)} assente={riserva === null ? 'Non calcolabile: manca il montante o la quota' : undefined} nota={note.riserva} />
        <Kpi etichetta={`Residuo (${testoQuota(d.quotaResiduo, '2%')})`} badge={NATURA_RISERVA[d.naturaResiduo ?? '']} icona="it-calendar" tono="ambra" {...euro(residuo)} assente={residuo === null ? 'Non calcolabile: manca il montante o la quota' : undefined} nota={note.residuo} />
      </Griglia>
      <p className="ui-fonte">Fonte: TX-0014 (montante dei pagamenti, quote e natura della riserva e del residuo). Sotto: la riserva al 5% e il residuo al 2% con i loro utilizzi.</p>
    </Sezione>
  );
}

function ValoriRiserva({ d, anno }: { d: MonitoraggioRiserva; anno: number }) {
  const estrazione = d.dataEstrazione;
  return (
    <>
      {istantaneaAnteriore(d.fase, anno, estrazione) && (
        <p className="small mb-2">
          {`Gli importi sono dell'estrazione del ${formatDate(estrazione)}, precedente all'inizio della fase attuale: non la rappresentano ancora.`}
        </p>
      )}
      {utilizzoOltreRiserva(d) && (
        <div className="alert alert-warning my-2">{"L'utilizzato della riserva al 5% supera la riserva (congelata o, prima del congelamento, accumulata) di questa estrazione."}</div>
      )}
      {utilizzoOltreResiduo(d) && (
        <div className="alert alert-warning my-2">{"L'utilizzato della riserva al 2% supera il residuo assegnato (zero se la riserva al 5% è stata utilizzata tutta o non è ancora congelata)."}</div>
      )}
      <MontanteERiserve d={d} anno={anno} />
      <KpiRiserva d={d} anno={anno} />
      <TabellaVoci
        caption={estrazione ? `Riserva dell'anno ${anno}: valori all'estrazione del ${formatDate(estrazione)}` : `Riserva dell'anno ${anno}`}
        voci={[
          { etichetta: 'Fase (calcolata al giorno della consultazione)', valore: etichettaFaseRiserva(d.fase, anno) },
          { etichetta: 'Data di estrazione', valore: testoOpzionale(formatDate(estrazione)) },
          { etichetta: 'Data di congelamento', valore: testoOpzionale(formatDate(d.dataCongelamento)) },
          { etichetta: 'Montante dei pagamenti', valore: euroOpzionale(d.montantePagamenti) },
          { etichetta: 'Importo accumulato', valore: euroOpzionale(d.importoAccumulato) },
          { etichetta: 'Importo congelato', valore: testoCongelato(d.importoCongelato, anno, estrazione) },
          { etichetta: 'Utilizzato riserva 5%', valore: euroOpzionale(d.importoUtilizzato) },
          { etichetta: 'Residuo 2%', valore: testoResiduo(d.importoResiduoDisponibile, anno, estrazione, oggiIso(), d) },
          { etichetta: 'Utilizzato riserva 2%', valore: euroOpzionale(d.importoUtilizzatoResiduo) },
          { etichetta: 'Residuo 2% ancora disponibile', valore: testoAncoraDisponibile(d, anno, oggiIso()) },
          { etichetta: 'Regola n+2', valore: <ValoreImporto importo={d.regolaN2} /> },
        ]}
      />
    </>
  );
}

function UtilizzoProgressivo({ d, anno, scaricamenti }: { d: MonitoraggioRiserva; anno: number; scaricamenti: Scaricamento[] }) {
  const utilizzi = d.utilizzoProgressivo ?? [];
  if (utilizzi.length === 0) return <p>Nessun utilizzo registrato.</p>;
  return (
    <>
      <CardGrafico
        titolo="Utilizzo progressivo cumulato"
        sottotitolo={letturaUtilizzoRiserva(d, anno)}
        dati={graficoUtilizzoRiserva(d, anno)}
        fonte={'Fonte: TX-0014 (utilizzi con data, riferimento, quota, importo e cumulato della quota). Un utilizzo senza riferimento dice "non indicato".'}
        livello={3}
        scaricamenti={scaricamenti}
      />
      <TabellaStatica caption="Utilizzo progressivo" colonne={COLONNE_UTILIZZO} righe={utilizzi} chiaveRiga={(u, k) => `${k}-${u.data ?? 'senza data'}`} />
    </>
  );
}

function Riserva({ anno }: { anno: number }) {
  const stato = useRiserva(anno);
  const assente = (e: unknown) =>
    rispostaRiservaAssente(e) ? <Vuoto>{`Nessuna riserva calcolata per il ${anno}. Scegli un altro anno.`}</Vuoto> : null;
  const dati = scaricamentiDati(`Riserva di efficacia ${anno}`, 'riserva', (formato) => esportaRiserva(anno, formato));
  // i file solo con la riserva caricata: per un anno mai calcolato il backend risponde 404 anche all'export
  return (
    <Sezione titolo={`Riserva di efficacia (5% e 2%) dell'anno ${anno} (RF014)`} strumenti={stato.data && <PulsantiScarica oggetto={`i dati della riserva ${anno}`} scaricamenti={dati} />}>
      <VistaQuery stato={stato} errorePersonalizzato={assente}>
        {(d) => (
          <>
            <PerimetroSezione perimetro={d.perimetro} />
            <ValoriRiserva d={d} anno={anno} />
            <UtilizzoProgressivo d={d} anno={anno} scaricamenti={dati} />
          </>
        )}
      </VistaQuery>
    </Sezione>
  );
}

export function RiservaReport({ anno, onCambiaAnno }: { anno: number | undefined; onCambiaAnno: (anno: number | undefined) => void }) {
  return (
    <>
      {/* dal 24/12/2026 (D-15) il filtro per anno di raccolta usa lo stesso parametro: qui e' l'anno n della riserva */}
      <p className="mb-2">
        {"Dato regionale: i filtri del finanziario, il filtro SIGC e il filtro per anno di raccolta non si applicano alla riserva; l'anno qui sotto è l'anno n della riserva."}
      </p>
      <SelettoreAnno id="f-anno-riserva" etichetta="Anno di riferimento (anno n)" aiuto={aiutoRiserva(anno)} anno={anno} onCambia={onCambiaAnno} />
      {anno === undefined ? <Vuoto>{"Scegli l'anno della riserva da consultare."}</Vuoto> : <Riserva anno={anno} />}
    </>
  );
}
