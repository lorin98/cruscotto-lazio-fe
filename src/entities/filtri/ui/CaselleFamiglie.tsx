// CaselleFamiglie — le caselle degli interventi raggruppate per famiglia (revisioni del 24/12/2026, F1 e scelta D3: "Filtro per
// famiglia di intervento" della mail di Deloitte del 18/12/2026). In testa a ogni famiglia la casella "Tutta la famiglia SRA
// (n interventi)" sceglie o toglie tutti i suoi interventi, con lo stato misto se ne e' scelta solo una parte; la ricerca (oltre
// 8 voci, come le Caselle del kit) filtra interventi e famiglie. Nessun parametro nuovo: la scelta resta intervento=...
import { useEffect, useRef } from 'react';
import { AvvisiOpzioni, Casella, conValore, testoOpzione, useRicercaOpzioni } from '../../../shared/ui';
import type { OpzioneFiltro, PropsCaselle } from '../../../shared/ui';
import { conFamiglia, famigliaIntervento, sceltaFamiglia } from '../lib/programma';

/** La casella della famiglia, con lo stato misto (indeterminate: proprieta' del DOM, non un attributo). */
function CasellaFamiglia({ famiglia, codici, scelti, onCambia }: { famiglia: string; codici: string[]; scelti: readonly string[]; onCambia: (v: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const stato = sceltaFamiglia(codici, scelti);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = stato === 'parte';
  }, [stato]);
  const n = codici.length;
  return (
    <label className="ui-opzione ui-opzione--famiglia">
      <input ref={ref} type="checkbox" checked={stato === 'tutti'} aria-checked={stato === 'parte' ? 'mixed' : stato === 'tutti'} onChange={(e) => onCambia(conFamiglia(scelti, codici, e.target.checked))} />
      <span>
        <b>{`Tutta la famiglia ${famiglia}`}</b> {`(${n} ${n === 1 ? 'intervento' : 'interventi'})`}
      </span>
    </label>
  );
}

/**
 * Le caselle per famiglia, composte coi pezzi delle Caselle del kit (ricerca, casella, avvisi): etichetta delle voci,
 * fieldset disabilitato e testo della lista vuota come le Caselle (review step9 del 24/12/2026, J20).
 */
export function CaselleFamiglie({ id, etichetta, opzioni, scelti, onCambia, disabilitato, segnaposto = 'Cerca', vuoto }: PropsCaselle) {
  const { visibili, campo } = useRicercaOpzioni(opzioni, (o) => `${testoOpzione(o)} ${famigliaIntervento(o.valore)}`);
  const famiglie = new Map<string, OpzioneFiltro[]>();
  for (const o of visibili) {
    const f = famigliaIntervento(o.valore);
    famiglie.set(f, [...(famiglie.get(f) ?? []), o]);
  }
  // la casella della famiglia agisce su tutti i suoi interventi, anche quelli nascosti dalla ricerca
  const tutti = (famiglia: string) => opzioni.filter((o) => famigliaIntervento(o.valore) === famiglia).map((o) => o.valore);
  return (
    <fieldset disabled={disabilitato}>
      <legend className="visually-hidden">{etichetta}</legend>
      {campo(id, etichetta, segnaposto)}
      <div className="ui-opzioni">
        {[...famiglie.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([famiglia, voci]) => (
            <fieldset key={famiglia} className="ui-famiglia">
              <legend className="visually-hidden">{`Famiglia ${famiglia}`}</legend>
              <CasellaFamiglia famiglia={famiglia} codici={tutti(famiglia)} scelti={scelti} onCambia={onCambia} />
              <div className="ui-opzioni ui-opzioni--rientrate">
                {voci.map((o) => (
                  <Casella key={o.valore} o={o} scelta={scelti.includes(o.valore)} onCambia={(scelta) => onCambia(conValore(scelti, o.valore, scelta))} />
                ))}
              </div>
            </fieldset>
          ))}
      </div>
      <AvvisiOpzioni opzioni={opzioni} visibili={visibili} vuoto={vuoto} />
    </fieldset>
  );
}
