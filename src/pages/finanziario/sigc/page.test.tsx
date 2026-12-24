import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { FILTRI, SIGC_DOMANDE, SIGC_IMPORTI } from '../../../features/finanziario/testing/fixture';
import { renderPagina } from '../../../shared/testing/render-pagina';
import { graficoDi, trovaCard } from '../../../shared/testing/card-grafico';
import { clicSu, clicSulDato } from '../../../shared/testing/grafico-finto';
import Pagina from './page';

const servi = () =>
  server.use(
    http.get('*/api/finanziario/sigc/domande', () => HttpResponse.json(SIGC_DOMANDE)),
    http.get('*/api/finanziario/sigc/importi', () => HttpResponse.json(SIGC_IMPORTI)),
  );

describe('RF012: domande SIGC presentate e stato di pagamento (D-09 Rev. 4)', () => {
  it('presentate e le cinque voci esclusive con la loro definizione; nessuna spiegazione sotto la tabella', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/sigc');
    const t = (await screen.findByRole('table', { name: 'Domande SIGC' })).textContent ?? '';
    expect(t).toContain('Presentate800');
    expect(t).toContain("Pagate (pagato maggiore di zero e almeno pari all'ammesso)380");
    expect(t).toContain("Pagate parzialmente (pagato maggiore di zero e minore dell'ammesso)120");
    expect(t).toContain('Da pagare (ammesse e non pagate)200');
    expect(t).toContain('Senza importi (non classificabili)60');
    expect(t).toContain('Ammesso e pagato a zero (non ammesse e non pagate)40');
    expect(t).not.toMatch(/elenchi? di liquidazione|presentate meno pagate/);
    expect(screen.queryByText(/^Pagate e da pagare vengono dagli importi della domanda/)).toBeNull();
    // il sottotitolo del grafico non spiega piu' la sovrapposizione (note di revisione del 17/11/2026, punto 9)
    expect(screen.queryByText(/si sovrappongono/)).toBeNull();
  });
});

describe('RF013: importi SIGC richiesto, ammesso, pagato, pagato oltre l ammesso e ancora da pagare', () => {
  it('importi e domande senza importo, nessuna nota di fonti diverse', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/sigc');
    const t = ((await screen.findByRole('table', { name: 'Importi SIGC' })).textContent ?? '').replace(/\s/g, ' ');
    expect(t).toContain('5.000.000,00 €');
    expect(t).toContain('Importo pagato3.000.000,00 €');
    expect(t).toContain("Pagato oltre l'ammesso100.000,00 €");
    expect(t).toContain('Ancora da pagare1.600.000,00 €');
    expect(t).toContain('Domande senza importo richiesto60');
    expect(screen.queryByText(/Fonti diverse/)).toBeNull();
  });
  it('nessuna violazione axe', async () => {
    servi();
    const { container } = renderPagina(Pagina, '/finanziario/sigc');
    await screen.findByRole('table', { name: 'Importi SIGC' });
    await expectNoA11yViolations(container);
  });
});

describe("RA003: drill-down dalla pagina SIGC all'elenco operativo", () => {
  it('voci della tabella delle domande SIGC con i filtri correnti', async () => {
    servi();
    // TX-0001 dichiarato col legame interventi - azioni: prima veniva dal mock generato (faker con seme fisso), e con un
    // campo nuovo nel contratto (anniRaccolta, D-15) la sequenza casuale dava legameAzioniDisponibile falso, che toglie
    // l'azione dai filtri applicati (SC-FI_FILTRO_AZIONI_SENZA_LEGAME)
    server.use(http.get('*/api/finanziario/filtri', () => HttpResponse.json({ ...FILTRI, legameAzioniDisponibile: true })));
    renderPagina(Pagina, '/finanziario/sigc', '/finanziario/sigc?azione=1');
    const t = await screen.findByRole('table', { name: 'Domande SIGC' });
    expect(within(t).getByRole('link', { name: "Apri nell'elenco operativo le domande SIGC da pagare" }).getAttribute('href')).toBe(
      '/elenco-operativo/domande?sigc=true&pagamento=DA_PAGARE&azione=1',
    );
    expect(within(t).getByRole('link', { name: "Apri nell'elenco operativo le domande SIGC presentate" }).getAttribute('href')).toBe('/elenco-operativo/domande?sigc=true&azione=1');
    expect(
      screen.getByRole('link', { name: "Le domande SIGC nell'elenco operativo: apri nell'elenco operativo (sinottico con richiesto, ammesso, pagato e ancora da pagare)" }).getAttribute('href'),
    ).toBe('/elenco-operativo/domande?sigc=true&azione=1');
  });
  it('clic su una barra delle domande SIGC: le domande di quella voce', async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario/sigc');
    const grafico = graficoDi(await trovaCard('Domande SIGC (RF012)'));
    expect(grafico).toBeTruthy();
    // D-09 Rev. 4: presentate, pagate, pagate parzialmente, da pagare, senza importi, ammesso e pagato a zero
    clicSulDato(grafico!, 0, 2);
    await waitFor(() => expect(`${router.state.location.pathname}${router.state.location.search}`).toBe('/elenco-operativo/domande?sigc=true&pagamento=PAGATA_IN_PARTE'));
    await act(async () => router.navigate('/finanziario/sigc'));
    clicSulDato(graficoDi(await trovaCard('Domande SIGC (RF012)'))!, 0, 4);
    await waitFor(() => expect(`${router.state.location.pathname}${router.state.location.search}`).toBe('/elenco-operativo/domande?sigc=true&pagamento=SENZA_IMPORTI'));
  });
  it("senza il grant dell'elenco (TX-0056): nessun link nelle voci, i clic su barre e cascata non portano altrove, i sottotitoli non promettono il clic", async () => {
    servi();
    server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', roles: ['csr.tx-0001.read', 'csr.tx-0012.read', 'csr.tx-0013.read'] } })));
    const { router } = renderPagina(Pagina, '/finanziario/sigc');
    const t = await screen.findByRole('table', { name: 'Domande SIGC' });
    expect(within(t).queryAllByRole('link')).toHaveLength(0);
    const barre = graficoDi(await trovaCard('Domande SIGC (RF012)'));
    const cascata = graficoDi(await trovaCard('Importi SIGC (RF013)'));
    expect(barre).toBeTruthy();
    expect(cascata).toBeTruthy();
    clicSulDato(barre!, 0, 1);
    clicSu(cascata!, { name: 'Ammesso', dataIndex: 0 });
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(router.state.location.pathname).toBe('/finanziario/sigc');
    expect(screen.queryByRole('link', { name: /apri nell.elenco operativo/i })).toBeNull();
    expect(document.body.textContent).not.toContain('Clic su una barra');
    expect(document.body.textContent).not.toContain('Clic sulla cascata');
  });
  it('nessuna violazione axe con i link', async () => {
    servi();
    const { container } = renderPagina(Pagina, '/finanziario/sigc');
    await screen.findByRole('link', { name: "Apri nell'elenco operativo le domande SIGC pagate" });
    await screen.findByRole('table', { name: 'Importi SIGC' });
    await expectNoA11yViolations(container);
  });
});

// riallineamento degli ambiti (verbale del 29/10/2026, OP-FE-10; scelta S-1 a dell'utente del 30/10/2026): la verifica
// SMP SIGC (TX-0015) e' dell'istituzionale e la pagina SIGC non ha collegamenti verso altri ambiti, anche per chi ha
// csr.tx-0015.read (alla verifica si arriva dal menu Istituzionale)
describe('RF012: pagina SIGC senza collegamenti verso altri ambiti (scelta S-1 a, OP-FE-10)', () => {
  it('con csr.tx-0015.read i link fuori dal finanziario portano solo all elenco operativo; la verifica SMP non e citata', async () => {
    servi();
    server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', roles: ['csr.tx-0012.read', 'csr.tx-0013.read', 'csr.tx-0015.read', 'csr.tx-0056.read'] } })));
    renderPagina(Pagina, '/finanziario/sigc');
    await screen.findByRole('link', { name: "Apri nell'elenco operativo le domande SIGC pagate" });
    await screen.findByRole('table', { name: 'Importi SIGC' });
    const indirizzi = screen.getAllByRole('link').map((l) => l.getAttribute('href') ?? '');
    expect(indirizzi.some((h) => h.startsWith('/elenco-operativo/domande'))).toBe(true);
    const fuori = indirizzi.filter((h) => h !== '/' && !h.startsWith('/finanziario') && !h.startsWith('/elenco-operativo/'));
    expect(fuori).toEqual([]);
    expect(indirizzi.filter((h) => h.includes('verifica-smp'))).toEqual([]);
    expect(document.body.textContent).not.toMatch(/verifica SMP/i);
  });
});

describe('Revisioni del 31/10/2026: pagina di soli interventi SIGC (F3)', () => {
  it('col filtro NO SIGC le due card sono non pertinenti, lette senza filtro; il controllo dice NO SIGC', async () => {
    const lette: string[] = [];
    server.use(
      http.get('*/api/finanziario/sigc/domande', ({ request }) => {
        lette.push(new URL(request.url).search);
        return HttpResponse.json(SIGC_DOMANDE);
      }),
      http.get('*/api/finanziario/sigc/importi', ({ request }) => {
        lette.push(new URL(request.url).search);
        return HttpResponse.json(SIGC_IMPORTI);
      }),
    );
    renderPagina(Pagina, '/finanziario/sigc', '/finanziario/sigc?sigc=false');
    expect((await screen.findAllByText('Non pertinente al filtro NO SIGC')).length).toBeGreaterThanOrEqual(2);
    await waitFor(() => expect(lette.length).toBeGreaterThanOrEqual(2));
    expect(lette.every((q) => !q.includes('sigc'))).toBe(true);
    expect(within(screen.getByRole('group', { name: 'Interventi SIGC o NO SIGC' })).getByRole('button', { name: 'NO SIGC' }).getAttribute('aria-pressed')).toBe('true');
    // i link verso l'elenco sono nel corpo non attivabile: ci sono (review H-13), disattivati e fuori dalla tabulazione
    const links = screen.getAllByRole('link', { name: /elenco operativo/ });
    expect(links.length).toBeGreaterThan(0);
    await waitFor(() => expect(links.every((l) => l.getAttribute('aria-disabled') === 'true' && l.getAttribute('tabindex') === '-1')).toBe(true));
    expect(document.querySelector('[inert]')).toBeNull();
  });
});

describe('Revisioni del 31/10/2026: il vuoto delle card non pertinenti (review V1-05, X-10)', () => {
  it('col filtro NO SIGC e nessuna domanda SIGC: il vuoto dice il motivo una volta e non ha controlli attivi', async () => {
    server.use(
      http.get('*/api/finanziario/sigc/domande', () => HttpResponse.json({ ...SIGC_DOMANDE, presentate: 0, pagate: 0, daPagare: 0, senzaImporti: 0 })),
      http.get('*/api/finanziario/sigc/importi', () => HttpResponse.json(SIGC_IMPORTI)),
    );
    renderPagina(Pagina, '/finanziario/sigc', '/finanziario/sigc?intervento=SRD01&sigc=false');
    expect((await screen.findAllByText('Non pertinente al filtro NO SIGC')).length).toBeGreaterThan(0);
    const corpi = Array.from(document.querySelectorAll('.ui-non-pertinente__corpo'));
    expect(corpi.length).toBeGreaterThan(0);
    await waitFor(() => expect(corpi.flatMap((c) => Array.from(c.querySelectorAll('button'))).every((b) => (b as HTMLButtonElement).disabled)).toBe(true));
  });
});

// revisioni del 24/12/2026 (R5, D-15 del backend; wireframe sigc): il filtro per anno di raccolta va a TX-0012 e TX-0013 e
// il suo chip sta nella barra dei filtri
describe('Revisioni del 24/12/2026: filtro per anno di raccolta sulla pagina SIGC', () => {
  it("il chip dell'anno nella barra; le due letture e i link verso l'elenco portano l'anno", async () => {
    const letture: string[] = [];
    server.use(
      http.get('*/api/finanziario/filtri', () => HttpResponse.json({ ...FILTRI, anniRaccolta: [2023, 2024] })),
      http.get('*/api/finanziario/sigc/domande', ({ request }) => {
        letture.push(new URL(request.url).search);
        return HttpResponse.json(SIGC_DOMANDE);
      }),
      http.get('*/api/finanziario/sigc/importi', ({ request }) => {
        letture.push(new URL(request.url).search);
        return HttpResponse.json(SIGC_IMPORTI);
      }),
    );
    renderPagina(Pagina, '/finanziario/sigc', '/finanziario/sigc?anno=2024');
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    expect(await within(barra).findByRole('button', { name: 'Togli il filtro Anno di raccolta 2024' })).toBeTruthy();
    const t = await screen.findByRole('table', { name: 'Domande SIGC' });
    expect(letture.length).toBeGreaterThanOrEqual(2);
    expect(letture.every((q) => new URLSearchParams(q).getAll('anno').join() === '2024')).toBe(true);
    expect(within(t).getByRole('link', { name: "Apri nell'elenco operativo le domande SIGC da pagare" }).getAttribute('href')).toBe('/elenco-operativo/domande?sigc=true&pagamento=DA_PAGARE&anno=2024');
  });
});
