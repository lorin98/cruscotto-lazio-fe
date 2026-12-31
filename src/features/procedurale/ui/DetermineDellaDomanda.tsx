// DetermineDellaDomanda — pagina /procedurale/determine/:codice? (flusso determine approvato il 30/10/2026, dettaglio v2
// come la scheda della domanda dell'elenco, RF020; dalla pagina /fisico/determine/:codice? col riallineamento degli ambiti
// del 29/10/2026, A-1, A-5, nessun alias della vecchia route): una sola route col segmento facoltativo (scelta approvata
// il 22/10/2026). Senza codice (la
// voce di menu) il solo modulo di ricerca e lo stato "senza codice", nessuna lettura; con un codice valido UNA lettura di
// TX-0020. Percorso, modulo di ricerca (link cerca-domanda), testata con un solo h1 (le determine della domanda o, senza
// codice, il titolo della pagina: focus a ogni cambio di route e dopo una ricerca), badge in testo col perimetro della
// risposta (regionale, o ADA per il profilo ADA: scelta 2 del dossier) e "Apri la scheda della
// domanda" (link scheda-domanda verso l'elenco operativo: solo col grant di TX-0058 e con la domanda non chiusa), due KPI
// (numero di determine valide e determina attuale) e una card per determina valida, dalla piu' recente, con la tipologia in
// un badge di testo, i campi della tipologia e la riga "Da questa determina la domanda prende" (revisione del procedurale
// del 22/12/2026, P8, wireframe approvato il 24/12/2026). Niente pill "Dati al" ne' download: TX-0020 non li ha (G3).
// Stati: senza codice, nessuna determina valida, domanda non piu' negli scarichi SIAN, caricamento, domanda non trovata (404 sul problem-type: un solo messaggio, stato e focus per
// la domanda inesistente e per quella fuori dal perimetro del profilo ADA, scelta 3, con "Cerca un altro codice" che porta il
// focus al campo), codice non valido (400 sul problem-type, sotto il campo), il resto (403, 429, 503) con l'avviso della
// pagina: Riprova come nelle altre pagine e "Cerca un altro codice" col focus al campo, come nel 404 (decisione D2
// dell'utente del 30/10/2026, review step9 PRO-02). In arrivo dalla scheda dell'elenco (link determine-della-domanda, il
// tipo della scheda nello state della navigazione, convalidato) con un tipo diverso da tipoDomanda della risposta, sopra
// la testata l'avviso "domanda dell'altro tipo" in role=status col link scheda-di-partenza (decisione D1 dell'utente del
// 30/10/2026, review step9 EO-01; testo neutro della decisione D4). Il tipo si legge una volta sola all'arrivo e lo state
// lascia subito la voce della cronologia (review step9 PRO2-01): senza state (ricarica, Indietro o Avanti, indirizzo
// condiviso), con lo stesso tipo, dopo una ricerca dal modulo o un cambio d'utente nessun avviso.
// Design system: classi bootstrap-italia e del kit v2 (hero, badge, KPI, card con lista di definizioni); nessun primitivo
// react-aria, che qui non serve (nessun dialogo, nessuna scheda).
import { useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent, Ref, RefObject } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { tipoDellaSchedaDiPartenza } from '../../../entities/domanda';
import type { TipoDellaDomanda } from '../../../entities/domanda';
import { improntaIdentita, useAuthStatus } from '../../../shared/api/auth/use-auth-status';
import { formatNumber } from '../../../shared/lib';
import { AvvisoPagina, Briciole, Griglia, Kpi, Sezione, TestataDettaglio, VistaQuery, Vuoto, useFocusTitolo } from '../../../shared/ui';
import { rispostaDatoNonValido, rispostaDomandaAssente, useDetermine } from '../api';
import {
  ARRIVO_SU_DETERMINE,
  badgeDetermine,
  badgeTipologia,
  campiDellaCard,
  codiceDalPercorso,
  eCorrente,
  messaggioAltroTipo,
  messaggioDomandaNonTrovata,
  percorsoDetermine,
  percorsoSchedaDellaDomanda,
  percorsoSchedaDiPartenza,
  notaDeterminaAttuale,
  sopratitoloDetermine,
  testoDaQuestaDetermina,
  testoNessunaDeterminaValida,
  testoSchedaDiPartenza,
  tipoDiPartenzaDiverso,
  titoloCardDetermina,
  titoloDetermine,
} from '../lib/determine';
import type { CodiceDelPercorso } from '../lib/determine';
import type { Determina, Determine } from '../lib/dto';
import { puoLeggere } from '../lib/grant';
import { useIngressoArea } from './navigazione';
import { CercaDomanda } from './CercaDomanda';

const ID_CAMPO = 'codice-domanda';
const TITOLO_PAGINA = 'Determine di una domanda';
const CODICE_NON_VALIDO = 'Codice a barre non valido: contano solo le cifre, fino a 30.';

/** Testata (flusso approvato, testata di dettaglio del kit): sopratitolo, h1, badge in testo e il link alla scheda. */
function Testata({ h1, titolo, d, scheda }: { h1: Ref<HTMLHeadingElement>; titolo: string; d: Determine | undefined; scheda: string | null }) {
  const azioni = scheda && (
    <Link className="btn btn-light btn-sm" to={scheda}>
      Apri la scheda della domanda
    </Link>
  );
  return <TestataDettaglio idTitolo="t-determine" titolo={titolo} h1={h1} sopratitolo={d && sopratitoloDetermine(d)} badge={d && badgeDetermine(d)} azioni={azioni} />;
}

/**
 * Il testo dell'avviso "domanda dell'altro tipo" e il link scheda-di-partenza (solo col grant della scheda), che apre la
 * scheda della domanda sulla scheda Determine (state della navigazione).
 */
function TestoAltroTipo({ codice, tipoDellaRisposta, tipoDellaScheda, conGrantScheda }: { codice: string; tipoDellaRisposta: string; tipoDellaScheda: TipoDellaDomanda; conGrantScheda: boolean }) {
  const scheda = percorsoSchedaDiPartenza(tipoDellaScheda, codice, conGrantScheda);
  return (
    <>
      {messaggioAltroTipo(codice, tipoDellaRisposta, tipoDellaScheda)}
      {scheda && (
        <>
          {' '}
          <Link to={scheda} state={ARRIVO_SU_DETERMINE}>
            {testoSchedaDiPartenza(tipoDellaScheda)}
          </Link>
        </>
      )}
    </>
  );
}

/** Il tipo della scheda di partenza letto all'arrivo, col codice d'arrivo: vale solo finche' la pagina mostra quel codice. */
interface Arrivo {
  tipo: TipoDellaDomanda;
  codice: string;
}

/**
 * Il tipo della scheda di partenza (decisione D1; review step9 PRO2-01, come il flusso riapprovato): si legge UNA volta
 * all'arrivo dallo state della navigazione (convalidato) e resta nel componente insieme al codice; lo state lascia subito
 * la voce della cronologia (navigazione replace, stesso indirizzo), cosi' ricarica, Indietro o Avanti e indirizzo
 * condiviso non riportano l'avviso. Si azzera con `azzera` (una nuova ricerca dal modulo, anche dello stesso codice) e
 * quando cambia l'identita' della sessione senza ricarica: la shell (app/utente-della-sessione.ts) svuota la cache, ma lo
 * stato del componente resta. improntaIdentita qui decide solo cosa dimenticare, mai un accesso.
 */
function useTipoDiPartenza(codice: CodiceDelPercorso, impronta: string | undefined): { arrivo: Arrivo | null; azzera: () => void } {
  const { state, pathname, search, hash } = useLocation();
  const naviga = useNavigate();
  const [arrivo, setArrivo] = useState<Arrivo | null>(() => {
    const tipo = tipoDellaSchedaDiPartenza(state);
    return tipo !== null && codice.stato === 'valido' ? { tipo, codice: codice.codice } : null;
  });
  const daTogliere = tipoDellaSchedaDiPartenza(state) !== null;
  useEffect(() => {
    if (daTogliere) void naviga({ pathname, search, hash }, { replace: true, state: null });
  }, [daTogliere, naviga, pathname, search, hash]);
  // un'altra identita' (non la prima lettura della sessione): il tipo letto per la precedente non vale piu'
  const [identita, setIdentita] = useState(impronta);
  if (impronta !== identita) {
    setIdentita(impronta);
    if (identita !== undefined) setArrivo(null);
  }
  const valido = arrivo !== null && codice.stato === 'valido' && arrivo.codice === codice.codice;
  return { arrivo: valido ? arrivo : null, azzera: () => setArrivo(null) };
}

interface PropsAltroTipo {
  d: Determine | undefined;
  conGrantScheda: boolean;
}

/**
 * La regione dell'avviso: si monta vuota e nascosta e si riempie dopo il montaggio, anche con TX-0020 gia' in cache
 * (review step9 PRO2-02): una regione live inserita gia' piena non si annuncia (review v1 X-08 dell'elenco).
 */
function RegioneAltroTipo({ arrivo, d, conGrantScheda }: PropsAltroTipo & { arrivo: Arrivo }) {
  const [montata, setMontata] = useState(false);
  useEffect(() => setMontata(true), []);
  const tipo = montata ? tipoDiPartenzaDiverso(arrivo.tipo, d) : null;
  return (
    <div className={tipo === null ? 'visually-hidden' : 'alert alert-info my-3'} role="status">
      {tipo !== null && d && <TestoAltroTipo codice={arrivo.codice} tipoDellaRisposta={d.tipoDomanda} tipoDellaScheda={tipo} conGrantScheda={conGrantScheda} />}
    </div>
  );
}

/**
 * Avviso "domanda dell'altro tipo" (decisione D1), sopra la testata: solo in arrivo dalla scheda dell'elenco (il tipo
 * della scheda letto all'arrivo col codice, useTipoDiPartenza); se la risposta e' dell'altro tipo lo dice.
 */
function DomandaDellAltroTipo({ arrivo, ...props }: PropsAltroTipo & { arrivo: Arrivo | null }) {
  return arrivo === null ? null : <RegioneAltroTipo arrivo={arrivo} {...props} />;
}

/** I due KPI (P8): quante determine valide e la determina attuale, con data e tipologia nel sottotitolo. */
function Kpis({ d }: { d: Determine }) {
  const attuale = d.corrente.valore;
  return (
    <Griglia colonne={4}>
      <Kpi etichetta="Numero di determine" valore={formatNumber(d.elenco.length)} nota="determine valide per la domanda, dalla più recente" icona="it-files" tono="verde" />
      <Kpi
        etichetta="Determina attuale"
        valore={attuale?.codice}
        nota={attuale ? notaDeterminaAttuale(attuale) : undefined}
        assente={attuale ? undefined : 'Nessuna determina valida (non valorizzato)'}
        icona="it-file-signed"
      />
    </Griglia>
  );
}

/** Una card per determina (P8): titolo "codice del data", badge in testo (attuale, tipologia), campi della tipologia. */
function CardDetermina({ det, d }: { det: Determina; d: Determine }) {
  const id = useId();
  const prende = testoDaQuestaDetermina(det);
  return (
    <section className="ui-card" aria-labelledby={id}>
      <div className="ui-card__testa">
        <h2 id={id}>{titoloCardDetermina(det)}</h2>
      </div>
      <ul className="ui-hero__badge-elenco mb-2" aria-label="Tipologia della determina">
        {eCorrente(det, d.corrente) && <li className="ui-pill ui-pill--evidenza">Determina attuale</li>}
        <li className="ui-pill">{badgeTipologia(det)}</li>
      </ul>
      <dl className="ui-dl">
        {campiDellaCard(det, d).map((c) => (
          <div key={c.termine}>
            <dt>{c.termine}</dt>
            <dd>{c.valore}</dd>
          </div>
        ))}
        {prende && (
          <div>
            <dt>Da questa determina la domanda prende</dt>
            <dd>{prende}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

const SPIEGAZIONE_TIPOLOGIA =
  "Ogni riquadro è una determina: data, codice e tipologia, poi le informazioni della domanda che dipendono dalla tipologia. La tipologia si ricava dagli stati area programmazione che la determina assegna alle sue domande (tutte, non solo questa): solo presentate = presentazione; solo in istruttoria = istruttoria; presentate e in istruttoria = presentazione e istruttoria; con un esito (ammessa, ammissibile ma non finanziabile, non ammissibile) = ammissibilità; solo decadenze, rinunce, annullamenti o rettifiche, o nessuno stato = altro atto.";

function Contenuto({ d }: { d: Determine }) {
  if (d.elenco.length === 0) return <Vuoto>{testoNessunaDeterminaValida(d.codiceABarre)}</Vuoto>;
  return (
    <>
      <Kpis d={d} />
      <section aria-labelledby="t-determine-valide">
        <h2 id="t-determine-valide" className="ui-titolo-sezione">
          Determine valide, dalla più recente
        </h2>
        <p className="small">{SPIEGAZIONE_TIPOLOGIA}</p>
        <Griglia>
          {d.elenco.map((det) => (
            <CardDetermina key={`${det.codice}-${det.data}`} det={det} d={d} />
          ))}
        </Griglia>
        <p className="ui-fonte">
          {
            'Fonte: TX-0020 (determine valide, tipologia, importi, responsabile e ADA della riga della domanda; data di presentazione e protocollo AGEA della domanda, dal report CSR-DS). Un campo senza valore si dice in testo: "non indicato nella determina" per importi, responsabile e ADA; "non disponibile" per data e protocollo delle domande che non li hanno (domande di pagamento, domande non rilasciate). Una determina è valida per la domanda finché la sua riga non è stata ritirata o sostituita da un caricamento successivo.'
          }
        </p>
      </section>
    </>
  );
}

/**
 * "Cerca un altro codice" (404 e avviso della pagina per 403, 429 e 503): porta il focus al campo del modulo, senza contare
 * sulla navigazione al frammento del browser.
 */
function CercaUnAltroCodice({ campo }: { campo: RefObject<HTMLInputElement | null> }) {
  const alCampo = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!campo.current) return;
    e.preventDefault();
    campo.current.focus();
  };
  return (
    <a href={`#${ID_CAMPO}`} onClick={alCampo}>
      Cerca un altro codice
    </a>
  );
}

/** Domanda non trovata (404): lo stesso messaggio per la domanda inesistente e per quella fuori dal perimetro del profilo ADA. */
function DomandaNonTrovata({ codice, campo }: { codice: string; campo: RefObject<HTMLInputElement | null> }) {
  return (
    <div className="alert alert-danger" role="alert">
      {`${messaggioDomandaNonTrovata(codice)} `}
      <CercaUnAltroCodice campo={campo} />
    </div>
  );
}

/** Il corpo secondo il codice del percorso e la lettura: senza codice, codice non valido, 404, i dati. */
function Corpo({ codice, stato, campo }: { codice: CodiceDelPercorso; stato: ReturnType<typeof useDetermine>; campo: RefObject<HTMLInputElement | null> }) {
  if (codice.stato === 'assente') return <Vuoto>Scrivi il codice a barre di una domanda per vedere da quali determine prende le informazioni.</Vuoto>;
  // codice non valido (dall'indirizzo o dal 400 del backend): lo dice il campo del modulo, nessun altro avviso
  if (codice.stato === 'non-valido') return null;
  const domanda = codice.codice;
  return (
    <VistaQuery
      stato={stato}
      errorePersonalizzato={(e) => {
        if (rispostaDatoNonValido(e)) return <></>;
        if (!rispostaDomandaAssente(e)) return null;
        return <DomandaNonTrovata codice={domanda} campo={campo} />;
      }}
    >
      {(d) => <Contenuto d={d} />}
    </VistaQuery>
  );
}

/** Messaggio da dire sotto il campo: il codice dell'indirizzo non valido o il 400 DATO_NON_VALIDO del backend. */
function erroreDelCampo(codice: CodiceDelPercorso, stato: ReturnType<typeof useDetermine>): string | undefined {
  if (codice.stato === 'non-valido') return CODICE_NON_VALIDO;
  return stato.isError && rispostaDatoNonValido(stato.error) ? CODICE_NON_VALIDO : undefined;
}

export function DetermineDellaDomanda({ codice: parametro }: { codice: string | undefined }) {
  const codice = codiceDalPercorso(parametro);
  const stato = useDetermine(codice.stato === 'valido' ? codice.codice : null);
  const auth = useAuthStatus();
  const titolo = codice.stato === 'valido' ? titoloDetermine(codice.codice) : TITOLO_PAGINA;
  const h1 = useFocusTitolo<HTMLHeadingElement>(`${titolo} - Procedurale`);
  const d = codice.stato === 'valido' ? stato.data : undefined;
  const conGrantScheda = puoLeggere(auth.data, 'schedaDomanda');
  const scheda = d ? percorsoSchedaDellaDomanda(d, conGrantScheda) : null;
  const partenza = useTipoDiPartenza(codice, improntaIdentita(auth.data));
  const campo = useRef<HTMLInputElement>(null);
  const ingresso = useIngressoArea({});
  const briciole = [
    { etichetta: 'Procedurale', a: ingresso === percorsoDetermine() ? undefined : ingresso },
    { etichetta: TITOLO_PAGINA, a: codice.stato === 'assente' ? undefined : percorsoDetermine() },
    ...(codice.stato === 'valido' ? [{ etichetta: `Domanda ${codice.codice}` }] : []),
  ];
  return (
    <main className="ui-pagina" id="contenuto">
      <Briciole voci={briciole} />
      <Sezione titolo="Cerca le determine di una domanda">
        {/* il modulo riparte dal codice dell'indirizzo a ogni cambio di route */}
        <CercaDomanda key={parametro ?? ''} idCampo={ID_CAMPO} campo={campo} codiceIniziale={parametro ?? ''} erroreEsterno={erroreDelCampo(codice, stato)} onCerca={partenza.azzera} />
      </Sezione>
      <DomandaDellAltroTipo arrivo={partenza.arrivo} d={d} conGrantScheda={conGrantScheda} />
      <Testata h1={h1} titolo={titolo} d={d} scheda={scheda} />
      <AvvisoPagina azioni={<CercaUnAltroCodice campo={campo} />}>
        <Corpo codice={codice} stato={stato} campo={campo} />
      </AvvisoPagina>
    </main>
  );
}
