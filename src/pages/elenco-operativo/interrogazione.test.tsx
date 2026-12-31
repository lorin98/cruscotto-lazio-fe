import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../shared/testing/axe';
import { problema, trattenuta } from '../../shared/testing/msw';
import { renderPagina } from '../../shared/testing/render-pagina';
import { trovaCard } from '../../shared/testing/card-grafico';
import { pngDelGrafico } from '../../shared/ui/grafici/echarts';
import { ElencoDomande, ElencoPagamenti, SchedaDomanda } from '../../features/elenco-operativo';
import { DETTAGLIO, PAGINA_DOMANDE, PAGINA_PAGAMENTI, SINOTTICO, VALORI } from '../../features/elenco-operativo/testing/fixture';
import { useParams } from 'react-router';

// Test dei componenti dell'elenco operativo (pattern interrogazione, ADR 0029) sui wireframe approvati: dati dal server,
// totali del DTO di sintesi (mai somme della pagina), filtri nell'indirizzo, riga -> anteprima -> scheda, stati.

const TUTTI = ['csr.tx-0056.read', 'csr.tx-0057.read', 'csr.tx-0058.read', 'csr.tx-0059.read', 'csr.tx-0060.read'];
const profilo = (roles: string[]) =>
  server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', profile: 'consultazione', roles } })));

function servi() {
  const richieste: string[] = [];
  profilo(TUTTI);
  server.use(
    http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
    http.get('*/api/elenco-operativo/domande/sinottico', ({ request }) => {
      richieste.push(`sinottico${new URL(request.url).search}`);
      return HttpResponse.json(SINOTTICO);
    }),
    http.get('*/api/elenco-operativo/domande', ({ request }) => {
      richieste.push(`domande${new URL(request.url).search}`);
      return HttpResponse.json(PAGINA_DOMANDE);
    }),
    http.get('*/api/elenco-operativo/pagamenti', ({ request }) => {
      richieste.push(`pagamenti${new URL(request.url).search}`);
      return HttpResponse.json(PAGINA_PAGAMENTI);
    }),
  );
  return richieste;
}

function PaginaScheda() {
  const { tipo, codiceABarre } = useParams();
  return <SchedaDomanda tipo={tipo} codiceABarre={codiceABarre} />;
}

describe('RA006: interrogazione libera delle domande con il sinottico sopra e i totali sotto (TX-0056, TX-0057, TX-0060)', () => {
  it('sinottico sopra e totali sotto dal server, non dalle righe della pagina', async () => {
    servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande');
    expect(await screen.findByRole('heading', { level: 1, name: 'Elenco operativo delle domande' })).toBeTruthy();
    const kpi = await screen.findByRole('region', { name: 'Domande totali' });
    expect(kpi.textContent).toContain('1.284');
    // note di revisione del 17/11/2026 (punto 6): "Di cui:" a punti elenco
    expect(within(kpi).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['412 domande di sostegno', '872 domande di pagamento']);
    const tabella = await screen.findByRole('table', { name: /Elenco operativo delle domande, vista generale/ });
    expect(within(tabella).getAllByRole('rowheader').map((c) => c.textContent)).toEqual(['04230000001', '54230000001', "Totale dell'insieme filtrato: 1.284 domande"]);
    // il piede porta il richiesto del sinottico (12.345.678,90), non la somma delle due righe (15.000)
    const piede = tabella.querySelector('tfoot');
    expect(piede?.textContent?.replace(/\s/g, ' ')).toContain('12.345.678,90');
    expect(piede?.textContent).not.toContain('15.000');
    // il pagato assente resta "non valorizzato", mai zero
    expect(within(tabella).getAllByText('non valorizzato').length).toBeGreaterThan(0);
  });

  it("filtri dell'indirizzo: chip con le descrizioni, tolti uno a uno; criteri mandati al server", async () => {
    const richieste = servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01&sigc=true');
    const barra = await screen.findByRole('region', { name: 'Filtri attivi' });
    expect(await within(barra).findByText(/SRA01 Produzione integrata/)).toBeTruthy();
    // il filtro SIGC e' il controllo comune della barra (per intervento, D-12 Rev.), non un chip (revisioni del 31/10/2026)
    const sigc = within(barra).getByRole('group', { name: 'Interventi SIGC o NO SIGC' });
    expect(within(sigc).getByRole('button', { name: 'SIGC' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(barra).queryByText(/solo SIGC/)).toBeNull();
    await waitFor(() => expect(richieste).toContain('domande?intervento=SRA01&sigc=true'));
    expect(richieste).toContain('sinottico?intervento=SRA01&sigc=true');
    await userEvent.click(within(sigc).getByRole('button', { name: 'Tutti' }));
    await waitFor(() => expect(router.state.location.search).toBe('?intervento=SRA01'));
  });

  // review step9 J-04: il controllo SIGC dell'elenco scrive coi criteri della pagina (replace con lo state), come i filtri
  it('il filtro SIGC dal controllo della barra: la vista per ambito resta, nessuna voce nuova nella cronologia, criteri al server', async () => {
    const richieste = servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01');
    await screen.findByRole('table', { name: /vista generale/ });
    await userEvent.click(screen.getByRole('button', { name: 'Vista: fisico' }));
    await screen.findByRole('table', { name: /vista fisico/ });
    const sigc = within(screen.getByRole('region', { name: 'Filtri attivi' })).getByRole('group', { name: 'Interventi SIGC o NO SIGC' });
    await userEvent.click(within(sigc).getByRole('button', { name: 'NO SIGC' }));
    await waitFor(() => expect(router.state.location.search).toBe('?intervento=SRA01&sigc=false'));
    expect(router.state.historyAction).toBe('REPLACE');
    expect(await screen.findByRole('table', { name: /vista fisico/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Vista: fisico' }).getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(richieste).toContain('domande?intervento=SRA01&sigc=false'));
    // "Togli tutti" toglie i chip, non il filtro SIGC (review X-08)
    await userEvent.click(screen.getByRole('button', { name: 'Togli tutti' }));
    await waitFor(() => expect(router.state.location.search).toBe('?sigc=false'));
  });

  it('vista per ambito: cambiano colonne e indicatori, non le righe', async () => {
    servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande');
    await screen.findByRole('table', { name: /vista generale/ });
    await userEvent.click(screen.getByRole('button', { name: 'Vista: fisico' }));
    const tabella = await screen.findByRole('table', { name: /vista fisico/ });
    expect(within(tabella).getByRole('columnheader', { name: 'Superficie di sostegno' })).toBeTruthy();
    expect(within(tabella).getAllByRole('rowheader')).toHaveLength(3);
    expect(screen.queryByRole('region', { name: 'Richiesto' })).toBeNull();
  });

  it("riga -> anteprima -> link alla scheda della domanda", async () => {
    servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande');
    const riga = await screen.findByRole('row', { name: "Apri l'anteprima della domanda 04230000001" });
    await userEvent.click(riga);
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText('AZIENDA AGRICOLA ROSSI (RSSMRA80A01H501U)')).toBeTruthy();
    expect(within(dialogo).getByRole('link', { name: 'Apri il dettaglio' }).getAttribute('href')).toBe('/elenco-operativo/domande/SOSTEGNO/04230000001');
  });

  // gli errori dal problem-type hanno i loro test in interrogazione-stati.test.tsx (review v1 V-05)
  it('stato vuoto con "Modifica i filtri"', async () => {
    servi();
    server.use(http.get('*/api/elenco-operativo/domande', () => HttpResponse.json({ ...PAGINA_DOMANDE, righe: [], totaleRighe: 0 })));
    renderPagina(ElencoDomande, '/elenco-operativo/domande');
    expect(await screen.findByText(/Nessuna domanda per questi filtri\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Modifica i filtri' })).toBeTruthy();
  });

  it('nessuna violazione axe', async () => {
    servi();
    const { container } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    await screen.findByRole('table', { name: /Elenco operativo delle domande/ });
    await expectNoA11yViolations(container);
  });
});

describe("RA006: PNG di un grafico del sinottico con filtri, perimetro e profilo nell'intestazione (NFR-50)", () => {
  // le righe le compone l'hook del kit col perimetro in parole dell'elenco (review H1 dell'istituzionale v1 iter2)
  it("con il perimetro ADA l'intestazione dice i filtri applicati, \"ADA del tuo profilo\" come la barra, il profilo e l'ultimo dato", async () => {
    servi();
    server.use(
      http.get('*/api/elenco-operativo/domande/sinottico', () => HttpResponse.json({ ...SINOTTICO, perimetro: 'ADA' })),
      http.get('*/api/elenco-operativo/domande', () => HttpResponse.json({ ...PAGINA_DOMANDE, perimetro: 'ADA' })),
    );
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const png = vi.mocked(pngDelGrafico);
    png.mockClear();
    renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01');
    expect(await screen.findByText('Perimetro: ADA del tuo profilo')).toBeTruthy();
    const card = await trovaCard('Domande per intervento');
    await userEvent.click(within(card).getByRole('button', { name: / in PNG$/ }));
    await waitFor(() => expect(png).toHaveBeenCalledTimes(1));
    expect(png.mock.calls[0][1].intestazione.slice(2, 6)).toEqual([
      'Filtri applicati: Intervento: SRA01 Produzione integrata',
      'Perimetro: ADA del tuo profilo',
      'Profilo: consultazione',
      expect.stringMatching(/^Ultimo dato sincronizzato: /),
    ]);
    clic.mockRestore();
  });

  // review step9 J-03: il filtro SIGC non e' un chip ma resta nell'intestazione dei PNG, come nelle altre aree
  it("col filtro SIGC l'intestazione del PNG lo dice fra i filtri applicati", async () => {
    servi();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const png = vi.mocked(pngDelGrafico);
    png.mockClear();
    renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01&sigc=true');
    const card = await trovaCard('Domande per intervento');
    await userEvent.click(within(card).getByRole('button', { name: / in PNG$/ }));
    await waitFor(() => expect(png).toHaveBeenCalledTimes(1));
    expect(png.mock.calls[0][1].intestazione).toContain('Filtri applicati: Intervento: SRA01 Produzione integrata; Interventi: SIGC');
    clic.mockRestore();
  });
});

describe('RA006: filtri dal vivo nel pannello, senza Applica', () => {
  it('una scelta cambia l indirizzo dopo il ritardo, senza Applica; il conteggio e una regione di stato', async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    await screen.findByRole('table', { name: /Elenco operativo delle domande/ });
    await userEvent.click(screen.getByRole('button', { name: /Filtri/ }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByRole('status').textContent).toBe('1.284 domande con questi filtri');
    await userEvent.click(await within(dialogo).findByRole('button', { name: 'Solo presentate' }));
    // dopo il ritardo del debounce (RITARDO_MS)
    await waitFor(() => expect(router.state.location.search).toBe('?presentata=true'));
    await expectNoA11yViolations(dialogo);
  });

  // il ritardo del testo libero (300 ms, da 3 caratteri) si misura coi timer finti in interrogazione-comandi.test.tsx

  // review v2 X-05: il conteggio dal vivo non dice mai il numero vecchio come se fosse dei filtri nuovi
  it.each([
    [ElencoDomande, '/elenco-operativo/domande', '*/api/elenco-operativo/domande', PAGINA_DOMANDE, '1.284 domande con questi filtri', '17 domande con questi filtri'],
    [ElencoPagamenti, '/elenco-operativo/pagamenti', '*/api/elenco-operativo/pagamenti', PAGINA_PAGAMENTI, '3 pagamenti con questi filtri', '17 pagamenti con questi filtri'],
  ])("%#: dopo una scelta il pannello dice 'Conteggio in corso…' finche' arriva il numero nuovo", async (Pagina, percorso, api, pagina, prima, dopo) => {
    servi();
    const r = trattenuta();
    server.use(
      http.get(api, async ({ request }) => {
        if (new URL(request.url).searchParams.get('presentata') !== 'true') return HttpResponse.json(pagina);
        await r.attesa;
        return HttpResponse.json({ ...pagina, totaleRighe: 17 });
      }),
    );
    const { router } = renderPagina(Pagina, percorso);
    await screen.findByRole('table', { name: /Elenco operativo/ });
    await userEvent.click(screen.getByRole('button', { name: /Filtri/ }));
    const dialogo = await screen.findByRole('dialog');
    const conteggio = within(dialogo).getByRole('status');
    expect(conteggio.textContent).toBe(prima);
    await userEvent.click(await within(dialogo).findByRole('button', { name: 'Solo presentate' }));
    expect(conteggio.textContent).toBe('Conteggio in corso…');
    await waitFor(() => expect(router.state.location.search).toBe('?presentata=true'));
    // l'indirizzo e' cambiato ma la lettura e' trattenuta: il conteggio resta in corso
    expect(conteggio.textContent).toBe('Conteggio in corso…');
    r.libera();
    await waitFor(() => expect(conteggio.textContent).toBe(dopo));
  });
});

describe('RA002: elenco delle domande ordinato e paginato dal server (TX-0056)', () => {
  it("ordinamento dal server col clic sull'intestazione; paginazione", async () => {
    servi();
    const { router } = renderPagina(ElencoDomande, '/elenco-operativo/domande');
    const tabella = await screen.findByRole('table', { name: /Elenco operativo delle domande/ });
    const intestazione = within(tabella).getByRole('columnheader', { name: /Ammesso/ });
    expect(intestazione.getAttribute('aria-sort')).toBe('none');
    await userEvent.click(within(intestazione).getByRole('button'));
    await waitFor(() => expect(router.state.location.search).toBe('?ordina=ammesso%3Aasc'));
    const pagine = screen.getByRole('navigation', { name: 'Pagine dei risultati' });
    expect(pagine.textContent).toContain('Pagina 1 di 52');
    await userEvent.click(within(pagine).getByRole('button', { name: 'Pagina successiva' }));
    await waitFor(() => expect(router.state.location.search).toBe('?pagina=1&ordina=ammesso%3Aasc'));
  });
});

describe('RA002: elenco operativo dei pagamenti del perimetro (TX-0059)', () => {
  it('totali del server, domanda chiusa detta in testo e senza link alla scheda', async () => {
    servi();
    renderPagina(ElencoPagamenti, '/elenco-operativo/pagamenti');
    expect(await screen.findByRole('heading', { level: 1, name: 'Elenco operativo dei pagamenti' })).toBeTruthy();
    expect((await screen.findByRole('region', { name: 'Pagamenti: pagati / esclusi' })).textContent).toContain('2 / 1');
    expect(screen.getByRole('region', { name: 'Decretato' }).textContent).toContain('1 pagamento senza importo');
    const tabella = screen.getByRole('table', { name: /Elenco operativo dei pagamenti/ });
    expect(within(tabella).getByText('Pagata (domanda chiusa)')).toBeTruthy();
    expect(screen.getByText('Perimetro: ADA del tuo profilo')).toBeTruthy();
    await userEvent.click(within(tabella).getByRole('row', { name: /pagamento D84-2/ }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).queryByRole('link', { name: 'Apri la domanda' })).toBeNull();
    expect(within(dialogo).getByText(/La domanda è chiusa/)).toBeTruthy();
  });

  it('nessuna violazione axe', async () => {
    servi();
    const { container } = renderPagina(ElencoPagamenti, '/elenco-operativo/pagamenti');
    await screen.findByRole('table', { name: /Elenco operativo dei pagamenti/ });
    await expectNoA11yViolations(container);
  });
});

describe('RA004: scheda completa della domanda (TX-0058)', () => {
  it('h1 dalla denominazione, schede, responsabile non esposto (OP-008)', async () => {
    servi();
    server.use(http.get('*/api/elenco-operativo/domande/:tipo/:codice', () => HttpResponse.json(DETTAGLIO)));
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    expect(await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' })).toBeTruthy();
    expect((await screen.findByRole('region', { name: 'Pagato' })).textContent).toContain("quota sull'ammesso: 62,5 %");
    await userEvent.click(screen.getByRole('tab', { name: 'Determine (1)' }));
    const tabella = await screen.findByRole('table', { name: /^Determine valide della domanda, dalla più recente/ });
    expect(within(tabella).getByText("riservato ai profili dell'area procedurale")).toBeTruthy();
    await userEvent.click(screen.getByRole('tab', { name: 'Anomalie (0)' }));
    expect(await screen.findByText('Nessuna anomalia presente per questa domanda.')).toBeTruthy();
  });

  it('404: stesso messaggio per inesistente, chiusa o fuori perimetro', async () => {
    servi();
    server.use(http.get('*/api/elenco-operativo/domande/:tipo/:codice', () => HttpResponse.json(problema(404, 'NOT_FOUND'), { status: 404 })));
    renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/SOSTEGNO/04230000099');
    expect(await screen.findByRole('heading', { level: 1, name: 'Domanda non disponibile' })).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain('non esiste, è chiusa oppure è fuori dal tuo perimetro');
  });

  it('nessuna violazione axe', async () => {
    servi();
    server.use(http.get('*/api/elenco-operativo/domande/:tipo/:codice', () => HttpResponse.json(DETTAGLIO)));
    const { container } = renderPagina(PaginaScheda, '/elenco-operativo/domande/:tipo/:codiceABarre', '/elenco-operativo/domande/PAGAMENTO/54230000001');
    await screen.findByRole('heading', { level: 1, name: 'COOPERATIVA VERDI' });
    await expectNoA11yViolations(container);
  });
});

describe('RA003: dai report del finanziario all elenco gia filtrato sulla selezione', () => {
  it("l'indirizzo dei link del finanziario arriva al server cosi' com'e', coi chip della selezione", async () => {
    const richieste = servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?anno=2025&annualita=PRIMA&intervento=SRA01&presentata=true');
    const barra = await screen.findByRole('region', { name: 'Filtri attivi' });
    expect(await within(barra).findByText(/SRA01 Produzione integrata/)).toBeTruthy();
    expect(within(barra).getByText(/Prima annualità/)).toBeTruthy();
    expect(within(barra).getByText(/solo le presentate/)).toBeTruthy();
    await waitFor(() => expect(richieste).toContain('domande?anno=2025&annualita=PRIMA&intervento=SRA01&presentata=true'));
    expect(richieste).toContain('sinottico?anno=2025&annualita=PRIMA&intervento=SRA01&presentata=true');
  });

  it('dai report procedurali per stato: le chiavi dei report arrivano al server, con un chip ciascuna (D-02 Rev. 2)', async () => {
    const richieste = servi();
    const ricerca = 'intervento=SRD01&statoSostegno=DECADENZA_TOTALE&statoPagamento=RILASCIATO&voceProgrammazione=AMMESSA';
    renderPagina(ElencoDomande, '/elenco-operativo/domande', `/elenco-operativo/domande?${ricerca}`);
    const barra = await screen.findByRole('region', { name: 'Filtri attivi' });
    expect(await within(barra).findByText(/DECADENZA TOTALE/)).toBeTruthy();
    expect(within(barra).getByText(/AMMESSA/)).toBeTruthy();
    await waitFor(() => expect(richieste).toContain(`domande?${ricerca}`));
    expect(richieste).toContain(`sinottico?${ricerca}`);
  });

  it("le chiavi dei report procedurali arrivano anche all'elenco dei pagamenti", async () => {
    const richieste = servi();
    renderPagina(ElencoPagamenti, '/elenco-operativo/pagamenti', '/elenco-operativo/pagamenti?voceProgrammazione=AMMESSA&esito=PAGATA');
    await waitFor(() => expect(richieste).toContain('pagamenti?esito=PAGATA&voceProgrammazione=AMMESSA'));
  });

  it('i parametri non dichiarati dello uiplan non passano al server', async () => {
    const richieste = servi();
    renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01&inventato=1&decreto=D84');
    await waitFor(() => expect(richieste).toContain('domande?intervento=SRA01'));
    expect(richieste.some((r) => r.includes('inventato') || r.includes('decreto'))).toBe(false);
  });
});

describe("RA005: esportazione dell'elenco filtrato (CSV e XLSX dal backend)", () => {
  it("il file ha i filtri e l'ordinamento della pagina, senza pagina e dimensione, e il nome della transazione", async () => {
    servi();
    const esportazioni: Array<{ percorso: string; xrw: string | null }> = [];
    server.use(
      http.get('*/api/elenco-operativo/domande/:formato', ({ request, params }) => {
        if (params.formato !== 'csv' && params.formato !== 'xlsx') return undefined;
        const u = new URL(request.url);
        esportazioni.push({ percorso: `${u.pathname}${u.search}`, xrw: request.headers.get('X-Requested-With') });
        return new HttpResponse('a;b', { headers: { 'Content-Type': 'text/csv' } });
      }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderPagina(ElencoDomande, '/elenco-operativo/domande', '/elenco-operativo/domande?intervento=SRA01&pagina=2&dimensione=50&ordina=cuaa%3Adesc');
    await userEvent.click(await screen.findByRole('button', { name: "Scarica l'elenco delle domande in CSV" }));
    await waitFor(() => expect(clic).toHaveBeenCalled());
    expect(esportazioni).toEqual([{ percorso: '/api/elenco-operativo/domande/csv?intervento=SRA01&ordina=cuaa:desc', xrw: 'XMLHttpRequest' }]);
    expect((clic.mock.contexts.at(-1) as HTMLAnchorElement).download).toMatch(/tx-0056\.csv$/);
    clic.mockRestore();
  });
});
