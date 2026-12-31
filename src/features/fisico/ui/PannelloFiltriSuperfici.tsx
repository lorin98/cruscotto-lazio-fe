// PannelloFiltriSuperfici — pannello laterale dei filtri delle superfici (flusso superfici approvato, come nel
// finanziario: OP-FIS-01). Il pannello dei filtri del programma con le voci di TX-0060 dell'elenco operativo (decisione G2)
// e il suo stato senza voci (senza il grant di TX-0060 o con TX-0060 in errore: Intervento propone i codici delle righe
// della risposta, il report resta leggibile) e' quello comune di entities/filtri (PannelloFiltriProgramma, nato qui e
// spostato quando l'istituzionale ne ha avuto bisogno uguale); qui l'anno di raccolta (dal 28/12/2026, al posto della
// campagna a un solo anno: wireframe superfici approvato il 28/12/2026, D-01 Rev. 4 del backend), a scelta multipla con le
// voci di TX-0060 (`anni`), che restano tutte anche con anni gia' scelti; gli anni scelti che TX-0060 non ha restano voci.
// La scelta e' una bozza: "Applica i filtri" la porta nell'indirizzo, "Azzera" toglie subito i filtri. I controlli sono
// quelli del kit (gruppo, caselle), bootstrap-italia nativi; focus trap ed Esc del PannelloLaterale di react-aria.
import { GruppoAnnoRaccolta, PannelloFiltriProgramma } from '../../../entities/filtri';
import type { StatoQuery } from '../../../shared/ui';
import type { ValoriFiltriElenco } from '../api';
import { conAnni } from '../lib/criteri';
import type { Criteri } from '../lib/criteri';

const NOTA =
  "Voci di Intervento, obiettivi e azioni portanti dai valori dei filtri dell'elenco operativo (TX-0060, valori regionali); voci di Anno di raccolta dagli anni degli stessi valori. Voci dello stesso filtro in alternativa (O); filtri diversi insieme (E). Con più anni scelti gli indicatori, le barre per intervento e la verifica incrociata sono dell'anno più recente fra quelli scelti (le superfici di campagne diverse non si sommano) e la serie per campagna mostra gli anni scelti. I filtri restano nell'indirizzo della pagina.";

const NOTA_ANNO = "Campagna della domanda, come negli altri ambiti (per l'ASR2-20 la campagna del file). Gli anni presenti nei valori dei filtri dell'elenco operativo (TX-0060). Nessun anno scelto = tutte le campagne.";

interface PropsPannello {
  aperto: boolean;
  criteri: Criteri;
  /** La lettura di TX-0060; null senza il grant csr.tx-0060.read. */
  valori: StatoQuery<ValoriFiltriElenco> | null;
  /** Codici degli interventi della risposta: le voci di Intervento senza TX-0060. */
  codiciRisposta: readonly string[];
  onApplica: (c: Criteri) => void;
  onChiudi: () => void;
}

export function PannelloFiltriSuperfici(pannello: PropsPannello) {
  return (
    <PannelloFiltriProgramma<Criteri>
      {...pannello}
      titolo="Filtri delle superfici ammissibili"
      nessuno={{}}
      nota={NOTA}
      altriGruppi={(bozza, setBozza) => (
        <GruppoAnnoRaccolta anni={pannello.valori?.data?.anni} scelti={bozza.anno ?? []} onCambia={(anni) => setBozza((b) => conAnni(b, anni))} nota={NOTA_ANNO} />
      )}
    />
  );
}
