// Kpi — tessera di un indicatore (ADR 0027): etichetta con icona, valore, nota, quota opzionale. Un valore assente non
// diventa mai zero: la tessera dice "non disponibile" con il motivo. Dentro <NonPertinente> (filtro SIGC opposto, F3) la
// tessera e' in grigio, dice il motivo e non ha l'azione.
import type { ReactNode } from 'react';
import { MotivoNonPertinente, useMotivoGiaDetto, useNonPertinenza } from '../card/NonPertinente';
import type { NomeIcona } from '../icona';
import { Icona } from '../icona';

export type TonoKpi = 'blu' | 'verde' | 'ambra' | 'scuro';

/** Una riga di una tessera con piu' numeri: il numero gia' formattato e la sua voce ("36.846", "pagate"). */
export type RigaKpi = { valore: string; voce: string };

/**
 * Le voci a punti elenco sotto il valore, con un'intestazione facoltativa ("Di cui:"): note di revisione del 17/11/2026,
 * card della panoramica delle domande. Ogni voce ha una chiave stabile e il suo contenuto (testo o testo col valore pieno).
 */
export type ElencoKpi = { intestazione?: string; voci: readonly { chiave: string; contenuto: ReactNode }[] };

export function Kpi({
  etichetta,
  valore,
  righe,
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
  /**
   * Piu' numeri nella stessa tessera, uno per riga con la sua voce ("36.846 pagate"), al posto di {@link valore} (con righe,
   * valore, unita e valorePieno non si mostrano): mai su una riga sola che esce dalla tessera con numeri grandi (elenco operativo,
   * richiesta dell'utente del 02/11/2026). Un elenco vuoto vale come assente: si mostra il valore.
   */
  righe?: readonly RigaKpi[];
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
      <ValoreEdElenco valore={valore} righe={righe} unita={unita} assente={assente} pieno={valorePieno} elenco={elenco} />
      {nota && <p className="ui-kpi__nota">{nota}</p>}
      {!assente && <BarraQuota quota={quota} />}
      <MotivoSeDovuto />
      {azione && !np && <div className="ui-kpi__azione">{azione}</div>}
    </section>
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
  if (pieno && pieno !== valore) {
    // l'unita' resta accanto al compatto e nel pieno (review H-09)
    const pienoConUnita = unita ? `${pieno} ${unita}` : pieno;
    return (
      <p className="ui-kpi__valore" title={pienoConUnita}>
        <span aria-hidden="true">
          {valore}
          {unita && <small>{unita}</small>}
        </span>
        <span className="visually-hidden">{pienoConUnita}</span>
      </p>
    );
  }
  return (
    <p className="ui-kpi__valore">
      {valore}
      {unita && <small>{unita}</small>}
    </p>
  );
}

/**
 * Il valore della tessera: piu' numeri uno per riga se ci sono righe, altrimenti il valore singolo. L'assenza col suo motivo
 * prevale sempre (mai una tessera muta); un elenco vuoto vale come nessuna riga.
 */
function CorpoKpi({ righe, ...valore }: { righe?: readonly RigaKpi[]; valore?: string; unita?: string; assente?: string; pieno?: string }) {
  return righe?.length && !valore.assente ? <RigheKpi righe={righe} /> : <ValoreKpi {...valore} />;
}

/**
 * Piu' numeri della tessera, uno per riga con la sua voce: l'elenco si legge anche senza l'etichetta. role="list" perche' con
 * list-style none WebKit toglie il ruolo all'elenco (VoiceOver non annuncerebbe "elenco, 3 elementi").
 */
function RigheKpi({ righe }: { righe: readonly RigaKpi[] }) {
  return (
    <ul className="ui-kpi__righe" role="list">
      {righe.map((r) => (
        <li key={r.voce}>
          <strong>{r.valore}</strong> {r.voce}
        </li>
      ))}
    </ul>
  );
}

/**
 * Il corpo della tessera: il valore (o le righe, o l'assenza) e sotto le voci a punti elenco. Con l'elenco e senza valore, righe
 * o assenza la tessera e' il solo elenco: niente valore vuoto sopra; con l'assenza l'elenco non si mostra.
 */
function ValoreEdElenco({ elenco, ...corpo }: { elenco?: ElencoKpi; righe?: readonly RigaKpi[]; valore?: string; unita?: string; assente?: string; pieno?: string }) {
  const conElenco = elenco !== undefined && elenco.voci.length > 0;
  const soloElenco = conElenco && corpo.valore === undefined && !corpo.righe?.length && !corpo.assente;
  return (
    <>
      {!soloElenco && <CorpoKpi {...corpo} />}
      {conElenco && !corpo.assente && <PuntiKpi elenco={elenco} />}
    </>
  );
}

/** Le voci a punti elenco della tessera, con l'intestazione se c'e' (un elenco vero: i lettori di schermo dicono quante voci). */
function PuntiKpi({ elenco }: { elenco: ElencoKpi }) {
  return (
    <div className="ui-kpi__elenco">
      {elenco.intestazione && <p className="ui-kpi__intestazione">{elenco.intestazione}</p>}
      <ul className="ui-kpi__punti">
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
