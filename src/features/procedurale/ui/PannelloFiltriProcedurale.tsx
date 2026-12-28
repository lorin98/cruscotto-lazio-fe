// PannelloFiltriProcedurale — pannello laterale dei filtri dei report procedurali (wireframe panoramica approvato, "Filtri
// dei report procedurali"): il pannello comune di entities/filtri (PannelloFiltriProgramma, lo stesso di fisico e
// istituzionale) con le voci di TX-0024 della slice (interventi senza AT001, OS, OG, OP) e senza l'azione portante
// (RF024), poi il gruppo "Anno di raccolta" con gli anni di TX-0024 (entities/filtri, revisioni del 28/12/2026, D-01 Rev. 3
// del backend: con un anno le domande non rilasciate restano fuori), poi il gruppo dello stato domanda area programmazione
// con le voci di TX-0025 (le dieci di RF025, gli stati
// osservati, la voce senza stato; non uno stato osservato con un codice che l'indirizzo non esprime, detto in una nota).
// Il dettaglio dell'intervento ha il solo gruppo dello stato (la forma senza il gruppo dello stato era delle Unit Amount,
// TX-0030, del fisico dal 29/10/2026: tolta). La nota dice che i filtri valgono per tutte le pagine dei report del
// procedurale e che le determine di una domanda si cercano per codice a barre, senza filtri (wireframe panoramica
// approvato il 30/10/2026). La scelta e' una bozza: "Applica i filtri" la porta
// nell'indirizzo, "Azzera" toglie subito i filtri. PannelloLaterale di react-aria (focus trap, Esc, ritorno del focus); controlli
// bootstrap-italia nativi del kit.
import { useId } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { GruppoAnnoRaccolta, PannelloFiltriProgramma, useBozzaFiltri } from '../../../entities/filtri';
import { Caricamento, Caselle, Gruppo, PannelloLaterale } from '../../../shared/ui';
import type { StatoQuery } from '../../../shared/ui';
import { etichettaStatoArea, notaStatiEsclusi, vociDelloStatoNelPannello } from '../lib/criteri';
import type { CriteriProcedurali } from '../lib/criteri';
import type { ValoriFiltri, ValoriStatiArea } from '../lib/dto';
import type { FormaCriteri } from './useCriteriNellIndirizzo';

const NOTA =
  "I filtri restano nell'indirizzo della pagina e valgono per tutte le pagine dei report del procedurale; le determine di una domanda si cercano per codice a barre, senza filtri. Voci da TX-0024 e TX-0025 (dati di programma, regionali).";
const TITOLO_STATO = 'Stato domanda area programmazione';
const NOTA_ANNO =
  "Campagna della domanda (per le domande di sostegno NO SIGC l'anno di rilascio; per una domanda di pagamento senza anno quello della sua domanda di sostegno). Gli anni presenti nei dati (TX-0024, anniRaccolta). Con un anno scelto le domande non rilasciate, che non hanno l'anno, restano fuori.";

interface PropsStato {
  statiArea: StatoQuery<ValoriStatiArea> | null;
  bozza: CriteriProcedurali;
  setBozza: Dispatch<SetStateAction<CriteriProcedurali>>;
}

/**
 * Le voci dello stato: quelle di TX-0025 che l'indirizzo esprime (le altre no, e la nota dice quante sono), oppure, senza
 * (grant o errore), le sole chiavi gia' scelte, da poter togliere.
 */
function VociDelloStato({ statiArea, bozza, setBozza }: PropsStato) {
  const id = useId();
  const scelti = bozza.stato ?? [];
  const valori = statiArea?.data?.valori;
  const nelPannello = valori ? vociDelloStatoNelPannello(valori) : null;
  const opzioni = nelPannello ? nelPannello.voci.map((v) => ({ valore: v.chiave, etichetta: etichettaStatoArea(v) })) : scelti.map((s) => ({ valore: s }));
  return (
    <>
      {!nelPannello && <p className="ui-nota">Valori dello stato area programmazione non disponibili: restano le voci dell&apos;indirizzo.</p>}
      <Caselle id={`${id}-stato`} etichetta={TITOLO_STATO} opzioni={opzioni} scelti={scelti} onCambia={(v) => setBozza((b) => ({ ...b, stato: v.length > 0 ? v : undefined }))} />
      <p className="ui-nota">Le dieci voci di RF025, poi gli stati osservati e la voce senza stato, con le descrizioni del backend.</p>
      {nelPannello && nelPannello.escluse > 0 && <p className="ui-nota">{notaStatiEsclusi(nelPannello.escluse)}</p>}
    </>
  );
}

/** Il gruppo dello stato area programmazione (TX-0025): in caricamento lo scheletro. */
function GruppoStato(p: PropsStato) {
  const inCorso = p.statiArea !== null && p.statiArea.data === undefined && !p.statiArea.isError;
  return (
    <Gruppo titolo={TITOLO_STATO} scelti={(p.bozza.stato ?? []).length} aperto>
      {inCorso ? <Caricamento testo="Caricamento degli stati area programmazione…" /> : <VociDelloStato {...p} />}
    </Gruppo>
  );
}

export interface PropsPannello {
  aperto: boolean;
  forma: FormaCriteri;
  criteri: CriteriProcedurali;
  /** La lettura di TX-0024; null senza il grant csr.tx-0024.read. */
  valori: StatoQuery<ValoriFiltri> | null;
  /** La lettura di TX-0025; null senza il grant csr.tx-0025.read. */
  statiArea: StatoQuery<ValoriStatiArea> | null;
  /** Codici degli interventi della risposta del report: le voci di Intervento senza TX-0024. */
  codiciRisposta: readonly string[];
  onApplica: (c: CriteriProcedurali) => void;
  onChiudi: () => void;
}

/** Il dettaglio dell'intervento: il solo stato area programmazione (l'intervento e' quello della route). */
function PannelloDelloStato({ aperto, criteri, statiArea, onApplica, onChiudi }: PropsPannello) {
  const { bozza, setBozza } = useBozzaFiltri(aperto, criteri);
  const azioni = (
    <>
      <button
        type="button"
        className="btn btn-outline-primary"
        onClick={() => {
          setBozza({});
          onApplica({});
        }}
      >
        Azzera
      </button>
      <button type="button" className="btn btn-primary" onClick={() => onApplica(bozza)}>
        Applica i filtri
      </button>
    </>
  );
  return (
    <PannelloLaterale aperto={aperto} onChiudi={onChiudi} titolo="Filtri del dettaglio dell'intervento" descrizione="Restano nell'indirizzo della pagina." azioni={azioni}>
      <GruppoStato statiArea={statiArea} bozza={bozza} setBozza={setBozza} />
    </PannelloLaterale>
  );
}

export function PannelloFiltriProcedurale(props: PropsPannello) {
  const { forma, criteri, statiArea, ...pannello } = props;
  if (forma === 'soloStato') return <PannelloDelloStato {...props} />;
  const anni = props.valori?.data?.anniRaccolta;
  const altriGruppi = (bozza: CriteriProcedurali, setBozza: Dispatch<SetStateAction<CriteriProcedurali>>) => (
    <>
      <GruppoAnnoRaccolta anni={anni} scelti={bozza.anno ?? []} onCambia={(v) => setBozza((b) => ({ ...b, anno: v.length > 0 ? v : undefined }))} nota={NOTA_ANNO} />
      <GruppoStato statiArea={statiArea} bozza={bozza} setBozza={setBozza} />
    </>
  );
  return <PannelloFiltriProgramma<CriteriProcedurali> {...pannello} criteri={criteri} titolo="Filtri dei report procedurali" nessuno={{}} nota={NOTA} senzaAzione altriGruppi={altriGruppi} />;
}
