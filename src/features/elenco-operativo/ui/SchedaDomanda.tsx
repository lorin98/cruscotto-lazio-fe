// SchedaDomanda — pagina /elenco-operativo/domande/:tipo/:codiceABarre (flusso dettaglio-domanda approvato): testata con
// un solo h1 (denominazione, o il codice a barre se manca; sempre presente, anche in caricamento ed errore), i badge e le
// azioni; quattro indicatori; schede Sintesi | Domande collegate | Determine | Pagamenti | Recuperi | Anomalie da UNA
// lettura (TX-0058). Le schede sono Tabs di react-aria (frecce da tastiera, aria-selected); tabelle con caption e th scope
// (TabelleScheda). Tipo e codice del percorso si convalidano prima di leggere: con un riferimento non valido nessuna
// richiesta (review v1 A-01). Un 404 ha lo stesso messaggio per domanda inesistente, chiusa o fuori perimetro (D-06).
// Link dichiarati: domanda collegata, altre domande del beneficiario, torna all'elenco (alla ricerca di partenza), le
// determine della domanda nell'area Procedurale sotto la scheda Determine (solo con csr.tx-0020.read, OP-EO-07; il tipo
// della scheda nello state della navigazione, decisione D1 dell'utente del 30/10/2026). La scheda iniziale e' la Sintesi,
// oppure quella che il link d'arrivo porta nello state della navigazione (schedaIniziale, convalidata contro l'elenco
// chiuso delle schede di entities/domanda; mai nell'indirizzo): "Apri la scheda della domanda di <tipo>, scheda
// Determine" delle determine del procedurale apre la scheda Determine (review step9 EO-01). Vale a ogni voce della
// cronologia (un link, Indietro o Avanti), anche con la risposta gia' in cache: le schede si rimontano a ogni voce
// (review step9 EO2-04); lo state resta nella voce, quindi una ricarica riapre la stessa scheda.
// L'atto di concessione della sintesi legge attoConcessioneDisponibile di TX-0060 (stessa lettura e cache del pannello dei
// filtri, col suo grant), che parte insieme a TX-0058: una domanda senza l'atto dice "nessun atto" solo con la fonte attiva,
// l'assenza con la fonte senza la fonte (F1), "non disponibile" finche' TX-0060 non e' letto (review delta 21/10 passata 2 V1).
import { useMemo } from 'react';
import type { Ref } from 'react';
import { Link, useLocation } from 'react-router';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import { schedaInizialeDalloState } from '../../../entities/domanda';
import type { SchedaDellaDomanda } from '../../../entities/domanda';
import { profiloDi } from '../../../shared/api/auth/stato';
import { useAuthStatus } from '../../../shared/api/auth/use-auth-status';
import { formatNumber, formatPercentuale, righeContesto } from '../../../shared/lib';
import { AvvisoPagina, CardGrafico, ContestoIntestazione, Griglia, Kpi, Sezione, TabellaStatica, TestataDettaglio, VistaQuery, Vuoto, useFocusTitolo } from '../../../shared/ui';
import type { ColonnaStatica } from '../../../shared/ui';
import { rispostaDomandaAssente, rispostaRiferimentoNonValido, useDettaglioDomanda, useValoriFiltri } from '../api';
import type { DettaglioDomanda, DomandaElenco } from '../api';
import {
  PERCORSO_DOMANDE,
  PERCORSO_PAGAMENTI,
  percorsoDetermine,
  percorsoDettaglio,
  percorsoDomandeDelBeneficiario,
  riferimentoValido,
  ritornoAllElenco,
  statoDetermine,
  statoDiRitorno,
} from '../lib/collegamenti';
import type { StatoRitorno, StatoScheda } from '../lib/collegamenti';
import { cellaImporto, etichettaTipo, perimetroDellaRisposta, quotaSu } from '../lib/formato';
import { graficoAmmessoPagato } from '../lib/grafici';
import { puoAprireLeDetermine, puoLeggere } from '../lib/grant';
import { badgeDellaDomanda, righeTranche, sopratitoloDomanda, vociSintesi } from '../lib/voci';
import type { RigaTranche } from '../lib/voci';
import { ElencoVoci } from './anteprime';
import { TabellaAnomalie, TabellaCollegate, TabellaDetermine, TabellaPagamentiDomanda, TabellaRecuperi } from './TabelleScheda';
import { Briciole } from './testata';

const ASSENTE = 'La domanda non è disponibile: non esiste, è chiusa oppure è fuori dal tuo perimetro.';
const NON_VALIDO = "Tipo o codice a barre non validi: l'indirizzo non indica una domanda.";

/** Testata (flusso approvato, testata di dettaglio del kit): sopratitolo, h1, badge e azioni; senza dati il solo h1 e le azioni. */
function Testata({
  h1,
  titolo,
  scheda,
  ritorno,
  statoRitorno,
  conBeneficiario,
}: {
  h1: Ref<HTMLHeadingElement>;
  titolo: string;
  scheda: DettaglioDomanda | undefined;
  ritorno: string;
  statoRitorno: StatoRitorno | undefined;
  conBeneficiario: boolean;
}) {
  const d = scheda?.domanda;
  const beneficiario = d && conBeneficiario ? percorsoDomandeDelBeneficiario(d.cuaa) : null;
  const azioni = (
    <>
      {beneficiario && (
        <Link className="btn btn-light btn-sm" to={beneficiario}>
          Altre domande del beneficiario
        </Link>
      )}
      <Link className="btn btn-outline-light btn-sm" to={ritorno} state={statoRitorno}>
        {"Torna all'elenco"}
      </Link>
    </>
  );
  return (
    <TestataDettaglio
      idTitolo="t-scheda"
      titolo={titolo}
      h1={h1}
      sopratitolo={d && sopratitoloDomanda(d, scheda?.descrizioneIntervento)}
      badge={d && badgeDellaDomanda(d, scheda?.perimetro)}
      azioni={azioni}
    />
  );
}

const notaQuota = (quota: number | null, base: string) => (quota == null ? undefined : `quota ${base}: ${formatPercentuale(quota)}`);

function Kpis({ d }: { d: DomandaElenco }) {
  const quotaPagato = quotaSu(d.pagato, d.ammesso);
  return (
    <Griglia colonne={4}>
      <Kpi etichetta="Richiesto" valore={cellaImporto(d.richiesto)} icona="it-file-signed" tono="scuro" />
      <Kpi etichetta="Ammesso" valore={cellaImporto(d.ammesso)} nota={notaQuota(quotaSu(d.ammesso, d.richiesto), 'sul richiesto')} icona="it-check-circle" />
      <Kpi etichetta="Pagato" valore={cellaImporto(d.pagato)} nota={notaQuota(quotaPagato, "sull'ammesso")} quota={quotaPagato == null ? null : quotaPagato / 100} icona="it-card" tono="verde" />
      <Kpi etichetta="Ancora da pagare" valore={cellaImporto(d.ancoraDaPagare)} nota={`liquidato ${cellaImporto(d.liquidato)} - recuperato ${cellaImporto(d.recuperato)}`} icona="it-clock" tono="ambra" />
    </Griglia>
  );
}

/**
 * La domanda di sostegno di una domanda di pagamento: testo, come nel wireframe approvato; e' un link alla sua scheda solo
 * se e' fra le domande collegate della risposta (corrente e nel perimetro: altrimenti la scheda risponderebbe 404).
 */
function DomandaDiSostegno({ codice, scheda, ricerca }: { codice: string | null | undefined; scheda: DettaglioDomanda; ricerca: StatoScheda | undefined }) {
  const collegata = (scheda.collegate ?? []).some((c) => c.tipo === 'SOSTEGNO' && c.codiceABarre === codice);
  const percorso = collegata ? percorsoDettaglio('SOSTEGNO', codice) : null;
  return (
    <dl className="ui-dl">
      <div>
        <dt>Domanda di sostegno</dt>
        <dd>
          {percorso ? (
            <Link to={percorso} state={ricerca}>
              {codice}
            </Link>
          ) : (
            (codice ?? 'non indicata')
          )}
        </dd>
      </div>
    </dl>
  );
}

/** Il link alla scheda di una domanda, con la ricerca di partenza; il solo codice se il riferimento non e' valido. */
function LinkDomanda({ tipo, codice, ricerca }: { tipo: string | null | undefined; codice: string | undefined; ricerca: StatoScheda | undefined }) {
  const percorso = percorsoDettaglio(tipo, codice);
  return percorso ? (
    <Link to={percorso} state={ricerca}>
      {codice}
    </Link>
  ) : (
    <>{codice ?? ''}</>
  );
}

/**
 * Domanda rettificata e domande che la rettificano (M2, D-06 Rev. 3 del backend): il codice e' un link solo se la domanda e'
 * consultabile (corrente e nel perimetro), altrimenti "non consultabile" senza dire perche' (come il 404 della scheda).
 */
function DomandaRettificata({ scheda, ricerca }: { scheda: DettaglioDomanda; ricerca: StatoScheda | undefined }) {
  const r = scheda.domandaRettificata;
  if (!r?.codiceABarre) return <>nessuna</>;
  if (!r.consultabile) return <>{`rettifica la domanda ${r.codiceABarre} (non consultabile)`}</>;
  return (
    <>
      {'rettifica la domanda '}
      <LinkDomanda tipo={r.tipo} codice={r.codiceABarre} ricerca={ricerca} />
    </>
  );
}

function Rettifiche({ scheda, ricerca }: { scheda: DettaglioDomanda; ricerca: StatoScheda | undefined }) {
  const da = scheda.rettificataDa ?? [];
  return (
    <dl className="ui-dl">
      <div>
        <dt>Domanda rettificata</dt>
        <dd>
          <DomandaRettificata scheda={scheda} ricerca={ricerca} />
        </dd>
      </div>
      <div>
        <dt>Rettificata da</dt>
        <dd>
          {da.length === 0
            ? 'nessuna domanda'
            : da.map((x, k) => (
                <span key={`${x.tipo ?? ''}-${x.codiceABarre ?? ''}`}>
                  {k > 0 && ', '}
                  <LinkDomanda tipo={x.tipo} codice={x.codiceABarre} ricerca={ricerca} />
                </span>
              ))}
        </dd>
      </div>
    </dl>
  );
}

const COLONNE_TRANCHE: readonly ColonnaStatica<RigaTranche>[] = [
  { chiave: 'voce', titolo: 'Tranche', resa: (r) => r.voce },
  { chiave: 'pagamenti', titolo: 'Pagamenti', resa: (r) => formatNumber(r.pagamenti), numerica: true },
  // review step9 J25: un importo del backend senza valore resta l'assenza col motivo, mai zero
  { chiave: 'pagato', titolo: 'Pagato', resa: (r) => cellaImporto(r.pagato), numerica: true },
];

/**
 * Pagato per tranche (M1, D-06 Rev. 3 del backend): Anticipo, Acconti (SAL) e Saldo sempre, anche a zero, le altre tipologie
 * presenti e quella non indicata, col totale; per una domanda di sostegno anche i pagamenti delle domande di pagamento
 * collegate (correnti e nel perimetro), per una di pagamento il totale e' il liquidato.
 */
function PagatoPerTranche({ scheda }: { scheda: DettaglioDomanda }) {
  const t = righeTranche(scheda.pagatoPerTranche);
  return (
    <Sezione titolo="Pagato per tranche">
      {t ? (
        <TabellaStatica
          caption="Pagato per tranche: pagamenti con esito Pagata per tipologia di pagamento (anticipo, acconti, saldo)"
          colonne={COLONNE_TRANCHE}
          righe={[...t.righe, { voce: 'Totale', pagamenti: t.pagamenti, pagato: t.totale }]}
          chiaveRiga={(r, k) => `${k}-${r.voce}`}
        />
      ) : (
        <Vuoto>Nessun pagamento per questa domanda.</Vuoto>
      )}
      <p className="form-text">
        {scheda.domanda?.tipo === 'SOSTEGNO'
          ? 'Comprende i pagamenti delle domande di pagamento collegate, correnti e nel tuo perimetro. I pagamenti esclusi non contano.'
          : 'Il totale è il liquidato della domanda. I pagamenti esclusi non contano.'}
      </p>
      <p className="ui-fonte">Fonte: TX-0058 (pagatoPerTranche).</p>
    </Sezione>
  );
}

/**
 * attoConcessioneDisponibile di TX-0060 (review delta 21/10 X2, decisione F1 dell'utente): la stessa lettura (wrapper e
 * query-key) del pannello dei filtri, col suo grant (i profili di TX-0058 hanno tutti TX-0060) e solo con un riferimento
 * valido (nessuna richiesta altrimenti, review v1 A-01). Si legge nella pagina, accanto a TX-0058, e non nella sintesi
 * montata dopo la scheda: le due letture partono insieme (review delta 21/10 passata 2 V1). Finche' non e' letta (in
 * attesa, in errore, senza il grant) resta assente, e l'atto mancante dice "non disponibile", mai "nessun atto".
 */
function useAttoConcessioneDisponibile(valido: boolean): boolean | undefined {
  const auth = useAuthStatus();
  return useValoriFiltri(valido && puoLeggere(auth.data, 'filtri')).data?.attoConcessioneDisponibile;
}

/** Le parti della scheda che non vengono da TX-0058: la ricerca di partenza, la disponibilita' dell'atto (TX-0060) e il
 *  grant delle determine del procedurale (link determine-della-domanda, gate di UX). */
interface DaFuori {
  ricerca: StatoScheda | undefined;
  attoConcessioneDisponibile: boolean | undefined;
  conDetermine: boolean;
}

function Sintesi({ d, scheda, ricerca, attoConcessioneDisponibile }: { d: DomandaElenco; scheda: DettaglioDomanda } & Omit<DaFuori, 'conDetermine'>) {
  const grafico = useMemo(() => graficoAmmessoPagato(d), [d]);
  return (
    <Griglia colonne={2}>
      <Sezione titolo="Dati della domanda">
        <ElencoVoci voci={vociSintesi(d, scheda, { attoConcessioneDisponibile })} />
        {d.tipo === 'PAGAMENTO' && <DomandaDiSostegno codice={scheda.codiceDomandaSostegno} scheda={scheda} ricerca={ricerca} />}
        <Rettifiche scheda={scheda} ricerca={ricerca} />
        <p className="ui-fonte">{"Fonte: TX-0058; disponibilità dell'atto di concessione: TX-0060. Valori assenti: indicato il motivo, mai zero."}</p>
      </Sezione>
      <CardGrafico
        titolo="Dall'ammesso al pagato"
        dati={grafico}
        fonte="Fonte: TX-0058 (ammesso, pagato, ancora da pagare della domanda)."
        nomeFile={`Dall'ammesso al pagato ${etichettaTipo(d.tipo).toLowerCase()} ${d.codiceABarre ?? ''}`}
      />
      <PagatoPerTranche scheda={scheda} />
    </Griglia>
  );
}

const conta = (etichetta: string, n: number) => `${etichetta} (${formatNumber(n)})`;

/** Le liste della scheda, vuote se il DTO non le porta. */
function listeDi(scheda: DettaglioDomanda) {
  return {
    collegate: scheda.collegate ?? [],
    determine: scheda.determine ?? [],
    pagamenti: scheda.pagamenti ?? [],
    recuperi: scheda.recuperi ?? [],
    anomalie: scheda.anomalie ?? [],
  };
}

/** L'id di un Tab e del suo pannello, dall'elenco chiuso delle schede: lo stesso dello state schedaIniziale (review step9
 *  EO2-02). */
const idScheda = (id: SchedaDellaDomanda): SchedaDellaDomanda => id;

/**
 * La scheda da cui partire: quella che porta il link d'arrivo nello state della navigazione (se valida), o la Sintesi; e
 * la voce della cronologia a cui vale. La route riusa il componente fra le voci (una collegata, Indietro, Avanti) e con la
 * risposta in cache le schede non passano dal caricamento: la voce nella key le rimonta sulla scheda iniziale della voce
 * (review step9 EO2-04). La scheda non naviga con replace, quindi la voce non cambia finche' l'utente resta.
 */
function useSchedaIniziale(): { iniziale: SchedaDellaDomanda; voce: string } {
  const { state, key } = useLocation();
  return { iniziale: schedaInizialeDalloState(state) ?? 'sintesi', voce: key };
}

function Schede({ d, scheda, ricerca, attoConcessioneDisponibile, conDetermine }: { d: DomandaElenco; scheda: DettaglioDomanda } & DaFuori) {
  const l = listeDi(scheda);
  const { iniziale, voce } = useSchedaIniziale();
  return (
    <Tabs key={voce} defaultSelectedKey={iniziale}>
      <TabList aria-label="Sezioni della domanda" className="ui-tabs">
        <Tab id={idScheda('sintesi')} className="ui-tab">
          Sintesi
        </Tab>
        <Tab id={idScheda('collegate')} className="ui-tab">{conta('Domande collegate', l.collegate.length)}</Tab>
        <Tab id={idScheda('determine')} className="ui-tab">{conta('Determine', l.determine.length)}</Tab>
        <Tab id={idScheda('pagamenti')} className="ui-tab">{conta('Pagamenti', l.pagamenti.length)}</Tab>
        <Tab id={idScheda('recuperi')} className="ui-tab">{conta('Recuperi', l.recuperi.length)}</Tab>
        <Tab id={idScheda('anomalie')} className="ui-tab">{conta('Anomalie', l.anomalie.length)}</Tab>
      </TabList>
      <TabPanel id={idScheda('sintesi')}>
        <Sintesi d={d} scheda={scheda} ricerca={ricerca} attoConcessioneDisponibile={attoConcessioneDisponibile} />
      </TabPanel>
      <TabPanel id={idScheda('collegate')}>
        <TabellaCollegate collegate={l.collegate} ricerca={ricerca} />
      </TabPanel>
      <TabPanel id={idScheda('determine')}>
        <TabellaDetermine determine={l.determine} determineDellaDomanda={percorsoDetermine(d.codiceABarre, conDetermine)} statoDetermine={statoDetermine(d.tipo)} />
      </TabPanel>
      <TabPanel id={idScheda('pagamenti')}>
        <TabellaPagamentiDomanda pagamenti={l.pagamenti} />
      </TabPanel>
      <TabPanel id={idScheda('recuperi')}>
        <TabellaRecuperi recuperi={l.recuperi} />
      </TabPanel>
      <TabPanel id={idScheda('anomalie')}>
        <TabellaAnomalie anomalie={l.anomalie} />
      </TabPanel>
    </Tabs>
  );
}

/** Un solo h1, sempre presente (anche in caricamento ed errore): denominazione, oppure il codice a barre se manca. */
function titoloDi(scheda: DettaglioDomanda | undefined, esito: 'assente' | 'non-valido' | null, codice: string | undefined): string {
  if (esito === 'non-valido') return 'Domanda non valida';
  if (esito === 'assente') return 'Domanda non disponibile';
  return scheda?.domanda?.denominazione ?? `Domanda ${codice ?? ''}`;
}

/** Il ritorno all'elenco di partenza: indirizzo con i filtri e scelte della pagina (vista, colonne: review v2 V-02). */
interface Ritorno {
  ritorno: string;
  statoRitorno: StatoRitorno | undefined;
}

function Avviso({ testo, r }: { testo: string; r: Ritorno }) {
  return (
    <div className="alert alert-warning" role="alert">
      {testo}{' '}
      <Link to={r.ritorno} state={r.statoRitorno}>
        {"Torna all'elenco"}
      </Link>
    </div>
  );
}

function Contenuto({ scheda, r, ...daFuori }: { scheda: DettaglioDomanda; r: Ritorno } & DaFuori) {
  if (!scheda.domanda) return <Avviso testo={ASSENTE} r={r} />;
  return (
    <>
      <Kpis d={scheda.domanda} />
      <Schede d={scheda.domanda} scheda={scheda} {...daFuori} />
    </>
  );
}

/** Righe di contesto del PNG della scheda (NFR-50): la domanda, il profilo, il perimetro della risposta. */
function useContestoScheda(scheda: DettaglioDomanda | undefined, profilo: string | undefined): readonly string[] {
  const d = scheda?.domanda;
  const domanda = d ? `Domanda: ${etichettaTipo(d.tipo).toLowerCase()} ${d.codiceABarre ?? ''}` : null;
  const perimetro = scheda?.perimetro;
  return useMemo(() => [...(domanda ? [domanda] : []), ...righeContesto({ filtri: [], profilo, ultimi: undefined, perimetro: perimetroDellaRisposta(perimetro) })], [domanda, profilo, perimetro]);
}

type Esito = 'assente' | 'non-valido' | null;

/** L'esito della lettura: riferimento non valido (dal percorso o dal 400 del backend), domanda assente (404) o nessuno. */
function esitoDi(valido: boolean, stato: ReturnType<typeof useDettaglioDomanda>): Esito {
  if (!valido || (stato.isError && rispostaRiferimentoNonValido(stato.error))) return 'non-valido';
  return stato.isError && rispostaDomandaAssente(stato.error) ? 'assente' : null;
}

/** Ritorno all'elenco: la ricerca di partenza e le scelte della pagina dallo stato della navigazione (review v1 V-12, X-04). */
function useRitorno() {
  const { state } = useLocation();
  const ritorno = ritornoAllElenco(state);
  const statoRitorno = statoDiRitorno(state);
  // la ricerca di partenza (con le scelte) passa anche alle domande collegate: "Torna all'elenco" riporta sempre all'elenco
  const ricerca: StatoScheda | undefined = ritorno === PERCORSO_DOMANDE && !statoRitorno ? undefined : { ricerca: ritorno, ...statoRitorno };
  return { ritorno, statoRitorno, ricerca, briciola: ritorno.startsWith(PERCORSO_PAGAMENTI) ? 'Pagamenti' : 'Domande' };
}

function Corpo({ esito, stato, r, ...daFuori }: { esito: Esito; stato: ReturnType<typeof useDettaglioDomanda>; r: Ritorno } & DaFuori) {
  if (esito === 'non-valido') return <Avviso testo={NON_VALIDO} r={r} />;
  return (
    <VistaQuery stato={stato} errorePersonalizzato={(e) => (rispostaDomandaAssente(e) ? <Avviso testo={ASSENTE} r={r} /> : null)}>
      {(scheda) => <Contenuto scheda={scheda} r={r} {...daFuori} />}
    </VistaQuery>
  );
}

export function SchedaDomanda({ tipo, codiceABarre }: { tipo: string | undefined; codiceABarre: string | undefined }) {
  const valido = riferimentoValido(tipo, codiceABarre);
  const stato = useDettaglioDomanda(tipo, codiceABarre);
  const attoConcessioneDisponibile = useAttoConcessioneDisponibile(valido);
  const auth = useAuthStatus();
  const r = useRitorno();
  const esito = esitoDi(valido, stato);
  const etichetta = valido ? `Domanda ${codiceABarre ?? ''}` : 'Domanda non valida';
  const h1 = useFocusTitolo<HTMLHeadingElement>(etichetta);
  const contesto = useContestoScheda(stato.data, profiloDi(auth.data));
  return (
    <main className="ui-pagina" id="contenuto">
      <Briciole voci={[{ etichetta: r.briciola, a: r.ritorno, stato: r.statoRitorno }, { etichetta }]} />
      <Testata
        h1={h1}
        titolo={titoloDi(stato.data, esito, codiceABarre)}
        scheda={esito ? undefined : stato.data}
        ritorno={r.ritorno}
        statoRitorno={r.statoRitorno}
        conBeneficiario={puoLeggere(auth.data, 'domande')}
      />
      <ContestoIntestazione.Provider value={contesto}>
        <AvvisoPagina>
          <Corpo esito={esito} stato={stato} r={r} ricerca={r.ricerca} attoConcessioneDisponibile={attoConcessioneDisponibile} conDetermine={puoAprireLeDetermine(auth.data)} />
        </AvvisoPagina>
      </ContestoIntestazione.Provider>
    </main>
  );
}
