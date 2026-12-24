// DotazioneReport — report RF002 e RF003 (route /finanziario/dotazione, TX-0002 e TX-0003, flusso dotazione-avanzamento v2):
// dotazione e pagamenti per intervento (barre con zoom) accanto alla quota FEASR e non FEASR (ciambella, con la dotazione
// del contratto), poi la tabella interattiva di RF002, nell'ordine del wireframe (revisioni del 31/10/2026: via il contributo
// ambientale, le quote Stato e Regione e il vincolo LEADER, R14, R21, X3; impegnato con la parte stimata). Ogni sezione ha il suo grant e il suo perimetro; con il
// perimetro ADA la dotazione regionale non sta sullo stesso grafico dei pagamenti dell'area. Lo stato vuoto di RF003 si
// ricava dalle righe di RF002. Tutte le colonne si vedono, con il motivo di ogni assenza (wireframe dotazione). Clic su
// un intervento: il suo dettaglio. Revisione del 04/11/2026: barra dell'impegnato nel grafico per intervento (l'avviso degli
// impegnati diversi sopra il grafico e' uscito con le note di revisione del 17/11/2026, punto 11).
import { CardGrafico, PulsantiScarica, Sezione, TabellaInterattiva, VistaQuery } from '../../../shared/ui';
import type { ColonnaTabella } from '../../../shared/ui';
import { useDistribuzioneDotazione, useSpesaPerIntervento } from '../api';
import type { SpesaPerIntervento, SpesaPerInterventoRiga } from '../api';
import { NOTA_RICERCA_FILE, datiDelReport } from './esportazioni';
import { NON_DIPENDE_DALL_ANNO, conFiltroAnno, ricercaDaFiltri } from '../lib/filtri';
import type { Filtri } from '../lib/filtri';
import { PAGAMENTI_LORDI, conTopUp, graficoDotazionePagamenti, graficoQuotaFeasr } from '../lib/grafici';
import type { Perimetro } from '../lib/perimetro';
import { GRANT } from '../lib/report';
import { ConGrant, NotaPerimetroMisto, NotaStima, PerimetroSezione, colonneImporti, vuotoConPerimetro } from './comuni';
import type { CampoImporto } from './comuni';
import { useSelezioneSenzaInterventi } from './selezione';
import { useApriIntervento } from './useApriIntervento';

type Riga = SpesaPerInterventoRiga;

const CAMPI: CampoImporto<Riga>[] = [
  { chiave: 'dotazioneSpesaPubblica', titolo: 'Dotazione spesa pubblica', programma: true },
  { chiave: 'impegnatoCofinanziatoFeasrENon', titolo: 'Impegnato cofinanziato FEASR e non' },
  { chiave: 'impegnatoSpesaPubblica', titolo: 'Impegnato spesa pubblica' },
  { chiave: 'impegnatoStimato', titolo: 'di cui stimato' },
  { chiave: 'pagamentiTotali', titolo: PAGAMENTI_LORDI },
  // D-18 (revisioni del 24/12/2026): top-up (Allegato V del PSP) e trascinamenti PSR 2014-2020
  { chiave: 'dotazioneTopUp', titolo: 'Top-up della dotazione', programma: true },
  { chiave: 'impegnatoTopUp', titolo: 'Impegnato di cui top-up' },
  { chiave: 'impegnatoTrascinamenti', titolo: 'Impegnato di cui trascinamenti PSR 2014-2020' },
  { chiave: 'pagatoTopUp', titolo: 'Pagamenti di cui top-up' },
  { chiave: 'pagatoTrascinamenti', titolo: 'Pagamenti di cui trascinamenti' },
];

const TITOLO_SPESA = 'Spesa pubblica per intervento (RF002)';
const TITOLO_GRAFICO = 'Dotazione, impegnato e pagamenti per intervento';
const TITOLO_QUOTE = 'Quota FEASR e non FEASR della dotazione';
const VUOTO = vuotoConPerimetro('Nessun intervento per i filtri scelti.', { programma: true });

/** Le colonne di RF002; col filtro anno i dati di programma lo dicono nell'intestazione (D-15). */
function colonne(p: Perimetro | undefined, filtroAnno = false): ColonnaTabella<Riga>[] {
  const programma = new Set(CAMPI.filter((c) => c.programma).map((c) => c.chiave));
  return [
    { chiave: 'codice', titolo: 'Intervento', valore: (r) => r.codiceIntervento ?? null, fissa: true },
    ...colonneImporti(CAMPI, p).map((c) => (filtroAnno && programma.has(c.chiave as keyof Riga & string) ? { ...c, titolo: `${c.titolo} (${NON_DIPENDE_DALL_ANNO})` } : c)),
  ];
}

const senzaRighe = (d: SpesaPerIntervento) => (d.righe ?? []).length === 0;

/** Card della dotazione e dei pagamenti (TX-0002): dichiara lo stato vuoto della pagina, una volta sola. */
function CardDotazione({ filtri }: { filtri: Filtri }) {
  const { dalClic } = useApriIntervento(filtri);
  return (
    <VistaQuery stato={useSpesaPerIntervento(filtri)} eVuoto={senzaRighe} vuoto={VUOTO}>
      {(d) => (
        <CardGrafico
          titolo={TITOLO_GRAFICO}
          sottotitolo="Un intervento per riga, tutti con la loro etichetta; clic su una barra per il dettaglio"
          dati={graficoDotazionePagamenti(
            (d.righe ?? []).map((r) => ({
              codiceIntervento: r.codiceIntervento,
              dotazione: r.dotazioneSpesaPubblica,
              impegnato: r.impegnatoSpesaPubblica,
              pagato: r.pagamentiTotali,
              dotazioneTopUp: r.dotazioneTopUp ?? null,
              impegnatoTopUp: r.impegnatoTopUp ?? null,
              impegnatoTrascinamenti: r.impegnatoTrascinamenti ?? null,
              pagatoTopUp: r.pagatoTopUp ?? null,
            })),
            d.perimetro,
            PAGAMENTI_LORDI,
          )}
          nota={conTopUp((d.righe ?? []).map((r) => ({ dotazioneTopUp: r.dotazioneTopUp, impegnatoTopUp: r.impegnatoTopUp, pagatoTopUp: r.pagatoTopUp }))) ? 'Tratteggio: il top-up (Allegato V del PSP), sopra la dotazione e dentro impegnato e pagamenti.' : undefined}
          fonte={`Fonte: TX-0002 · Perimetro ${d.perimetro ?? 'non indicato'}`}
          altezza="alto"
          onClic={dalClic}
          scaricamenti={datiDelReport(TITOLO_GRAFICO, 'spesaPerIntervento', filtri)}
        />
      )}
    </VistaQuery>
  );
}

/** La tabella di RF002, dalla stessa lettura in cache di TX-0002; il vuoto lo dice CardDotazione. */
function TabellaSpesa({ d, filtri }: { d: SpesaPerIntervento; filtri: Filtri }) {
  const righe = d.righe ?? [];
  const { apri: onIntervento } = useApriIntervento(filtri);
  return (
    <>
      <NotaStima stima={d.stimaImpegni} />
      <Sezione titolo={TITOLO_SPESA} strumenti={<PulsantiScarica oggetto={`la tabella ${TITOLO_SPESA}`} scaricamenti={datiDelReport(TITOLO_SPESA, 'spesaPerIntervento', filtri)} />}>
        <PerimetroSezione perimetro={d.perimetro} />
        <NotaPerimetroMisto perimetro={d.perimetro} />
        <TabellaInterattiva
          // una selezione nuova e' una tabella nuova: ricerca, ordine e pagina non restano quelli della precedente
          key={ricercaDaFiltri(filtri)}
          caption="Dotazione, impegni e pagamenti per intervento"
          righe={righe}
          colonne={colonne(d.perimetro, conFiltroAnno(filtri))}
          chiaveRiga={(r) => r.codiceIntervento ?? ''}
          testoRicerca={(r) => r.codiceIntervento ?? ''}
          segnapostoRicerca="Cerca per codice dell'intervento"
          notaRicerca={NOTA_RICERCA_FILE}
          etichettaRiga={(r) => `Apri il dettaglio dell'intervento ${r.codiceIntervento ?? ''}`}
          onRiga={(r) => r.codiceIntervento && onIntervento(r.codiceIntervento)}
          ordineIniziale={{ chiave: 'dotazioneSpesaPubblica', verso: 'decrescente' }}
        />
      </Sezione>
    </>
  );
}

function Spesa({ filtri }: { filtri: Filtri }) {
  return <VistaQuery stato={useSpesaPerIntervento(filtri)}>{(d) => (senzaRighe(d) ? null : <TabellaSpesa d={d} filtri={filtri} />)}</VistaQuery>;
}

function Distribuzione({ filtri }: { filtri: Filtri }) {
  const stato = useDistribuzioneDotazione(filtri);
  const segnale = useSelezioneSenzaInterventi(filtri);
  return (
    <VistaQuery stato={stato} inAttesa={segnale === 'in-attesa'} eVuoto={() => segnale === 'vuota'} vuoto={VUOTO}>
      {(d) => (
        <CardGrafico
          titolo={TITOLO_QUOTE}
          // dotazione, quote e top-up sono dati di programma: col filtro anno non cambiano (D-15)
          sottotitolo={`Ripartizione della dotazione di spesa pubblica${(d.importoTopUp?.valore ?? 0) > 0 ? ' e top-up' : ''}${conFiltroAnno(filtri) ? ` (${NON_DIPENDE_DALL_ANNO})` : ''}`}
          dati={graficoQuotaFeasr(d)}
          nota={d.importoTopUp?.motivo === 'FONTE_NON_ATTIVA' ? 'Top-up: fonte non attiva (Allegato V del PSP)' : undefined}
          fonte={`Fonte: TX-0003 · Perimetro ${d.perimetro ?? 'non indicato'}`}
          scaricamenti={datiDelReport(TITOLO_QUOTE, 'distribuzioneDotazione', filtri)}
        />
      )}
    </VistaQuery>
  );
}

// ordine del wireframe dotazione approvato (review v3 V-06, revisioni del 31/10/2026): dotazione, quota FEASR, poi la tabella
// di RF002. La dotazione in barre orizzontali e' alta quanto i suoi interventi: a tutta larghezza, non affiancata alla
// ciambella della quota (che si allungherebbe vuota; review M-07)
export function DotazioneReport({ filtri }: { filtri: Filtri }) {
  return (
    <>
      <ConGrant grant={GRANT.spesaPerIntervento} titolo={TITOLO_GRAFICO}>
        <CardDotazione filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.distribuzioneDotazione} titolo={TITOLO_QUOTE}>
        <Distribuzione filtri={filtri} />
      </ConGrant>
      <ConGrant grant={GRANT.spesaPerIntervento} titolo={TITOLO_SPESA}>
        <Spesa filtri={filtri} />
      </ConGrant>
    </>
  );
}
