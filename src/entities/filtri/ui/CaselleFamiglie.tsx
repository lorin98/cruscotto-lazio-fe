// CaselleFamiglie — le caselle degli interventi raggruppate per famiglia (revisioni del 24/12/2026, F1 e scelta D3: "Filtro per
// famiglia di intervento" della mail di Deloitte del 18/12/2026). In testa a ogni famiglia la casella "Tutta la famiglia SRA
// (n interventi)" sceglie o toglie tutti i suoi interventi, con lo stato misto se ne e' scelta solo una parte; la ricerca (oltre
// 8 voci, come le Caselle del kit) filtra interventi e famiglie. Nessun parametro nuovo: la scelta resta intervento=...
import { useEffect, useRef, useState } from 'react';
import { filtraRighe } from '../../../shared/lib';
import type { OpzioneFiltro } from '../../../shared/ui';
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

export function CaselleFamiglie({ id, etichetta, opzioni, scelti, onCambia, segnaposto = 'Cerca' }: { id: string; etichetta: string; opzioni: readonly OpzioneFiltro[]; scelti: readonly string[]; onCambia: (v: string[]) => void; segnaposto?: string }) {
  const [cercato, setCercato] = useState('');
  const visibili = filtraRighe(opzioni, cercato, (o) => `${o.valore} ${famigliaIntervento(o.valore)} ${o.etichetta ?? ''} ${o.descrizione ?? ''}`);
  const famiglie = new Map<string, OpzioneFiltro[]>();
  for (const o of visibili) {
    const f = famigliaIntervento(o.valore);
    famiglie.set(f, [...(famiglie.get(f) ?? []), o]);
  }
  // la casella della famiglia agisce su tutti i suoi interventi, anche quelli nascosti dalla ricerca
  const tutti = (famiglia: string) => opzioni.filter((o) => famigliaIntervento(o.valore) === famiglia).map((o) => o.valore);
  const commuta = (valore: string, scelto: boolean) => onCambia(scelto ? [...scelti, valore] : scelti.filter((v) => v !== valore));
  return (
    <fieldset>
      <legend className="visually-hidden">{etichetta}</legend>
      {opzioni.length > 8 && (
        <>
          <label className="visually-hidden" htmlFor={`${id}-cerca`}>{`Cerca in ${etichetta}`}</label>
          <input id={`${id}-cerca`} className="ui-campo-cerca" type="search" placeholder={segnaposto} value={cercato} onChange={(e) => setCercato(e.target.value)} />
        </>
      )}
      <div className="ui-opzioni">
        {[...famiglie.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([famiglia, voci]) => (
          <fieldset key={famiglia} className="ui-famiglia">
            <legend className="visually-hidden">{`Famiglia ${famiglia}`}</legend>
            <CasellaFamiglia famiglia={famiglia} codici={tutti(famiglia)} scelti={scelti} onCambia={onCambia} />
            <div className="ui-opzioni ui-opzioni--rientrate">
              {voci.map((o) => (
                <label key={o.valore} className="ui-opzione">
                  <input type="checkbox" checked={scelti.includes(o.valore)} onChange={(e) => commuta(o.valore, e.target.checked)} />
                  <span>
                    <span className="ui-opzione__codice">{o.valore}</span> {o.descrizione && <span className="ui-opzione__descr">{o.descrizione}</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {opzioni.length > 0 && visibili.length === 0 && <p className="small text-muted mb-0">Nessuna voce corrisponde alla ricerca.</p>}
    </fieldset>
  );
}
