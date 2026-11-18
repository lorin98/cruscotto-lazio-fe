// PaginaFinanziario — impaginazione comune delle pagine del finanziario (UI v2, wireframe v2 approvati): barra dei filtri
// a chip con il pannello laterale, il perimetro e la data dell'ultimo dato, breadcrumb, titolo (h1 SEMPRE presente, che
// riceve il focus e da' il titolo al documento), un solo avviso d'errore per la pagina, contenuto. La semantica dei filtri
// e' della feature (useFiltriNellIndirizzo); qui solo l'impaginazione, il contesto che apre il pannello dallo stato vuoto e
// le righe della pagina nell'intestazione dei PNG dei grafici (filtri della barra, profilo, ultimo dato: NFR-50, V-01). Nei
// report la barra ha il controllo del filtro SIGC (revisioni del 31/10/2026, R01); il dettaglio no (F5): la sua pill dice
// il tipo dell'intervento. Il pannello si apre dalla barra o da "Modifica i filtri" dello stato vuoto: dal vuoto, con criteri
// nuovi (anche con Azzera, che applica subito), il focus va sull'h1 come negli altri ambiti (usePannelloConFocus; review
// step9 del 18/11/2026, J-04).
import type { ReactNode, RefObject } from 'react';
import { ricercaDaFiltri, usePannelloConFocus } from '../../../entities/filtri';
import { ContestoFiltri, PANORAMICA, PannelloFiltri, PerimetroPill, UltimoAggiornamento, conFiltri, titoloH1, useFiltriNellIndirizzo, useRigheIntestazione, voceDi } from '../../../features/finanziario';
import type { Filtri } from '../../../features/finanziario';
import { righeSigc } from '../../../shared/lib';
import { AvvisoPagina, BarraFiltri, Briciole as BricioleKit, Caricamento, ContestoIntestazione, TestaPagina } from '../../../shared/ui';
import type { Briciola, ChipFiltro } from '../../../shared/ui';

/**
 * Home > Finanziario > voci della pagina, sulla testata comune del kit: i link conservano la selezione dell'indirizzo,
 * anche dal dettaglio (N-03); lo state di una voce (es. lo stato del riepilogo da ritrovare, review v4 X-04) resta.
 */
function Briciole({ voci, filtri }: { voci: Briciola[]; filtri: Filtri }) {
  const area: Briciola = { etichetta: 'Finanziario', a: voci.length === 0 ? undefined : conFiltri(PANORAMICA.percorso, filtri) };
  return <BricioleKit voci={[area, ...voci.map((v) => ({ ...v, a: v.a ? conFiltri(v.a, filtri) : undefined }))]} />;
}

interface PropsPagina {
  percorso: string;
  /** Falso dove i filtri del finanziario non si applicano (riserva, OP-FE-03). */
  conBarraFiltri?: boolean;
  /** Chip non rimovibili al posto dei filtri dell'indirizzo (es. l'intervento della pagina di dettaglio). */
  chipFissi?: ChipFiltro[];
  /** Pill della barra prima del perimetro (es. il tipo dell'intervento del dettaglio). */
  pill?: ReactNode;
  /** Parametri di pagina fuori dalla barra (es. "Anno: 2025"), fra i filtri applicati dell'intestazione dei PNG (N-02). */
  parametri?: readonly string[];
  /** Voci intermedie del percorso (dopo Home e Finanziario). */
  briciole?: Briciola[];
  /** Testo dell'h1 al posto di quello del catalogo (es. la descrizione dell'intervento). */
  titolo?: string;
  /** Prima parte del titolo del documento, al posto del titolo del catalogo. */
  titoloDocumento?: string;
  sottotitolo?: string;
  azioni?: ReactNode;
  children: (filtri: Filtri) => ReactNode;
}

/** Briciole e titolo dal catalogo dei report, con le sostituzioni della pagina. */
function Testata({
  percorso,
  briciole,
  titolo,
  titoloDocumento,
  sottotitolo,
  azioni,
  filtri,
  h1,
}: Omit<PropsPagina, 'children' | 'conBarraFiltri' | 'chipFissi' | 'parametri' | 'pill'> & { filtri: Filtri; h1: RefObject<HTMLHeadingElement | null> }) {
  const voce = voceDi(percorso);
  const catalogo = voce?.titolo ?? 'Finanziario';
  return (
    <>
      <Briciole voci={briciole ?? (percorso === PANORAMICA.percorso ? [] : [{ etichetta: catalogo }])} filtri={filtri} />
      <TestaPagina titolo={titolo ?? titoloH1(catalogo)} titoloDocumento={`${titoloDocumento ?? catalogo} - Finanziario`} sottotitolo={sottotitolo ?? voce?.sottotitolo} azioni={azioni} refTitolo={h1} />
    </>
  );
}

/**
 * La modalita' della barra si decide una volta: i chip fissi (dettaglio), oppure i filtri dell'indirizzo con il pannello.
 * Restituisce anche le righe della pagina per l'intestazione dei PNG: i filtri della barra e i parametri della pagina
 * (anno della riserva), come i filtri applicati dei file del backend (NFR-50, V-01, N-02).
 */
function useBarraFiltri(conBarraFiltri: boolean, chipFissi: ChipFiltro[] | undefined, parametri: readonly string[]) {
  const { filtri, inAttesa, chip, applica, togliTutti, conPannello } = useFiltriNellIndirizzo();
  const { h1, pannello: aperto, apri, chiudi, onApplica } = usePannelloConFocus(filtri, applica, ricercaDaFiltri);
  const pannelloAttivo = conBarraFiltri && conPannello && !chipFissi;
  const apriDallaBarra = pannelloAttivo ? () => apri('barra') : undefined;
  // "Modifica i filtri" dello stato vuoto (ContestoFiltri): il bottone sparisce coi criteri nuovi, il focus va sull'h1
  const apriDalVuoto = pannelloAttivo ? () => apri('vuoto') : undefined;
  const barra = chipFissi ? { chip: chipFissi } : { chip, onApri: apriDallaBarra, onTogliTutti: togliTutti };
  const righe = useRigheIntestazione([...(conBarraFiltri ? barra.chip : []).map((c) => `${c.etichetta}: ${c.valore}`), ...rigaSigc(conBarraFiltri && !chipFissi, filtri), ...parametri]);
  const pannello = pannelloAttivo ? { aperto: aperto !== null, chiudi, onApplica } : null;
  return { filtri, inAttesa: conBarraFiltri && inAttesa, barra, apriDalVuoto, righe, pannello, h1 };
}

/** Il filtro SIGC fra le righe dell'intestazione dei PNG, nei report che lo prendono. */
function rigaSigc(conSigc: boolean, filtri: Filtri): string[] {
  return conSigc ? righeSigc(filtri.sigc) : [];
}

export function PaginaFinanziario({ conBarraFiltri = true, chipFissi, parametri = [], pill, children, ...testata }: PropsPagina) {
  const { filtri, inAttesa, barra, apriDalVuoto, righe, pannello, h1 } = useBarraFiltri(conBarraFiltri, chipFissi, parametri);
  return (
    <ContestoFiltri.Provider value={apriDalVuoto ?? null}>
      {conBarraFiltri && <BarraFiltri {...barra} filtroSigc={!chipFissi} vuoto="Nessun filtro: tutti gli interventi del perimetro" destra={<PillDellaBarra pill={pill} />} />}
      <main className="ui-pagina" id="contenuto">
        <Testata {...testata} filtri={filtri} h1={h1} />
        <ContestoIntestazione.Provider value={righe}>
          {/* finche' non si sa se il filtro per azione si applica, i report non leggono (X-03) */}
          <AvvisoPagina>{inAttesa ? <Caricamento testo="Verifica dei filtri in corso…" /> : children(filtri)}</AvvisoPagina>
        </ContestoIntestazione.Provider>
      </main>
      {pannello && (
        <PannelloFiltri
          aperto={pannello.aperto}
          valori={filtri}
          onChiudi={pannello.chiudi}
          onApplica={pannello.onApplica}
        />
      )}
    </ContestoFiltri.Provider>
  );
}

function PillDellaBarra({ pill }: { pill?: ReactNode }) {
  return (
    <>
      {pill}
      <PerimetroPill />
      <UltimoAggiornamento />
    </>
  );
}
