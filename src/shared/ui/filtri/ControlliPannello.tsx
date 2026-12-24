// ControlliPannello — controlli senza dominio dei pannelli dei filtri (UI v2): gruppo a scomparsa col numero di valori
// scelti, caselle di un filtro ripetibile con la ricerca fra le voci oltre 8, scelte brevi come chip a pressione
// (ripetibili, o a scelta singola: ri-clic toglie). Prima erano copiati nel pannello dell'elenco operativo e nei gruppi del
// programma di entities/filtri, con una terza variante nel pannello delle superfici del fisico (review del fisico H1): ora
// una sola copia, qui. Controlli bootstrap-italia nativi (details/summary, fieldset/legend, caselle, bottoni con
// aria-pressed): nessun comportamento ARIA complesso, quindi niente react-aria; il focus trap e' del PannelloLaterale.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { filtraRighe } from '../../lib';

/**
 * Una voce di un filtro: il valore da rimandare e come si legge, `etichetta` (il testo intero, es. "SRB01 - Montagna")
 * oppure il valore come codice con la `descrizione` accanto.
 */
export interface OpzioneFiltro {
  valore: string;
  etichetta?: string;
  descrizione?: string;
}

/** Un gruppo del pannello: titolo con il numero di valori scelti, aperto o chiuso. */
export function Gruppo({ titolo, scelti, aperto = false, children }: { titolo: string; scelti: number; aperto?: boolean; children: ReactNode }) {
  return (
    <details className="ui-gruppo-filtro" open={aperto}>
      <summary>
        {titolo}
        {scelti > 0 && <span className="ui-gruppo-filtro__conta">{scelti === 1 ? '1 scelto' : `${scelti} scelti`}</span>}
      </summary>
      <div className="ui-gruppo-filtro__corpo">{children}</div>
    </details>
  );
}

/** Il testo di una casella: l'etichetta, oppure il codice e la descrizione in due parti. */
function TestoCasella({ o }: { o: OpzioneFiltro }) {
  if (o.etichetta !== undefined) return <span>{o.etichetta}</span>;
  return (
    <span>
      <span className="ui-opzione__codice">{o.valore}</span> {o.descrizione && <span className="ui-opzione__descr">{o.descrizione}</span>}
    </span>
  );
}

export interface PropsCaselle {
  id: string;
  etichetta: string;
  opzioni: readonly OpzioneFiltro[];
  scelti: readonly string[];
  onCambia: (v: string[]) => void;
  /** Fieldset disabilitato (es. le azioni portanti senza il legame con gli interventi). */
  disabilitato?: boolean;
  /** Segnaposto della ricerca fra le voci. */
  segnaposto?: string;
  /** Testo della lista senza voci (es. "Nessun valore nel tuo perimetro."); assente, la lista vuota non dice nulla. */
  vuoto?: string;
}

/** Il testo della ricerca di una voce: valore, etichetta e descrizione. */
export const testoOpzione = (o: OpzioneFiltro): string => `${o.valore} ${o.etichetta ?? ''} ${o.descrizione ?? ''}`;

/**
 * La ricerca fra le voci di un filtro, oltre 8 (come la tabella interattiva: senza maiuscole e accenti): le voci visibili e
 * il campo di ricerca. Comune alle Caselle e alle caselle per famiglia di entities/filtri (review step9 del 24/12/2026, J20).
 */
export function useRicercaOpzioni(opzioni: readonly OpzioneFiltro[], testo: (o: OpzioneFiltro) => string = testoOpzione) {
  const [cercato, setCercato] = useState('');
  const visibili = filtraRighe(opzioni, cercato, testo);
  const campo = (id: string, etichetta: string, segnaposto: string) =>
    opzioni.length > 8 ? (
      <>
        <label className="visually-hidden" htmlFor={`${id}-cerca`}>{`Cerca in ${etichetta}`}</label>
        <input id={`${id}-cerca`} className="ui-campo-cerca" type="search" placeholder={segnaposto} value={cercato} onChange={(e) => setCercato(e.target.value)} />
      </>
    ) : null;
  return { visibili, campo };
}

/** Una casella di un filtro ripetibile: l'etichetta, oppure codice e descrizione (J20). */
export function Casella({ o, scelta, onCambia }: { o: OpzioneFiltro; scelta: boolean; onCambia: (scelta: boolean) => void }) {
  return (
    <label className="ui-opzione">
      <input type="checkbox" checked={scelta} onChange={(e) => onCambia(e.target.checked)} />
      <TestoCasella o={o} />
    </label>
  );
}

/**
 * Gli avvisi della lista: senza voci il testo `vuoto` (se c'e'); dopo una ricerca senza esito "Nessuna voce corrisponde alla
 * ricerca" (solo dopo una ricerca: una lista vuota senza ricerca non e' una ricerca fallita, review del fisico X4).
 */
export function AvvisiOpzioni({ opzioni, visibili, vuoto }: { opzioni: readonly OpzioneFiltro[]; visibili: readonly OpzioneFiltro[]; vuoto?: string }) {
  return (
    <>
      {opzioni.length === 0 && vuoto && <p className="small text-muted mb-0">{vuoto}</p>}
      {opzioni.length > 0 && visibili.length === 0 && <p className="small text-muted mb-0">Nessuna voce corrisponde alla ricerca.</p>}
    </>
  );
}

/** Commuta un valore nella scelta. */
export function conValore(scelti: readonly string[], valore: string, scelto: boolean): string[] {
  return scelto ? [...scelti, valore] : scelti.filter((v) => v !== valore);
}

/** Caselle di un filtro ripetibile, con la ricerca fra le voci oltre 8. */
export function Caselle({ id, etichetta, opzioni, scelti, onCambia, disabilitato, segnaposto = 'Cerca', vuoto }: PropsCaselle) {
  const { visibili, campo } = useRicercaOpzioni(opzioni);
  return (
    <fieldset disabled={disabilitato}>
      <legend className="visually-hidden">{etichetta}</legend>
      {campo(id, etichetta, segnaposto)}
      <div className="ui-opzioni">
        {visibili.map((o) => (
          <Casella key={o.valore} o={o} scelta={scelti.includes(o.valore)} onCambia={(scelta) => onCambia(conValore(scelti, o.valore, scelta))} />
        ))}
        <AvvisiOpzioni opzioni={opzioni} visibili={visibili} vuoto={vuoto} />
      </div>
    </fieldset>
  );
}

/** Il testo di un chip: l'etichetta, oppure "codice - descrizione". */
function testoScelta(o: OpzioneFiltro): string {
  if (o.etichetta !== undefined) return o.etichetta;
  return o.descrizione ? `${o.valore} - ${o.descrizione}` : o.valore;
}

/** Scelte brevi come chip a pressione: ripetibili (piu' valori in alternativa) o esclusive (un solo valore, ri-clic toglie). */
export function Scelte({ etichetta, opzioni, scelti, esclusive = false, onCambia }: { etichetta: string; opzioni: readonly OpzioneFiltro[]; scelti: readonly string[]; esclusive?: boolean; onCambia: (v: string[]) => void }) {
  const commuta = (valore: string, attivo: boolean): string[] => {
    if (attivo) return scelti.filter((v) => v !== valore);
    return esclusive ? [valore] : [...scelti, valore];
  };
  return (
    <div className="ui-toggle-chips" role="group" aria-label={etichetta}>
      {opzioni.map((o) => {
        const attivo = scelti.includes(o.valore);
        return (
          <button key={o.valore} type="button" className="ui-toggle-chip" aria-pressed={attivo} onClick={() => onCambia(commuta(o.valore, attivo))}>
            {testoScelta(o)}
          </button>
        );
      })}
    </div>
  );
}
