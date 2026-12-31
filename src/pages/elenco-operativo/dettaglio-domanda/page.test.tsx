// Pagina /elenco-operativo/domande/:tipo/:codiceABarre (green-fe step7): describe taggati col REQ della route (RA004).
// Dal riallineamento degli ambiti (flusso dettaglio-domanda approvato il 30/10/2026, scelta S-3 b, OP-EO-07): sotto la
// tabella della scheda Determine il link "Apri le determine della domanda nell'area Procedurale" verso
// /procedurale/determine/<codice a barre della scheda>, solo con csr.tx-0020.read; anche con la scheda vuota; il tipo della
// scheda nello state della navigazione (decisione D1 del 30/10/2026). Le altre route finiscono sul segnaposto di
// renderPagina: l'arrivo si guarda nel router.
import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { SCHEDE_DELLA_DOMANDA } from '../../../entities/domanda';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { clientDiTest, renderConQuery } from '../../../shared/testing/render';
import { renderPagina } from '../../../shared/testing/render-pagina';
import { DETTAGLIO, VALORI } from '../../../features/elenco-operativo/testing/fixture';
import Pagina from './page';

const ROUTE = '/elenco-operativo/domande/:tipo/:codiceABarre';
const SCHEDA = '/elenco-operativo/domande/PAGAMENTO/54230000001';
const LINK = "Apri le determine della domanda nell'area Procedurale";
const ELENCO = ['csr.tx-0056.read', 'csr.tx-0057.read', 'csr.tx-0058.read', 'csr.tx-0059.read', 'csr.tx-0060.read'];
/** I profili del catalogo rev. 5 hanno anche le determine (TX-0020); la pagina regge anche senza. */
const CON_DETERMINE = [...ELENCO, 'csr.tx-0020.read'];

function servi(roles: string[], dettaglio: typeof DETTAGLIO = DETTAGLIO) {
  server.use(
    http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', profile: 'consultazione', roles } })),
    // la pagina legge anche attoConcessioneDisponibile dai valori dei filtri (TX-0060, review delta 21/10 X2 e passata 2 V1)
    http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
    http.get('*/api/elenco-operativo/domande/:tipo/:codice', () => HttpResponse.json(dettaglio)),
  );
}

async function apriDetermine(etichetta = 'Determine (1)') {
  await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
  await userEvent.click(screen.getByRole('tab', { name: etichetta }));
  return screen.getByRole('tabpanel');
}

describe('RA004: pagina /elenco-operativo/domande/:tipo/:codiceABarre (TX-0058)', () => {
  it('legge la domanda dei parametri del percorso', async () => {
    let letto = '';
    server.use(
      // la pagina legge anche attoConcessioneDisponibile dai valori dei filtri (TX-0060, review delta 21/10 X2 e passata 2 V1)
      http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
      http.get('*/api/elenco-operativo/domande/:tipo/:codice', ({ params }) => {
        letto = `${String(params.tipo)}/${String(params.codice)}`;
        return HttpResponse.json(DETTAGLIO);
      }),
    );
    renderPagina(Pagina, ROUTE, '/elenco-operativo/domande/PAGAMENTO/54230000001');
    expect(await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' })).toBeTruthy();
    expect(letto).toBe('PAGAMENTO/54230000001');
  });
});

describe("RA004: link alle determine della domanda nell'area Procedurale (OP-EO-07, scelta S-3 b del 30/10/2026)", () => {
  it('con csr.tx-0020.read il link sta sotto la tabella Determine e porta alle determine della domanda della scheda', async () => {
    servi(CON_DETERMINE);
    const { router } = renderPagina(Pagina, ROUTE, SCHEDA);
    const pannello = await apriDetermine();
    const tabella = within(pannello).getByRole('table', { name: /^Determine valide della domanda/ });
    const link = within(pannello).getByRole('link', { name: LINK });
    expect(link.getAttribute('href')).toBe('/procedurale/determine/54230000001');
    expect(tabella.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(link.parentElement?.textContent).toBe(`${LINK}: la determina attuale e quella da cui la domanda prende lo stato area programmazione e il comparto.`);
    await userEvent.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe('/procedurale/determine/54230000001'));
    expect(screen.getByText('altra pagina')).toBeTruthy();
    expect(router.state.location.state).toEqual({ tipoDellaScheda: 'PAGAMENTO' });
  });

  // decisione D1 dell'utente del 30/10/2026 (review step9 EO-01): TX-0020 ha solo il codice a barre e, per un codice di due
  // domande, sceglie con la regola dell'aggancio (SC-PC_DETERMINA_TIPO: 34810022870 e' SOSTEGNO e PAGAMENTO, risponde la
  // PAGAMENTO); il link porta il tipo della scheda nello state, e la pagina delle determine avvisa se mostra l'altra
  it('scheda SOSTEGNO 34810022870 (SC-PC_DETERMINA_TIPO): il link porta il tipo della scheda nello state, mai nell indirizzo', async () => {
    const sostegno = { ...DETTAGLIO, domanda: { ...DETTAGLIO.domanda, tipo: 'SOSTEGNO' as const, codiceABarre: '34810022870' } };
    servi(CON_DETERMINE, sostegno);
    const { router } = renderPagina(Pagina, ROUTE, '/elenco-operativo/domande/SOSTEGNO/34810022870');
    const link = within(await apriDetermine()).getByRole('link', { name: LINK });
    expect(link.getAttribute('href')).toBe('/procedurale/determine/34810022870');
    await userEvent.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe('/procedurale/determine/34810022870'));
    expect(router.state.location.search).toBe('');
    expect(router.state.location.state).toEqual({ tipoDellaScheda: 'SOSTEGNO' });
  });

  it('senza csr.tx-0020.read la scheda Determine resta com era: nessun link verso il procedurale', async () => {
    servi(ELENCO);
    renderPagina(Pagina, ROUTE, SCHEDA);
    const pannello = await apriDetermine();
    expect(within(pannello).getByRole('table', { name: /^Determine valide della domanda/ })).toBeTruthy();
    expect(within(pannello).queryByRole('link', { name: LINK })).toBeNull();
    expect(screen.queryByText(/area Procedurale/)).toBeNull();
  });

  it('con la scheda Determine vuota il link resta sotto lo stato vuoto (la pagina del procedurale dice il motivo)', async () => {
    servi(CON_DETERMINE, { ...DETTAGLIO, determine: [] });
    renderPagina(Pagina, ROUTE, SCHEDA);
    const pannello = await apriDetermine('Determine (0)');
    expect(within(pannello).getByRole('status').textContent).toBe('Nessuna determina per questa domanda.');
    expect(within(pannello).queryByRole('table')).toBeNull();
    expect(within(pannello).getByRole('link', { name: LINK }).getAttribute('href')).toBe('/procedurale/determine/54230000001');
  });

  it('da tastiera: frecce fino alla scheda Determine, Tab fino al link, Invio apre le determine', async () => {
    servi(CON_DETERMINE);
    const { router } = renderPagina(Pagina, ROUTE, SCHEDA);
    await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
    screen.getByRole('tab', { name: 'Sintesi' }).focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    const scheda = screen.getByRole('tab', { name: 'Determine (1)' });
    expect(document.activeElement).toBe(scheda);
    expect(scheda.getAttribute('aria-selected')).toBe('true');
    const link = within(screen.getByRole('tabpanel')).getByRole('link', { name: LINK });
    // prima del link il bottone Colonne della tabella: jsdom lascia nel giro del Tab anche le caselle del suo details
    // chiuso (il browser no), quindi qui si conta largo
    for (let i = 0; i < 20 && document.activeElement !== link; i += 1) await userEvent.tab();
    expect(document.activeElement).toBe(link);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/procedurale/determine/54230000001'));
  });

  it('nessuna violazione axe con il link nella scheda Determine', async () => {
    servi(CON_DETERMINE);
    const { container } = renderPagina(Pagina, ROUTE, SCHEDA);
    const pannello = await apriDetermine();
    expect(within(pannello).getByRole('link', { name: LINK })).toBeTruthy();
    await expectNoA11yViolations(container);
  });
});

// decisione D1 dell'utente del 30/10/2026 (review step9 EO-01): il link scheda-di-partenza delle determine del procedurale
// promette "scheda Determine" e porta { schedaIniziale: 'determine' } nello state della navigazione, mai nell'indirizzo
describe('RA004: scheda iniziale dallo state della navigazione (link scheda-di-partenza delle determine, decisione D1)', () => {
  /** La scheda nel router dei test, arrivando con lo state dato (e il QueryClient, se il test lo semina). */
  function apriConState(state: unknown, client = clientDiTest()) {
    const router = createMemoryRouter(
      [
        { path: ROUTE, Component: Pagina },
        { path: '*', element: <p>altra pagina</p> },
      ],
      { initialEntries: [{ pathname: SCHEDA, state }] },
    );
    return { ...renderConQuery(<RouterProvider router={router} />, client), router };
  }
  const selezionate = () => screen.getAllByRole('tab').filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.textContent);

  it('con schedaIniziale determine la scheda si apre su Determine, senza nulla nell indirizzo; il focus va sul titolo come in ogni arrivo; nessuna violazione axe', async () => {
    servi(CON_DETERMINE);
    const { container, router } = apriConState({ schedaIniziale: 'determine' });
    const h1 = await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
    expect(selezionate()).toEqual(['Determine (1)']);
    const pannello = screen.getByRole('tabpanel', { name: 'Determine (1)' });
    expect(within(pannello).getByRole('table', { name: /^Determine valide della domanda/ })).toBeTruthy();
    expect(router.state.location.pathname + router.state.location.search).toBe(SCHEDA);
    expect(document.activeElement).toBe(h1);
    await expectNoA11yViolations(container);
    // da tastiera, dal titolo: Tab entra nelle schede sulla scheda Determine (react-aria seleziona col focus, quindi un
    // focus portato a mano proverebbe poco, review step9 EO2-06), e le frecce ripartono da li'
    for (let i = 0; i < 20 && document.activeElement?.getAttribute('role') !== 'tab'; i += 1) await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('Determine (1)');
    expect(selezionate()).toEqual(['Determine (1)']);
    await userEvent.keyboard('{ArrowRight}');
    expect(selezionate()).toEqual(['Pagamenti (1)']);
  });

  // review step9 EO2-04: la route riusa il componente fra le voci, e con la risposta in cache le schede non passano dal
  // caricamento; la scheda iniziale vale comunque per ogni voce della cronologia
  it('a ogni voce la sua scheda iniziale, anche con la risposta in cache: la collegata si apre sulla Sintesi, Indietro riapre Determine', async () => {
    servi(CON_DETERMINE);
    const COLLEGATA = '/elenco-operativo/domande/SOSTEGNO/04230000001';
    const collegata = { ...DETTAGLIO, domanda: { ...DETTAGLIO.domanda, tipo: 'SOSTEGNO' as const, codiceABarre: '04230000001', denominazione: 'AZIENDA AGRICOLA ROSSI' } };
    server.use(http.get('*/api/elenco-operativo/domande/SOSTEGNO/04230000001', () => HttpResponse.json(collegata)));
    const client = clientDiTest();
    // la collegata gia' in cache (la chiave di TX-0058 del generato): la pagina non passa dal caricamento
    client.setQueryData([`/api/elenco-operativo/domande/SOSTEGNO/04230000001`], collegata);
    const { router } = apriConState({ schedaIniziale: 'determine' }, client);
    await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
    expect(selezionate()).toEqual(['Determine (1)']);
    await userEvent.click(screen.getByRole('tab', { name: 'Domande collegate (1)' }));
    await userEvent.click(within(screen.getByRole('tabpanel')).getByRole('link', { name: '04230000001' }));
    // la collegata e' subito coi dati (nessuno scheletro) e si apre sulla Sintesi: il suo link non porta una scheda
    expect(router.state.location.pathname).toBe(COLLEGATA);
    expect(screen.getByRole('heading', { level: 1, name: 'AZIENDA AGRICOLA ROSSI' })).toBeTruthy();
    expect(selezionate()).toEqual(['Sintesi']);
    await userEvent.click(screen.getByRole('tab', { name: 'Pagamenti (1)' }));
    // Indietro: la voce d'arrivo, gia' in cache, con lo state che apre Determine
    await act(async () => router.navigate(-1));
    expect(router.state.location.pathname).toBe(SCHEDA);
    expect(screen.getByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' })).toBeTruthy();
    expect(selezionate()).toEqual(['Determine (1)']);
  });

  it('ogni scheda dell elenco chiuso si apre dallo state (gli identificativi sono quelli dei Tab)', async () => {
    servi(CON_DETERMINE);
    const etichette = ['Sintesi', 'Domande collegate (1)', 'Determine (1)', 'Pagamenti (1)', 'Recuperi (1)', 'Anomalie (0)'];
    for (const [i, scheda] of SCHEDE_DELLA_DOMANDA.entries()) {
      const pagina = apriConState({ schedaIniziale: scheda });
      await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
      expect(selezionate(), scheda).toEqual([etichette[i]]);
      pagina.unmount();
    }
  });

  it('state non valido, o l arrivo di sempre (dall elenco, senza state): la Sintesi, come prima', async () => {
    servi(CON_DETERMINE);
    const stati = [{ schedaIniziale: 'Determine' }, { schedaIniziale: 'altro' }, { schedaIniziale: ['determine'] }, { scheda: 'determine' }, 'determine', null, { ricerca: '/elenco-operativo/domande?testo=VERDI' }];
    for (const state of stati) {
      const pagina = apriConState(state);
      await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
      expect(selezionate(), JSON.stringify(state)).toEqual(['Sintesi']);
      pagina.unmount();
    }
    renderPagina(Pagina, ROUTE, SCHEDA);
    await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
    expect(selezionate()).toEqual(['Sintesi']);
  });
});
