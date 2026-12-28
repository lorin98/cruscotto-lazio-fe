// GruppoAnnoRaccolta — il gruppo "Anno di raccolta" dei pannelli dei filtri del procedurale e delle superfici del fisico
// (revisioni del 28/12/2026, wireframe procedurale/panoramica e fisico/superfici approvati il 28/12/2026): caselle con gli
// anni della risposta dei valori dei filtri (TX-0024 anniRaccolta, TX-0060 anni), piu' anni in alternativa, e la nota che
// spiega la regola dell'anno nell'ambito. Un anno gia' scelto (dall'indirizzo) resta tra le voci anche se i valori non lo
// hanno, per poterlo togliere. Il finanziario ha il suo gruppo a chip (D-15, wireframe del 24/12/2026).
import { useId } from 'react';
import { Caselle, Gruppo } from '../../../shared/ui';
import { ETICHETTA_ANNO_RACCOLTA, annoDiRaccoltaValido } from '../lib/annoRaccolta';

export interface PropsGruppoAnnoRaccolta {
  /** Gli anni dei valori dei filtri; undefined se i valori non sono disponibili. */
  anni: readonly number[] | undefined;
  scelti: readonly string[];
  onCambia: (anni: string[]) => void;
  /** La regola dell'anno nell'ambito, sotto le caselle. */
  nota: string;
}

export function GruppoAnnoRaccolta({ anni, scelti, onCambia, nota }: PropsGruppoAnnoRaccolta) {
  const id = useId();
  const voci = Array.from(new Set([...(anni ?? []).map(String), ...scelti]))
    .filter(annoDiRaccoltaValido)
    .sort();
  return (
    <Gruppo titolo={ETICHETTA_ANNO_RACCOLTA} scelti={scelti.length} aperto>
      {voci.length === 0 ? (
        <p className="ui-nota mb-0">{anni === undefined ? 'Anni di raccolta non disponibili.' : 'Nessun anno di raccolta nei dati.'}</p>
      ) : (
        <Caselle id={`${id}-anno`} etichetta={ETICHETTA_ANNO_RACCOLTA} opzioni={voci.map((a) => ({ valore: a }))} scelti={[...scelti]} onCambia={(v) => onCambia([...v].sort())} />
      )}
      <p className="ui-nota mb-0">{nota}</p>
    </Gruppo>
  );
}
