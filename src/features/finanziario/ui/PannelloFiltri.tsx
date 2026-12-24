// PannelloFiltri — pannello laterale dei filtri di RF001 (UI v2, wireframe panoramica): interventi con ricerca e caselle
// (codice e descrizione dal backend), OS, OG e OP come chip, azione portante disabilitata con la spiegazione finche' manca
// il legame (OP-002): i gruppi e la bozza sono quelli comuni col fisico (entities/filtri: GruppiProgramma, useBozzaFiltri).
// La scelta e' una bozza: "Applica" la porta nell'indirizzo; "Azzera" toglie subito tutti i filtri dall'indirizzo, senza passare da
// "Applica" (note di revisione del 17/11/2026, punto 1: come nell'elenco operativo). Valori ammessi solo quelli di TX-0001; stesso
// filtro = valori in alternativa, filtri diversi = insieme.
import { GruppiProgramma, useBozzaFiltri } from '../../../entities/filtri';
import { ErroreVista, Gruppo, PannelloLaterale, Scelte, VistaQuery } from '../../../shared/ui';
import { useFiltri } from '../api';
import { ETICHETTA_ANNO, senzaAzioneSeNonDisponibile } from '../lib/filtri';
import type { Filtri } from '../lib/filtri';

/**
 * Il gruppo "Anno di raccolta" (revisioni del 24/12/2026, R5 e scelta D7; D-15 del backend): gli anni di TX-0001 (anniRaccolta)
 * come chip, piu' anni in alternativa; solo nel finanziario.
 */
function GruppoAnnoRaccolta({ anni, scelti, onCambia }: { anni: readonly number[]; scelti: readonly string[]; onCambia: (v: string[]) => void }) {
  return (
    <Gruppo titolo={ETICHETTA_ANNO} scelti={scelti.length}>
      {anni.length === 0 ? (
        <p className="ui-nota mb-0">Nessun anno di raccolta nei dati.</p>
      ) : (
        <Scelte etichetta={ETICHETTA_ANNO} opzioni={anni.map((a) => ({ valore: String(a) }))} scelti={scelti} onCambia={onCambia} />
      )}
      <p className="ui-nota mb-0">
        {"Campagna della domanda (per le domande di sostegno NO SIGC l'anno di rilascio). Filtra domande, pagamenti e impegnato; non la dotazione, le quote, il top-up e lo stanziato del periodo."}
      </p>
    </Gruppo>
  );
}

export function PannelloFiltri({ aperto, valori, onApplica, onChiudi }: { aperto: boolean; valori: Filtri; onApplica: (f: Filtri) => void; onChiudi: () => void }) {
  const stato = useFiltri(aperto);
  const legame = stato.data?.legameAzioniDisponibile === true;
  // all'apertura la bozza riparte dai filtri applicati
  const { bozza, setBozza, imposta } = useBozzaFiltri(aperto, valori);
  const azzera = () => {
    setBozza({});
    onApplica({});
  };
  return (
    <PannelloLaterale
      aperto={aperto}
      onChiudi={onChiudi}
      titolo="Filtri"
      descrizione="Valgono per tutti i report del finanziario e restano nell'indirizzo della pagina."
      azioni={
        <>
          <button type="button" className="btn btn-outline-primary" onClick={() => azzera()}>
            Azzera
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onApplica(senzaAzioneSeNonDisponibile(bozza, legame))}>
            Applica i filtri
          </button>
        </>
      }
    >
      <VistaQuery
        stato={stato}
        errorePersonalizzato={(e) => <ErroreVista errore={e} contesto="Valori dei filtri non disponibili: i report restano consultabili senza filtri." onRiprova={() => void stato.refetch()} />}
        eVuoto={(d) => (d.interventi ?? []).length === 0}
        vuoto="Nessun intervento in programmazione: i filtri non sono disponibili."
      >
        {(dati) => (
          <>
            <GruppiProgramma valori={dati} bozza={bozza} imposta={imposta} />
            <GruppoAnnoRaccolta anni={dati.anniRaccolta ?? []} scelti={bozza.anno ?? []} onCambia={(v) => setBozza((b) => ({ ...b, anno: v.length > 0 ? v : undefined }))} />
          </>
        )}
      </VistaQuery>
    </PannelloLaterale>
  );
}
