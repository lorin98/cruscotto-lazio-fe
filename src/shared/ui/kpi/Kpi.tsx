// Kpi — tessera di un indicatore (ADR 0027): etichetta con icona, valore, nota, quota opzionale. Un valore assente non
// diventa mai zero: la tessera dice "non disponibile" con il motivo. Dentro <NonPertinente> (filtro SIGC opposto, F3) la
// tessera e' in grigio, dice il motivo e non ha l'azione. Note di revisione del 17/11/2026: voci a punti elenco sotto il
// valore (panoramica delle domande); la prop `righe` (un numero per riga, 02/11/2026) e' uscita con la tessera che la usava
// (review step9 del 18/11/2026, J-08).
import { useId } from 'react';
import type { ReactNode } from 'react';
import { MotivoNonPertinente, useMotivoGiaDetto, useNonPertinenza } from '../card/NonPertinente';
import type { NomeIcona } from '../icona';
import { Icona } from '../icona';

export type TonoKpi = 'blu' | 'verde' | 'ambra' | 'scuro';

/**
 * Le voci a punti elenco sotto il valore, con un'intestazione facoltativa ("Di cui:"): note di revisione del 17/11/2026,
 * card della panoramica delle domande. Ogni voce ha una chiave stabile e il suo contenuto (testo o testo col valore pieno).
 */
export type ElencoKpi = { intestazione?: string; voci: readonly { chiave: string; contenuto: ReactNode }[] };

export function Kpi({
  etichetta,
  valore,
  unita,
  nota,
  quota,
  icona,
  tono = 'blu',
  assente,
  azione,
  nomeAccessibile,
  badge,
  valorePieno,
  elenco,
}: {
  etichetta: string;
  /** Voci a punti elenco sotto il valore; senza valore la tessera e' il solo elenco (es. lo stato di pagamento delle domande). */
  elenco?: ElencoKpi;
  /**
   * Il valore pieno quando quello mostrato e' in forma compatta (R09: "1,2 M€" su una riga): lo leggono i lettori di
   * schermo e il suggerimento al passaggio del mouse.
   */
  valorePieno?: string;
  /** Un badge in testo accanto all'etichetta (es. "Consuntivo" o "Previsione" della riserva). */
  badge?: string;
  valore?: string;
  unita?: string;
  nota?: string;
  /** Quota fra 0 e 1 resa come barra; omessa se non calcolabile. */
  quota?: number | null;
  icona: NomeIcona;
  tono?: TonoKpi;
  /** Testo completo dell'assenza (es. "Non disponibile: fonte impegni non attiva"): se presente il valore non si mostra. */
  assente?: string;
  /** Azione della tessera sotto il valore (es. il link che apre l'elenco delle domande contate). */
  azione?: ReactNode;
  /**
   * Nome della tessera per i lettori di schermo quando l'etichetta ha sigle da sciogliere (es. "Superficie ammissibile DS:
   * superficie delle domande di sostegno"); deve contenere l'etichetta visibile (WCAG 2.5.3). Assente = l'etichetta.
   */
  nomeAccessibile?: string;
}) {
  const np = useNonPertinenza();
  const nome = nomeAccessibile ?? etichetta;
  return (
    <section className={np ? 'ui-card ui-kpi ui-kpi--non-pertinente ui-dissolvenza' : 'ui-card ui-kpi ui-dissolvenza'} aria-label={np ? `${nome}, non pertinente al filtro ${np.filtro}` : nome}>
      <EtichettaKpi etichetta={etichetta} icona={icona} tono={tono} badge={badge} />
      <ValoreEdElenco valore={valore} unita={unita} assente={assente} pieno={valorePieno} elenco={elenco} />
      {nota && <p className="ui-kpi__nota">{nota}</p>}
      {!assente && <BarraQuota quota={quota} />}
      <MotivoSeDovuto />
      {azione && !np && <div className="ui-kpi__azione">{azione}</div>}
    </section>
  );
}

/**
 * Un valore in forma compatta (R09: "1,2 M€") col valore pieno per i lettori di schermo e il suggerimento al passaggio del
 * mouse; senza un pieno diverso, il solo valore. `children` sostituisce il valore visibile (es. il valore con l'unita').
 * Lo usano la tessera e le voci a punti che hanno importi (review step9 del 18/11/2026, J-07).
 */
export function ValoreCompatto({ valore, pieno, children }: { valore: string; pieno?: string; children?: ReactNode }) {
  const visibile = children ?? valore;
  if (!pieno || pieno === valore) return <>{visibile}</>;
  return (
    <span title={pieno}>
      <span aria-hidden="true">{visibile}</span>
      <span className="visually-hidden">{pieno}</span>
    </span>
  );
}

/** Il motivo della non pertinenza, se nessuna card intorno lo ha gia' detto (review J-01). */
function MotivoSeDovuto() {
  const np = useNonPertinenza();
  const detto = useMotivoGiaDetto();
  return np && !detto ? <MotivoNonPertinente np={np} /> : null;
}

function EtichettaKpi({ etichetta, icona, tono, badge }: { etichetta: string; icona: NomeIcona; tono: TonoKpi; badge?: string }) {
  return (
    <p className="ui-kpi__etichetta">
      <span className={`ui-kpi__icona ui-tono-${tono}`}>
        <Icona nome={icona} />
      </span>
      {etichetta}
      {badge && <span className="badge ui-badge-testo ms-1">{badge}</span>}
    </p>
  );
}

/** Il valore con l'unita', oppure l'assenza col suo motivo (mai uno zero al posto di un assente). */
function ValoreKpi({ valore, unita, assente, pieno }: { valore?: string; unita?: string; assente?: string; pieno?: string }) {
  if (assente) return <p className="ui-kpi__valore ui-kpi__valore--assente">{assente}</p>;
  // l'unita' resta accanto al compatto e nel pieno (review H-09)
  const pienoConUnita = pieno && pieno !== valore ? (unita ? `${pieno} ${unita}` : pieno) : undefined;
  return (
    <p className="ui-kpi__valore">
      <ValoreCompatto valore={valore ?? ''} pieno={pienoConUnita}>
        {valore}
        {unita && <small>{unita}</small>}
      </ValoreCompatto>
    </p>
  );
}

/**
 * Il corpo della tessera: il valore (o l'assenza) e sotto le voci a punti elenco. Con l'elenco e senza valore o assenza la
 * tessera e' il solo elenco: niente valore vuoto sopra; con l'assenza l'elenco non si mostra.
 */
function ValoreEdElenco({ elenco, ...corpo }: { elenco?: ElencoKpi; valore?: string; unita?: string; assente?: string; pieno?: string }) {
  const conElenco = elenco !== undefined && elenco.voci.length > 0;
  const soloElenco = conElenco && corpo.valore === undefined && !corpo.assente;
  return (
    <>
      {!soloElenco && <ValoreKpi {...corpo} />}
      {conElenco && !corpo.assente && <PuntiKpi elenco={elenco} />}
    </>
  );
}

/**
 * Le voci a punti elenco della tessera (un elenco vero: i lettori di schermo dicono quante voci); l'intestazione, se c'e',
 * da' il nome all'elenco (review step9 del 18/11/2026, J-13).
 */
function PuntiKpi({ elenco }: { elenco: ElencoKpi }) {
  const id = useId();
  const intestazione = elenco.intestazione ? `${id}-intestazione` : undefined;
  return (
    <div className="ui-kpi__elenco">
      {intestazione && (
        <p className="ui-kpi__intestazione" id={intestazione}>
          {elenco.intestazione}
        </p>
      )}
      <ul className="ui-kpi__punti" aria-labelledby={intestazione}>
        {elenco.voci.map((v) => (
          <li key={v.chiave}>{v.contenuto}</li>
        ))}
      </ul>
    </div>
  );
}

/** La quota fra 0 e 1 come barra; niente se non calcolabile o negativa. */
function BarraQuota({ quota }: { quota: number | null | undefined }) {
  // la barra si ferma al pieno, il testo accessibile dice il valore vero (oltre il 100%: review v3 X-05, WCAG 1.1.1)
  if (quota == null || quota < 0) return null;
  const percentuale = quota * 100;
  return (
    <div className="ui-barra" role="img" aria-label={`${percentuale.toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`}>
      <span className={`ui-barra__${Math.round(Math.min(100, percentuale) / 5) * 5}`} />
    </div>
  );
}
