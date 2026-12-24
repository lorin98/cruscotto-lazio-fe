// DomandeReport — pattern DS "report" (route /finanziario/domande, TX-0008..TX-0010/RF008-RF010, wireframe domande v2):
// quattro KPI (domande presentate e di prima annualita' TX-0009, con i loro file; importo ammesso, somma degli anni, e
// importo stanziato TX-0010), domande per anno di raccolta (barre impilate; clic su un anno, o la scelta da tastiera sopra la tabella:
// la tabella di dettaglio mostra quell'anno) e
// importi per anno (linee + tabella). Anno di raccolta = campagna, altrimenti anno di rilascio della domanda di sostegno
// (D-09 del backend); le domande senza nessuno dei due sono la riga "senza anno di raccolta". Ogni sezione ha il suo
// grant e il suo perimetro. L'importo decretato viene dagli elenchi di liquidazione: e' la colonna del decretato, non
// quella del pagato dei pagamenti totali di RF005 (OP-FE-05).
import { useId, useState } from 'react';
import { ApriNellElenco } from '../../../entities/domanda';
import { formatNumber, importoKpi } from '../../../shared/lib';
import { CardGrafico, Griglia, Interruttore, Kpi, PulsantiScarica, Sezione, TabellaInterattiva, TabellaRighe, VistaQuery } from '../../../shared/ui';
import type { ClicGrafico, Colonna, ColonnaTabella } from '../../../shared/ui';
import { useDomandePerAnno, useImportiPerAnno, useTotaleDomande } from '../api';
import type { DomandePerAnno, DomandePerAnnoRiga, ImportiPerAnno, ImportiPerAnnoRiga } from '../api';
import { ETICHETTE_MISURA, classeDi, classiPresenti, conClassi, etichettaVoce, importoDellaVoce } from '../lib/annualita';
import type { AnnualitaLike, ClasseDomande, MisuraDomande } from '../lib/annualita';
import { cellaImporto } from '../lib/importi';
import { datiDelReport } from './esportazioni';
import { kpiImportiPerAnno } from '../lib/aggregati';
import { ricercaDaFiltri } from '../lib/filtri';
import type { Filtri } from '../lib/filtri';
import { annoDiRaccolta } from '../lib/formato';
import { perAnno } from '../lib/importi';
import { CAPTION_CLASSI, COLONNE_IMPORTI_PER_ANNO, IMPORTI_PER_ANNO, TITOLO_ANNO_DI_RACCOLTA, TITOLO_SENZA_AMMESSO, graficoDomandePerAnno, graficoImportiPerAnno } from '../lib/grafici';
import { GRANT } from '../lib/report';
import { ConGrant, KpiImporto, Numero, PerimetroSezione, ScaricaKpi, colonnaImporto, erroreGiaMostrato, vuotoConPerimetro } from './comuni';
import { useLinkElenco } from './LinkElenco';
import { colonneDomandePerAnno } from './colonneAnno';
import { useStatoNellaHistory } from './useStatoNellaHistory';
import { NOTA_NON_APRIBILE, classeNonApribile, criteriCellaAnno, criteriVoceAnno } from '../lib/link-elenco';
import type { CriteriLink, IdLinkElenco } from '../lib/link-elenco';

const TITOLI = {
  totale: 'Totale domande presentate (RF009)',
  perAnno: 'Domande per anno di raccolta (RF008)',
  importi: 'Importi per anno di raccolta (RF010)',
};
const VUOTO = vuotoConPerimetro('Nessuna domanda per i filtri scelti.');
const DECRETATO = 'Importo decretato (elenchi di liquidazione)';

// ---------------------------------------------------------------- KPI

function KpiTotali({ filtri }: { filtri: Filtri }) {
  const link = useLinkElenco(filtri);
  return (
    <VistaQuery stato={useTotaleDomande(filtri)}>
      {(d) => (
        <>
          <Kpi
            etichetta="Domande presentate"
            icona="it-files"
            tono="ambra"
            valore={formatNumber(d.presentate)}
            nota={`${TITOLI.totale} · Perimetro ${d.perimetro ?? 'non indicato'}`}
            azione={<ApriNellElenco indirizzo={link('elenco-presentate-domande', { presentata: true })} descrizione="le domande presentate" />}
          />
          <Kpi
            etichetta="di cui prima annualità"
            icona="it-calendar"
            tono="blu"
            valore={formatNumber(d.primaAnnualita)}
            azione={<ApriNellElenco indirizzo={link('elenco-prima-annualita', { presentata: true, annualita: ['PRIMA'] })} descrizione="le domande di prima annualità" />}
          />
        </>
      )}
    </VistaQuery>
  );
}

/**
 * Importo ammesso e stanziato di tutti gli anni (lib/aggregati, kpiImportiPerAnno): la somma solo se ogni anno e'
 * valorizzato, in milioni come gli altri KPI; lo stanziato dai bandi (per anno non valorizzato, col motivo), si dichiara con il suo motivo.
 */
function KpiAmmessoEStanziato({ d }: { d: ImportiPerAnno }) {
  const { ammesso, stanziato } = kpiImportiPerAnno(d.righe ?? []);
  return (
    <>
      <Kpi etichetta="Importo ammesso" icona="it-card" tono="verde" {...importoKpi(ammesso.valore)} assente={ammesso.motivo} nota={ammesso.nota} />
      {stanziato.valore === null ? (
        <KpiImporto etichetta="Importo stanziato" importo={stanziato.importo} icona="it-presentation" tono="scuro" />
      ) : (
        <Kpi etichetta="Importo stanziato" icona="it-presentation" tono="scuro" {...importoKpi(stanziato.valore)} nota={stanziato.nota} />
      )}
    </>
  );
}

function KpiImporti({ filtri }: { filtri: Filtri }) {
  return (
    // senza anni le tessere non compaiono: lo stato vuoto lo dice la sezione degli importi
    <VistaQuery stato={useImportiPerAnno(filtri)} errorePersonalizzato={erroreGiaMostrato}>
      {(d) => ((d.righe ?? []).length === 0 ? null : <KpiAmmessoEStanziato d={d} />)}
    </VistaQuery>
  );
}

// ---------------------------------------------------------------- domande per anno

type LinkDelReport = (id: IdLinkElenco, criteri?: CriteriLink | null) => string | null;

/**
 * Ogni cella (anno per annualita' o classe, e il totale dell'anno) apre l'elenco con quell'anno e quell'annualita' (wireframe
 * domande); con le classi (D-16) il link porta il numero dell'annualita'.
 */
function colonneAnno(link: LinkDelReport, classi: readonly ClasseDomande[]): Colonna<DomandePerAnnoRiga>[] {
  return colonneDomandePerAnno((r, cella) => link('elenco-anno-annualita', criteriCellaAnno(r.annoRaccolta, cella)), '', classi);
}

/** Cosa sono l'anno di raccolta e le classi (D-09 e D-16 del backend), accanto alla tabella che le mostra. */
function NotaAnnualita({ classi }: { classi: boolean }) {
  return (
    <p className="small mb-0">
      {classi
        ? "Anno di raccolta: la campagna della domanda, altrimenti l'anno di rilascio della domanda di sostegno. Annualità: il numero dell'annualità d'impegno della domanda SIGC; non classificate: le domande SIGC senza numero di annualità; NO SIGC: domanda unica, le domande di sostegno, senza annualità. Con pagamento: almeno un pagamento, anche in parte."
        : "Anno di raccolta: la campagna della domanda, altrimenti l'anno di rilascio della domanda di sostegno. Non classificate: le domande di sostegno NO SIGC, per cui prima e altre annualità non si applicano, e quelle delle campagne senza dati di annualità."}
    </p>
  );
}

/** Scelta dell'anno del dettaglio, anche da tastiera (N-14): togliere la scelta non sposta il focus fuori dal controllo. */
function SceltaAnno({ id, anni, anno, onCambia }: { id: string; anni: readonly string[]; anno: string | null; onCambia: (anno: string | null) => void }) {
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <label htmlFor={id} className="small mb-0">
        Anno di raccolta
      </label>
      <select id={id} className="form-select form-select-sm w-auto" value={anno ?? ''} onChange={(e) => onCambia(e.target.value || null)}>
        <option value="">Tutti gli anni</option>
        {anni.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
    </span>
  );
}

const SOTTOTITOLO_PER_ANNO = "Prima annualità, altre annualità e non classificate. Clic su un anno (o scelta sopra la tabella): la tabella mostra quell'anno.";
const SOTTOTITOLO_PER_CLASSE = "Per annualità: 1ª, 2ª, 3ª, 4ª, 5ª e oltre, non classificate, NO SIGC: domanda unica. Clic su un anno (o scelta sopra la tabella): la tabella mostra quell'anno.";
const MISURE: { valore: MisuraDomande; etichetta: string }[] = [
  { valore: 'presentate', etichetta: ETICHETTE_MISURA.presentate },
  { valore: 'conPagamento', etichetta: ETICHETTE_MISURA.conPagamento },
];
const ELENCO_DALLE_CELLE = " Dalle celle della vista Tabella e della tabella di dettaglio si apre l'elenco operativo.";

/** Il grafico (RF008) con la sua tabella equivalente: con il grant dell'elenco, "Apri nell'elenco" su ogni cella. */
function CardDomandePerAnno({ d, filtri, link, anni, onAnno }: { d: DomandePerAnno; filtri: Filtri; link: LinkDelReport; anni: readonly string[]; onAnno: (anno: string | null) => void }) {
  const righe = d.righe ?? [];
  const conLink = link('elenco-anno-annualita', { presentata: true }) !== null;
  const [misura, setMisura] = useState<MisuraDomande>('presentate');
  const perClasse = conClassi(righe);
  const classi = classiPresenti(righe);
  const dati = graficoDomandePerAnno(righe, misura);
  return (
    <CardGrafico
      titolo={TITOLI.perAnno}
      sottotitolo={(perClasse ? SOTTOTITOLO_PER_CLASSE : SOTTOTITOLO_PER_ANNO) + (conLink ? ELENCO_DALLE_CELLE : '')}
      // "Con pagamento": almeno un pagamento, anche in parte (non le "pagate per intero" della pagina SIGC)
      strumenti={perClasse ? <Interruttore etichetta="Domande mostrate" opzioni={MISURE} scelta={misura} onScelta={setMisura} /> : undefined}
      dati={dati}
      fonte={`Fonte: TX-0008 · Perimetro ${d.perimetro ?? 'non indicato'}`}
      onClic={(p: ClicGrafico) => onAnno(p.name && anni.includes(p.name) ? p.name : null)}
      scaricamenti={datiDelReport(TITOLI.perAnno, 'domandePerAnno', filtri)}
      tabella={
        // la tabella equivalente con "Apri nell'elenco" su ogni cella (wireframe domande, link:elenco-anno-annualita)
        conLink ? <TabellaRighe caption={dati.tabella.caption} intestazione={dati.tabella.colonne[0]} chiave={(r) => annoDiRaccolta(r.annoRaccolta)} colonne={colonneAnno(link, classi)} righe={perAnno(righe)} /> : undefined
      }
    />
  );
}

/** La tabella di dettaglio per anno, con la scelta dell'anno e i file (che contengono sempre tutti gli anni). */
function DettaglioPerAnno({ d, filtri, link, anni, anno, onAnno }: { d: DomandePerAnno; filtri: Filtri; link: LinkDelReport; anni: readonly string[]; anno: string | null; onAnno: (anno: string | null) => void }) {
  const id = useId();
  const righe = (d.righe ?? []).filter((r) => anno === null || annoDiRaccolta(r.annoRaccolta) === anno);
  const classi = classiPresenti(d.righe ?? []);
  return (
    <Sezione
      titolo="Domande per anno: dettaglio"
      strumenti={
        <>
          <SceltaAnno id={`${id}-anno`} anni={anni} anno={anno} onCambia={onAnno} />
          <PulsantiScarica
            oggetto={anno === null ? 'la tabella Domande per anno' : `la tabella Domande per anno (tutti gli anni, non solo il ${anno})`}
            scaricamenti={datiDelReport('Domande per anno', 'domandePerAnno', filtri)}
          />
        </>
      }
    >
      {/* il backend non filtra per anno: il file ha sempre tutti gli anni (review v3 X-04) */}
      {anno !== null && <p className="ui-nota">{`I file CSV e XLSX contengono tutti gli anni di raccolta, non solo il ${anno}.`}</p>}
      <TabellaRighe caption={classi.length > 0 ? CAPTION_CLASSI : 'Domande per anno di raccolta'} intestazione="Anno di raccolta" chiave={(r) => annoDiRaccolta(r.annoRaccolta)} colonne={colonneAnno(link, classi)} righe={righe} />
      <NotaAnnualita classi={classi.length > 0} />
    </Sezione>
  );
}

/** Un anno salvato nello state della history (che e' `unknown`): un testo o null (tutti gli anni). */
const eAnnoSalvato = (v: unknown): v is string | null => v === null || typeof v === 'string';

function DomandePerAnnoSezione({ filtri }: { filtri: Filtri }) {
  const stato = useDomandePerAnno(filtri);
  const link = useLinkElenco(filtri);
  // clic su un anno del grafico, o la scelta sopra la tabella: il dettaglio mostra solo quell'anno (wireframe domande).
  // L'anno sta nello state della history con i filtri: tornando indietro dall'elenco operativo si ritrova; con filtri
  // nuovi decade (una selezione nuova e' un dettaglio nuovo, N-01).
  const [annoSalvato, salvaAnno] = useStatoNellaHistory<string | null>('domandePerAnno', filtri, eAnnoSalvato);
  // la scelta e' subito quella mostrata (stato locale); la history, aggiornata in modo asincrono, la segue (review v4 A-01)
  const [scelto, setScelto] = useState<{ anno: string | null } | null>(null);
  const corrente = scelto ? scelto.anno : (annoSalvato ?? null);
  const onAnno = (a: string | null) => {
    setScelto({ anno: a });
    salvaAnno(a);
  };
  return (
    <VistaQuery stato={stato} eVuoto={(d) => (d.righe ?? []).length === 0} vuoto={VUOTO}>
      {(d) => {
        // gli anni una volta per grafico e tabella; un anno che non c'e' piu' fra i dati vale "tutti gli anni"
        const anni = (d.righe ?? []).map((r) => annoDiRaccolta(r.annoRaccolta));
        const anno = corrente != null && anni.includes(corrente) ? corrente : null;
        return (
          <div>
            <CardDomandePerAnno d={d} filtri={filtri} link={link} anni={anni} onAnno={onAnno} />
            <DettaglioPerAnno d={d} filtri={filtri} link={link} anni={anni} anno={anno} onAnno={onAnno} />
            {(d.perIntervento ?? []).length > 0 && <DomandePerIntervento d={d} filtri={filtri} link={link} />}
          </div>
        );
      }}
    </VistaQuery>
  );
}

// ---------------------------------------------------------------- domande per intervento, anno e annualita' (D-16)

/** Una riga della tabella per intervento: intervento, anno e voce di classe del backend (il numero vero, senza raggruppare). */
interface RigaInterventoAnno {
  chiave: string;
  codiceIntervento: string;
  annoRaccolta: number | null;
  voce: AnnualitaLike;
}

const TITOLO_PER_INTERVENTO = "Domande per intervento, anno e annualità";

function righeInterventoAnno(d: DomandePerAnno): RigaInterventoAnno[] {
  return (d.perIntervento ?? []).flatMap((p) =>
    (p.annualita ?? []).map((voce) => ({
      chiave: `${p.codiceIntervento ?? ''}|${p.annoRaccolta ?? 'senza'}|${voce.classe ?? ''}|${voce.numero ?? ''}`,
      codiceIntervento: p.codiceIntervento ?? '',
      annoRaccolta: p.annoRaccolta ?? null,
      voce,
    })),
  );
}

/** Ordine della classe nella colonna Annualita': il numero, poi non classificate e domanda unica. */
function ordineVoce(v: AnnualitaLike): number {
  if (v.classe === 'ANNUALITA') return v.numero ?? 0;
  return v.classe === 'NON_CLASSIFICATA' ? 100 : 101;
}

function colonnePerIntervento(link: LinkDelReport): ColonnaTabella<RigaInterventoAnno>[] {
  // col grant dell'elenco (la nota delle non classificate si mostra solo a chi vedrebbe i link)
  const conLink = link('elenco-anno-annualita', { presentata: true }) !== null;
  const importo = (chiave: string, titolo: string, campo: 'importoRichiesto' | 'importoAmmesso' | 'importoPagato'): ColonnaTabella<RigaInterventoAnno> => ({
    chiave,
    titolo,
    numerica: true,
    valore: (r) => importoDellaVoce(r.voce, campo),
    resa: (r) => cellaImporto(r.voce[campo]),
  });
  return [
    { chiave: 'intervento', titolo: 'Intervento', valore: (r) => r.codiceIntervento, fissa: true },
    { chiave: 'anno', titolo: 'Anno di raccolta', valore: (r) => r.annoRaccolta, resa: (r) => annoDiRaccolta(r.annoRaccolta) },
    { chiave: 'annualita', titolo: 'Annualità', valore: (r) => ordineVoce(r.voce), resa: (r) => etichettaVoce(r.voce) },
    { chiave: 'presentate', titolo: 'Presentate', numerica: true, valore: (r) => r.voce.presentate ?? null, resa: (r) => formatNumber(r.voce.presentate ?? 0) },
    { chiave: 'conPagamento', titolo: 'Con pagamento', numerica: true, valore: (r) => r.voce.conPagamento ?? null, resa: (r) => formatNumber(r.voce.conPagamento ?? 0) },
    importo('richiesto', 'Importo richiesto', 'importoRichiesto'),
    importo('ammesso', 'Importo ammesso', 'importoAmmesso'),
    importo('pagato', 'Importo pagato', 'importoPagato'),
    {
      chiave: 'elenco',
      titolo: 'Elenco operativo',
      valore: () => null,
      resa: (r) => {
        // la voce apre esattamente il suo numero; una voce non riconosciuta nessun link; le non classificate la nota (J3, D1)
        if (classeNonApribile(classeDi(r.voce))) return conLink ? <span className="small">{NOTA_NON_APRIBILE}</span> : null;
        const criteri = criteriVoceAnno(r.annoRaccolta, r.voce);
        return (
          <ApriNellElenco
            variante="testo"
            indirizzo={link('elenco-anno-annualita', criteri && { ...criteri, intervento: r.codiceIntervento })}
            descrizione={`le domande dell'intervento ${r.codiceIntervento} ${r.annoRaccolta == null ? annoDiRaccolta(null) : `del ${r.annoRaccolta}`}, ${etichettaVoce(r.voce).toLowerCase()}`}
          />
        );
      },
    },
  ];
}

/** La tabella nuova "Domande per intervento, anno e annualita'" (TX-0008 perIntervento, D-16): ricerca, ordine, 25 righe. */
function DomandePerIntervento({ d, filtri, link }: { d: DomandePerAnno; filtri: Filtri; link: LinkDelReport }) {
  return (
    <Sezione titolo={TITOLO_PER_INTERVENTO} strumenti={<PulsantiScarica oggetto={`la tabella ${TITOLO_PER_INTERVENTO}`} scaricamenti={datiDelReport(TITOLO_PER_INTERVENTO, 'domandePerAnno', filtri)} />}>
      <TabellaInterattiva
        key={ricercaDaFiltri(filtri)}
        caption={TITOLO_PER_INTERVENTO}
        righe={righeInterventoAnno(d)}
        colonne={colonnePerIntervento(link)}
        chiaveRiga={(r) => r.chiave}
        testoRicerca={(r) => `${r.codiceIntervento} ${annoDiRaccolta(r.annoRaccolta)} ${etichettaVoce(r.voce)}`}
        segnapostoRicerca="Cerca per intervento, anno o annualità"
        ordineIniziale={{ chiave: 'intervento', verso: 'crescente' }}
        perPagina={25}
      />
    </Sezione>
  );
}

// ---------------------------------------------------------------- importi per anno

// le colonne della tabella di dettaglio dalla stessa definizione della vista Tabella (J-09): stesse intestazioni e stessa
// resa delle assenze (ValoreImporto di una riga = "non valorizzato", come cellaImporto con aggregato false)
const COLONNE_IMPORTI: Colonna<ImportiPerAnnoRiga>[] = [
  ...IMPORTI_PER_ANNO.map((d) => colonnaImporto<ImportiPerAnnoRiga>(d.titolo, (r) => r[d.campo])),
  [TITOLO_SENZA_AMMESSO, (r) => <Numero valore={r.domandeSenzaAmmesso} />],
];

/** Colonna "Elenco operativo": per ogni riga (anno) le domande presentate dell'anno (stanziato e decretato non ci sono). */
function colonnaElenco(link: LinkDelReport): Colonna<ImportiPerAnnoRiga> {
  return [
    'Elenco operativo',
    (r) => (
      <ApriNellElenco
        indirizzo={link('elenco-anno', { presentata: true, anno: [r.annoRaccolta ?? null] })}
        descrizione={`le domande presentate ${r.annoRaccolta == null ? annoDiRaccolta(null) : `del ${r.annoRaccolta}`}`}
      />
    ),
  ];
}

/** Con il grant dell'elenco, la colonna "Elenco operativo" in fondo alla tabella di dettaglio. */
function colonneImporti(link: LinkDelReport): Colonna<ImportiPerAnnoRiga>[] {
  return link('elenco-anno', { presentata: true }) === null ? COLONNE_IMPORTI : [...COLONNE_IMPORTI, colonnaElenco(link)];
}

/**
 * La tabella equivalente del grafico Importi per anno con la colonna "Elenco operativo" (wireframe domande, link:elenco-anno):
 * le stesse colonne della tabella generata da graficoImportiPerAnno (COLONNE_IMPORTI_PER_ANNO), piu' la colonna del link.
 */
function colonneImportiEquivalente(link: LinkDelReport): Colonna<ImportiPerAnnoRiga>[] {
  return [...COLONNE_IMPORTI_PER_ANNO.map((c): Colonna<ImportiPerAnnoRiga> => [c.titolo, c.cella]), colonnaElenco(link)];
}

function ImportiPerAnnoSezione({ filtri }: { filtri: Filtri }) {
  const stato = useImportiPerAnno(filtri);
  const link = useLinkElenco(filtri);
  return (
    <VistaQuery stato={stato} eVuoto={(d) => (d.righe ?? []).length === 0} vuoto={VUOTO}>
      {(d) => <CardImportiPerAnno d={d} filtri={filtri} link={link} />}
    </VistaQuery>
  );
}

/** Il grafico (RF010) con la sua tabella equivalente (con il link all'elenco) e la tabella di dettaglio. */
function CardImportiPerAnno({ d, filtri, link }: { d: ImportiPerAnno; filtri: Filtri; link: LinkDelReport }) {
  const dati = graficoImportiPerAnno(d.righe ?? []);
  return (
    <div>
      <CardGrafico
        titolo={TITOLI.importi}
        sottotitolo="Importo ammesso e decretato; trascina per ingrandire"
        dati={dati}
        fonte={`Fonte: TX-0010 · ${DECRETATO}`}
        scaricamenti={datiDelReport(TITOLI.importi, 'importiPerAnno', filtri)}
        tabella={
          link('elenco-anno', { presentata: true }) !== null ? (
            <TabellaRighe caption={dati.tabella.caption} intestazione={dati.tabella.colonne[0]} chiave={(r) => annoDiRaccolta(r.annoRaccolta)} colonne={colonneImportiEquivalente(link)} righe={perAnno(d.righe ?? [])} />
          ) : undefined
        }
      />
      <Sezione titolo="Importi per anno: dettaglio" strumenti={<PulsantiScarica oggetto="la tabella Importi per anno" scaricamenti={datiDelReport('Importi per anno', 'importiPerAnno', filtri)} />}>
        <PerimetroSezione perimetro={d.perimetro} />
        <TabellaRighe caption="Importi per anno di raccolta" intestazione={TITOLO_ANNO_DI_RACCOLTA} chiave={(r) => annoDiRaccolta(r.annoRaccolta)} colonne={colonneImporti(link)} righe={d.righe ?? []} />
      </Sezione>
    </div>
  );
}

export function DomandeReport({ filtri }: { filtri: Filtri }) {
  return (
    <>
      <ScaricaKpi grant={GRANT.totaleDomande} titolo={TITOLI.totale} report="totaleDomande" filtri={filtri} />
      <Griglia colonne={4}>
        <ConGrant grant={GRANT.totaleDomande} titolo={TITOLI.totale}>
          <KpiTotali filtri={filtri} />
        </ConGrant>
        <ConGrant grant={GRANT.importiPerAnno} titolo="Importi ammesso e stanziato">
          <KpiImporti filtri={filtri} />
        </ConGrant>
      </Griglia>
      {/* le due sezioni una sotto l'altra e le tabelle compatte: nessuno scorrimento orizzontale da 1366 px (note di Leonardo
          del 10/11/2026; affiancate, le tabelle degli importi scorrevano anche compatte) */}
      <div className="ui-tabelle-compatte">
      <Griglia colonne={1}>
        <ConGrant grant={GRANT.domandePerAnno} titolo={TITOLI.perAnno}>
          {/* una selezione nuova e' un dettaglio nuovo: l'anno scelto prima non resta (N-01) */}
          <DomandePerAnnoSezione key={ricercaDaFiltri(filtri)} filtri={filtri} />
        </ConGrant>
        <ConGrant grant={GRANT.importiPerAnno} titolo={TITOLI.importi}>
          <ImportiPerAnnoSezione filtri={filtri} />
        </ConGrant>
      </Griglia>
      </div>
    </>
  );
}
