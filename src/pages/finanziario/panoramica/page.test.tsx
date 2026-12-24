import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { graficoDi, trovaCard } from '../../../shared/testing/card-grafico';
import { FILTRI, SIGC_DOMANDE, SIGC_IMPORTI, SPESA, TOTALE_DOMANDE } from '../../../features/finanziario/testing/fixture';
import { clicSu } from '../../../shared/testing/grafico-finto';
import { renderPagina } from '../../../shared/testing/render-pagina';
import Pagina from './page';

const servi = () =>
  server.use(
    http.get('*/api/finanziario/filtri', () => HttpResponse.json(FILTRI)),
    http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json(SPESA)),
    http.get('*/api/finanziario/totale-domande', () => HttpResponse.json(TOTALE_DOMANDE)),
    http.get('*/api/finanziario/sigc/domande', () => HttpResponse.json(SIGC_DOMANDE)),
    http.get('*/api/finanziario/sigc/importi', () => HttpResponse.json(SIGC_IMPORTI)),
  );
const conRuoli = (roles: string[]) => server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', roles } })));

async function apriPannello() {
  await userEvent.click(await screen.findByRole('button', { name: /^Filtri/ }));
  return screen.findByRole('dialog', { name: 'Filtri' });
}

describe('RF001: filtri per intervento, obiettivi e azione portante, validi per tutti i report', () => {
  it('il pannello propone i valori del backend; Applica li porta nell indirizzo e nei chip', async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario');
    const pannello = await apriPannello();
    await userEvent.click(await within(pannello).findByRole('checkbox', { name: 'SRA03 Intervento di prova B' }));
    const og = within(pannello).getByRole('button', { name: 'OG2' });
    await userEvent.click(og);
    expect(og.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(within(pannello).getByRole('button', { name: 'Applica i filtri' }));
    await waitFor(() => expect(router.state.location.search).toBe('?intervento=SRA03&og=OG2'));
    expect(screen.queryByRole('dialog', { name: 'Filtri' })).toBeNull();
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    expect(within(barra).getByRole('button', { name: 'Togli il filtro Intervento SRA03' })).toBeTruthy();
    expect(within(barra).getByRole('button', { name: /^Filtri/ }).textContent).toContain('2');
  });

  it('il pannello riparte dai filtri applicati; Azzera toglie subito tutti i filtri e chiude il pannello', async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario', '/finanziario?intervento=SRA01');
    const pannello = await apriPannello();
    const sra01 = await within(pannello).findByRole('checkbox', { name: 'SRA01 Intervento di prova A' });
    expect((sra01 as HTMLInputElement).checked).toBe(true);
    await userEvent.click(within(pannello).getByRole('button', { name: 'Azzera' }));
    // Azzera applica subito e chiude il pannello (note di revisione del 17/11/2026, punto 1): niente "Applica"
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.getByText('Nessun filtro: tutti gli interventi del perimetro')).toBeTruthy();
  });

  it("azione portante disabilitata con la spiegazione finche' manca il legame", async () => {
    servi();
    renderPagina(Pagina, '/finanziario');
    const pannello = await apriPannello();
    expect(await within(pannello).findByText("Non disponibile finché nessun intervento è collegato a un'azione portante.")).toBeTruthy();
    // disabilitata dal fieldset del gruppo
    expect(within(pannello).getByRole('checkbox', { name: '1 Azione portante di prova' }).matches(':disabled')).toBe(true);
  });

  it('chiusura senza applicare: i filtri restano quelli di prima', async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario');
    const pannello = await apriPannello();
    await userEvent.click(await within(pannello).findByRole('checkbox', { name: 'SRA01 Intervento di prova A' }));
    await userEvent.click(within(pannello).getByRole('button', { name: 'Chiudi: Filtri' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filtri' })).toBeNull());
    expect(router.state.location.search).toBe('');
  });

  it('ultimo dato sincronizzato nella barra dei filtri: la data meno recente (tutti i flussi aggiornati), il dettaglio per flusso nel popover', async () => {
    servi();
    renderPagina(Pagina, '/finanziario');
    const pill = await screen.findByRole('button', { name: /^Ultimo dato sincronizzato: dati al 02\/03\/2026 per tutti i flussi/ });
    expect(pill.textContent).toBe('Dati al 02/03/2026');
    await userEvent.click(pill);
    const pop = await screen.findByRole('dialog', { name: "Ultimo dato sincronizzato per flusso d'import" });
    expect(within(pop).getAllByRole('listitem').map((v) => v.textContent)).toEqual(['DS-1202/03/2026 10:15', 'PROSA DS-0403/03/2026 09:30']);
  });

  it('senza il grant di TX-0001: niente pannello, niente data, nessuna lettura dei filtri', async () => {
    servi();
    let letti = false;
    server.use(
      http.get('*/api/finanziario/filtri', () => {
        letti = true;
        return HttpResponse.json(FILTRI);
      }),
    );
    conRuoli(['csr.tx-0002.read']);
    renderPagina(Pagina, '/finanziario', '/finanziario?intervento=SRA01');
    await trovaCard('Avanzamento per intervento');
    expect(screen.queryByRole('button', { name: /^Filtri/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Ultimo dato sincronizzato/ })).toBeNull();
    // i chip restano: i filtri dell'indirizzo valgono comunque e si possono togliere
    expect(screen.getByRole('button', { name: 'Togli il filtro Intervento SRA01' })).toBeTruthy();
    expect(letti).toBe(false);
  });
});

describe('panoramica: indicatori, grafici e drill-down', () => {
  it('indicatori dai dati per intervento e dal totale delle domande', async () => {
    servi();
    renderPagina(Pagina, '/finanziario');
    expect((await screen.findByRole('region', { name: 'Dotazione spesa pubblica' })).textContent).toContain('1 intervento nella selezione');
    expect(screen.getByRole('region', { name: 'Pagato lordo sulla dotazione' }).textContent).toMatch(/20\s?%/);
    expect((await screen.findByRole('region', { name: 'Domande presentate' })).textContent).toContain('1.200');
  });

  it("clic su un intervento: dettaglio dell'intervento con la selezione nell'indirizzo; clic sulle barre delle domande SIGC: pagina SIGC con i filtri", async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario', '/finanziario?og=OG2');
    const avanzamento = graficoDi(await trovaCard('Avanzamento per intervento'));
    expect(avanzamento).toBeTruthy();
    if (avanzamento) clicSu(avanzamento, { name: 'SRA01' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/finanziario/interventi/SRA01'));
    expect(router.state.location.search).toBe('?og=OG2');
    await router.navigate('/finanziario?og=OG2');
    const famiglie = graficoDi(await trovaCard('Dotazione per famiglia di intervento'));
    // un clic su una famiglia (non un codice di intervento) non naviga: il treemap entra nel gruppo
    if (famiglie) clicSu(famiglie, { name: 'SRA', data: {} });
    expect(router.state.location.pathname).toBe('/finanziario');
    const domandeSigc = graficoDi(await trovaCard('Domande SIGC: presentate e stato di pagamento'));
    if (domandeSigc) clicSu(domandeSigc, { name: 'Pagate' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/finanziario/sigc'));
    expect(router.state.location.search).toBe('?og=OG2');
  });

  it('perimetro ADA: la quota pagata sulla dotazione non si calcola e lo si dice', async () => {
    servi();
    server.use(http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json({ ...SPESA, perimetro: 'ADA' })));
    renderPagina(Pagina, '/finanziario');
    expect((await screen.findByRole('region', { name: 'Pagato lordo sulla dotazione' })).textContent).toContain('Non confrontabile: dotazione regionale');
  });

  it('nessun intervento: stato vuoto, nessun indicatore a zero', async () => {
    servi();
    server.use(http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json({ perimetro: 'REGIONALE', righe: [] })));
    renderPagina(Pagina, '/finanziario');
    const vuoto = (await screen.findByText('Nessun intervento per i filtri scelti.')).closest('[role]') as HTMLElement;
    expect(vuoto.getAttribute('role')).toBe('status');
    // il vuoto e' azionabile: il bottone apre il pannello dei filtri
    await userEvent.click(within(vuoto).getByRole('button', { name: 'Modifica i filtri' }));
    expect(await screen.findByRole('dialog', { name: 'Filtri' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Dotazione spesa pubblica' })).toBeNull();
  });

  it('nessuna violazione axe, anche con il pannello dei filtri aperto', async () => {
    servi();
    const { container } = renderPagina(Pagina, '/finanziario');
    await trovaCard('Avanzamento per intervento');
    await trovaCard('Importi SIGC: richiesto, ammesso, pagato e ancora da pagare');
    await expectNoA11yViolations(container);
    const pannello = await apriPannello();
    await within(pannello).findByRole('checkbox', { name: 'SRA01 Intervento di prova A' });
    await expectNoA11yViolations(pannello);
  });
});

describe("RA003: drill-down dalla panoramica all'elenco operativo", () => {
  it('il KPI Domande presentate apre le domande presentate con i filtri correnti', async () => {
    servi();
    renderPagina(Pagina, '/finanziario', '/finanziario?intervento=SRA01&og=OG2');
    const link = await screen.findByRole('link', { name: "Apri nell'elenco operativo le domande presentate" });
    expect(link.getAttribute('href')).toBe('/elenco-operativo/domande?presentata=true&intervento=SRA01&og=OG2');
  });
  it("senza il grant dell'elenco delle domande (TX-0056) il link non c'e', il KPI si'", async () => {
    servi();
    conRuoli(['csr.tx-0001.read', 'csr.tx-0002.read', 'csr.tx-0008.read', 'csr.tx-0009.read', 'csr.tx-0010.read', 'csr.tx-0011.read', 'csr.tx-0012.read', 'csr.tx-0013.read']);
    renderPagina(Pagina, '/finanziario');
    expect(await screen.findByRole('region', { name: 'Domande presentate' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Apri nell.elenco operativo/ })).toBeNull();
  });
});

describe('Revisioni del 31/10/2026: filtro SIGC nella panoramica (R01, F3) e sei box (R03)', () => {
  it('col filtro NO SIGC le card SIGC sono non pertinenti e si leggono senza filtro; la spesa si legge col filtro', async () => {
    const lette: Record<string, string[]> = { spesa: [], sigc: [] };
    servi();
    server.use(
      http.get('*/api/finanziario/spesa-per-intervento', ({ request }) => {
        lette.spesa.push(new URL(request.url).search);
        return HttpResponse.json(SPESA);
      }),
      http.get('*/api/finanziario/sigc/domande', ({ request }) => {
        lette.sigc.push(new URL(request.url).search);
        return HttpResponse.json(SIGC_DOMANDE);
      }),
    );
    renderPagina(Pagina, '/finanziario', '/finanziario?sigc=false');
    expect((await screen.findAllByText('Non pertinente al filtro NO SIGC')).length).toBe(2);
    await waitFor(() => expect(lette.spesa).toContain('?sigc=false'));
    expect(lette.sigc.length).toBeGreaterThan(0);
    expect(lette.sigc.every((q) => !q.includes('sigc'))).toBe(true);
    // R03: le sei tessere, nell'ordine del DOM a coppie per colonna
    const griglia = (await screen.findByRole('region', { name: 'Totale impegnato' })).parentElement as HTMLElement;
    expect(griglia.className).toContain('ui-griglia--3');
    expect(Array.from(griglia.querySelectorAll('.ui-kpi'), (k) => k.querySelector('.ui-kpi__etichetta')?.textContent)).toEqual([
      'Dotazione spesa pubblica',
      'Domande presentate',
      'Totale impegnato',
      'Impegnato sulla dotazione',
      'Pagamenti totali (lordi, elenchi di liquidazione)',
      'Pagato lordo sulla dotazione',
    ]);
  });
});

describe('Revisioni del 31/10/2026: il filtro SIGC resta con "Azzera" e con "Togli tutti" (review V1-10, X-08)', () => {
  it('Azzera e Applica dal pannello e Togli tutti dalla barra tolgono i filtri del programma, non il SIGC', async () => {
    servi();
    const { router } = renderPagina(Pagina, '/finanziario', '/finanziario?intervento=SRA01&sigc=false');
    const pannello = await apriPannello();
    await userEvent.click(within(pannello).getByRole('button', { name: 'Azzera' }));
    // Azzera applica subito e chiude il pannello (note di revisione del 17/11/2026, punto 1): niente "Applica"
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(router.state.location.search).toBe('?sigc=false'));
    await act(async () => {
      await router.navigate('/finanziario?og=OG2&sigc=false');
    });
    await userEvent.click(await within(screen.getByRole('region', { name: 'Filtri attivi' })).findByRole('button', { name: 'Togli tutti' }));
    await waitFor(() => expect(router.state.location.search).toBe('?sigc=false'));
  });
});

// decisioni dell'utente del 24/12/2026 (review step9 FULL): D2, la quota impegnata senza top-up; D3, l'avanzamento col filtro anno
describe('Decisioni del 24/12/2026: impegnato sulla dotazione senza top-up (D2), avanzamento col filtro anno (D3)', () => {
  const euro = (valore: number) => ({ valore, motivo: null, fonte: null });
  const conTopUp = { perimetro: 'REGIONALE', righe: [{ ...SPESA.righe[0], impegnatoSpesaPubblica: euro(1_050_000), impegnatoStimato: euro(0), impegnatoTopUp: euro(100_000) }] };

  it('il box toglie il top-up (950.000 su 1.000.000) e lo dice nella nota', async () => {
    servi();
    server.use(http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json(conTopUp)));
    renderPagina(Pagina, '/finanziario');
    const box = await screen.findByRole('region', { name: 'Impegnato sulla dotazione' });
    await waitFor(() => expect(box.textContent).toMatch(/95 ?%/));
    expect(box.textContent).toContain('il top-up ha una dotazione sua, non conta sulla dotazione');
  });

  it("col filtro anno la card Avanzamento per intervento dice non calcolabile col motivo del KPI, con la tabella dei valori", async () => {
    servi();
    renderPagina(Pagina, '/finanziario', '/finanziario?anno=2024');
    const card = await trovaCard('Avanzamento per intervento');
    await waitFor(() => expect(card.textContent).toContain("non calcolabile con il filtro anno: la dotazione è dell'intero periodo"));
    expect(graficoDi(card)).toBeUndefined();
    expect(card.textContent).not.toContain('Clic su una barra');
    // J12: il box della dotazione dice che non dipende dall'anno
    expect((await screen.findByRole('region', { name: 'Dotazione spesa pubblica' })).textContent).toContain("non dipende dall'anno");
  });
});
