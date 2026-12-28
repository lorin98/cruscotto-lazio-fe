// Riepilogo — pagina /procedurale/riepilogo (flusso riepilogo approvato, pattern report v2 come il riepilogo del
// finanziario, RF029): barra dei filtri col pannello e le pill; la card delle domande di sostegno, di pagamento CSR-DP e
// ammesse per intervento (col suo interruttore Grafico | Tabella; clic su una barra: il dettaglio dell'intervento; PNG, CSV,
// XLSX) e, sotto, sempre, la card della tabella a sezioni RF029 coi totali del backend, CSV e XLSX, e il drawer di anteprima
// (revisione del procedurale del 22/12/2026, P7, scelta D6: l'interruttore di pagina "Vista del riepilogo" e' uscito, la
// tabella non si vedeva aprendo la pagina). UNA lettura di TX-0029 coi criteri dell'indirizzo; la riga aperta e' stato della
// pagina. Stati: caricamento, errore (un solo avviso), vuoto con "Modifica i filtri", valori dei filtri non disponibili.
import { useMemo, useState } from 'react';
import { useAuthStatus } from '../../../shared/api/auth/use-auth-status';
import { CardGrafico, Sezione, VistaQuery, VuotoConFiltri } from '../../../shared/ui';
import { useRiepilogo } from '../api';
import { conFiltri, criteriDelReport, ricercaDaCriteri } from '../lib/criteri';
import type { Riepilogo as DatiRiepilogo } from '../lib/dto';
import { testoNessunIntervento } from '../lib/formato';
import { graficoRiepilogo } from '../lib/grafici';
import { puoLeggere } from '../lib/grant';
import { codiceDellaRiga, righeRiepilogo } from '../lib/riepilogo';
import { OGGETTO_FILE, fileReport } from './esportazioni';
import { useApriIntervento } from './navigazione';
import { PaginaProcedurale } from './PaginaProcedurale';
import { AnteprimaRiepilogo, TabellaRiepilogo } from './TabellaRiepilogo';
import { useCriteriDellaPagina } from './useCriteriNellIndirizzo';
import type { PaginaDeiCriteri } from './useCriteriNellIndirizzo';

const SOTTOTITOLO = 'Grafico per intervento (clic su una barra per il dettaglio) e, sotto, la tabella di riepilogo con tutte le misure procedurali per intervento, da cercare, ordinare, scegliere per sezione e scaricare in CSV o XLSX.';
const TITOLO_GRAFICO = 'Domande per intervento';

function GraficoRiepilogo({ d, pagina }: { d: DatiRiepilogo; pagina: PaginaDeiCriteri }) {
  const { dalClic } = useApriIntervento(pagina.filtri.stato, pagina.filtri.anno);
  const dati = useMemo(() => graficoRiepilogo(righeRiepilogo(d), TITOLO_GRAFICO), [d]);
  return (
    <CardGrafico
      titolo={TITOLO_GRAFICO}
      sottotitolo="Domande di sostegno, di pagamento CSR-DP e ammesse; trascina il cursore sotto il grafico per ingrandire, clic su una barra per il dettaglio"
      altezza="alto"
      dati={dati}
      fonte="Fonte: TX-0029 (righe). PNG: l'immagine del grafico con l'intestazione, non registrata in audit; CSV e XLSX: il file della tabella di riepilogo coi filtri della pagina."
      onClic={dalClic}
      scaricamenti={fileReport('riepilogo', TITOLO_GRAFICO, pagina.filtri)}
      oggettoDati={OGGETTO_FILE.riepilogo}
    />
  );
}

interface PropsContenuto {
  d: DatiRiepilogo;
  pagina: PaginaDeiCriteri;
  aperto: string | null;
  setAperto: (codice: string | null) => void;
}

const TITOLO_TABELLA = 'Riepilogo per intervento: tutte le misure';

function ContenutoRiepilogo({ d, pagina, aperto, setAperto }: PropsContenuto) {
  const righe = righeRiepilogo(d);
  return (
    <>
      <GraficoRiepilogo d={d} pagina={pagina} />
      <Sezione titolo={TITOLO_TABELLA}>
        <TabellaRiepilogo righe={righe} totale={d.totale} criteri={pagina.filtri} scaricamenti={fileReport('riepilogo', 'Riepilogo per intervento', pagina.filtri)} onRiga={setAperto} />
      </Sezione>
      <AnteprimaRiepilogo riga={righe.find((r) => codiceDellaRiga(r) === aperto) ?? null} criteri={pagina.filtri} onChiudi={() => setAperto(null)} />
    </>
  );
}

export function Riepilogo() {
  const pagina = useCriteriDellaPagina('tutti');
  const stato = useRiepilogo(criteriDelReport(pagina.filtri), { abilitato: puoLeggere(useAuthStatus().data, 'riepilogo') });
  // la riga aperta e' stato della pagina: resta mentre la lettura riparte coi filtri nuovi
  const [aperto, setAperto] = useState<string | null>(null);
  const vuoto = <VuotoConFiltri onModifica={() => pagina.apri('vuoto')}>{testoNessunIntervento(conFiltri(pagina.filtri))}</VuotoConFiltri>;
  return (
    <PaginaProcedurale pagina={pagina} briciola="Riepilogo per intervento" titolo="Procedurale: riepilogo per intervento" titoloDocumento="Riepilogo per intervento - Procedurale" sottotitolo={SOTTOTITOLO} perimetro={stato.data?.perimetro} codiciRisposta={righeRiepilogo(stato.data ?? {}).map(codiceDellaRiga)}>
      <VistaQuery stato={stato} eVuoto={(d) => righeRiepilogo(d).length === 0} vuoto={vuoto}>
        {/* la chiave coi criteri: cambiando i filtri (anche il SIGC) la tabella riparte dalla prima pagina (review X-11) */}
        {(d) => <ContenutoRiepilogo key={ricercaDaCriteri(pagina.filtri)} d={d} pagina={pagina} aperto={aperto} setAperto={setAperto} />}
      </VistaQuery>
    </PaginaProcedurale>
  );
}
