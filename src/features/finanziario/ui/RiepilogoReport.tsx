// RiepilogoReport — report RF011 (route /finanziario/riepilogo, TX-0011, flusso riepilogo v2): la tabella di riepilogo per
// intervento con i nove campi di RF011 nell'ordine del requisito (cerca, ordina, colonne, paginazione, totali), riga che
// apre l'anteprima laterale e da li' il dettaglio dell'intervento, file CSV e XLSX dal backend con gli stessi filtri, nel piede
// la dotazione dell'Assistenza tecnica (intero programma, solo senza alcun filtro: fix del 10/12/2026); sotto, il grafico per intervento (clic su
// una barra: dettaglio). Ogni cella assente dice il suo motivo; i totali sono "non calcolabile" se manca anche un solo valore
// (mai somme parziali). Revisioni del 31/10/2026 (R08): pagamenti lordi (col link all'elenco dei pagamenti), rettifiche e
// "Con rettifiche", le rettifiche nell'anteprima, l'impegnato con la parte stimata e la nota di lettura; l'Assistenza tecnica
// non dipende dai filtri, ma dal 10/12/2026 c'e' solo senza filtri (qualunque filtro la toglie, anche SIGC o NO SIGC). Revisione del 04/11/2026 (secondo feedback di Leonardo/Deloitte): tutto RF011 in pagina senza
// interruttore, prima la tabella e poi il grafico (dotazione, impegnato, pagamenti netti); stimato, lordi, rettifiche e "Con
// rettifiche" nascoste all'apertura (selettore Colonne). Note di revisione del 17/11/2026 (punti 5 e 11): niente avviso degli
// impegnati diversi e niente etichetta "(alla dotazione)": il cofinanziato FEASR resta riportato alla dotazione (backend, D-27).
import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import { ApriNellElenco } from '../../../entities/domanda';
import { ValoreImporto } from '../../../entities/importo';
import { formatNumber } from '../../../shared/lib';
import { CardGrafico, PannelloLaterale, PulsantiScarica, Sezione, TabellaInterattiva, VistaQuery } from '../../../shared/ui';
import { statoTabellaValido } from '../../../shared/ui';
import type { ColonnaTabella, RigaPiede, StatoTabella } from '../../../shared/ui';
import { useRiepilogo } from '../api';
import type { RiepilogoFinanziario, RiepilogoFinanziarioAzione, RiepilogoFinanziarioRiga } from '../api';
import { cellaTotale, sommaSeCompleta } from '../lib/aggregati';
import { NON_DIPENDE_DALL_ANNO, conFiltroAnno, ricercaDaFiltri, senzaFiltri } from '../lib/filtri';
import type { Filtri } from '../lib/filtri';
import { graficoDotazionePagamenti } from '../lib/grafici';
import type { Perimetro } from '../lib/perimetro';
import { conFiltri, percorsoIntervento } from '../lib/report';
import { VOCI_D18 } from '../lib/voci-d18';
import { NotaPerimetroMisto, NotaStima, PerimetroSezione, colonneImporti, diProgramma, vuotoConPerimetro } from './comuni';
import { TabellaRettifiche } from './rettifiche';
import { testoRettificato } from '../lib/rettifiche';
import { NOTA_RICERCA_FILE, datiDelReport } from './esportazioni';
import { useApriIntervento } from './useApriIntervento';
import { useStatoNellaHistory } from './useStatoNellaHistory';
import { STATO_RIEPILOGO, useStatoDelRiepilogo } from './ritornoAlRiepilogo';
import { useLinkElenco } from './LinkElenco';
import type { CriteriLink, IdLinkElenco } from '../lib/link-elenco';
import type { CampoImporto } from './comuni';

/**
 * Una riga della tabella: l'intervento oppure, dal 24/12/2026 (D-17, scelta D4), una sua azione sotto di lui (`azioneDi`):
 * le righe d'azione non entrano nel totale e seguono il loro intervento nell'ordinamento e nella ricerca.
 */
type Riga = RiepilogoFinanziarioRiga & { azioneDi?: { padre: RiepilogoFinanziarioRiga; azione: RiepilogoFinanziarioAzione } };

/**
 * I campi Importo del riepilogo nell'ordine del wireframe approvato: i nove di RF011 nell'ordine del requisito, con le voci in
 * piu' al loro posto (lo stimato dopo l'impegnato che lo contiene, lordi e rettifiche accanto ai pagamenti netti, R08). I
 * campi di programma vengono prima delle domande presentate, gli altri dopo.
 */
const CAMPI: CampoImporto<Riga>[] = [
  { chiave: 'dotazioneSpesaPubblica', titolo: 'Dotazione spesa pubblica', programma: true },
  { chiave: 'risorseQuotaFeasr', titolo: 'Risorse quota FEASR', programma: true },
  { chiave: 'importoStanziato', titolo: 'Importo stanziato', programma: true },
  { chiave: 'impegnatoCofinanziatoFeasr', titolo: 'Impegnato cofinanziato FEASR' },
  { chiave: 'impegnatoCofinanziatoFeasrENon', titolo: 'Impegnato cofinanziato FEASR e non' },
  { chiave: 'impegnatoStimato', titolo: 'di cui stimato' },
  { chiave: 'pagamentiLordi', titolo: 'Pagamenti lordi' },
  { chiave: 'importoRettifiche', titolo: 'Rettifiche' },
  { chiave: 'pagamentiNettoRettifiche', titolo: 'Pagamenti al netto delle rettifiche' },
  { chiave: 'dotazioneResiduaSuImpegni', titolo: 'Dotazione residua sugli impegni' },
  { chiave: 'dotazioneResiduaSuPagamenti', titolo: 'Dotazione residua sui pagamenti' },
];
const CAMPI_PROGRAMMA = CAMPI.filter((c) => c.programma);
const CAMPI_DOPO_LE_DOMANDE = CAMPI.filter((c) => !c.programma);

/**
 * Le nove colonne nuove (D-18, revisioni del 24/12/2026), dopo quelle di RF011 e nascoste all'apertura: top-up, trascinamenti,
 * pagato per quota e tipologia di finanziamento.
 */
const CAMPI_D18: CampoImporto<Riga>[] = VOCI_D18.map((v) => ({ chiave: v.campo, titolo: v.breve ?? v.titolo, ...(v.programma ? { programma: true } : {}) }));

/** Le voci in piu' di RF011 (stima e R08): nascoste all'apertura (selettore Colonne), sempre nell'anteprima e nei file. */
const IN_PIU: ReadonlySet<string> = new Set(['impegnatoStimato', 'pagamentiLordi', 'importoRettifiche', ...CAMPI_D18.map((c) => c.chiave)]);

/** Le colonne che una riga d'azione ha (D-17); le altre sono "solo per intervento". */
const DELL_AZIONE: ReadonlySet<string> = new Set(['codice', 'domande', 'impegnatoCofinanziatoFeasr', 'impegnatoCofinanziatoFeasrENon', 'impegnatoStimato', 'pagamentiLordi']);
const SOLO_PER_INTERVENTO = 'solo per intervento';

/** Il nome di un'azione: il codice ("SRA29.1") oppure "Senza azione o non attribuibile". */
function nomeAzione(a: RiepilogoFinanziarioAzione): string {
  return a.codiceAzione ?? 'Senza azione o non attribuibile';
}

/** La riga d'azione sotto il suo intervento: i valori dell'azione, il codice dell'intervento per la ricerca e i link. */
function rigaAzione(padre: RiepilogoFinanziarioRiga, azione: RiepilogoFinanziarioAzione): Riga {
  return {
    codiceIntervento: padre.codiceIntervento,
    domandePresentate: azione.domandePresentate,
    impegnatoCofinanziatoFeasr: azione.impegnatoCofinanziatoFeasr,
    impegnatoCofinanziatoFeasrENon: azione.impegnatoCofinanziatoFeasrENon,
    impegnatoStimato: azione.impegnatoStimato,
    pagamentiLordi: azione.pagamentiLordi,
    azioneDi: { padre, azione },
  };
}

/** Le righe della tabella: ogni intervento, seguito dalle sue azioni se aperte. */
function conAzioniAperte(righe: readonly RiepilogoFinanziarioRiga[], aperte: ReadonlySet<string>): Riga[] {
  return righe.flatMap((r): Riga[] => (r.codiceIntervento && aperte.has(r.codiceIntervento) ? [r, ...(r.azioni ?? []).map((a) => rigaAzione(r, a))] : [r]));
}

/** Il nome accessibile della riga: la riga d'azione dice la sua azione, non solo l'intervento che apre (J5). */
function etichettaRiga(r: Riga): string {
  const base = `Apri l'anteprima dell'intervento ${r.codiceIntervento ?? ''}`;
  return r.azioneDi ? `${base}, dalla riga dell'azione ${nomeAzione(r.azioneDi.azione)}` : base;
}

/** Il testo della ricerca: il codice dell'intervento e quelli delle sue azioni (anche per le righe d'azione, che lo seguono). */
function testoRicerca(r: Riga): string {
  const padre = r.azioneDi?.padre ?? r;
  return [padre.codiceIntervento ?? '', ...(padre.azioni ?? []).map((a) => a.codiceAzione ?? '')].join(' ');
}

/**
 * Le colonne per le righe d'azione: il valore d'ordinamento e' quello dell'intervento (l'ordine stabile le tiene sotto di lui),
 * le celle che l'azione non ha dicono "solo per intervento".
 */
function conRigheAzione(colonne: ColonnaTabella<Riga>[]): ColonnaTabella<Riga>[] {
  return colonne.map((c) => ({
    ...c,
    valore: (r: Riga) => c.valore(r.azioneDi ? r.azioneDi.padre : r),
    resa: (r: Riga) => {
      if (!r.azioneDi || c.chiave === 'codice') return c.resa ? c.resa(r) : String(c.valore(r) ?? '');
      return DELL_AZIONE.has(c.chiave) ? (c.resa ? c.resa(r) : String(c.valore(r) ?? '')) : <span className="text-muted small">{SOLO_PER_INTERVENTO}</span>;
    },
  }));
}

const TITOLO_TABELLA = 'Tabella di riepilogo per intervento (RF011)';
const TITOLO_GRAFICO = 'Dotazione, impegnato e pagamenti per intervento';

const VUOTO = vuotoConPerimetro('Nessun intervento per i filtri scelti.', { programma: true });

type LinkDelReport = (id: IdLinkElenco, criteri?: CriteriLink) => string | null;

/** Nota del link dei pagamenti: l'elenco ha il pagato lordo dei pagamenti con esito Pagata, lo stesso importo dei lordi. */
const PAGAMENTI_LORDI_ELENCO = 'elenco dei pagamenti';
const NOTA_PAGAMENTI_LORDI = "L'elenco dei pagamenti mostra i pagamenti con esito Pagata degli elenchi di liquidazione con gli importi lordi, come la colonna Pagamenti lordi (nel selettore Colonne); le rettifiche sono nella loro colonna e nell'anteprima.";

/** "Si': 2 rettifiche", "No", o la fonte non attiva senza rettifiche nel database (R08). */
function testoConRettifiche(r: Riga): string {
  return testoRettificato(r.conRettifiche, (r.rettifiche ?? []).length);
}

/**
 * Link della riga verso l'elenco: nessuno senza il codice dell'intervento (la dotazione AT001 sta nel piede, senza link) ne'
 * sulle righe d'azione, che aprirebbero tutto l'intervento accanto al numero dell'azione (review step9 del 24/12/2026, J5).
 */
function linkDellaRiga(link: LinkDelReport, r: Riga) {
  const codice = r.codiceIntervento;
  if (!codice || r.azioneDi) return { domande: null, pagamenti: null };
  return {
    domande: link('elenco-presentate-riga', { presentata: true, intervento: codice }),
    pagamenti: link('elenco-pagamenti-riga', { esito: ['PAGATA'], intervento: codice }),
  };
}

/** La cella dell'intervento: il codice e "Mostra le azioni (n)"; la riga d'azione, rientrata, il nome dell'azione. */
function CellaIntervento({ r, aperte, onAzioni }: { r: Riga; aperte: ReadonlySet<string>; onAzioni: (codice: string) => void }) {
  if (r.azioneDi) return <span className="ps-3">{`${nomeAzione(r.azioneDi.azione)}${r.azioneDi.azione.codiceAzione ? ' (azione)' : ''}`}</span>;
  const n = (r.azioni ?? []).length;
  const codice = r.codiceIntervento ?? '';
  return (
    <>
      {codice}
      {n > 0 && (
        <button
          type="button"
          className="btn btn-link btn-sm p-0 ms-2"
          aria-expanded={aperte.has(codice)}
          onClick={(e) => {
            e.stopPropagation();
            onAzioni(codice);
          }}
        >
          {aperte.has(codice) ? `Nascondi le azioni (${n})` : `Mostra le azioni (${n})`}
        </button>
      )}
    </>
  );
}

function colonne(perimetro: Perimetro | undefined, link: LinkDelReport, opzioni: { aperte: ReadonlySet<string>; onAzioni: (codice: string) => void; filtroAnno: boolean } = { aperte: new Set(), onAzioni: () => undefined, filtroAnno: false }): ColonnaTabella<Riga>[] {
  const domande: ColonnaTabella<Riga> = {
    chiave: 'domande',
    titolo: 'Domande presentate',
    valore: (r) => r.domandePresentate ?? null,
    resa: (r) => (
      <>
        {formatNumber(r.domandePresentate)}
        <ApriNellElenco variante="testo" indirizzo={linkDellaRiga(link, r).domande} descrizione={`le domande presentate dell'intervento ${r.codiceIntervento ?? ''}`} />
      </>
    ),
    numerica: true,
  };
  const dopoLeDomande = colonneImporti(CAMPI_DOPO_LE_DOMANDE, perimetro).flatMap((c): ColonnaTabella<Riga>[] => {
    const nascosta = IN_PIU.has(c.chiave);
    // il link all'elenco dei pagamenti sta sulla cella dei lordi: stesso importo dell'elenco (scelta dell'utente del 01/11/2026)
    if (c.chiave === 'pagamentiLordi') {
      const resa = (r: Riga) => (
        <>
          {c.resa?.(r)}
          <ApriNellElenco variante="testo" indirizzo={linkDellaRiga(link, r).pagamenti} testo={PAGAMENTI_LORDI_ELENCO} descrizione={`l'elenco dei pagamenti dell'intervento ${r.codiceIntervento ?? ''}`} />
        </>
      );
      return [{ ...c, resa, nascosta }];
    }
    if (c.chiave === 'importoRettifiche') {
      return [{ ...c, nascosta }, { chiave: 'conRettifiche', titolo: 'Con rettifiche', valore: (r) => (r.rettifiche ?? []).length, resa: testoConRettifiche, nascosta }];
    }
    return [nascosta ? { ...c, nascosta } : c];
  });
  // col filtro anno i dati di programma del periodo lo dicono nell'intestazione (D-15)
  const programma = colonneImporti(CAMPI_PROGRAMMA, perimetro).map((c) => (opzioni.filtroAnno ? { ...c, titolo: `${c.titolo} (${NON_DIPENDE_DALL_ANNO})` } : c));
  // anche il top-up della dotazione e' di programma: col filtro anno lo dice l'intestazione (J12)
  const d18Programma = new Set(CAMPI_D18.filter((c) => c.programma).map((c) => c.chiave));
  const d18 = colonneImporti(CAMPI_D18, perimetro).map((c) => ({ ...c, nascosta: true, ...(opzioni.filtroAnno && d18Programma.has(c.chiave as keyof Riga & string) ? { titolo: `${c.titolo} (${NON_DIPENDE_DALL_ANNO})` } : {}) }));
  return conRigheAzione([
    { chiave: 'codice', titolo: 'Intervento', valore: (r) => r.codiceIntervento ?? null, resa: (r) => <CellaIntervento r={r} aperte={opzioni.aperte} onAzioni={opzioni.onAzioni} />, fissa: true },
    ...programma,
    domande,
    ...dopoLeDomande,
    ...d18,
  ]);
}

/** Riga dei totali sulle righe filtrate: mai somme parziali; un'assenza comune a tutte le righe dice il suo motivo. */
function totali(tutte: readonly Riga[]): RigaPiede {
  // le righe d'azione non entrano nel totale (D-17)
  const righe = tutte.filter((r) => !r.azioneDi);
  const domande = sommaSeCompleta(righe.map((r) => r.domandePresentate));
  const importi = [...CAMPI, ...CAMPI_D18].map((c) => [c.chiave, cellaTotale(righe, (r) => r[c.chiave] as Riga['dotazioneSpesaPubblica'])]);
  return {
    codice: righe.length === 1 ? 'Totale (1 intervento)' : `Totale (${righe.length} interventi)`,
    domande: domande === null ? 'non calcolabile' : formatNumber(domande),
    ...Object.fromEntries(importi),
  };
}

function Esporta({ filtri }: { filtri: Filtri }) {
  return <PulsantiScarica oggetto="la tabella di riepilogo per intervento" scaricamenti={datiDelReport('Riepilogo per intervento', 'riepilogo', filtri)} />;
}

/** I due link della riga nell'anteprima, con la nota sugli importi lordi; niente senza il grant dell'elenco. */
function NellElencoAnteprima({ riga, filtri }: { riga: Riga; filtri: Filtri }) {
  const nellElenco = linkDellaRiga(useLinkElenco(filtri), riga);
  if (!nellElenco.domande && !nellElenco.pagamenti) return null;
  const codice = riga.codiceIntervento ?? '';
  return (
    <div className="mt-3">
      <p className="ui-link-elenco--riga">
        <span>Nell&apos;elenco operativo:</span>
        <ApriNellElenco variante="testo" indirizzo={nellElenco.domande} testo="domande presentate" descrizione={`dell'intervento ${codice}`} />
        <ApriNellElenco variante="testo" indirizzo={nellElenco.pagamenti} testo={PAGAMENTI_LORDI_ELENCO} descrizione={`dell'intervento ${codice}`} />
      </p>
      {nellElenco.pagamenti && <p className="small mb-0">{NOTA_PAGAMENTI_LORDI}</p>}
    </div>
  );
}

/** Una voce dell'anteprima: un campo Importo con il titolo di programma se serve. */
function VoceImporto({ riga, campo, perimetro }: { riga: Riga; campo: CampoImporto<Riga>; perimetro?: Perimetro }) {
  return (
    <div>
      <dt>{campo.programma ? diProgramma(campo.titolo, perimetro) : campo.titolo}</dt>
      <dd>
        <ValoreImporto importo={riga[campo.chiave] as Riga['dotazioneSpesaPubblica']} />
      </dd>
    </div>
  );
}

/** Le azioni dell'intervento nell'anteprima (D-17): domande presentate, impegnato e pagamenti lordi. */
function AzioniAnteprima({ riga }: { riga: Riga }) {
  const azioni = riga.azioni ?? [];
  if (azioni.length === 0) return null;
  return (
    <div className="mt-3">
      <h3 className="h6">Azioni</h3>
      <ul className="list-unstyled small mb-0">
        {azioni.map((a) => (
          <li key={nomeAzione(a)}>
            <b>{nomeAzione(a)}</b>
            {`: ${formatNumber(a.domandePresentate ?? 0)} domande presentate; impegnato `}
            <ValoreImporto importo={a.impegnatoCofinanziatoFeasrENon} />
            {'; pagamenti lordi '}
            <ValoreImporto importo={a.pagamentiLordi} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Anteprima({ riga, perimetro, filtri, onChiudi }: { riga: Riga | null; perimetro?: Perimetro; filtri: Filtri; onChiudi: () => void }) {
  const ritorno = useStatoDelRiepilogo();
  return (
    <PannelloLaterale aperto={riga !== null} onChiudi={onChiudi} titolo={riga?.codiceIntervento ?? ''} sopratitolo="Anteprima dell'intervento" stretto>
      {riga && (
        <>
          <dl className="ui-dl">
            {CAMPI_PROGRAMMA.map((c) => (
              <VoceImporto key={c.chiave} riga={riga} campo={c} perimetro={perimetro} />
            ))}
            <div>
              <dt>Domande presentate</dt>
              <dd>{formatNumber(riga.domandePresentate)}</dd>
            </div>
            {CAMPI_DOPO_LE_DOMANDE.map((c) => (
              <Fragment key={c.chiave}>
                <VoceImporto riga={riga} campo={c} perimetro={perimetro} />
                {c.chiave === 'importoRettifiche' && (
                  <div>
                    <dt>Con rettifiche</dt>
                    <dd>{testoConRettifiche(riga)}</dd>
                  </div>
                )}
              </Fragment>
            ))}
            {CAMPI_D18.map((c) => (
              <VoceImporto key={c.chiave} riga={riga} campo={c} perimetro={perimetro} />
            ))}
          </dl>
          <AzioniAnteprima riga={riga} />
          {(riga.rettifiche ?? []).length > 0 && <TabellaRettifiche codice={riga.codiceIntervento ?? ''} rettifiche={riga.rettifiche ?? []} />}
          {riga.codiceIntervento && (
            <Link className="btn btn-primary mt-3 w-100" to={conFiltri(percorsoIntervento(riga.codiceIntervento), filtri)} state={ritorno}>
              {"Apri il dettaglio dell'intervento"}
            </Link>
          )}
          <NellElencoAnteprima riga={riga} filtri={filtri} />
        </>
      )}
    </PannelloLaterale>
  );
}

/** Gli interventi con le azioni aperte (D-17) e il loro interruttore ("Mostra le azioni (n)"). */
function useAzioniAperte(): [ReadonlySet<string>, (codice: string) => void] {
  const [aperte, setAperte] = useState<ReadonlySet<string>>(new Set());
  const commuta = (codice: string) =>
    setAperte((prima) => {
      const dopo = new Set(prima);
      if (dopo.has(codice)) dopo.delete(codice);
      else dopo.add(codice);
      return dopo;
    });
  return [aperte, commuta];
}

function Contenuto({ d, filtri }: { d: RiepilogoFinanziario; filtri: Filtri }) {
  // aprendo il dettaglio (anteprima o grafico) lo stato della tabella viaggia con la navigazione: "Torna al riepilogo" lo
  // riporta (review v4 X-04, iter3 X-01)
  const { dalClic } = useApriIntervento(filtri, useStatoDelRiepilogo());
  const link = useLinkElenco(filtri);
  // gli interventi con le azioni aperte (D-17): "Mostra le azioni (n)" nella cella dell'intervento
  const [aperte, commutaAzioni] = useAzioniAperte();
  const filtroAnno = conFiltroAnno(filtri);
  const colonneTabella = colonne(d.perimetro, link, { aperte, onAzioni: commutaAzioni, filtroAnno });
  // ricerca, ordine e pagina da ritrovare tornando indietro dall'elenco operativo o dal dettaglio (stessi filtri); uno stato
  // salvato fuori forma vale come assente (review v4 V-03, H-05)
  const [statoTabella, conservaStato] = useStatoNellaHistory<StatoTabella>(STATO_RIEPILOGO, filtri, statoTabellaValido(colonneTabella.map((c) => c.chiave)));
  const righe = d.righe ?? [];
  const [aperta, setAperta] = useState<Riga | null>(null);
  // valore fuori tabella, dell'intero programma: nel piede solo senza alcun filtro (richiesta dell'utente del 10/12/2026, D7;
  // D-08 Rev. 1 del backend): con un filtro, anche SIGC o NO SIGC, sembrerebbe parte dell'insieme filtrato
  const assistenzaTecnica: RigaPiede[] = senzaFiltri(filtri)
    ? [{ codice: 'Dotazione assistenza tecnica (AT001, intero programma)', dotazioneSpesaPubblica: <ValoreImporto importo={d.dotazioneAssistenzaTecnica} /> }]
    : [];
  return (
    <>
      <Sezione titolo={TITOLO_TABELLA}>
        <PerimetroSezione perimetro={d.perimetro} />
        <NotaPerimetroMisto perimetro={d.perimetro} />
        <NotaStima stima={d.stimaImpegni} />
        <TabellaInterattiva
          caption={TITOLO_TABELLA}
          righe={conAzioniAperte(righe, aperte)}
          colonne={colonneTabella}
          chiaveRiga={(r) => (r.azioneDi ? `${r.codiceIntervento ?? ''}|${nomeAzione(r.azioneDi.azione)}` : (r.codiceIntervento ?? ''))}
          testoRicerca={testoRicerca}
          segnapostoRicerca="Cerca per codice dell'intervento o dell'azione"
          notaRicerca={NOTA_RICERCA_FILE}
          etichettaRiga={etichettaRiga}
          onRiga={(r) => setAperta(r.azioneDi ? r.azioneDi.padre : r)}
          ordineIniziale={{ chiave: 'dotazioneSpesaPubblica', verso: 'decrescente' }}
          statoIniziale={statoTabella}
          onStato={conservaStato}
          totali={totali}
          righePiede={assistenzaTecnica}
          strumenti={<Esporta filtri={filtri} />}
        />
        {link('elenco-pagamenti-riga', { esito: ['PAGATA'] }) !== null && <p className="small mt-2 mb-0">{NOTA_PAGAMENTI_LORDI}</p>}
      </Sezione>
      <CardGrafico
        titolo={TITOLO_GRAFICO}
        // col filtro anno i pagamenti netti non sono calcolabili: il grafico mostra i lordi e lo dice (D-15)
        sottotitolo={`Un intervento per riga, tutti con la loro etichetta; clic su una barra per il dettaglio${filtroAnno ? ". Con il filtro anno i pagamenti sono lordi: il netto delle rettifiche non è calcolabile" : ''}`}
        altezza="alto"
        dati={graficoDotazionePagamenti(
          righe.map((r) => ({ codiceIntervento: r.codiceIntervento, dotazione: r.dotazioneSpesaPubblica, impegnato: r.impegnatoCofinanziatoFeasrENon, pagato: filtroAnno ? r.pagamentiLordi : r.pagamentiNettoRettifiche })),
          d.perimetro,
          filtroAnno ? 'Pagamenti lordi' : 'Pagamenti al netto delle rettifiche',
        )}
        fonte="Fonte: TX-0011, riepilogo per intervento"
        onClic={dalClic}
        scaricamenti={datiDelReport(TITOLO_GRAFICO, 'riepilogo', filtri)}
      />
      <Anteprima riga={aperta} perimetro={d.perimetro} filtri={filtri} onChiudi={() => setAperta(null)} />
    </>
  );
}

export function RiepilogoReport({ filtri }: { filtri: Filtri }) {
  const stato = useRiepilogo(filtri);
  // una selezione nuova e' un contenuto nuovo: ricerca, ordine, pagina e anteprima non restano quelli di prima
  return (
    <VistaQuery stato={stato} eVuoto={(d) => (d.righe ?? []).length === 0} vuoto={VUOTO}>
      {(d) => <Contenuto key={ricercaDaFiltri(filtri)} d={d} filtri={filtri} />}
    </VistaQuery>
  );
}
