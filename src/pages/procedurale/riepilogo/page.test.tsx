// Pagina /procedurale/riepilogo (green-fe step7): describe taggati coi REQ della route (RF024, RF025, RF029), dati dagli
// scenari del backend (fixture del procedurale) con letture che rispondono ai parametri della query, MSW seminato con
// onUnhandledRequest 'error' (ogni lettura e' dichiarata qui), axe-core diretto. ECharts e' il grafico finto del setup:
// i clic sulle barre sono quelli del dato disegnato.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { graficoDi, trovaCard } from '../../../shared/testing/card-grafico';
import { clicSulCodice } from '../../../shared/testing/grafico-finto';
import { problema, trattenuta } from '../../../shared/testing/msw';
import { renderPagina } from '../../../shared/testing/render-pagina';
import { riepilogoPer } from '../../../features/procedurale/testing/fixture';
import { lettureProcedurale } from '../../../features/procedurale/testing/letture';
import type { Basi } from '../../../features/procedurale/testing/letture';
import Pagina from './page';

const PERCORSO = '/procedurale/riepilogo';
const TITOLO = 'Procedurale: riepilogo per intervento';
const GRAFICO = 'Domande per intervento';
const testo = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');
const profilo = (roles: string[]) =>
  server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', profile: 'p3-funzionario-area-pro', roles } })));

function servi(basi?: Basi) {
  const { handlers, lette } = lettureProcedurale(basi);
  server.use(...handlers);
  return lette;
}

const apri = (indirizzo = PERCORSO) => renderPagina(Pagina, PERCORSO, indirizzo);
const h1 = () => screen.getByRole('heading', { level: 1, name: TITOLO });
/** Niente interruttore di pagina dal 24/12/2026 (P7, scelta D6): la tabella RF029 e' sempre sotto il grafico. */
const senzaInterruttore = () => expect(screen.queryByRole('group', { name: 'Vista del riepilogo' })).toBeNull();
const tabella = () => screen.findByRole('table', { name: /^Riepilogo per intervento: tutte le misure procedurali/ });
const dove = (router: ReturnType<typeof apri>['router']) => `${router.state.location.pathname}${router.state.location.search}`;

afterEach(() => vi.restoreAllMocks());

describe('RF029: riepilogo per intervento delle misure procedurali (TX-0029)', () => {
  it('una lettura coi criteri; il grafico e sotto, sempre, la card della tabella (scelta D6); un solo h1 col focus; nessuna violazione axe', async () => {
    const lette = servi();
    const { container } = apri(`${PERCORSO}?intervento=SRA01&intervento=SRD01`);
    const grafico = await trovaCard(GRAFICO);
    expect(lette.riepilogo).toEqual(['?intervento=SRA01&intervento=SRD01']);
    senzaInterruttore();
    const card = screen.getByRole('region', { name: 'Riepilogo per intervento: tutte le misure' });
    expect(within(card).getByRole('table', { name: /^Riepilogo per intervento: tutte le misure procedurali/ })).toBeTruthy();
    // ordine di lettura: prima il grafico, poi la tabella
    expect(grafico.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.activeElement).toBe(h1());
    expect(document.title).toBe('Riepilogo per intervento - Procedurale - Cruscotto CSR 2023-2027');
    await expectNoA11yViolations(container);
  });

  it('il clic su una barra apre il dettaglio dell intervento con lo stato della pagina', async () => {
    servi();
    const { router } = apri(`${PERCORSO}?stato=SENZA_STATO`);
    clicSulCodice(graficoDi(await trovaCard(GRAFICO)), 'SRD01');
    await waitFor(() => expect(dove(router)).toBe('/procedurale/interventi/SRD01?stato=SENZA_STATO'));
  });

  it('tabella: le sezioni coi totali visibili e le voci a scelta, la riga Totale del backend; nessuna violazione axe', async () => {
    servi();
    const corpo = riepilogoPer(new URLSearchParams());
    server.use(http.get('*/api/procedurale/riepilogo', () => HttpResponse.json({ ...corpo, totale: { ...corpo.totale, ammesse: corpo.totale?.ammesse ? { ...corpo.totale.ammesse, domandeAmmesse: 42 } : undefined } })));
    const { container } = apri();
    await trovaCard(GRAFICO);
    const t = await tabella();
    expect(within(t).getAllByRole('columnheader', { name: /^(Domande ammesse|Area programmazione|Sostegno|Pagamento)$/ }).map((c) => c.textContent)).toEqual(['Domande ammesse', 'Area programmazione', 'Sostegno', 'Pagamento']);
    // P4 del 22/12/2026: la riga si chiama Totale (tre interventi nella risposta)
    expect(testo(within(t).getByRole('row', { name: /^Totale/ }).textContent)).toMatch(/^Totale42/);
    expect(within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRD01" })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it('tabella con la voce senza fonte scelta da Colonne (In compilazione del pagamento): cella e piede dicono il motivo', async () => {
    servi();
    // due interventi: con uno solo la riga Totale non c'e' (P4)
    apri(`${PERCORSO}?intervento=SRA01&intervento=SRD01`);
    await trovaCard(GRAFICO);
    const t = await tabella();
    await userEvent.click(screen.getByText('Colonne'));
    await userEvent.click(within(screen.getByRole('group', { name: 'Pagamento' })).getByRole('checkbox', { name: 'In compilazione' }));
    // la colonna nella riga delle intestazioni delle colonne (sotto quella dei gruppi)
    const intestazioni = Array.from(t.querySelectorAll('thead tr')[1].children);
    const colonna = intestazioni.findIndex((c) => c.textContent?.startsWith('In compilazione'));
    expect(colonna).toBeGreaterThan(0);
    for (const riga of [within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRD01" }), within(t).getByRole('row', { name: /^Totale/ })]) {
      expect(testo(riga.children[colonna].textContent)).toBe('non disponibilefonte domande in compilazione non attiva');
    }
  });

  it('tornando indietro dall elenco operativo la tabella c e subito, senza una vista da ricordare (cronologia del browser)', async () => {
    servi();
    const { router } = apri(`${PERCORSO}?intervento=SRD01`);
    await trovaCard(GRAFICO);
    const riga = within(await tabella()).getByRole('row', { name: "Apri l'anteprima dell'intervento SRD01" });
    await userEvent.click(within(riga).getByRole('link', { name: "Apri nell'elenco operativo le 2 domande ammesse di SRD01" }));
    await waitFor(() => expect(dove(router)).toBe('/elenco-operativo/domande?voceProgrammazione=AMMESSA&intervento=SRD01'));
    await act(() => router.navigate(-1));
    expect(within(await tabella()).getByRole('row', { name: "Apri l'anteprima dell'intervento SRD01" })).toBeTruthy();
    senzaInterruttore();
  });

  it('P4 e P5 del 22/12/2026: con un solo intervento niente riga Totale; cercando, la riga resta Totale e la nota dice che e di tutti gli interventi', async () => {
    servi();
    const uno = apri(`${PERCORSO}?intervento=SRD01`);
    const t1 = await tabella();
    expect(within(t1).getByRole('row', { name: "Apri l'anteprima dell'intervento SRD01" })).toBeTruthy();
    expect(within(t1).queryByRole('row', { name: /^Totale/ })).toBeNull();
    uno.unmount();
    apri();
    const t = await tabella();
    await userEvent.type(screen.getByRole('searchbox'), 'SRD01');
    await waitFor(() => expect(within(t).getAllByRole('row', { name: /^Apri l'anteprima/ })).toHaveLength(1));
    expect(within(t).getByRole('row', { name: /^Totale/ }).firstElementChild?.textContent).toBe('Totale');
    expect(screen.getByText(/^Il totale resta quello di tutti gli interventi dei filtri, non solo di quelli cercati\./)).toBeTruthy();
  });

  it('l anteprima della riga con Invio: le misure e i link; Esc la chiude e il focus torna alla riga', async () => {
    servi();
    apri();
    await trovaCard(GRAFICO);
    const riga = within(await tabella()).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" });
    riga.focus();
    await userEvent.keyboard('{Enter}');
    const drawer = await screen.findByRole('dialog', { name: 'Anteprima: SRA01' });
    expect(testo(drawer.textContent)).toContain('Domande di sostegno1, di cui non rilasciate 0');
    expect(within(drawer).getByRole('link', { name: "Apri nell'elenco operativo la domanda ammessa di SRA01" }).getAttribute('href')).toBe('/elenco-operativo/domande?voceProgrammazione=AMMESSA&intervento=SRA01');
    await expectNoA11yViolations(drawer);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Anteprima: SRA01' })).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(within(screen.getByRole('table', { name: /^Riepilogo per intervento: tutte le misure procedurali/ })).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" })));
  });

  it('senza il grant dell elenco operativo nessun link nella tabella', async () => {
    profilo(['csr.tx-0024.read', 'csr.tx-0025.read', 'csr.tx-0029.read']);
    servi();
    apri();
    await trovaCard(GRAFICO);
    expect(within(await tabella()).queryAllByRole('link')).toHaveLength(0);
  });

  it('CSV e XLSX dal backend coi filtri della pagina, con X-Requested-With', async () => {
    const lette = servi();
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    apri(`${PERCORSO}?op=OP2&stato=AMMESSA`);
    await userEvent.click(within(await trovaCard(GRAFICO)).getByRole('button', { name: 'Scarica i dati del riepilogo per intervento in CSV' }));
    await waitFor(() => expect(clic).toHaveBeenCalledTimes(1));
    expect((clic.mock.contexts.at(-1) as HTMLAnchorElement).download).toBe('domande-per-intervento-tx-0029.csv');
    expect(lette.file).toEqual(['/api/procedurale/riepilogo/csv?op=OP2&stato=AMMESSA XMLHttpRequest']);
  });
});

describe('RF024: filtri della pagina del riepilogo (TX-0024)', () => {
  it('TX-0024 in errore: lo stato dei valori con Riprova; il riepilogo si legge', async () => {
    servi({ valori: null });
    apri();
    expect(await screen.findByText(/^Valori dei filtri non disponibili: /)).toBeTruthy();
    await trovaCard(GRAFICO);
  });
});

describe('RF025: filtro per stato area programmazione nel riepilogo (TX-0025)', () => {
  it('lo stato va nella lettura e nel chip; togliendo il chip la lettura riparte e la tabella resta', async () => {
    const lette = servi();
    apri(`${PERCORSO}?stato=AMMESSA`);
    await trovaCard(GRAFICO);
    await tabella();
    await userEvent.click(screen.getByRole('button', { name: 'Togli il filtro Stato area programmazione Ammessa' }));
    await waitFor(() => expect(lette.riepilogo.at(-1)).toBe(''));
    await tabella();
    senzaInterruttore();
  });
});

describe('RF029: stati della pagina del riepilogo (caricamento, errore, vuoto)', () => {
  it('caricamento con lo scheletro e aria-live, poi i dati', async () => {
    const t = trattenuta();
    servi();
    server.use(
      http.get('*/api/procedurale/riepilogo', async ({ request }) => {
        await t.attesa;
        return HttpResponse.json(riepilogoPer(new URL(request.url).searchParams));
      }),
    );
    apri();
    expect((await screen.findByText('Caricamento in corso…')).closest('[role="status"]')?.getAttribute('aria-live')).toBe('polite');
    await act(async () => t.libera());
    await trovaCard(GRAFICO);
  });

  it('errore dal problem-type: un solo avviso della pagina con Riprova; Riprova rilegge', async () => {
    let tentativi = 0;
    servi();
    server.use(
      http.get('*/api/procedurale/riepilogo', ({ request }) => {
        tentativi += 1;
        return tentativi === 1 ? HttpResponse.json(problema(503, 'CAPACITA_ESAURITA'), { status: 503 }) : HttpResponse.json(riepilogoPer(new URL(request.url).searchParams));
      }),
    );
    apri();
    const avviso = await screen.findByRole('alert');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    await userEvent.click(within(avviso).getByRole('button', { name: 'Riprova' }));
    await trovaCard(GRAFICO);
  });

  it('vuoto: nessun intervento per i filtri, con Modifica i filtri', async () => {
    servi();
    apri(`${PERCORSO}?os=OS9`);
    const vuoto = (await screen.findByText('Nessun intervento per i filtri scelti.')).closest('[role="status"]') as HTMLElement;
    expect(within(vuoto).getByRole('button', { name: 'Modifica i filtri' })).toBeTruthy();
    senzaInterruttore();
    expect(screen.queryByRole('region', { name: 'Riepilogo per intervento: tutte le misure' })).toBeNull();
  });
});

describe('Revisioni del 31/10/2026: il riepilogo prende il filtro SIGC (natura mista; review J-12)', () => {
  it('col filtro SIGC TX-0029 si legge con sigc=true e la pagina non e non pertinente', async () => {
    const lette = servi();
    apri(`${PERCORSO}?sigc=true`);
    await trovaCard(GRAFICO);
    expect(lette.riepilogo).toEqual(['?sigc=true']);
    expect(screen.queryByText(/^Non pertinente al filtro/)).toBeNull();
  });
});
