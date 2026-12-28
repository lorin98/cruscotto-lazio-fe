// Pagina /procedurale (green-fe step7): describe taggati coi REQ della route (RF024..RF029), dati dagli scenari del
// backend (fixture del procedurale) con letture che rispondono ai parametri della query, MSW seminato con
// onUnhandledRequest 'error' (ogni lettura e' dichiarata qui), axe-core diretto. ECharts e' il grafico finto del setup:
// i clic sulle barre sono quelli del dato disegnato. Dalla revisione del procedurale del 22/12/2026 (wireframe approvato il
// 24/12/2026): cinque KPI (P1, "Importo richiesto" col suo riquadro) e, al posto dei grafici per stato, due card di sintesi
// degli stati col pulsante verso la pagina degli stati (P2, scelta D5).
import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { graficoDi, tabellaDi, trovaCard } from '../../../shared/testing/card-grafico';
import { clicSulCodice } from '../../../shared/testing/grafico-finto';
import { problema, trattenuta } from '../../../shared/testing/msw';
import { renderPagina } from '../../../shared/testing/render-pagina';
import { VALORI, ammessePer, riepilogoPer, statiPer } from '../../../features/procedurale/testing/fixture';
import { lettureProcedurale } from '../../../features/procedurale/testing/letture';
import type { Basi } from '../../../features/procedurale/testing/letture';
import Pagina from './page';

const PERCORSO = '/procedurale';
const TITOLO = 'Procedurale: panoramica';
const testo = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');
const profilo = (roles: string[]) =>
  server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', profile: 'consultazione', roles } })));

function servi(basi?: Basi) {
  const { handlers, lette } = lettureProcedurale(basi);
  server.use(...handlers);
  return lette;
}

const apri = (indirizzo = PERCORSO) => renderPagina(Pagina, PERCORSO, indirizzo);
const h1 = () => screen.getByRole('heading', { level: 1, name: TITOLO });
const dove = (router: ReturnType<typeof apri>['router']) => `${router.state.location.pathname}${router.state.location.search}`;
/** La card di sintesi degli stati di un tipo (scelta D5): una sezione col titolo, che arriva coi dati di TX-0027 o TX-0028. */
const sintesi = (tipo: 'sostegno' | 'pagamento') => screen.findByRole('region', { name: `Stati delle domande di ${tipo}` });

describe('RF024: filtri dei report procedurali e ultimo dato sincronizzato (TX-0024)', () => {
  it('le quattro letture coi filtri dell indirizzo, una sola dei valori; un solo h1 col focus; nessuna violazione axe', async () => {
    const lette = servi();
    const { container } = apri(`${PERCORSO}?intervento=SRD01&os=OS4`);
    await sintesi('sostegno');
    await trovaCard('Importo richiesto e contributo ammesso per intervento');
    await trovaCard('Domande per stato area programmazione');
    for (const l of [lette.ammesse, lette.sostegno, lette.pagamento, lette.riepilogo]) expect(l).toEqual(['?intervento=SRD01&os=OS4']);
    expect([lette.filtri, lette.statiArea]).toEqual([1, 1]);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(document.activeElement).toBe(h1());
    expect(document.title).toBe('Panoramica - Procedurale - Cruscotto CSR 2023-2027');
    await expectNoA11yViolations(container);
  });

  it('Applica i filtri dal pannello della barra: l indirizzo, le letture coi filtri nuovi, il focus torna al bottone Filtri', async () => {
    const lette = servi();
    const { router } = apri();
    await sintesi('sostegno');
    await userEvent.click(screen.getByRole('button', { name: /^Filtri/ }));
    const pannello = await screen.findByRole('dialog', { name: 'Filtri dei report procedurali' });
    await userEvent.click(within(pannello).getByRole('button', { name: 'OS5' }));
    await userEvent.click(within(pannello).getByRole('button', { name: 'Applica i filtri' }));
    await waitFor(() => expect(router.state.location.search).toBe('?os=OS5'));
    await waitFor(() => expect(lette.sostegno.at(-1)).toBe('?os=OS5'));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Filtri/ })));
  });

  it("Anno di raccolta (revisioni del 28/12/2026): voci da TX-0024 anniRaccolta con la regola, l'anno in tutte le letture e nel chip", async () => {
    const lette = servi();
    const { router } = apri();
    await sintesi('sostegno');
    await userEvent.click(screen.getByRole('button', { name: /^Filtri/ }));
    const pannello = await screen.findByRole('dialog', { name: 'Filtri dei report procedurali' });
    expect(within(pannello).getAllByRole('checkbox', { name: /^20\d\d$/ })).toHaveLength(2);
    expect(within(pannello).getByText(/^Campagna della domanda \(per le domande di sostegno NO SIGC/)).toBeTruthy();
    await userEvent.click(within(pannello).getByRole('checkbox', { name: '2025' }));
    await userEvent.click(within(pannello).getByRole('button', { name: 'Applica i filtri' }));
    await waitFor(() => expect(router.state.location.search).toBe('?anno=2025'));
    for (const l of [lette.ammesse, lette.sostegno, lette.pagamento, lette.riepilogo]) await waitFor(() => expect(l.at(-1)).toBe('?anno=2025'));
    expect(screen.getByRole('button', { name: 'Togli il filtro Anno di raccolta 2025' })).toBeTruthy();
  });

  it('TX-0024 in errore: lo stato dei valori con Riprova e la pill "non disponibile"; sparito col Riprova, il focus va sul titolo', async () => {
    let tentativi = 0;
    servi();
    server.use(
      http.get('*/api/procedurale/filtri', () => {
        tentativi += 1;
        return tentativi === 1 ? HttpResponse.json(problema(503, 'CAPACITA_ESAURITA'), { status: 503 }) : HttpResponse.json(VALORI);
      }),
    );
    apri(`${PERCORSO}?intervento=SRD01`);
    const stato = (await screen.findByText(/^Valori dei filtri non disponibili: /)).closest('[role="status"]') as HTMLElement;
    expect(screen.getByText('Ultimo dato sincronizzato: non disponibile')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Togli il filtro Intervento SRD01' })).toBeTruthy();
    await sintesi('sostegno');
    await userEvent.click(within(stato).getByRole('button', { name: 'Riprova' }));
    await waitFor(() => expect(screen.queryByText(/^Valori dei filtri non disponibili: /)).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(h1()));
    expect(screen.getByRole('button', { name: /^Ultimo dato sincronizzato: dati al 02\/03\/2026/ })).toBeTruthy();
  });

  // review step9 del 24/12/2026, J6: la famiglia scelta per intero e' un solo chip anche nel procedurale (F1), con le voci di TX-0024
  it('una famiglia scelta per intero (SRD01 e SRD02) e un solo chip "Famiglia SRD"; togliendolo si tolgono tutti i suoi interventi', async () => {
    const lette = servi();
    const { router } = apri(`${PERCORSO}?intervento=SRD01&intervento=SRD02&os=OS4`);
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    const chip = await within(barra).findByRole('button', { name: 'Togli il filtro Famiglia SRD tutti gli interventi (2)' });
    expect(within(barra).queryByRole('button', { name: /^Togli il filtro Intervento SRD0[12]$/ })).toBeNull();
    expect(within(barra).getByRole('button', { name: 'Togli il filtro OS OS4' })).toBeTruthy();
    await userEvent.click(chip);
    await waitFor(() => expect(dove(router)).toBe(`${PERCORSO}?os=OS4`));
    await waitFor(() => expect(lette.ammesse.at(-1)).toBe('?os=OS4'));
  });

  it('senza il grant di TX-0024 le voci degli interventi non ci sono: i chip della famiglia restano singoli', async () => {
    profilo(['csr.tx-0025.read', 'csr.tx-0026.read', 'csr.tx-0027.read', 'csr.tx-0028.read', 'csr.tx-0029.read']);
    servi();
    apri(`${PERCORSO}?intervento=SRD01&intervento=SRD02`);
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    expect(await within(barra).findByRole('button', { name: 'Togli il filtro Intervento SRD01' })).toBeTruthy();
    expect(within(barra).getByRole('button', { name: 'Togli il filtro Intervento SRD02' })).toBeTruthy();
    expect(within(barra).queryByRole('button', { name: /^Togli il filtro Famiglia/ })).toBeNull();
  });

  it('senza il grant di TX-0024: nessuna lettura dei valori ne pill "Dati al"; il pannello propone i codici della risposta', async () => {
    profilo(['csr.tx-0025.read', 'csr.tx-0026.read', 'csr.tx-0027.read', 'csr.tx-0028.read', 'csr.tx-0029.read']);
    const lette = servi();
    apri();
    await trovaCard('Importo richiesto e contributo ammesso per intervento');
    expect(lette.filtri).toBe(0);
    expect(screen.queryByRole('button', { name: /^Ultimo dato sincronizzato/ })).toBeNull();
    expect(screen.queryByText(/^Valori dei filtri non disponibili/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /^Filtri/ }));
    const pannello = await screen.findByRole('dialog', { name: 'Filtri dei report procedurali' });
    expect(within(pannello).getByRole('checkbox', { name: 'SRD01' })).toBeTruthy();
  });
});

describe('RF025: filtro per stato domanda area programmazione (TX-0025)', () => {
  it('lo stato dell indirizzo va in tutte le letture e nel chip con la descrizione di TX-0025; tolto il chip le letture ripartono', async () => {
    const lette = servi();
    apri(`${PERCORSO}?stato=AMMESSA&stato=SENZA_STATO`);
    await sintesi('sostegno');
    expect(lette.ammesse).toEqual(['?stato=AMMESSA&stato=SENZA_STATO']);
    expect(lette.riepilogo).toEqual(['?stato=AMMESSA&stato=SENZA_STATO']);
    await userEvent.click(await screen.findByRole('button', { name: 'Togli il filtro Stato area programmazione Senza stato area programmazione' }));
    await waitFor(() => expect(lette.ammesse.at(-1)).toBe('?stato=AMMESSA'));
    await waitFor(() => expect(lette.pagamento.at(-1)).toBe('?stato=AMMESSA'));
  });

  it('un valore di stato fuori formato nell indirizzo non arriva alle letture ne diventa un chip', async () => {
    const lette = servi();
    apri(`${PERCORSO}?stato=%3Cscript%3E&intervento=SRD01`);
    await sintesi('sostegno');
    expect(lette.ammesse).toEqual(['?intervento=SRD01']);
    expect(screen.queryByRole('button', { name: /^Togli il filtro Stato area programmazione/ })).toBeNull();
  });

  it('il clic su una barra dello stato area programmazione filtra la pagina per quello stato (scelta 3)', async () => {
    const lette = servi();
    const { router } = apri(`${PERCORSO}?intervento=SRD01`);
    clicSulCodice(graficoDi(await trovaCard('Domande per stato area programmazione')), 'REVOCATA');
    await waitFor(() => expect(router.state.location.search).toBe('?intervento=SRD01&stato=REVOCATA'));
    await waitFor(() => expect(lette.sostegno.at(-1)).toBe('?intervento=SRD01&stato=REVOCATA'));
    expect(await screen.findByRole('button', { name: 'Togli il filtro Stato area programmazione Revocata' })).toBeTruthy();
  });
});

describe('RF026: domande ammesse, atto di concessione e contributo nella panoramica (TX-0026)', () => {
  it('i cinque KPI dal totale del backend (mai sommati nel browser), col link delle ammesse verso l elenco', async () => {
    servi();
    const corpo = ammessePer(new URLSearchParams());
    server.use(http.get('*/api/procedurale/domande-ammesse', () => HttpResponse.json({ ...corpo, totale: { ...corpo.totale, domandeAmmesse: 7 } })));
    apri();
    const ammesse = await screen.findByRole('region', { name: 'Domande ammesse' });
    expect(testo(ammesse.textContent)).toContain('7');
    expect(within(ammesse).getByRole('link', { name: "Apri nell'elenco operativo le domande ammesse" }).getAttribute('href')).toBe('/elenco-operativo/domande?voceProgrammazione=AMMESSA');
    expect(testo(screen.getByRole('region', { name: 'Domande con atto di concessione' }).textContent)).toContain('Non disponibile: fonte atto di concessione non attiva');
    expect(testo(screen.getByRole('region', { name: 'Interventi attivati' }).textContent)).toContain('2 su 3');
    // P1 del 22/12/2026: l'importo richiesto ha il suo riquadro, fra l'atto e il contributo
    expect(corpo.totale?.importoRichiesto?.valore).toBe(1500);
    expect(testo(screen.getByRole('region', { name: 'Importo richiesto' }).textContent)).toContain('Importo richiesto1.500,00 €');
    const kpi = screen.getAllByRole('region').filter((r) => r.classList.contains('ui-kpi')).map((r) => r.getAttribute('aria-label'));
    expect(kpi).toEqual(['Domande ammesse', 'Domande con atto di concessione', 'Importo richiesto', 'Contributo ammesso', 'Interventi attivati']);
  });

  it('contributo ammesso: la nota dice gli interventi con domande ammesse senza contributo, che il totale non comprende (D1)', async () => {
    servi();
    apri();
    const contributo = await screen.findByRole('region', { name: 'Contributo ammesso' });
    // SRA01 ha una domanda ammessa senza contributo (SC-PC_AMMESSE): il totale del backend somma i soli valorizzati
    expect(testo(contributo.textContent)).toContain('manca il contributo di 1 intervento (SRA01)');
    // con un filtro che lascia fuori SRA01 la nota non c'e'
    const solo = apri(`${PERCORSO}?intervento=SRD01`);
    const filtrato = (await within(solo.container).findAllByRole('region', { name: 'Contributo ammesso' }))[0];
    // il contributo dice la quota del richiesto, senza ripeterne l'importo (P1)
    await waitFor(() => expect(testo(filtrato.textContent)).toContain('del richiesto'));
    expect(testo(filtrato.textContent)).not.toContain('su importo richiesto');
    expect(testo(filtrato.textContent)).not.toContain('manca il contributo');
  });

  it('il clic su una barra degli importi apre il dettaglio dell intervento con lo stato della pagina', async () => {
    servi();
    const { router } = apri(`${PERCORSO}?stato=AMMESSA`);
    clicSulCodice(graficoDi(await trovaCard('Importo richiesto e contributo ammesso per intervento')), 'SRD01');
    await waitFor(() => expect(dove(router)).toBe('/procedurale/interventi/SRD01?stato=AMMESSA'));
  });

  it('senza il grant dell elenco (TX-0056) nessun link; col solo TX-0026 le sole sezioni delle ammesse, nessuna altra lettura', async () => {
    profilo(['csr.tx-0024.read', 'csr.tx-0026.read']);
    const lette = servi();
    apri();
    const ammesse = await screen.findByRole('region', { name: 'Domande ammesse' });
    expect(within(ammesse).queryByRole('link')).toBeNull();
    await trovaCard('Importo richiesto e contributo ammesso per intervento');
    expect(screen.queryByRole('region', { name: 'Stati delle domande di sostegno' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Domande per stato area programmazione' })).toBeNull();
    expect([lette.sostegno, lette.pagamento, lette.riepilogo]).toEqual([[], [], []]);
    expect(lette.statiArea).toBe(0);
  });
});

describe('RF027 e RF028: stati delle domande di sostegno e di pagamento nella panoramica (TX-0027, TX-0028)', () => {
  it('le due card di sintesi (scelta D5): totale e di cui non rilasciate in una frase, la fonte senza valori detta (mai 0), il pulsante apre la pagina degli stati coi filtri', async () => {
    servi();
    const { router, container } = apri(`${PERCORSO}?intervento=SRD01&stato=AMMESSA&stato=REVOCATA`);
    const sostegno = await sintesi('sostegno');
    expect(testo(sostegno.textContent)).toMatch(/\d+ domande? di sostegno, di cui non rilasciate: non disponibile \(fonte non attiva\)\./);
    // niente grafico ne' file nella panoramica: sono nella pagina degli stati
    expect(sostegno.hasAttribute('data-card-grafico')).toBe(false);
    expect(within(sostegno).queryByRole('button', { name: /^Scarica / })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Domande di sostegno per stato' })).toBeNull();
    const pagamento = await sintesi('pagamento');
    expect(testo(pagamento.textContent)).toContain('(CSR-DP)');
    expect(within(pagamento).getByRole('link', { name: 'Apri gli stati delle domande di pagamento' }).getAttribute('href')).toBe('/procedurale/stati-pagamento?intervento=SRD01&stato=AMMESSA&stato=REVOCATA');
    await expectNoA11yViolations(container);
    await userEvent.click(within(sostegno).getByRole('link', { name: 'Apri gli stati delle domande di sostegno' }));
    await waitFor(() => expect(dove(router)).toBe('/procedurale/stati-sostegno?intervento=SRD01&stato=AMMESSA&stato=REVOCATA'));
  });

  it('nessuna domanda del tipo per i filtri: lo stato vuoto con Modifica i filtri; cambiati i filtri il focus va sul titolo', async () => {
    servi();
    const { router } = apri(`${PERCORSO}?intervento=SRA01`);
    const vuoto = (await screen.findByText('Nessuna domanda di pagamento CSR-DP per i filtri scelti.')).closest('[role="status"]') as HTMLElement;
    await sintesi('sostegno');
    await userEvent.click(within(vuoto).getByRole('button', { name: 'Modifica i filtri' }));
    const pannello = await screen.findByRole('dialog', { name: 'Filtri dei report procedurali' });
    await userEvent.click(within(pannello).getByRole('button', { name: 'Azzera' }));
    // Azzera applica subito e chiude il pannello (note di revisione del 17/11/2026, punto 1): niente "Applica"
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(router.state.location.search).toBe(''));
    // il bottone che aveva aperto il pannello sparisce con lo stato vuoto: il focus va sul titolo della pagina
    await waitFor(() => expect(document.activeElement).toBe(h1()));
    await sintesi('pagamento');
  });
});

describe('RF029: stato area programmazione dal riepilogo per intervento nella panoramica (TX-0029)', () => {
  it('la tabella equivalente apre nell elenco le domande di ogni stato coi filtri della pagina; il totale del backend', async () => {
    servi();
    apri(`${PERCORSO}?intervento=SRD01`);
    const t = await tabellaDi(await trovaCard('Domande per stato area programmazione'));
    expect(within(t).getByRole('link', { name: "Apri nell'elenco operativo la domanda con stato area programmazione Revocata (fuori catalogo)" }).getAttribute('href')).toBe(
      '/elenco-operativo/domande?voceProgrammazione=REVOCATA&intervento=SRD01',
    );
    expect(within(within(t).getByRole('row', { name: /^Presentata/ })).queryByRole('link')).toBeNull();
    expect(testo(within(t).getByRole('row', { name: /^Totale/ }).textContent)).toBe('Totale6');
  });

  it('uno stato osservato col codice fuori dal formato dell indirizzo: la tabella dice che non si apre, il clic non filtra la pagina', async () => {
    servi();
    // il backend accetta i codici osservati come sono nel database: qui uno accentato
    const accentato = (r: ReturnType<typeof riepilogoPer>) => {
      const area = r.totale?.statiAreaProgrammazione;
      return { ...r, totale: { ...r.totale, statiAreaProgrammazione: area && { ...area, altriStati: area.altriStati.map((a) => ({ ...a, codice: 'REVOCATÀ', descrizione: 'revocatà' })) } } };
    };
    server.use(http.get('*/api/procedurale/riepilogo', ({ request }) => HttpResponse.json(accentato(riepilogoPer(new URL(request.url).searchParams)))));
    const { router } = apri(`${PERCORSO}?intervento=SRD01`);
    const card = await trovaCard('Domande per stato area programmazione');
    clicSulCodice(graficoDi(card), 'REVOCATÀ');
    await new Promise((r) => setTimeout(r, 50));
    expect(router.state.location.search).toBe('?intervento=SRD01');
    const t = await tabellaDi(card);
    expect(testo(within(t).getByRole('row', { name: /^Revocatà/ }).textContent)).toBe("Revocatà (fuori catalogo)1non apribile nell'elenco (codice di stato non esprimibile)");
  });
});

describe('Revisioni del 31/10/2026: filtro SIGC nella panoramica (natura mista, scelta del 01/11/2026; review J-12, J-06)', () => {
  it('col filtro SIGC: ammesse, stati e importi non pertinenti e letti senza filtro; lo stato area programmazione col filtro e i suoi link lo portano', async () => {
    const lette = servi();
    apri(`${PERCORSO}?sigc=true`);
    const area = await trovaCard('Domande per stato area programmazione');
    await waitFor(() => expect(lette.riepilogo).toEqual(['?sigc=true']));
    await waitFor(() => expect([lette.ammesse, lette.sostegno, lette.pagamento].every((l) => l.length > 0)).toBe(true));
    for (const l of [lette.ammesse, lette.sostegno, lette.pagamento]) expect(l.every((q) => !q.includes('sigc'))).toBe(true);
    // la card dell'area e' normale; le altre dicono il motivo
    expect(within(area).queryByText('Non pertinente al filtro SIGC')).toBeNull();
    for (const card of [await sintesi('sostegno'), await sintesi('pagamento'), await trovaCard('Importo richiesto e contributo ammesso per intervento')]) {
      expect(within(card).getAllByText('Non pertinente al filtro SIGC')).toHaveLength(1);
    }
    expect(await screen.findByRole('region', { name: 'Domande ammesse, non pertinente al filtro SIGC' })).toBeTruthy();
    // J-06: i link dello stato area programmazione portano sigc=true
    const links = within(await tabellaDi(area)).getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((l) => new URLSearchParams(l.getAttribute('href')?.split('?')[1]).get('sigc') === 'true')).toBe(true);
    // nelle card non pertinenti nessun controllo nella tabulazione
    // review X-10 della passata 2: prima un every su un array che poteva essere vuoto
    // la card di sintesi: il pulsante verso la pagina degli stati non si attiva (niente href)
    const sostegno = await sintesi('sostegno');
    const corpoSintesi = sostegno.querySelector('.ui-non-pertinente__corpo') as HTMLElement;
    expect(corpoSintesi).not.toBeNull();
    expect(within(corpoSintesi).getByText('Apri gli stati delle domande di sostegno')).toBeTruthy();
    await waitFor(() => expect(corpoSintesi.querySelectorAll('a[href]')).toHaveLength(0));
    // la card col grafico (importi)
    const importi = await trovaCard('Importo richiesto e contributo ammesso per intervento');
    const corpo = importi.querySelector('.ui-non-pertinente__corpo') as HTMLElement;
    expect(corpo).not.toBeNull();
    expect(corpo.querySelectorAll('a[href]')).toHaveLength(0);
    // la tabella dei dati nascosta alla vista c'e' e non prende il focus; nessun altro elemento nella tabulazione
    expect(corpo.querySelector('.visually-hidden .ui-tabella-contenitore')?.getAttribute('tabindex')).toBe('-1');
    const tabulabili = corpo.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
    expect(tabulabili).toHaveLength(0);
  });

  it('col filtro NO SIGC: tutte le letture con sigc=false, nessuna card non pertinente; il link delle ammesse porta sigc=false', async () => {
    const lette = servi();
    const corpo = ammessePer(new URLSearchParams());
    server.use(http.get('*/api/procedurale/domande-ammesse', () => HttpResponse.json({ ...corpo, totale: { ...corpo.totale, domandeAmmesse: 7 } })));
    apri(`${PERCORSO}?sigc=false`);
    const ammesse = await screen.findByRole('region', { name: 'Domande ammesse' });
    await waitFor(() => expect([lette.sostegno, lette.pagamento, lette.riepilogo].every((l) => l.length > 0)).toBe(true));
    for (const l of [lette.sostegno, lette.pagamento, lette.riepilogo]) expect(l).toEqual(['?sigc=false']);
    expect(screen.queryByText(/^Non pertinente al filtro/)).toBeNull();
    expect(within(ammesse).getByRole('link', { name: "Apri nell'elenco operativo le domande ammesse" }).getAttribute('href')).toBe('/elenco-operativo/domande?voceProgrammazione=AMMESSA&sigc=false');
  });
});

describe('RF024: stati della panoramica (caricamento, errore, vuoto, perimetro)', () => {
  it('caricamento: lo scheletro della sezione con aria-live, le altre sezioni intanto ci sono; poi i dati', async () => {
    const t = trattenuta();
    servi();
    server.use(
      http.get('*/api/procedurale/stati-sostegno', async ({ request }) => {
        await t.attesa;
        return HttpResponse.json(statiPer('SOSTEGNO', new URL(request.url).searchParams));
      }),
    );
    apri();
    await sintesi('pagamento');
    expect(screen.getAllByText('Caricamento in corso…')[0].closest('[role="status"]')?.getAttribute('aria-live')).toBe('polite');
    await act(async () => t.libera());
    await sintesi('sostegno');
  });

  it('errore di una lettura: un solo avviso della pagina dal problem-type con Riprova; le altre sezioni restano', async () => {
    let tentativi = 0;
    servi();
    server.use(
      http.get('*/api/procedurale/domande-ammesse', ({ request }) => {
        tentativi += 1;
        return tentativi === 1 ? HttpResponse.json(problema(403, 'ACCESSO_NEGATO'), { status: 403 }) : HttpResponse.json(ammessePer(new URL(request.url).searchParams));
      }),
    );
    apri();
    const avviso = await screen.findByRole('alert');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(avviso.textContent).not.toContain('403');
    await sintesi('sostegno');
    expect(screen.queryByRole('region', { name: 'Domande ammesse' })).toBeNull();
    await userEvent.click(within(avviso).getByRole('button', { name: 'Riprova' }));
    expect(await screen.findByRole('region', { name: 'Domande ammesse' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('vuoto: nessun intervento per i filtri (un obiettivo senza interventi), senza errori', async () => {
    servi();
    apri(`${PERCORSO}?os=OS9`);
    expect(await screen.findByText('Nessun intervento per i filtri scelti.')).toBeTruthy();
    expect(await screen.findByText('Nessuna domanda di sostegno per i filtri scelti.')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Domande ammesse' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('perimetro ADA (inattivo col catalogo rev. 5): gli interventi del perimetro ufficiale con le domande a zero; KPI a 0, le domande dicono la propria area', async () => {
    servi();
    // la risposta del profilo ADA senza domande nella sua ADA: tutti gli interventi, con zero domande
    const zero = new URLSearchParams('stato=DECADENZA_TOTALE');
    server.use(
      http.get('*/api/procedurale/domande-ammesse', () => HttpResponse.json({ ...ammessePer(zero), perimetro: 'ADA' })),
      http.get('*/api/procedurale/stati-sostegno', () => HttpResponse.json({ ...statiPer('SOSTEGNO', zero), perimetro: 'ADA' })),
      http.get('*/api/procedurale/stati-pagamento', () => HttpResponse.json({ ...statiPer('PAGAMENTO', zero), perimetro: 'ADA' })),
      http.get('*/api/procedurale/riepilogo', () => HttpResponse.json({ ...riepilogoPer(zero), perimetro: 'ADA' })),
    );
    apri();
    expect(testo((await screen.findByRole('region', { name: 'Domande ammesse' })).textContent)).toMatch(/^Domande ammesse0/);
    expect(testo(screen.getByRole('region', { name: 'Interventi attivati' }).textContent)).toContain('0 su 3');
    await trovaCard('Importo richiesto e contributo ammesso per intervento');
    expect(await screen.findByText('Nessuna domanda di sostegno nella tua area (perimetro ADA).')).toBeTruthy();
    expect(screen.getByText('Nessuna domanda di pagamento CSR-DP nella tua area (perimetro ADA).')).toBeTruthy();
    expect(screen.queryByText(/^Nessun intervento/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    const pill = within(screen.getByRole('region', { name: 'Filtri attivi' })).getByText(/^Perimetro: .* \(solo le domande della tua ADA\)$/);
    expect(pill.className).toContain('ui-pill--evidenza');
  });

  it('perimetro ADA e filtri senza interventi: il vuoto degli interventi parla dei filtri, non dell area (wireframe approvato)', async () => {
    servi();
    server.use(http.get('*/api/procedurale/domande-ammesse', ({ request }) => HttpResponse.json({ ...ammessePer(new URL(request.url).searchParams), perimetro: 'ADA' })));
    apri(`${PERCORSO}?os=OS9`);
    expect(await screen.findByText('Nessun intervento per i filtri scelti.')).toBeTruthy();
    expect(screen.queryByText(/nella tua area/)).toBeNull();
  });
});
