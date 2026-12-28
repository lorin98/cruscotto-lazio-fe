import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';
import type { ComponentType } from 'react';
import { server } from '../../shared/api/mock/server';
import { formatEuro } from '../../shared/lib';
import { expectNoA11yViolations } from '../../shared/testing/axe';
import { renderConQuery } from '../../shared/testing/render';
import { renderPagina } from '../../shared/testing/render-pagina';
import { trovaCard } from '../../shared/testing/card-grafico';
import { ElencoDomande, ElencoPagamenti, SchedaDomanda } from '../../features/elenco-operativo';
import { DETTAGLIO, PAGINA_DOMANDE, PAGINA_PAGAMENTI, SINOTTICO, VALORI } from '../../features/elenco-operativo/testing/fixture';

// Revisioni della riunione del 18/12/2026 e del procedurale del 22/12/2026 sull'elenco operativo (wireframe approvati il
// 24/12): Presentate "Di cui" SIGC e NO SIGC (P9), domande per anno di raccolta e annualita' col filtro dal clic (F3),
// filtro "Numero di annualità", domanda rettificata e rettificata da (M2), pagato per tranche con le tre fisse a zero (M1).

const TUTTI = ['csr.tx-0056.read', 'csr.tx-0057.read', 'csr.tx-0058.read', 'csr.tx-0059.read', 'csr.tx-0060.read'];

/**
 * Il sinottico come lo calcola il server sull'insieme filtrato (review step9 J4): le voci per anno e annualita' seguono i filtri
 * anno, numeroAnnualita e annualita della richiesta, cosi' dopo "Filtra per" la card cambia davvero.
 */
function sinotticoFiltrato(url: URL) {
  const q = url.searchParams;
  const anni = q.getAll('anno');
  const numeri = q.getAll('numeroAnnualita');
  const annualita = q.getAll('annualita');
  const dellAnnualita = (a: string | undefined) =>
    (numeri.length === 0 && annualita.length === 0) ||
    numeri.includes(a ?? '') ||
    (annualita.includes('ALTRE') && a === 'ALTRE') ||
    (annualita.includes('NON_CLASSIFICATE') && a === 'SENZA');
  const voci = (SINOTTICO.perAnnoAnnualita ?? []).filter((v) => (anni.length === 0 || anni.includes(v.anno ?? '')) && dellAnnualita(v.annualita));
  return { ...SINOTTICO, perAnnoAnnualita: voci };
}

function servi(dettaglio: typeof DETTAGLIO = DETTAGLIO) {
  server.use(
    http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', profile: 'consultazione', roles: TUTTI } })),
    http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
    http.get('*/api/elenco-operativo/domande/sinottico', ({ request }) => HttpResponse.json(sinotticoFiltrato(new URL(request.url)))),
    http.get('*/api/elenco-operativo/domande', () => HttpResponse.json(PAGINA_DOMANDE)),
    http.get('*/api/elenco-operativo/pagamenti', () => HttpResponse.json(PAGINA_PAGAMENTI)),
    http.get('*/api/elenco-operativo/domande/:tipo/:codice', () => HttpResponse.json(dettaglio)),
  );
}

function PaginaScheda() {
  const { tipo, codiceABarre } = useParams();
  return <SchedaDomanda tipo={tipo} codiceABarre={codiceABarre} />;
}

const parametri = (search: string) => Object.fromEntries(new URLSearchParams(search));

describe('sinottico delle domande: Presentate per SIGC e NO SIGC, anno di raccolta e annualità', () => {
  it('Presentate "Di cui:" SIGC e NO SIGC, che sommano alle presentate (P9)', async () => {
    servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande');
    // le Presentate sono nelle viste procedurale e istituzionale
    await userEvent.click(await screen.findByRole('button', { name: 'Vista: procedurale' }));
    const kpi = await screen.findByRole('region', { name: 'Presentate' });
    expect(kpi.textContent).toContain('1.010');
    expect(within(kpi).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['SIGC: 645', 'NO SIGC: 365']);
  });

  it('la card per anno e annualità parte dalla tabella; "Filtra" aggiunge anno e numero di annualità (F3)', async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    const card = await trovaCard('Domande per anno di raccolta e annualità');
    const tabella = within(card).getByRole('table', { name: /^Domande per anno di raccolta e annualità/ });
    expect(within(tabella).getAllByRole('columnheader').map((c) => c.textContent)).toEqual([
      'Anno di raccolta',
      'Annualità',
      'Domande',
      'Presentate',
      'Pagate',
      'Richiesto',
      'Ammesso',
      'Pagato',
      'Filtro',
    ]);
    // una riga per voce, nell'ordine del server; le NO SIGC dicono "senza annualità" e perche'
    expect(within(tabella).getAllByRole('row')).toHaveLength(6);
    expect(tabella.textContent).toContain("senza annualità (NO SIGC: solo l'anno)");
    // review step11 J24 del backend: le pagate della voce con la regola del sinottico
    expect(card.textContent).toContain('Pagate: domande pagate per intero o in parte, come nel sinottico (le domande senza importi non contano).');
    const bottone = within(card).getByRole('button', { name: 'Filtra per 2025, 2a annualità' });
    await userEvent.click(bottone);
    await waitFor(() => expect(parametri(router.state.location.search)).toEqual({ anno: '2025', numeroAnnualita: '2' }));
    // review step9 J4: la card si ricalcola sull'insieme filtrato (resta la sola voce 2025, 2a annualità, che era la seconda riga);
    // la riga ha la chiave della voce, quindi il comando resta montato e il focus resta su di lui, mai sul body
    await waitFor(() => expect(within(card).getAllByRole('row')).toHaveLength(2));
    expect(bottone.isConnected).toBe(true);
    expect(document.activeElement).toBe(bottone);
    await expectNoA11yViolations(card);
  });

  it('le voci senza numero filtrano per annualità: altre annualità', async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    const card = await trovaCard('Domande per anno di raccolta e annualità');
    await userEvent.click(within(card).getByRole('button', { name: 'Filtra per 2025, altre annualità' }));
    await waitFor(() => expect(parametri(router.state.location.search)).toEqual({ anno: '2025', annualita: 'ALTRE' }));
  });

  it('le voci senza numero filtrano per annualità: senza anno e senza annualità (NON_CLASSIFICATE)', async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    const card = await trovaCard('Domande per anno di raccolta e annualità');
    await userEvent.click(within(card).getByRole('button', { name: 'Filtra per senza anno, senza annualità' }));
    await waitFor(() => expect(parametri(router.state.location.search)).toEqual({ anno: 'SENZA', annualita: 'NON_CLASSIFICATE' }));
  });

  it('il filtro "Numero di annualità" offre i numeri del perimetro e dice cosa sono le domande senza annualità', async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    await screen.findByRole('table', { name: /Elenco operativo delle domande/ });
    await userEvent.click(screen.getByRole('button', { name: /Filtri/ }));
    const dialogo = await screen.findByRole('dialog');
    const gruppo = within(dialogo).getByRole('group', { name: 'Numero di annualità' });
    expect(within(gruppo).getAllByRole('button').map((b) => b.textContent)).toEqual(['1a annualità', '2a annualità']);
    expect(dialogo.textContent).toContain('Senza annualità: le domande NO SIGC');
    await userEvent.click(within(gruppo).getByRole('button', { name: '2a annualità' }));
    await waitFor(() => expect(router.state.location.search).toBe('?numeroAnnualita=2'));
  });
});

describe('scheda della domanda: rettifiche e pagato per tranche (M1, M2)', () => {
  it('domanda rettificata non consultabile senza link, rettificata da con link alla scheda', async () => {
    servi();
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    const termine = await screen.findByText('Domanda rettificata');
    expect(termine.nextElementSibling?.textContent).toBe('rettifica la domanda 54230000000 (non consultabile)');
    expect(screen.queryByRole('link', { name: '54230000000' })).toBeNull();
    expect(screen.getByRole('link', { name: '54230000002' }).getAttribute('href')).toBe('/elenco-operativo/domande/PAGAMENTO/54230000002');
  });

  it('senza rettifiche: "nessuna" e "nessuna domanda"', async () => {
    servi({ ...DETTAGLIO, domandaRettificata: null, rettificataDa: [] });
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    expect((await screen.findByText('Domanda rettificata')).nextElementSibling?.textContent).toBe('nessuna');
    expect(screen.getByText('Rettificata da').nextElementSibling?.textContent).toBe('nessuna domanda');
  });

  it('pagato per tranche: Anticipo, Acconti (SAL) e Saldo sempre, poi la tipologia non indicata e il totale', async () => {
    servi();
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    const tabella = await screen.findByRole('table', { name: /^Pagato per tranche/ });
    const righe = within(tabella)
      .getAllByRole('row')
      .slice(1)
      .map((r) => [...r.children].map((c) => c.textContent));
    expect(righe).toEqual([
      ['Anticipo', '0', formatEuro(0)],
      ['Acconti (SAL)', '0', formatEuro(0)],
      ['Saldo', '1', formatEuro(2500)],
      ['tipologia non indicata', '1', formatEuro(300)],
      ['Totale', '2', formatEuro(2800)],
    ]);
  });

  it('un pagato del backend senza valore resta "non valorizzato", mai 0 (review step9 J25)', async () => {
    const assente = { valore: null, motivo: 'NON_VALORIZZATO' };
    servi({ ...DETTAGLIO, pagatoPerTranche: { voci: [{ tipologiaPagamento: 'Saldo', pagamenti: 1, pagato: assente }], pagamenti: 1, totale: assente } });
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    const tabella = await screen.findByRole('table', { name: /^Pagato per tranche/ });
    const righe = within(tabella)
      .getAllByRole('row')
      .slice(1)
      .map((r) => [...r.children].map((c) => c.textContent));
    expect(righe).toEqual([
      ['Anticipo', '0', formatEuro(0)],
      ['Acconti (SAL)', '0', formatEuro(0)],
      ['Saldo', '1', 'non valorizzato'],
      ['Totale', '1', 'non valorizzato'],
    ]);
  });

  it('senza pagamenti la card lo dice', async () => {
    servi({ ...DETTAGLIO, pagatoPerTranche: { voci: [], pagamenti: 0, totale: { valore: 0, motivo: null } } });
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    expect(await screen.findByText('Nessun pagamento per questa domanda.')).toBeTruthy();
    expect(screen.queryByRole('table', { name: /^Pagato per tranche/ })).toBeNull();
  });
});

/** La pagina aperta da una voce di history con le scelte dell'elenco salvate (vista e colonne), come tornando indietro. */
function apriConScelte(Pagina: ComponentType, percorso: string, valore: Record<string, unknown>) {
  const router = createMemoryRouter([{ path: percorso, Component: Pagina }], {
    initialEntries: [{ pathname: percorso, state: { elenco: { firma: 'elenco-operativo', valore } } }],
  });
  return renderConQuery(<RouterProvider router={router} />);
}

const intestazione = (tabella: HTMLElement, nome: string) => within(tabella).queryByRole('columnheader', { name: new RegExp(`^${nome}`) });

describe('colonne salvate prima del rilascio: le colonne nuove nate nascoste restano nascoste (review step9 J7)', () => {
  it('domande: uno stato vecchio (senza firma) che mostrava tutto non fa comparire tipologia e punteggi', async () => {
    servi();
    apriConScelte(ElencoDomande, '/elenco-operativo/domande', { vista: 'generale', nascoste: [] });
    const tabella = await screen.findByRole('table', { name: /Elenco operativo delle domande, vista generale/ });
    expect(intestazione(tabella, 'Tipologia di finanziamento')).toBeNull();
    expect(intestazione(tabella, 'Punteggio dichiarato in autovalutazione')).toBeNull();
    expect(intestazione(tabella, 'Punteggio istruttoria di ammissibilità')).toBeNull();
    // le colonne di partenza della vista restano visibili
    expect(intestazione(tabella, 'Codice a barre')).not.toBeNull();
  });

  it("domande: uno stato con la firma che conosce le colonne nuove rispetta la scelta dell'utente di mostrarle", async () => {
    servi();
    apriConScelte(ElencoDomande, '/elenco-operativo/domande', {
      vista: 'generale',
      nascoste: [],
      colonne: ['tipologiaFinanziamento', 'punteggioAutovalutazione', 'punteggioIstruttoria'],
    });
    const tabella = await screen.findByRole('table', { name: /Elenco operativo delle domande, vista generale/ });
    expect(intestazione(tabella, 'Tipologia di finanziamento')).not.toBeNull();
    expect(intestazione(tabella, 'Punteggio dichiarato in autovalutazione')).not.toBeNull();
  });

  it('pagamenti: da uno stato vecchio la programmazione resta nascosta, la tipologia di finanziamento (visibile di partenza) si vede', async () => {
    servi();
    apriConScelte(ElencoPagamenti, '/elenco-operativo/pagamenti', { nascoste: [] });
    const tabella = await screen.findByRole('table', { name: /^Elenco operativo dei pagamenti/ });
    expect(intestazione(tabella, 'Programmazione')).toBeNull();
    expect(intestazione(tabella, 'Tipologia di finanziamento')).not.toBeNull();
  });
});
