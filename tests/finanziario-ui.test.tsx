import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import type { ComponentType, ReactElement } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { JsonBodyType } from 'msw';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import type { EChartsOption } from 'echarts';
import { server } from '../src/shared/api/mock/server';
import { AUTH_STATUS_QUERY_KEY } from '../src/shared/api/auth/auth-status';
import { expectNoA11yViolations } from '../src/shared/testing/axe';
import { trovaCard } from '../src/shared/testing/card-grafico';
import { clicSu, graficiVivi } from '../src/shared/testing/grafico-finto';
import type { GraficoFinto } from '../src/shared/testing/grafico-finto';
import { problema, rispondi } from '../src/shared/testing/msw';
import { clientDiTest, renderConQuery } from '../src/shared/testing/render';
import {
  AvanzamentoReport,
  CercaIntervento,
  ContestoFiltri,
  DettaglioIntervento,
  DomandeReport,
  DotazioneReport,
  PannelloFiltri,
  Panoramica,
  RiepilogoReport,
  RiservaReport,
  SigcReport,
  UltimoAggiornamento,
} from '../src/features/finanziario';
import type { Filtri } from '../src/features/finanziario';
import { graficoQuotaFeasr } from '../src/features/finanziario/lib/grafici';
import * as F from '../src/features/finanziario/testing/fixture';
import { senzaLinkElenco } from '../src/features/finanziario/testing/tabelle';
import { tabellaDelRiepilogo } from '../src/features/finanziario/testing/riepilogo';

// Test dei componenti del finanziario nella UI v2 (ADR 0027): card con grafico ECharts (sostituito nei test dal grafico
// finto di shared/testing) e tabella equivalente, KPI, pannelli laterali react-aria, tabella interattiva.

type Client = ReturnType<typeof clientDiTest>;

const testo = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');
const nessunaAzione = () => {};
const euro = (valore: number) => ({ valore, motivo: null, fonte: null });
const ZERO = euro(0);
const VUOTO_INTERVENTI = 'Nessun intervento per i filtri scelti. Modifica i filtri.';
const NON_DISPONIBILE_PROFILO = 'Sezione non disponibile per il tuo profilo.';

// Profilo ridotto (gate di UX R-09): /auth/status con i soli grant indicati.
const profilo = (...roles: string[]) =>
  server.use(http.get('*/auth/status', () => HttpResponse.json({ authenticated: true, user: { username: 'U', roles } })));
// Letture partite verso un path (in corso o concluse), lette dalla cache di React Query: deterministico, non dipende da
// quando MSW serve la richiesta.
const letture = (client: Client, path: string) =>
  client
    .getQueryCache()
    .getAll()
    .filter((q) => q.queryKey[0] === path && (q.state.fetchStatus !== 'idle' || q.state.dataUpdateCount > 0 || q.state.errorUpdateCount > 0));
const lettaConSuccesso = (client: Client, path: string) => letture(client, path).some((q) => q.state.status === 'success');
const sessioneLetta = (client: Client) => waitFor(() => expect(client.getQueryState(AUTH_STATUS_QUERY_KEY)?.status).toBe('success'));
// una risposta trattenuta finche' il test non la rilascia
function trattenuta(path: string, corpo: JsonBodyType) {
  let rilascia = () => {};
  const attesa = new Promise<void>((r) => (rilascia = r));
  server.use(
    http.get(`*${path}`, async () => {
      await attesa;
      return HttpResponse.json(corpo);
    }),
  );
  return () => act(async () => rilascia());
}
// lascia arrivare a React le notifiche della cache (notifyManager le pianifica su un timer a 0)
const notifiche = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));

// Router in memoria (come shared/testing/render-pagina.tsx): il componente sta su ogni indirizzo non previsto, il
// dettaglio dell'intervento e la pagina SIGC sono segnaposti; i test di navigazione guardano router.state.
function conRouter(ui: ReactElement, indirizzo = '/prova', client: Client = clientDiTest()) {
  const router = createMemoryRouter(
    [
      { path: '/finanziario/interventi/:codice', element: <p>pagina del dettaglio</p> },
      { path: '/finanziario/sigc', element: <p>pagina SIGC</p> },
      { path: '*', element: ui },
    ],
    { initialEntries: [indirizzo] },
  );
  return { ...renderConQuery(<RouterProvider router={router} />, client), router };
}
const indirizzo = (router: ReturnType<typeof createMemoryRouter>) => `${router.state.location.pathname}${router.state.location.search}`;

// Report reso con filtri che cambiano (rerender, come quando la pagina applica altri filtri): stesso QueryClient, quindi
// i filtri gia' letti restano in cache; router in memoria perche' i report navigano al dettaglio.
function conFiltriVariabili(Report: ComponentType<{ filtri: Filtri }>, filtri: Filtri) {
  const client = clientDiTest();
  const ui = (f: Filtri) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Report filtri={f} />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const resa = render(ui(filtri));
  return { ...resa, cambiaFiltri: (f: Filtri) => resa.rerender(ui(f)) };
}

// Grafico finto montato nella card con quel titolo (h2 o h3 della CardGrafico).
function graficoDi(titolo: string): GraficoFinto {
  const g = graficiVivi().find((x) => x.el.closest('section')?.querySelector('h2, h3')?.textContent === titolo);
  if (!g) throw new Error(`nessun grafico montato nella card "${titolo}"`);
  return g;
}
const ultimeOpzioni = (g: GraficoFinto) => g.opzioni[g.opzioni.length - 1] as EChartsOption;
const descrizione = (g: GraficoFinto) => (ultimeOpzioni(g).aria as { label?: { description?: string } } | undefined)?.label?.description ?? '';
const card = (titolo: string) => screen.getByRole('region', { name: titolo });
// Testo di una regione (KPI o sezione): attende il contenuto, perche' finche' si legge il profilo la stessa regione puo'
// essere il segnaposto di ConGrant (stesso nome, "Caricamento in corso…").
const regioneContiene = (nome: string, atteso: string) =>
  waitFor(() => expect(testo(screen.getByRole('region', { name: nome }).textContent)).toContain(atteso));
const sezioneNonDisponibile = (nome: string) => regioneContiene(nome, NON_DISPONIBILE_PROFILO);
// Mostra la tabella equivalente di una card con il grafico disegnato.
const vediTabella = (titolo: string) => userEvent.click(within(screen.getByRole('group', { name: `Vista di ${titolo}` })).getByRole('button', { name: 'Tabella' }));
// Valore accanto all'intestazione di riga di una tabella voce/valore.
// il valore della voce, senza il link di drill-down verso l'elenco operativo che la cella puo' portare (senzaLinkElenco)
const valoreDi = (tabella: HTMLElement, voce: string) => testo(senzaLinkElenco(within(tabella).getByRole('rowheader', { name: voce }).nextElementSibling));
// Codici delle righe del corpo di una tabella (senza la riga dei totali).
const righeCorpo = (tabella: HTMLElement) => Array.from((tabella as HTMLTableElement).tBodies[0].rows, (r) => r.cells[0].textContent);
// Intestazioni di colonna di una tabella, senza il glifo dell'ordinamento.
const intestazioni = (tabella: HTMLElement) => within(tabella).getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''));
// Cella di una tabella interattiva: la riga per nome (l'etichetta della riga apribile), la colonna per intestazione.
function cella(tabella: HTMLElement, riga: string, colonna: string) {
  const indice = intestazioni(tabella).indexOf(colonna);
  return testo((within(tabella).getByRole('row', { name: riga }) as HTMLTableRowElement).cells[indice].textContent);
}
// Valore e nota di una tessera KPI (l'assenza, se c'e', sta al posto del valore).
// il valore a vista del KPI: la forma compatta, senza il pieno per i lettori di schermo (R09)
const valoreKpi = (nome: string) => {
  const v = screen.getByRole('region', { name: nome }).querySelector('.ui-kpi__valore');
  return testo((v?.querySelector('[aria-hidden="true"]') ?? v)?.textContent);
};
// il valore pieno del KPI per i lettori di schermo (R09, review J-08); undefined se il compatto e' gia' pieno
const pienoKpi = (nome: string) => {
  const p = screen.getByRole('region', { name: nome }).querySelector('.ui-kpi__valore .visually-hidden')?.textContent;
  return p == null ? undefined : testo(p);
};
const notaKpi = (nome: string) => testo(screen.getByRole('region', { name: nome }).querySelector('.ui-kpi__nota')?.textContent);
// La ricerca della tabella interattiva (l'etichetta resta "Cerca nella tabella", il segnaposto dice su cosa si cerca).
const ricerca = () => screen.getByRole('searchbox', { name: 'Cerca nella tabella' }) as HTMLInputElement;

afterEach(() => vi.restoreAllMocks());

describe('PannelloFiltri (pannello laterale dei filtri, TX-0001)', () => {
  // la pagina apre il pannello dalla barra dei filtri, lo chiude con Applica, Chiudi o Esc
  function ConPulsante({ valori, onApplica }: { valori: Filtri; onApplica: (f: Filtri) => void }) {
    const [aperto, setAperto] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setAperto(true)}>
          Apri i filtri
        </button>
        <PannelloFiltri
          aperto={aperto}
          valori={valori}
          onApplica={(f) => {
            onApplica(f);
            setAperto(false);
          }}
          onChiudi={() => setAperto(false)}
        />
      </>
    );
  }
  const apri = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Apri i filtri' }));
    return screen.findByRole('dialog', { name: 'Filtri' });
  };
  const gruppo = (nome: string) => screen.getByRole('group', { name: nome });
  // le caselle degli interventi, senza quelle "Tutta la famiglia" (revisioni del 24/12/2026, F1)
  const caselleInterventi = () => within(gruppo('Intervento')).getAllByRole('checkbox').filter((c) => !c.closest('.ui-opzione--famiglia'));

  it('chiuso non legge TX-0001; aperto mostra gli interventi del backend come caselle e applica la scelta', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const onApplica = vi.fn();
    const client = clientDiTest();
    renderConQuery(<ConPulsante valori={{}} onApplica={onApplica} />, client);
    await notifiche();
    expect(letture(client, '/api/finanziario/filtri')).toHaveLength(0);
    expect(screen.queryByRole('dialog')).toBeNull();
    await apri();
    const sra01 = await screen.findByRole('checkbox', { name: 'SRA01 Intervento di prova A' });
    expect(caselleInterventi()).toHaveLength(2);
    // con poche voci niente ricerca
    expect(screen.queryByRole('searchbox', { name: 'Cerca in Intervento' })).toBeNull();
    await userEvent.click(sra01);
    await userEvent.click(screen.getByRole('checkbox', { name: 'SRA03 Intervento di prova B' }));
    expect(screen.getByText('2 scelti')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Applica i filtri' }));
    expect(onApplica).toHaveBeenCalledWith({ intervento: ['SRA01', 'SRA03'] });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it("senza legame l'azione portante e disabilitata e spiegata, e non si applica anche se nell'indirizzo", async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const onApplica = vi.fn();
    renderConQuery(<ConPulsante valori={{ azione: ['1'], os: ['OS4'] }} onApplica={onApplica} />);
    await apri();
    await screen.findByRole('checkbox', { name: /^SRA01/ });
    expect((gruppo('Azione portante') as HTMLFieldSetElement).disabled).toBe(true);
    expect(screen.getByText("Non disponibile finché nessun intervento è collegato a un'azione portante.")).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Applica i filtri' }));
    expect(onApplica).toHaveBeenCalledWith({ os: ['OS4'] });
  });

  it('Azzera toglie subito tutti i filtri, senza passare da Applica (note di revisione del 17/11/2026, punto 1)', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const onApplica = vi.fn();
    renderConQuery(<ConPulsante valori={{ intervento: ['SRA03'], op: ['OP2'] }} onApplica={onApplica} />);
    await apri();
    const sra03 = (await screen.findByRole('checkbox', { name: /^SRA03/ })) as HTMLInputElement;
    const op2 = within(gruppo('Obiettivo di policy (OP)')).getByRole('button', { name: 'OP2' });
    expect(sra03.checked).toBe(true);
    expect(op2.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Azzera' }));
    // un solo clic: i filtri vuoti arrivano alla pagina, come nell'elenco operativo
    expect(onApplica).toHaveBeenCalledTimes(1);
    expect(onApplica).toHaveBeenCalledWith({});
  });

  it('OG, OS e OP come chip con aria-pressed (codice, o codice e descrizione); selezione multipla, il testo spiega O/E', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const onApplica = vi.fn();
    renderConQuery(<ConPulsante valori={{}} onApplica={onApplica} />);
    await apri();
    await screen.findByRole('checkbox', { name: /^SRA01/ });
    const op = within(gruppo('Obiettivo di policy (OP)')).getAllByRole('button');
    expect(op.map((b) => b.textContent)).toEqual(['OP1', 'OP2', 'OP4', 'OP5']);
    expect(op.every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(within(gruppo('Obiettivo generale (OG)')).getByRole('button').textContent).toBe('OG2');
    expect(within(gruppo('Obiettivo specifico (OS)')).getByRole('button').textContent).toBe('OS4');
    expect(screen.getByText(/Valori dello stesso filtro in alternativa \(O\); filtri diversi insieme \(E\)/)).toBeTruthy();
    await userEvent.click(op[1]);
    await userEvent.click(op[3]);
    expect(op[1].getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(within(gruppo('Obiettivo generale (OG)')).getByRole('button', { name: 'OG2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Applica i filtri' }));
    expect(onApplica).toHaveBeenCalledWith({ og: ['OG2'], op: ['OP2', 'OP5'] });
  });

  it('con piu di 8 interventi compare la ricerca; nessuna corrispondenza e detta', async () => {
    const interventi = Array.from({ length: 10 }, (_, n) => ({ chiave: `SRD${String(n + 1).padStart(2, '0')}`, descrizione: n === 0 ? 'Qualità di prova 1' : `Intervento di prova ${n + 1}` }));
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, interventi }));
    renderConQuery(<ConPulsante valori={{}} onApplica={nessunaAzione} />);
    await apri();
    const cerca = await screen.findByRole('searchbox', { name: 'Cerca in Intervento' });
    expect(caselleInterventi()).toHaveLength(10);
    await userEvent.type(cerca, 'srd07');
    expect(caselleInterventi().map((c) => c.closest('label')?.textContent)).toEqual(['SRD07 Intervento di prova 7']);
    // la stessa ricerca della tabella interattiva: senza maiuscole e accenti
    await userEvent.clear(cerca);
    await userEvent.type(cerca, 'QUALITA');
    expect(caselleInterventi().map((c) => c.closest('label')?.textContent)).toEqual(['SRD01 Qualità di prova 1']);
    await userEvent.clear(cerca);
    await userEvent.type(cerca, 'nessuno');
    expect(within(gruppo('Intervento')).queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.getByText('Nessuna voce corrisponde alla ricerca.')).toBeTruthy();
  });

  it('Chiudi ed Esc non applicano; alla riapertura la bozza riparte dai filtri applicati e il focus torna al pulsante', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const onApplica = vi.fn();
    renderConQuery(<ConPulsante valori={{}} onApplica={onApplica} />);
    await apri();
    await userEvent.click(await screen.findByRole('checkbox', { name: /^SRA01/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Chiudi: Filtri' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Apri i filtri' })));
    await apri();
    expect(((await screen.findByRole('checkbox', { name: /^SRA01/ })) as HTMLInputElement).checked).toBe(false);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onApplica).not.toHaveBeenCalled();
  });

  it('errore del backend: i report restano consultabili, messaggio leggibile e riprova', async () => {
    server.use(rispondi('/api/finanziario/filtri', problema(403, 'ACCESSO_NEGATO'), 403));
    renderConQuery(<ConPulsante valori={{}} onApplica={nessunaAzione} />);
    await apri();
    const avviso = await screen.findByRole('alert');
    expect(avviso.textContent).toContain('Valori dei filtri non disponibili: i report restano consultabili senza filtri.');
    expect(avviso.textContent).toContain('Non hai i permessi');
    expect(within(avviso).getByRole('button', { name: 'Riprova' })).toBeTruthy();
  });

  it('a11y: zero violazioni axe nel pannello aperto', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    renderConQuery(<ConPulsante valori={{ intervento: ['SRA01'] }} onApplica={nessunaAzione} />);
    const dialogo = await apri();
    await screen.findByRole('checkbox', { name: /^SRA01/ });
    await expectNoA11yViolations(dialogo);
  });
});

describe('UltimoAggiornamento (pill "Dati al", NFR-25 b, OP-FE-04)', () => {
  // X-07: la pill dice fino a quando TUTTI i flussi sono aggiornati, cosi' un flusso fermo non si nasconde dietro uno fresco
  it('la pill porta la data meno recente anche se non e la prima voce; il popover ha una voce per flusso', async () => {
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, ultimiDatiSincronizzati: [...F.FILTRI.ultimiDatiSincronizzati].reverse() }));
    renderConQuery(<UltimoAggiornamento />);
    const pill = await screen.findByRole('button', { name: 'Ultimo dato sincronizzato: dati al 02/03/2026 per tutti i flussi. Mostra il dettaglio per flusso' });
    expect(pill.textContent).toBe('Dati al 02/03/2026');
    await userEvent.click(pill);
    const popover = await screen.findByRole('dialog', { name: "Ultimo dato sincronizzato per flusso d'import" });
    const voci = within(popover)
      .getAllByRole('listitem')
      .map((li) => Array.from(li.children, (c) => c.textContent));
    expect(voci).toEqual([
      ['PROSA DS-04', '03/03/2026 09:30'],
      ['DS-12', '02/03/2026 10:15'],
    ]);
  });
  it('senza acquisizioni concluse lo dichiara', async () => {
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, ultimiDatiSincronizzati: [] }));
    renderConQuery(<UltimoAggiornamento />);
    expect(await screen.findByText('Ultimo dato sincronizzato: nessuna acquisizione conclusa')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('errore di TX-0001: la data risulta non disponibile', async () => {
    server.use(rispondi('/api/finanziario/filtri', problema(500, 'ERRORE_INTERNO'), 500));
    renderConQuery(<UltimoAggiornamento />);
    expect(await screen.findByText('Ultimo dato sincronizzato: non disponibile')).toBeTruthy();
  });
  it('un backend senza il campo non fa dire "nessuna acquisizione conclusa": nessuna pill', async () => {
    const senza: Partial<typeof F.FILTRI> = { ...F.FILTRI };
    delete senza.ultimiDatiSincronizzati;
    server.use(rispondi('/api/finanziario/filtri', senza));
    const client = clientDiTest();
    const { container } = renderConQuery(<UltimoAggiornamento />, client);
    await waitFor(() => expect(lettaConSuccesso(client, '/api/finanziario/filtri')).toBe(true));
    await notifiche();
    expect(container.textContent).toBe('');
  });
  it('senza il grant di TX-0001 non legge e non mostra la pill', async () => {
    profilo('csr.tx-0011.read');
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const client = clientDiTest();
    const { container } = renderConQuery(<UltimoAggiornamento />, client);
    await sessioneLetta(client);
    await notifiche();
    expect(letture(client, '/api/finanziario/filtri')).toHaveLength(0);
    expect(container.textContent).toBe('');
  });
  it('a11y: zero violazioni axe, con il popover chiuso e aperto', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const { container } = renderConQuery(<UltimoAggiornamento />);
    const pill = await screen.findByRole('button', { name: /^Ultimo dato sincronizzato: dati al/ });
    await expectNoA11yViolations(container);
    await userEvent.click(pill);
    await expectNoA11yViolations(await screen.findByRole('dialog'));
  });
});

describe('CercaIntervento (ricerca nella barra, TX-0001)', () => {
  const casella = () => screen.findByLabelText('Cerca un intervento per codice');
  it('Invio su un codice di TX-0001 apre il dettaglio dell intervento e svuota la ricerca', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const { router } = conRouter(<CercaIntervento />);
    const campo = (await casella()) as HTMLInputElement;
    await waitFor(() => expect(document.querySelectorAll('datalist option')).toHaveLength(2));
    await userEvent.type(campo, 'sra03 qualcosa{Enter}');
    await waitFor(() => expect(indirizzo(router)).toBe('/finanziario/interventi/SRA03'));
  });
  it('un codice che non e fra gli interventi resta in pagina con l errore annunciato', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const { router } = conRouter(<CercaIntervento />);
    const campo = await casella();
    await waitFor(() => expect(document.querySelectorAll('datalist option')).toHaveLength(2));
    await userEvent.type(campo, 'SRZ99{Enter}');
    expect((await screen.findByRole('alert')).textContent).toBe('Codice non trovato');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(indirizzo(router)).toBe('/prova');
    await userEvent.type(campo, '1');
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('senza il grant di TX-0001 non legge e non si mostra', async () => {
    profilo('csr.tx-0011.read');
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const client = clientDiTest();
    conRouter(<CercaIntervento />, '/prova', client);
    await sessioneLetta(client);
    await notifiche();
    expect(letture(client, '/api/finanziario/filtri')).toHaveLength(0);
    expect(screen.queryByRole('search')).toBeNull();
  });
  it('a11y: zero violazioni axe', async () => {
    server.use(rispondi('/api/finanziario/filtri', F.FILTRI));
    const { container } = conRouter(<CercaIntervento />);
    await casella();
    await expectNoA11yViolations(container);
  });
});

describe('Panoramica (route /finanziario: TX-0002, TX-0009, TX-0012, TX-0013)', () => {
  const servi = () =>
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE),
      rispondi('/api/finanziario/sigc/importi', F.SIGC_IMPORTI),
    );
  // R13: la card degli importi SIGC della panoramica dice le quattro voci nel titolo
  const IMPORTI_SIGC = 'Importi SIGC: richiesto, ammesso, pagato e ancora da pagare';
  const CARD = ['Avanzamento per intervento', 'Dotazione per famiglia di intervento', 'Domande SIGC: presentate e stato di pagamento', IMPORTI_SIGC];
  it('KPI dai dati, perimetro dichiarato e quattro card con il grafico montato', async () => {
    servi();
    conRouter(<Panoramica filtri={{}} />);
    await regioneContiene('Dotazione spesa pubblica', '1,0 M€');
    await regioneContiene('Pagamenti totali (lordi, elenchi di liquidazione)', '200.000,00 €');
    await regioneContiene('Pagato lordo sulla dotazione', '20 %');
    await regioneContiene('Domande presentate', 'di cui prima annualità 400');
    expect(within(card('Pagato lordo sulla dotazione')).getByRole('img', { name: '20%' })).toBeTruthy();
    expect(screen.getByText('Regionale: tutte le domande della regione')).toBeTruthy();
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    for (const titolo of CARD) expect(graficoDi(titolo).opzioni.length).toBeGreaterThan(0);
    expect(screen.queryByText(/Grafico non disponibile/)).toBeNull();
  });

  it("tabella equivalente dalla card: stessi valori del grafico, il grafico resta montato ma nascosto", async () => {
    servi();
    conRouter(<Panoramica filtri={{}} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    const g = graficoDi('Avanzamento per intervento');
    await vediTabella('Avanzamento per intervento');
    const tabella = within(card('Avanzamento per intervento')).getByRole('table', { name: 'Pagato lordo sulla dotazione di spesa pubblica per intervento' });
    expect(testo(within(tabella).getByRole('row', { name: /^SRA01/ }).textContent)).toContain('20 %');
    expect(g.dismesso).toBe(false);
    expect(g.el.parentElement?.hidden).toBe(true);
  });

  // V-01, N-03: il dettaglio e' dell'intervento intero; l'indirizzo conserva la selezione da cui ci si arriva
  it('drill-down: clic su una barra apre il dettaglio dell intervento conservando la selezione; clic su una famiglia non naviga', async () => {
    servi();
    const { router } = conRouter(<Panoramica filtri={{ intervento: ['SRA01'], og: ['OG2'] }} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    act(() => clicSu(graficoDi('Dotazione per famiglia di intervento'), { name: 'SRA', data: { name: 'SRA' } }));
    await notifiche();
    expect(indirizzo(router)).toBe('/prova');
    act(() => clicSu(graficoDi('Avanzamento per intervento'), { name: 'SRA01', dataIndex: 0, data: { codice: 'SRA01' } }));
    await waitFor(() => expect(indirizzo(router)).toBe('/finanziario/interventi/SRA01?intervento=SRA01&og=OG2'));
    expect(screen.getByText('pagina del dettaglio')).toBeTruthy();
  });

  it('drill-down: clic su un intervento della mappa apre il dettaglio, clic sulle barre delle domande SIGC apre la pagina SIGC', async () => {
    servi();
    const primo = conRouter(<Panoramica filtri={{}} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    act(() => clicSu(graficoDi('Dotazione per famiglia di intervento'), { name: 'SRA01', data: { codice: 'SRA01' } }));
    await waitFor(() => expect(indirizzo(primo.router)).toBe('/finanziario/interventi/SRA01'));
    primo.unmount();
    servi();
    const secondo = conRouter(<Panoramica filtri={{ op: ['OP2'] }} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    act(() => clicSu(graficoDi('Domande SIGC: presentate e stato di pagamento'), { name: 'Pagate', dataIndex: 1 }));
    await waitFor(() => expect(indirizzo(secondo.router)).toBe('/finanziario/sigc?op=OP2'));
  });

  it('perimetro ADA: avanzamento non confrontabile (grafico non disegnato, tabella subito), dotazione regionale con la nota del perimetro misto, KPI della quota dichiarato', async () => {
    servi();
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { ...F.SPESA, perimetro: 'ADA' }));
    conRouter(<Panoramica filtri={{}} />);
    const avanzamento = await trovaCard('Avanzamento per intervento');
    expect(
      within(avanzamento).getByText("Grafico non disponibile: perimetro ADA: la dotazione è regionale, i pagamenti sono dell'area: il rapporto non è confrontabile."),
    ).toBeTruthy();
    expect(within(avanzamento).queryByRole('group', { name: /^Vista di/ })).toBeNull();
    expect(testo(within(avanzamento).getByRole('table').textContent)).toContain('non confrontabile (perimetro ADA)');
    await regioneContiene('Pagato lordo sulla dotazione', "Non confrontabile: dotazione regionale e pagamenti dell'area (perimetro ADA)");
    // la dotazione e' un dato di programma: per un profilo ADA resta regionale e lo si dichiara
    await regioneContiene('Dotazione spesa pubblica (regionale)', '1,0 M€');
    expect(screen.queryByRole('region', { name: 'Dotazione spesa pubblica' })).toBeNull();
    expect(screen.getByText(/i due valori non sono confrontabili/)).toBeTruthy();
    expect(screen.getByText('Area decentrata (ADA): solo le domande della propria area')).toBeTruthy();
    await waitFor(() => expect(graficiVivi()).toHaveLength(3));
  });

  // H-01: i KPI vengono da lib/aggregati con la regola del backend, niente somme parziali
  it('una riga senza dotazione: il KPI della dotazione e "non calcolabile" con l intervento che manca, mai la somma parziale', async () => {
    servi();
    const senzaDotazione = { codiceIntervento: 'SRA03', dotazioneSpesaPubblica: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null }, pagamentiTotali: euro(100000) };
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { ...F.SPESA, righe: [...F.SPESA.righe, senzaDotazione] }));
    conRouter(<Panoramica filtri={{}} />);
    await waitFor(() => expect(valoreKpi('Dotazione spesa pubblica')).toBe('Non calcolabile: manca per 1 intervento (SRA03)'));
    expect(notaKpi('Dotazione spesa pubblica')).toBe('2 interventi nella selezione');
    expect(valoreKpi('Pagamenti totali (lordi, elenchi di liquidazione)')).toBe('300.000,00 €');
    // la quota non compare accanto a un totale non calcolabile (wireframe panoramica, review v3 V-05)
    expect(valoreKpi('Pagato lordo sulla dotazione')).toBe('Non calcolabile: manca il totale della dotazione');
    expect(within(screen.getByRole('region', { name: 'Pagato lordo sulla dotazione' })).queryByRole('img')).toBeNull();
    expect(screen.queryByText('1,0 M€')).toBeNull();
  });

  it('un intervento a dotazione 0: la quota resta la media ponderata del grafico (lo esclude), i totali lo contano', async () => {
    servi();
    const dotazioneZero = { codiceIntervento: 'SRG08', dotazioneSpesaPubblica: ZERO, pagamentiTotali: euro(100000) };
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { ...F.SPESA, righe: [...F.SPESA.righe, dotazioneZero] }));
    conRouter(<Panoramica filtri={{}} />);
    // 0,2 su 1,0 (non 0,3 su 1,0: la dotazione zero non entra nella quota)
    await waitFor(() => expect(valoreKpi('Pagato lordo sulla dotazione')).toBe('20 %'));
    expect(notaKpi('Pagato lordo sulla dotazione')).toBe('media ponderata su 1 di 2 interventi');
    expect(valoreKpi('Dotazione spesa pubblica')).toBe('1,0 M€');
    expect(pienoKpi('Dotazione spesa pubblica')).toBe('1.000.000,00 €');
    expect(valoreKpi('Pagamenti totali (lordi, elenchi di liquidazione)')).toBe('300.000,00 €');
    expect(pienoKpi('Pagamenti totali (lordi, elenchi di liquidazione)')).toBeUndefined();
    await waitFor(() => expect(descrizione(graficoDi('Avanzamento per intervento'))).toContain('media ponderata 20 %'));
    expect(within(card('Avanzamento per intervento')).getByText('SRG08: dotazione pari a zero')).toBeTruthy();
  });

  it('selezione senza interventi: stato vuoto (status) al posto di KPI e grafici della spesa', async () => {
    servi();
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] }));
    const client = clientDiTest();
    conRouter(<Panoramica filtri={{ intervento: ['SRA99'] }} />, '/prova', client);
    const vuoto = await screen.findByText(VUOTO_INTERVENTI);
    expect(vuoto.closest('[role]')?.getAttribute('role')).toBe('status');
    expect(screen.queryByRole('region', { name: 'Dotazione spesa pubblica' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Avanzamento per intervento' })).toBeNull();
    await notifiche();
    // la tessera delle domande segue il segnale di TX-0002: con la selezione vuota non c'e' e TX-0009 non si legge
    expect(screen.queryByRole('region', { name: 'Domande presentate' })).toBeNull();
    expect(letture(client, '/api/finanziario/totale-domande')).toHaveLength(0);
    // e senza la tessera niente file delle domande (review v3 N-04)
    expect(screen.queryByRole('group', { name: 'Scarica i dati di Domande presentate (RF009)' })).toBeNull();
  });

  it('senza il grant di TX-0002 la sezione della spesa lo dice e non legge TX-0002 (R-09)', async () => {
    servi();
    profilo('csr.tx-0012.read', 'csr.tx-0013.read', 'csr.tx-0009.read');
    const client = clientDiTest();
    conRouter(<Panoramica filtri={{}} />, '/prova', client);
    // R03: le tessere della spesa stanno in due parti (dotazione; impegnato e pagamenti), ognuna dice il grant che manca
    await sezioneNonDisponibile('Dotazione');
    await sezioneNonDisponibile('Impegnato e pagamenti');
    await sezioneNonDisponibile('Dotazione e pagamenti per intervento');
    await trovaCard(IMPORTI_SIGC);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
  });

  // V-14: la tessera delle domande ha il suo ConGrant e la sua lettura, non dipende dalla spesa
  it('senza il grant di TX-0002 la tessera delle domande c e e legge TX-0009', async () => {
    servi();
    profilo('csr.tx-0009.read');
    const client = clientDiTest();
    conRouter(<Panoramica filtri={{}} />, '/prova', client);
    await regioneContiene('Domande presentate', '1.200');
    expect(notaKpi('Domande presentate')).toBe('di cui prima annualità 400');
    expect(lettaConSuccesso(client, '/api/finanziario/totale-domande')).toBe(true);
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
  });

  it('senza il grant di TX-0009 il solo KPI delle domande lo dice e non legge TX-0009', async () => {
    servi();
    profilo('csr.tx-0002.read', 'csr.tx-0012.read', 'csr.tx-0013.read');
    const client = clientDiTest();
    conRouter(<Panoramica filtri={{}} />, '/prova', client);
    await sezioneNonDisponibile('Domande presentate');
    await regioneContiene('Dotazione spesa pubblica', '1,0 M€');
    await notifiche();
    expect(letture(client, '/api/finanziario/totale-domande')).toHaveLength(0);
  });

  // regressione R-09: le letture SIGC stanno nei figli di ConGrant (prima partivano anche senza grant)
  it('senza i grant di TX-0012 e TX-0013 le card SIGC lo dicono e non leggono (R-09)', async () => {
    servi();
    profilo('csr.tx-0002.read', 'csr.tx-0009.read');
    const client = clientDiTest();
    conRouter(<Panoramica filtri={{}} />, '/prova', client);
    await waitFor(() => expect(screen.getAllByText(NON_DISPONIBILE_PROFILO)).toHaveLength(2));
    await notifiche();
    expect(letture(client, '/api/finanziario/sigc/domande')).toHaveLength(0);
    expect(letture(client, '/api/finanziario/sigc/importi')).toHaveLength(0);
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = conRouter(<Panoramica filtri={{}} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(4));
    await screen.findByRole('region', { name: 'Domande presentate' });
    await expectNoA11yViolations(container);
  });
});

describe('DettaglioIntervento (route /finanziario/interventi/:codice)', () => {
  const RIEPILOGO_SRA01 = { ...F.RIEPILOGO, righe: [F.RIEPILOGO.righe[0]] };
  const servi = () =>
    server.use(
      rispondi('/api/finanziario/filtri', F.FILTRI),
      rispondi('/api/finanziario/riepilogo', RIEPILOGO_SRA01),
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/domande-per-anno', F.DOMANDE_PER_ANNO),
      rispondi('/api/finanziario/importi-per-anno', F.IMPORTI_PER_ANNO),
      rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE),
      rispondi('/api/finanziario/sigc/importi', F.SIGC_IMPORTI),
    );

  // H-04: h1, titolo del documento e focus sono della pagina (interventi/page.tsx, con la descrizione di TX-0001); il
  // componente rende la testata come regione col codice, con i badge e le azioni
  it("testata (regione col codice) con perimetro e contributo, letture filtrate sull'intervento, KPI dalla riga del riepilogo; niente h1 ne TX-0001", async () => {
    servi();
    let query = '';
    server.use(
      http.get('*/api/finanziario/riepilogo', ({ request }) => {
        query = new URL(request.url).search;
        return HttpResponse.json(RIEPILOGO_SRA01);
      }),
    );
    const client = clientDiTest();
    const { router } = conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    const testata = await screen.findByRole('region', { name: 'Intervento SRA01' });
    expect(query).toBe('?intervento=SRA01');
    expect(within(testata).getByText('Intervento SRA01')).toBeTruthy();
    expect(within(testata).getByText('Perimetro REGIONALE')).toBeTruthy();
    // R14, F5: niente contributo ambientale; il tipo dell'intervento dai valori dei filtri (TX-0001)
    expect(within(testata).queryByText(/^Contributo ambientale/)).toBeNull();
    expect(valoreKpi('Dotazione spesa pubblica')).toBe('1,0 M€');
    expect(valoreKpi('Risorse quota FEASR')).toBe('400.000,00 €');
    expect(valoreKpi('Pagamenti al netto delle rettifiche')).toBe('200.000,00 €');
    expect(valoreKpi('Domande presentate')).toBe('12');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    // il tipo dell'intervento della testata (F5) viene dai valori dei filtri: una lettura, la stessa del titolo della pagina
    expect(letture(client, '/api/finanziario/filtri')).toHaveLength(1);
    await userEvent.click(within(testata).getByRole('link', { name: 'Filtra i report su questo intervento' }));
    expect(indirizzo(router)).toBe('/finanziario?intervento=SRA01');
  });

  // V-10: le tessere usano KpiImporto, con il motivo e la fonte attesa del contratto
  it("KPI con il motivo dell'assenza (non valorizzato, fonte non attiva, fuori perimetro), mai uno zero", async () => {
    servi();
    const riga = {
      ...F.RIEPILOGO.righe[0],
      dotazioneSpesaPubblica: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null },
      risorseQuotaFeasr: { valore: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'QUADRO_SINOTTICO' },
      pagamentiNettoRettifiche: { valore: null, motivo: 'FUORI_PERIMETRO', fonte: null },
    };
    server.use(rispondi('/api/finanziario/riepilogo', { ...RIEPILOGO_SRA01, righe: [riga] }));
    conRouter(<DettaglioIntervento codice="SRA01" />);
    await screen.findByRole('region', { name: 'Intervento SRA01' });
    expect(valoreKpi('Dotazione spesa pubblica')).toBe('Non valorizzato: il dato non è presente nella fonte');
    expect(valoreKpi('Risorse quota FEASR')).toBe('Non disponibile: fonte quadro sinottico non attiva');
    expect(valoreKpi('Pagamenti al netto delle rettifiche')).toBe('Fuori perimetro: non visibile nel perimetro del profilo');
    expect(screen.queryAllByText(/^0,00\s€$/)).toHaveLength(0);
  });

  it('schede: Sintesi con i due grafici; Domande e SIGC leggono solo quando si aprono; Tutte le voci con il motivo delle assenze', async () => {
    servi();
    const client = clientDiTest();
    conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    expect(await screen.findByRole('tab', { name: 'Sintesi', selected: true })).toBeTruthy();
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    await waitFor(() => expect(descrizione(graficoDi('Avanzamento dei pagamenti rispetto alla dotazione'))).toContain('20 %'));
    expect(graficoDi('Dalla dotazione al residuo').opzioni.length).toBeGreaterThan(0);
    for (const p of ['domande-per-anno', 'importi-per-anno', 'sigc/domande', 'sigc/importi']) expect(letture(client, `/api/finanziario/${p}`)).toHaveLength(0);

    await userEvent.click(screen.getByRole('tab', { name: 'Domande' }));
    expect(await screen.findByRole('heading', { name: 'Domande per anno di raccolta' })).toBeTruthy();
    await waitFor(() => expect(graficoDi('Importi ammessi e decretati per anno').opzioni.length).toBeGreaterThan(0));
    // V-11: la tabella degli importi per anno dichiara anche lo stanziato e le domande senza ammesso
    await vediTabella('Importi ammessi e decretati per anno');
    const importi = screen.getByRole('table', { name: 'Importi per anno di raccolta: stanziato, ammesso e decretato' });
    expect(intestazioni(importi)).toEqual(['Anno di raccolta', 'Importo stanziato', 'Importo ammesso', 'Importo decretato (elenchi di liquidazione)', 'Domande senza importo ammesso']);
    expect(letture(client, '/api/finanziario/sigc/domande')).toHaveLength(0);

    await userEvent.click(screen.getByRole('tab', { name: 'SIGC' }));
    await waitFor(() => expect(graficoDi('Importi SIGC').opzioni.length).toBeGreaterThan(0));
    expect(graficoDi('Domande SIGC').opzioni.length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('tab', { name: 'Tutte le voci' }));
    const voci = await screen.findByRole('table', { name: 'Intervento SRA01: dalla dotazione al residuo sui pagamenti' });
    expect(valoreDi(voci, 'Dotazione di spesa pubblica')).toBe('1.000.000,00 €');
    expect(valoreDi(voci, 'Stanziato (dai bandi)')).toBe('non disponibile (fonte quadro sinottico non attiva)');
    expect(valoreDi(voci, 'Pagamenti lordi')).toBe('220.000,00 €');
    expect(valoreDi(voci, 'Rettifiche')).toBe('20.000,00 €');
    expect(valoreDi(voci, 'Pagamenti al netto delle rettifiche')).toBe('200.000,00 €');
  });

  // review step9 del 24/12/2026, J16: la vista Tabella delle domande per anno dice anche gli importi di ogni voce
  it('Domande per anno di raccolta: nella vista Tabella anche richiesto, ammesso e pagato per anno e annualità (J16)', async () => {
    servi();
    const voce = { classe: 'ANNUALITA', numero: 1, presentate: 4, conPagamento: 2, importoRichiesto: euro(200), importoAmmesso: euro(100), importoPagato: euro(50) };
    server.use(rispondi('/api/finanziario/domande-per-anno', { perimetro: 'REGIONALE', righe: [{ annoRaccolta: 2024, totali: 4, primaAnnualita: 4, altreAnnualita: 0, nonClassificate: 0, annualita: [voce] }] }));
    conRouter(<DettaglioIntervento codice="SRA01" />);
    await userEvent.click(await screen.findByRole('tab', { name: 'Domande' }));
    await screen.findByRole('group', { name: 'Vista di Domande per anno di raccolta' });
    await vediTabella('Domande per anno di raccolta');
    const t = await screen.findByRole('table', { name: 'Domande e importi per anno di raccolta e annualità: presentate, con pagamento, richiesto, ammesso e pagato' });
    expect(intestazioni(t)).toEqual(['Anno di raccolta', 'Annualità', 'Presentate', 'Con pagamento', 'Importo richiesto', 'Importo ammesso', 'Importo pagato']);
    const celle = within(within(t).getByRole('row', { name: /^2024/ })).getAllByRole('cell').map((c) => testo(c.textContent));
    expect(celle).toEqual(['1a annualità', '4', '2', '200,00 €', '100,00 €', '50,00 €']);
    // la tabella per anno e classe resta, sopra
    expect(screen.getByRole('table', { name: 'Domande per anno di raccolta e annualità: presentate e, fra parentesi, con pagamento' })).toBeTruthy();
  });

  it('le schede si scorrono con le frecce (react-aria Tabs)', async () => {
    servi();
    conRouter(<DettaglioIntervento codice="SRA01" />);
    const sintesi = await screen.findByRole('tab', { name: 'Sintesi', selected: true });
    act(() => sintesi.focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Domande' }).getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByRole('tabpanel', { name: 'Domande' })).toBeTruthy();
  });

  it('nessuna riga nel riepilogo: stato vuoto (status) che rimanda al riepilogo, nessuna scheda', async () => {
    servi();
    server.use(rispondi('/api/finanziario/riepilogo', { perimetro: 'ADA', righe: [] }));
    conRouter(<DettaglioIntervento codice="SRA01" />);
    // X-04: le righe di TX-0011 sono dati di programma, il vuoto non viene dall'area del profilo
    const vuoto = await screen.findByText(/^Nessun dato per questo intervento nel riepilogo\./);
    expect(vuoto.closest('[role]')?.getAttribute('role')).toBe('status');
    expect(screen.queryByText(/Nessun dato nella tua area/)).toBeNull();
    expect(within(vuoto.closest('[role]') as HTMLElement).getByRole('link', { name: 'Torna al riepilogo' }).getAttribute('href')).toBe('/finanziario/riepilogo');
    expect(screen.getByText('Perimetro ADA')).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('senza il grant di TX-0011 lo dice e non legge riepilogo ne spesa (R-09)', async () => {
    servi();
    profilo('csr.tx-0001.read', 'csr.tx-0002.read');
    const client = clientDiTest();
    conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    await sezioneNonDisponibile("Dettaglio dell'intervento");
    await notifiche();
    expect(letture(client, '/api/finanziario/riepilogo')).toHaveLength(0);
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
  });

  // il pagato netto sulla dotazione viene dalla riga di TX-0011, come il KPI e la cascata accanto (mai il lordo di TX-0002)
  it('senza il grant di TX-0002 il pagato netto sulla dotazione si disegna da TX-0011 e la Sintesi non legge la spesa', async () => {
    servi();
    profilo('csr.tx-0011.read');
    const client = clientDiTest();
    conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    // 200.000 di pagamenti netti su 1.000.000 di dotazione
    expect(descrizione(graficoDi('Avanzamento dei pagamenti rispetto alla dotazione'))).toContain('20 %');
    expect(graficoDi('Dalla dotazione al residuo').opzioni.length).toBeGreaterThan(0);
    expect(screen.queryByText(NON_DISPONIBILE_PROFILO)).toBeNull();
    await notifiche();
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
    expect(letture(client, '/api/finanziario/filtri')).toHaveLength(0);
  });

  it('il dettaglio non legge TX-0002 (R14): anche con TX-0002 in errore gauge e cascata restano (TX-0011) e la lettura non parte', async () => {
    servi();
    server.use(rispondi('/api/finanziario/spesa-per-intervento', problema(500, 'ERRORE_INTERNO'), 500));
    const client = clientDiTest();
    conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    await notifiche();
    // review V1-13, X-17: prima il test passava per costruzione
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
    expect(descrizione(graficoDi('Avanzamento dei pagamenti rispetto alla dotazione'))).toContain('20 %');
    expect(screen.queryByText(/^Contributo ambientale/)).toBeNull();
    expect(screen.queryByText(/valore non disponibile/)).toBeNull();
  });

  it('pagamenti netti non valorizzati: il gauge e\' "non calcolabile" con il motivo, senza ripiegare sul lordo di TX-0002', async () => {
    servi();
    const riga = { ...F.RIEPILOGO.righe[0], pagamentiNettoRettifiche: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null } };
    server.use(rispondi('/api/finanziario/riepilogo', { ...RIEPILOGO_SRA01, righe: [riga] }));
    conRouter(<DettaglioIntervento codice="SRA01" />);
    const gauge = await trovaCard('Avanzamento dei pagamenti rispetto alla dotazione');
    expect(
      within(gauge).getByText('Grafico non disponibile: la percentuale richiede pagamenti netti e dotazione; pagamenti netti: non valorizzato (il dato non è presente nella fonte).'),
    ).toBeTruthy();
    expect(valoreDi(within(gauge).getByRole('table'), 'Percentuale della dotazione pagata (netto)')).toBe('non calcolabile');
  });

  // V-03: dotazione regionale e pagamenti dell'area non si sottraggono; i dati di programma si dichiarano regionali
  it('perimetro ADA: la cascata e il gauge non si disegnano, voci e KPI dei dati di programma sono "(regionale)", nota del perimetro misto', async () => {
    servi();
    const riga = { ...F.RIEPILOGO.righe[0], dotazioneResiduaSuPagamenti: { valore: null, motivo: 'FUORI_PERIMETRO', fonte: null } };
    server.use(rispondi('/api/finanziario/riepilogo', { ...RIEPILOGO_SRA01, perimetro: 'ADA', righe: [riga] }));
    conRouter(<DettaglioIntervento codice="SRA01" />);
    const cascata = await trovaCard('Dalla dotazione al residuo');
    expect(
      within(cascata).getByText("Grafico non disponibile: perimetro ADA: la dotazione è regionale, i pagamenti sono dell'area e il residuo è fuori perimetro."),
    ).toBeTruthy();
    const voci = within(cascata).getByRole('table', { name: 'Intervento SRA01: dalla dotazione al residuo sui pagamenti' });
    expect(valoreDi(voci, 'Dotazione di spesa pubblica (regionale)')).toBe('1.000.000,00 €');
    expect(valoreDi(voci, 'Quota FEASR (regionale)')).toBe('400.000,00 €');
    expect(valoreDi(voci, 'Pagamenti al netto delle rettifiche')).toBe('200.000,00 €');
    expect(valoreDi(voci, 'Residuo sui pagamenti')).toBe('fuori perimetro (non visibile nel perimetro del profilo)');
    const gauge = await trovaCard('Avanzamento dei pagamenti rispetto alla dotazione');
    expect(within(gauge).getByText("Grafico non disponibile: perimetro ADA: la dotazione è regionale, i pagamenti sono dell'area: il rapporto non è confrontabile.")).toBeTruthy();
    expect(valoreKpi('Dotazione spesa pubblica (regionale)')).toBe('1,0 M€');
    expect(valoreKpi('Risorse quota FEASR (regionale)')).toBe('400.000,00 €');
    expect(screen.getByText(/i due valori non sono confrontabili/)).toBeTruthy();
    expect(graficiVivi()).toHaveLength(0);
  });

  // regressione R-09: le letture delle schede stanno nei figli di ConGrant (prima partivano anche senza grant)
  it('senza i grant delle schede Domande e SIGC lo dicono e non leggono (R-09)', async () => {
    servi();
    profilo('csr.tx-0011.read', 'csr.tx-0002.read');
    const client = clientDiTest();
    conRouter(<DettaglioIntervento codice="SRA01" />, '/prova', client);
    await userEvent.click(await screen.findByRole('tab', { name: 'Domande' }));
    await waitFor(() => expect(screen.getAllByText(NON_DISPONIBILE_PROFILO)).toHaveLength(2));
    await notifiche();
    expect(letture(client, '/api/finanziario/domande-per-anno')).toHaveLength(0);
    expect(letture(client, '/api/finanziario/importi-per-anno')).toHaveLength(0);
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = conRouter(<DettaglioIntervento codice="SRA01" />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    // le righe delle rettifiche della Sintesi (R08) fanno parte della pagina controllata
    await screen.findByRole('table', { name: "Rettifiche dell'intervento SRA01" });
    await expectNoA11yViolations(container);
  });
});

describe('RiepilogoReport (TX-0011, tabella interattiva)', () => {
  const NOME_TABELLA = /^Tabella di riepilogo per intervento \(RF011\)/;
  const tabella = () => tabellaDelRiepilogo(NOME_TABELLA);

  // V-05 e revisione del 04/11/2026: le colonne di RF011 nell'ordine del requisito, le quattro in piu' nel selettore Colonne;
  // l'assenza la dice ogni cella; V-18: la dotazione AT sta nel piede
  it("righe per intervento con le colonne di RF011 e le assenze dichiarate, totali, perimetro, dotazione AT nel piede", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    expect(t.querySelector('caption')?.textContent).toBe('Tabella di riepilogo per intervento (RF011): 2 righe. Clic o Invio su una riga per aprirla.');
    expect(intestazioni(t)).toEqual([
      'Intervento',
      'Dotazione spesa pubblica',
      'Risorse quota FEASR',
      'Importo stanziato',
      'Domande presentate',
      'Impegnato cofinanziato FEASR',
      'Impegnato cofinanziato FEASR e non',
      'Pagamenti al netto delle rettifiche',
      'Dotazione residua sugli impegni',
      'Dotazione residua sui pagamenti',
    ]);
    await userEvent.click(screen.getByText('Colonne'));
    for (const nome of ['di cui stimato', 'Pagamenti lordi', 'Rettifiche', 'Con rettifiche']) await userEvent.click(screen.getByRole('checkbox', { name: nome }));
    // al loro posto (J-01): dopo l'impegnato cofinanziato FEASR e non, prima dei pagamenti netti
    expect(intestazioni(t).slice(7, 12)).toEqual(['di cui stimato', 'Pagamenti lordi', 'Rettifiche', 'Con rettifiche', 'Pagamenti al netto delle rettifiche']);
    expect(righeCorpo(t)).toEqual(['SRA01', 'SRA03']);
    // R08: "Con rettifiche" dice quante rettifiche, o "No"
    expect(cella(t, "Apri l'anteprima dell'intervento SRA01", 'Con rettifiche')).toBe('Sì: 2 rettifiche');
    expect(cella(t, "Apri l'anteprima dell'intervento SRA03", 'Con rettifiche')).toBe('No');
    const sra01 = testo(within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" }).textContent);
    expect(sra01).toContain('1.000.000,00 €');
    expect(sra01).toMatch(/non disponibile ?fonte quadro sinottico non attiva/);
    expect(sra01).toMatch(/non disponibile ?fonte impegni non attiva/);
    // lo zero di un intervento senza pagamenti e' un dato, non un'assenza
    expect(testo(within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA03" }).textContent)).toContain('0,00 €');
    const [riga, assistenza] = Array.from((t as HTMLTableElement).tFoot?.rows ?? []);
    const totali = testo(riga.textContent);
    expect(totali).toContain('Totale (2 interventi)');
    expect(totali).toContain('1.500.000,00 €');
    expect(totali).toContain('1.300.000,00 €');
    // mai una somma parziale: un'assenza comune a tutte le righe dice il suo motivo (N-02)
    expect(totali).toContain('non disponibile (fonte quadro sinottico non attiva)');
    expect(totali).toContain('non disponibile (fonte impegni non attiva)');
    expect(screen.getByText('Regionale: tutte le domande della regione')).toBeTruthy();
    expect(within(t).getByRole('rowheader', { name: 'Dotazione assistenza tecnica (AT001, intero programma)' }).closest('tr')).toBe(assistenza);
    // la dotazione AT sta nella colonna della dotazione (la seconda dal 04/11/2026) e non entra nel totale
    expect(testo(assistenza.cells[1].textContent)).toBe('100.000,00 €');
    expect(screen.queryByRole('table', { name: 'Valore fuori tabella, indipendente dai filtri' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Assistenza tecnica' })).toBeNull();
  });

  it("da Colonne una colonna si nasconde e si rimostra: l'assenza resta dichiarata nelle celle e nel totale", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    const stanziato = () => within(screen.getByRole('group', { name: 'Colonne visibili' })).getByRole('checkbox', { name: 'Importo stanziato' });
    expect((stanziato() as HTMLInputElement).checked).toBe(true);
    await userEvent.click(screen.getByText('Colonne'));
    await userEvent.click(stanziato());
    expect(within(t).queryByRole('columnheader', { name: 'Importo stanziato' })).toBeNull();
    await userEvent.click(stanziato());
    expect(within(t).getByRole('columnheader', { name: 'Importo stanziato' })).toBeTruthy();
    expect(testo(within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" }).textContent)).toMatch(/non disponibile ?fonte quadro sinottico non attiva/);
    const indice = intestazioni(t).indexOf('Importo stanziato');
    expect((t as HTMLTableElement).tFoot?.rows[0].cells[indice].textContent).toBe('non disponibile (fonte quadro sinottico non attiva)');
  });

  it('ordinamento per colonna con aria-sort (iniziale: dotazione decrescente)', async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    const intestazione = (nome: string) => within(t).getByRole('columnheader', { name: nome });
    expect(intestazione('Dotazione spesa pubblica').getAttribute('aria-sort')).toBe('descending');
    expect(intestazione('Intervento').getAttribute('aria-sort')).toBe('none');
    await userEvent.click(within(intestazione('Intervento')).getByRole('button'));
    expect(intestazione('Intervento').getAttribute('aria-sort')).toBe('descending');
    expect(intestazione('Dotazione spesa pubblica').getAttribute('aria-sort')).toBe('none');
    expect(righeCorpo(t)).toEqual(['SRA03', 'SRA01']);
    await userEvent.click(within(intestazione('Intervento')).getByRole('button'));
    expect(intestazione('Intervento').getAttribute('aria-sort')).toBe('ascending');
    expect(righeCorpo(t)).toEqual(['SRA01', 'SRA03']);
    await userEvent.click(within(intestazione('Domande presentate')).getByRole('button'));
    expect(righeCorpo(t)).toEqual(['SRA01', 'SRA03']);
  });

  it('ricerca per codice: righe, caption e totali seguono il testo cercato', async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    expect(ricerca().placeholder).toBe("Cerca per codice dell'intervento o dell'azione");
    await userEvent.type(ricerca(), 'sra03');
    expect(righeCorpo(t)).toEqual(['SRA03']);
    expect(t.querySelector('caption')?.textContent).toBe('Tabella di riepilogo per intervento (RF011): 1 riga per «sra03». Clic o Invio su una riga per aprirla.');
    expect(testo((t as HTMLTableElement).tFoot?.textContent)).toContain('500.000,00 €');
  });

  it('paginazione a 25 righe (R12)', async () => {
    const righe = Array.from({ length: 27 }, (_, n) => ({ ...F.RIEPILOGO.righe[0], codiceIntervento: `SRB${10 + n}`, dotazioneSpesaPubblica: euro((27 - n) * 100000) }));
    server.use(rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, righe }));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    expect(righeCorpo(t)).toHaveLength(25);
    const pagine = screen.getByRole('navigation', { name: 'Pagine della tabella' });
    expect(pagine.textContent).toContain('Pagina 1 di 2');
    expect(within(pagine).getByRole('button', { name: 'Pagina 1' }).getAttribute('aria-current')).toBe('page');
    await userEvent.click(within(pagine).getByRole('button', { name: 'Pagina 2' }));
    expect(righeCorpo(t)).toEqual(['SRB35', 'SRB36']);
    expect(testo((t as HTMLTableElement).tFoot?.textContent)).toContain('Totale (27 interventi)');
  });

  // V-01, N-03: il dettaglio e' dell'intervento intero; l'indirizzo conserva la selezione da cui ci si arriva
  it("clic o Invio su una riga aprono l'anteprima laterale, da cui si apre il dettaglio con la selezione", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    const { router } = conRouter(<RiepilogoReport filtri={{ intervento: ['SRA01', 'SRA03'] }} />);
    const t = await tabella();
    await userEvent.click(within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA03" }));
    let anteprima = await screen.findByRole('dialog', { name: 'SRA03' });
    expect(within(anteprima).getByText("Anteprima dell'intervento")).toBeTruthy();
    expect(testo(anteprima.textContent)).toContain('500.000,00 €');
    await userEvent.click(within(anteprima).getByRole('button', { name: 'Chiudi: SRA03' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const riga = within(t).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" });
    act(() => riga.focus());
    await userEvent.keyboard('{Enter}');
    anteprima = await screen.findByRole('dialog', { name: 'SRA01' });
    const dettaglio = within(anteprima).getByRole('link', { name: "Apri il dettaglio dell'intervento" });
    expect(dettaglio.getAttribute('href')).toBe('/finanziario/interventi/SRA01?intervento=SRA01&intervento=SRA03');
    await userEvent.click(dettaglio);
    await waitFor(() => expect(indirizzo(router)).toBe('/finanziario/interventi/SRA01?intervento=SRA01&intervento=SRA03'));
  });

  // V-18: dal grafico il clic su una barra va al dettaglio, come in Dotazione; V-19: il pagato e' quello netto; dal 04/11/2026
  // il grafico sta sotto la tabella (nessun interruttore di pagina) e ha anche l'impegnato
  it("grafico sotto la tabella: card con il grafico montato, tabella equivalente con l'impegnato e i pagamenti netti, clic su una barra apre il dettaglio (non l'anteprima)", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    const { router } = conRouter(<RiepilogoReport filtri={{ og: ['OG2'] }} />);
    await tabella();
    expect(screen.queryByRole('group', { name: 'Vista del riepilogo' })).toBeNull();
    const titolo = 'Dotazione, impegnato e pagamenti per intervento';
    await waitFor(() => expect(graficoDi(titolo).opzioni.length).toBeGreaterThan(0));
    await vediTabella(titolo);
    const equivalente = screen.getByRole('table', { name: 'Dotazione, impegnato e pagamenti al netto delle rettifiche per intervento' });
    expect(within(equivalente).getAllByRole('rowheader').map((c) => c.textContent)).toEqual(['SRA01', 'SRA03']);
    expect(intestazioni(equivalente)).toEqual(['Intervento', 'Dotazione', 'Impegnato spesa pubblica', 'Pagamenti al netto delle rettifiche']);
    act(() => clicSu(graficoDi(titolo), { name: 'SRA03', dataIndex: 1, data: { codice: 'SRA03' } }));
    await waitFor(() => expect(indirizzo(router)).toBe('/finanziario/interventi/SRA03?og=OG2'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('pagina del dettaglio')).toBeTruthy();
  });

  it('esporta il CSV con gli stessi filtri e X-Requested-With', async () => {
    let richiesta: Request | undefined;
    server.use(
      rispondi('/api/finanziario/riepilogo', F.RIEPILOGO),
      http.get('*/api/finanziario/riepilogo/csv', ({ request }) => {
        richiesta = request;
        return new HttpResponse('intervento;dotazione\nSRA01;1000000', { headers: { 'Content-Type': 'text/csv' } });
      }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    conRouter(<RiepilogoReport filtri={{ intervento: ['SRA01'] }} />);
    await tabella();
    await userEvent.click(await screen.findByRole('button', { name: 'Scarica la tabella di riepilogo per intervento in CSV' }));
    expect(await screen.findByText('File CSV scaricato.')).toBeTruthy();
    expect(new URL(richiesta?.url ?? 'http://x').search).toBe('?intervento=SRA01');
    expect(richiesta?.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect(clic).toHaveBeenCalledTimes(1);
    expect((clic.mock.contexts[0] as HTMLAnchorElement).download).toBe('riepilogo-per-intervento-tx-0011.csv');
  });

  it("esporta l'XLSX dal backend con gli stessi filtri e X-Requested-With (D-08)", async () => {
    let richiesta: Request | undefined;
    server.use(
      rispondi('/api/finanziario/riepilogo', F.RIEPILOGO),
      http.get('*/api/finanziario/riepilogo/xlsx', ({ request }) => {
        richiesta = request;
        return new HttpResponse('PK', { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
      }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    conRouter(<RiepilogoReport filtri={{ intervento: ['SRA01'], os: ['OS4'] }} />);
    await tabella();
    await userEvent.click(await screen.findByRole('button', { name: 'Scarica la tabella di riepilogo per intervento in XLSX' }));
    expect(await screen.findByText('File XLSX scaricato.')).toBeTruthy();
    expect(new URL(richiesta?.url ?? 'http://x').search).toBe('?intervento=SRA01&os=OS4');
    expect(richiesta?.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect((clic.mock.contexts[0] as HTMLAnchorElement).download).toBe('riepilogo-per-intervento-tx-0011.xlsx');
    clic.mockRestore();
  });

  it("errore dell'esportazione classificato sul problem-type, in linea, senza perdere la tabella", async () => {
    server.use(
      rispondi('/api/finanziario/riepilogo', F.RIEPILOGO),
      http.get('*/api/finanziario/riepilogo/csv', () =>
        HttpResponse.json(problema(403, 'ACCESSO_NEGATO'), { status: 403, headers: { 'Content-Type': 'application/problem+json' } }),
      ),
    );
    conRouter(<RiepilogoReport filtri={{}} />);
    await tabella();
    await userEvent.click(await screen.findByRole('button', { name: 'Scarica la tabella di riepilogo per intervento in CSV' }));
    const avviso = await screen.findByRole('alert');
    expect(avviso.textContent).toBe('File CSV non scaricato. Non hai i permessi per consultare questi dati.');
    expect(avviso.closest('.ui-strumenti')).toBeTruthy();
    expect(screen.getByRole('table', { name: NOME_TABELLA })).toBeTruthy();
  });

  it('vuoto (status) ed errore (alert) sono rami distinti; senza righe c e solo lo stato vuoto: niente dotazione AT ne CSV', async () => {
    server.use(rispondi('/api/finanziario/riepilogo', { perimetro: 'REGIONALE', dotazioneAssistenzaTecnica: euro(100000), righe: [] }));
    const { unmount } = conRouter(<RiepilogoReport filtri={{ intervento: ['SRA01'] }} />);
    expect((await screen.findByText(VUOTO_INTERVENTI)).closest('[role]')?.getAttribute('role')).toBe('status');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/Dotazione assistenza tecnica/)).toBeNull();
    expect(screen.queryByText(/100\.000,00/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Scarica la tabella di riepilogo per intervento in CSV' })).toBeNull();
    unmount();
    // 429 non si riprova (CAPACITA_ESAURITA si', con Retry-After): basta a provare il ramo errore
    server.use(rispondi('/api/finanziario/riepilogo', problema(429, 'TROPPE_RICHIESTE'), 429));
    conRouter(<RiepilogoReport filtri={{}} />);
    expect((await screen.findByRole('alert')).textContent).toContain('Troppe richieste');
  });

  // X-04: le righe di TX-0011 sono dati di programma, uguali per ogni profilo: il loro vuoto non dipende dall'area
  it('perimetro ADA: colonne di programma dichiarate regionali con la nota del perimetro misto; il vuoto non nomina la propria area', async () => {
    server.use(rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, perimetro: 'ADA' }));
    const { unmount } = conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    expect(within(t).getByRole('columnheader', { name: 'Dotazione spesa pubblica (regionale)' })).toBeTruthy();
    expect(within(t).getByRole('columnheader', { name: 'Risorse quota FEASR (regionale)' })).toBeTruthy();
    expect(within(t).getByRole('columnheader', { name: 'Importo stanziato (regionale)' })).toBeTruthy();
    expect(within(t).getByRole('columnheader', { name: 'Pagamenti al netto delle rettifiche' })).toBeTruthy();
    expect(screen.getByText(/i due valori non sono confrontabili/)).toBeTruthy();
    expect(screen.getByText('Perimetro ADA')).toBeTruthy();
    unmount();
    server.use(rispondi('/api/finanziario/riepilogo', { perimetro: 'ADA', righe: [] }));
    conRouter(<RiepilogoReport filtri={{}} />);
    expect(await screen.findByText(VUOTO_INTERVENTI)).toBeTruthy();
    expect(screen.queryByText(/Nessun dato nella tua area/)).toBeNull();
  });

  // X-01: la tabella si rimonta quando cambiano i filtri (key), anche tornando a filtri gia' in cache
  it('una selezione nuova e una tabella nuova: tornando a filtri gia letti ricerca e pagina ripartono da capo', async () => {
    const righe = Array.from({ length: 27 }, (_, n) => ({ ...F.RIEPILOGO.righe[0], codiceIntervento: `SRB${10 + n}`, dotazioneSpesaPubblica: euro((27 - n) * 100000) }));
    server.use(rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, righe }));
    const { cambiaFiltri } = conFiltriVariabili(RiepilogoReport, {});
    await tabella();
    cambiaFiltri({ og: ['OG2'] });
    let t = await tabella();
    await userEvent.type(ricerca(), 'srb');
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Pagine della tabella' })).getByRole('button', { name: 'Pagina 2' }));
    expect(righeCorpo(t)).toEqual(['SRB35', 'SRB36']);
    // i filtri di prima sono in cache: la tabella c'e' subito, ma e' un'altra (la vista riparte dal grafico)
    cambiaFiltri({});
    t = await tabella();
    expect(ricerca().value).toBe('');
    expect(righeCorpo(t)).toHaveLength(25);
    expect(righeCorpo(t)[0]).toBe('SRB10');
    expect(within(screen.getByRole('navigation', { name: 'Pagine della tabella' })).getByRole('button', { name: 'Pagina 1' }).getAttribute('aria-current')).toBe('page');
  });

  it('a11y: zero violazioni axe', async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    const { container } = conRouter(<RiepilogoReport filtri={{}} />);
    await tabella();
    await expectNoA11yViolations(container);
  });
});

describe('DotazioneReport (TX-0002, TX-0003)', () => {
  const servi = () => server.use(rispondi('/api/finanziario/spesa-per-intervento', F.SPESA), rispondi('/api/finanziario/distribuzione-dotazione', F.DISTRIBUZIONE));
  const QUOTE = 'Quota FEASR, non FEASR e top-up';

  // revisioni del 24/12/2026 (D-15): col filtro anno i dati di programma lo dicono nelle intestazioni e nel sottotitolo
  it("col filtro anno dotazione e top-up non dipendono dall'anno, nelle intestazioni di RF002 e nelle quote", async () => {
    servi();
    conRouter(<DotazioneReport filtri={{ anno: ['2024'] }} />);
    const t = await screen.findByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    expect(intestazioni(t)).toContain("Dotazione spesa pubblica (non dipende dall'anno)");
    expect(intestazioni(t)).toContain("Top-up della dotazione (non dipende dall'anno)");
    expect(intestazioni(t)).toContain('Impegnato spesa pubblica');
    expect(await screen.findByText(/Ripartizione della dotazione di spesa pubblica.*\(non dipende dall'anno\)/)).toBeTruthy();
  });

  // V-06: tutte le colonne si vedono, con il motivo di ogni assenza; V-04: la ciambella porta la dotazione del contratto
  it('tre card con il grafico montato, opzioni dai builder, tabella interattiva per intervento con tutte le colonne', async () => {
    servi();
    conRouter(<DotazioneReport filtri={{}} />);
    // due card (R14: via il contributo ambientale)
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    expect(graficoDi('Dotazione, impegnato e pagamenti per intervento').opzioni.length).toBeGreaterThan(0);
    expect(screen.queryByRole('region', { name: 'Contributo ambientale per intervento' })).toBeNull();
    expect(ultimeOpzioni(graficoDi(QUOTE))).toMatchObject(graficoQuotaFeasr(F.DISTRIBUZIONE).opzioni as object);
    const t = screen.getByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    expect(intestazioni(t)).toEqual([
      'Intervento',
      'Dotazione spesa pubblica',
      'Impegnato cofinanziato FEASR e non',
      'Impegnato spesa pubblica',
      'di cui stimato',
      'Pagamenti totali (lordi, elenchi di liquidazione)',
      // D-18 (24/12/2026)
      'Top-up della dotazione',
      'Impegnato di cui top-up',
      'Impegnato di cui trascinamenti PSR 2014-2020',
      'Pagamenti lordi di cui top-up',
      'Pagamenti lordi di cui trascinamenti',
    ]);
    expect(within(t).getByRole('rowheader', { name: 'SRA01' })).toBeTruthy();
    const sra01 = testo(within(t).getByRole('row', { name: /SRA01/ }).textContent);
    expect(sra01).toMatch(/non disponibile ?fonte impegni non attiva/);
    expect(sra01).not.toMatch(/LEADER|Stato|Regione/);
    expect(screen.queryByText(/^Colonne nascoste/)).toBeNull();
    await vediTabella(QUOTE);
    const equivalente = screen.getByRole('table', { name: 'Dotazione: quota FEASR e quota non FEASR' });
    expect(intestazioni(equivalente)).toEqual(['Voce', 'Importo', 'Sulla dotazione']);
    expect(testo(within(equivalente).getByRole('row', { name: /^Dotazione spesa pubblica/ }).textContent)).toBe('Dotazione spesa pubblica1.000.000,00 €100 %');
    expect(testo(within(equivalente).getByRole('row', { name: /^Quota FEASR/ }).textContent)).toContain('40 %');
    // le quote ricompongono la dotazione: nessuno scarto
    expect(within(equivalente).queryByRole('rowheader', { name: /^Scarto/ })).toBeNull();
  });

  it('ciambella FEASR: se le quote non ricompongono la dotazione del contratto, lo scarto e dichiarato con la quota sulla dotazione (V-04)', async () => {
    server.use(rispondi('/api/finanziario/spesa-per-intervento', F.SPESA), rispondi('/api/finanziario/distribuzione-dotazione', { ...F.DISTRIBUZIONE, quotaNonFeasr: euro(500000) }));
    conRouter(<DotazioneReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(QUOTE).opzioni.length).toBeGreaterThan(0));
    await vediTabella(QUOTE);
    const t = within(card(QUOTE)).getByRole('table', { name: 'Dotazione: quota FEASR e quota non FEASR' });
    const celle = (voce: string) => Array.from((within(t).getByRole('rowheader', { name: voce }).closest('tr') as HTMLTableRowElement).cells, (c) => testo(c.textContent)).slice(1);
    expect(celle('Dotazione spesa pubblica')).toEqual(['1.000.000,00 €', '100 %']);
    expect(celle('Quota FEASR')).toEqual(['400.000,00 €', '40 %']);
    expect(celle('Quota non FEASR')).toEqual(['500.000,00 €', '50 %']);
    expect(celle('Scarto fra la dotazione e la somma delle quote')).toEqual(['100.000,00 €', '10 %']);
  });

  // X-01: la tabella si rimonta quando cambiano i filtri (key), anche tornando a filtri gia' in cache
  it('una selezione nuova e una tabella nuova: tornando a filtri gia letti ricerca e pagina ripartono da capo', async () => {
    const righe = Array.from({ length: 27 }, (_, n) => ({ ...F.SPESA.righe[0], codiceIntervento: `SRB${10 + n}`, dotazioneSpesaPubblica: euro((27 - n) * 100000) }));
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { ...F.SPESA, righe }), rispondi('/api/finanziario/distribuzione-dotazione', F.DISTRIBUZIONE));
    const tabella = () => screen.findByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    const { cambiaFiltri } = conFiltriVariabili(DotazioneReport, {});
    await tabella();
    cambiaFiltri({ og: ['OG2'] });
    let t = await tabella();
    expect(ricerca().placeholder).toBe("Cerca per codice dell'intervento");
    await userEvent.type(ricerca(), 'srb');
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Pagine della tabella' })).getByRole('button', { name: 'Pagina 2' }));
    expect(righeCorpo(t)).toEqual(['SRB35', 'SRB36']);
    // i filtri di prima sono in cache: la tabella c'e' subito, ma e' un'altra
    cambiaFiltri({});
    t = screen.getByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    expect(ricerca().value).toBe('');
    expect(righeCorpo(t)).toHaveLength(25);
    expect(within(screen.getByRole('navigation', { name: 'Pagine della tabella' })).getByRole('button', { name: 'Pagina 1' }).getAttribute('aria-current')).toBe('page');
  });

  // V-01, N-03: il dettaglio e' dell'intervento intero; l'indirizzo conserva la selezione da cui ci si arriva
  it('drill-down: clic su una barra o su una riga apre il dettaglio dell intervento con la selezione', async () => {
    servi();
    const primo = conRouter(<DotazioneReport filtri={{ og: ['OG2'] }} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    act(() => clicSu(graficoDi('Dotazione, impegnato e pagamenti per intervento'), { name: 'SRA01', dataIndex: 0 }));
    await waitFor(() => expect(indirizzo(primo.router)).toBe('/finanziario/interventi/SRA01?og=OG2'));
    primo.unmount();
    servi();
    const secondo = conRouter(<DotazioneReport filtri={{}} />);
    await userEvent.click(await screen.findByRole('row', { name: "Apri il dettaglio dell'intervento SRA01" }));
    await waitFor(() => expect(indirizzo(secondo.router)).toBe('/finanziario/interventi/SRA01'));
  });

  it('selezione senza interventi: stato vuoto invece di zeri, anche per le quote (segnale da TX-0002)', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] }),
      rispondi('/api/finanziario/distribuzione-dotazione', { perimetro: 'REGIONALE', dotazioneSpesaPubblica: ZERO, quotaFeasr: ZERO, quotaNonFeasr: ZERO }),
    );
    conRouter(<DotazioneReport filtri={{ intervento: ['SRA99'] }} />);
    await waitFor(() => expect(screen.getAllByText(VUOTO_INTERVENTI)).toHaveLength(2));
    expect(screen.queryByText(/0,00/)).toBeNull();
    expect(graficiVivi()).toHaveLength(0);
  });

  it('sezioni nell ordine del wireframe dotazione: dotazione e quote affiancate, poi la tabella di RF002 (review v3 V-06, R14)', async () => {
    server.use(rispondi('/api/finanziario/spesa-per-intervento', F.SPESA), rispondi('/api/finanziario/distribuzione-dotazione', F.DISTRIBUZIONE));
    const client = clientDiTest();
    conRouter(<DotazioneReport filtri={{}} />, '/prova', client);
    await screen.findByRole('table', { name: /Dotazione, impegni e pagamenti per intervento/ });
    await trovaCard(QUOTE);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Dotazione, impegnato e pagamenti per intervento',
      QUOTE,
      'Spesa pubblica per intervento (RF002)',
    ]);
    // la griglia a due colonne affianca dotazione e quote
    const griglia = screen.getByRole('region', { name: 'Dotazione, impegnato e pagamenti per intervento' }).parentElement;
    expect(within(griglia as HTMLElement).getByRole('region', { name: QUOTE })).toBeTruthy();
    // una sola lettura di TX-0002 per le tre sezioni
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(1);
  });

  it('con TX-0002 ancora in attesa le quote restano in caricamento, senza mostrare prima i valori (R-15)', async () => {
    server.use(rispondi('/api/finanziario/distribuzione-dotazione', F.DISTRIBUZIONE));
    const rilascia = trattenuta('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] });
    const client = clientDiTest();
    conRouter(<DotazioneReport filtri={{ intervento: ['SRA99'] }} />, '/prova', client);
    await waitFor(() => expect(lettaConSuccesso(client, '/api/finanziario/distribuzione-dotazione')).toBe(true));
    await notifiche();
    // tre sezioni in caricamento: dotazione, quote, contributo e tabella (ordine del wireframe, review v3 V-06)
    expect(screen.getAllByText('Caricamento in corso…')).toHaveLength(3);
    expect(screen.queryByRole('region', { name: QUOTE })).toBeNull();
    await rilascia();
    await waitFor(() => expect(screen.getAllByText(VUOTO_INTERVENTI)).toHaveLength(2));
  });

  it('un intervento con dotazione 0,00 (come SRG08) non e uno stato vuoto: il grafico dice perche non si disegna', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [{ ...F.SPESA.righe[0], codiceIntervento: 'SRG08', dotazioneSpesaPubblica: ZERO, pagamentiTotali: ZERO }] }),
      rispondi('/api/finanziario/distribuzione-dotazione', { perimetro: 'REGIONALE', dotazioneSpesaPubblica: ZERO, quotaFeasr: ZERO, quotaNonFeasr: ZERO }),
    );
    conRouter(<DotazioneReport filtri={{ intervento: ['SRG08'] }} />);
    expect(await screen.findByRole('rowheader', { name: 'SRG08' })).toBeTruthy();
    const quote = await trovaCard(QUOTE);
    expect(within(quote).getByText('Grafico non disponibile: il totale è zero.')).toBeTruthy();
    // grafico non disegnabile: la tabella equivalente e' subito visibile
    expect(within(quote).getByRole('table', { name: 'Dotazione: quota FEASR e quota non FEASR' })).toBeTruthy();
    expect(screen.queryByText(VUOTO_INTERVENTI)).toBeNull();
  });

  it("perimetro ADA: il grafico per intervento non affianca la dotazione regionale ai pagamenti dell'area e lo dichiara", async () => {
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { ...F.SPESA, perimetro: 'ADA' }), rispondi('/api/finanziario/distribuzione-dotazione', F.DISTRIBUZIONE));
    conRouter(<DotazioneReport filtri={{}} />);
    const titolo = 'Dotazione, impegnato e pagamenti per intervento';
    await waitFor(() => expect(graficoDi(titolo).opzioni.length).toBeGreaterThan(0));
    const barre = card(titolo);
    // la dotazione regionale e le assenze dell'impegnato dell'area, fissate (P2-01)
    expect(within(barre).getByText('2 voci non nel grafico')).toBeTruthy();
    expect(within(barre).getByText(/^SRA01, impegnato di spesa pubblica: non disponibile/)).toBeTruthy();
    expect(within(barre).getByText("perimetro ADA: la dotazione regionale non si affianca ai pagamenti dell'area")).toBeTruthy();
    await vediTabella(titolo);
    // impegnato e pagamenti dell'area, senza la dotazione regionale (J-06)
    expect(within(barre).getByRole('table', { name: 'Impegnato e pagamenti totali (lordi, elenchi di liquidazione) per intervento' })).toBeTruthy();
    const tabellaRf002 = screen.getByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    expect(within(tabellaRf002).getByRole('columnheader', { name: 'Dotazione spesa pubblica (regionale)' })).toBeTruthy();
    expect(within(tabellaRf002).getByRole('columnheader', { name: 'Pagamenti totali (lordi, elenchi di liquidazione)' })).toBeTruthy();
    expect(screen.getByText(/i due valori non sono confrontabili/)).toBeTruthy();
  });

  it('senza il grant di TX-0003 la sezione delle quote lo dice e non legge (R-09)', async () => {
    servi();
    profilo('csr.tx-0002.read');
    const client = clientDiTest();
    conRouter(<DotazioneReport filtri={{}} />, '/prova', client);
    await sezioneNonDisponibile(QUOTE);
    await screen.findByRole('rowheader', { name: 'SRA01' });
    expect(letture(client, '/api/finanziario/distribuzione-dotazione')).toHaveLength(0);
  });

  it('senza il grant di TX-0002 non legge la spesa (nemmeno come segnale) e le quote mostrano i dati', async () => {
    servi();
    profilo('csr.tx-0003.read');
    const client = clientDiTest();
    conRouter(<DotazioneReport filtri={{}} />, '/prova', client);
    await sezioneNonDisponibile('Spesa pubblica per intervento (RF002)');
    await waitFor(() => expect(graficoDi(QUOTE).opzioni.length).toBeGreaterThan(0));
    expect(letture(client, '/api/finanziario/spesa-per-intervento')).toHaveLength(0);
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = conRouter(<DotazioneReport filtri={{}} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    await expectNoA11yViolations(container);
  });
});

describe('AvanzamentoReport (TX-0004..TX-0007)', () => {
  const RF004 = 'Importo stanziato rispetto alla dotazione (RF004)';
  const RF005 = "Pagamenti rispetto all'importo impegnato (RF005)";
  const RF006 = 'Importo impegnato rispetto alla dotazione (RF006)';
  const RF007 = 'Pagamenti rispetto alla dotazione (RF007)';
  const SEZIONI = [RF004, RF005, RF006, RF007];
  const servi = () =>
    server.use(
      rispondi('/api/finanziario/stanziato', F.STANZIATO),
      rispondi('/api/finanziario/pagamenti-su-impegnato', F.PAGAMENTI),
      rispondi('/api/finanziario/residuo-impegni', F.RESIDUO_IMPEGNI),
      rispondi('/api/finanziario/residuo-pagamenti', F.RESIDUO_PAGAMENTI),
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
    );
  it('KPI con le assenze dichiarate (mai zeri) e i valori presenti', async () => {
    servi();
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await regioneContiene('Importo stanziato', 'Non disponibile: fonte quadro sinottico non attiva');
    await regioneContiene('Importo stanziato', 'dai bandi del quadro sinottico (dato regionale)');
    await regioneContiene('Totale impegnato', 'Non disponibile: fonte impegni non attiva');
    await regioneContiene('Importo pagato (lordo, elenchi di liquidazione)', '220.000,00 €');
    // il quarto box e' la dotazione spesa pubblica (04/11/2026; il residuo resta nella ciambella e nella tabella di RF007)
    await regioneContiene('Dotazione spesa pubblica', '1.000.000,00 €');
    expect(screen.queryByRole('region', { name: 'Dotazione residua sui pagamenti' })).toBeNull();
  });

  it('quattro sezioni a card; senza tutte e due le parti la ciambella non inventa proporzioni e la tabella mostra cio che c e', async () => {
    servi();
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const rf004 = await trovaCard(RF004);
    expect(
      within(rf004).getByText(
        'Grafico non disponibile: manca una delle due parti (Importo stanziato: non disponibile (fonte quadro sinottico non attiva); Importo da stanziare: non disponibile (fonte quadro sinottico non attiva)).',
      ),
    ).toBeTruthy();
    const rf005 = await trovaCard(RF005);
    expect(within(rf005).getByText('Grafico non disponibile: manca una delle due parti (Impegnato ancora da pagare: non disponibile (fonte impegni non attiva)).')).toBeTruthy();
    expect(valoreDi(within(rf005).getByRole('table'), 'Pagamenti totali (lordi, elenchi di liquidazione)')).toBe('200.000,00 €');
    expect(within(await trovaCard(RF006)).getByText(/^Grafico non disponibile: manca una delle due parti/)).toBeTruthy();
    // R06: importi e percentuali nelle etichette, il totale al centro
    await waitFor(() => expect(descrizione(graficoDi(RF007))).toMatch(/^Pagamenti rispetto alla dotazione \(RF007\), suddivisione della dotazione fra pagamenti al netto delle rettifiche e dotazione residua: totale 1,0 M€; Pagamenti al netto delle rettifiche 200\.000,00\s€ \(20\s%\), Dotazione residua 800\.000,00\s€ \(80\s%\)\.$/));
    for (const s of [RF004, RF005, RF006]) expect(() => graficoDi(s)).toThrow();
    await vediTabella(RF007);
    expect(valoreDi(within(card(RF007)).getByRole('table'), 'Rettifiche')).toBe('20.000,00 €');
  });

  // V-09: senza impegni il flusso ridotto dalla dotazione ai pagamenti netti (TX-0007), con il ramo dell'impegnato dichiarato
  it("flussi: con gli impegni da fonte non attiva il sankey disegna il flusso ridotto da TX-0007 e dichiara il ramo dell'impegnato; niente gauge", async () => {
    servi();
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const titolo = 'Distribuzione dotazione spesa pubblica';
    await waitFor(() =>
      expect(descrizione(graficoDi(titolo)).replace(/\s/g, ' ')).toBe('Flusso della dotazione (1,0 M€): pagamenti netti 200.000,00 €, dotazione residua 800.000,00 €. 1 voce omessa per dati mancanti o non utilizzabili.'),
    );
    const sankey = card(titolo);
    expect(within(sankey).getByText('1 voce non nel grafico')).toBeTruthy();
    expect(within(sankey).getByText("Impegnato non disponibile (fonte impegni non attiva): il ramo dell'impegnato non si disegna")).toBeTruthy();
    await vediTabella(titolo);
    const voci = within(sankey).getByRole('table', { name: "Dalla dotazione all'impegnato e al pagato" });
    // V-08: il da impegnare e' il residuo di TX-0006, non un calcolo del browser
    expect(valoreDi(voci, 'Da impegnare (dotazione residua sugli impegni)')).toBe('non disponibile (fonte impegni non attiva)');
    expect(valoreDi(voci, 'Pagamenti al netto delle rettifiche')).toBe('200.000,00 €');
    expect(valoreDi(voci, 'Dotazione residua sui pagamenti')).toBe('800.000,00 €');
    // note di revisione del 17/11/2026 (punto 2): il gauge accanto al flusso non c'e' piu' (resta nel dettaglio dell'intervento)
    expect(screen.queryByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toBeNull();
  });

  it('il flusso legge TX-0006, TX-0005 e TX-0007: senza il grant di TX-0006 lo dice come la sezione RF006 e TX-0006 non si legge (R-09)', async () => {
    servi();
    profilo('csr.tx-0004.read', 'csr.tx-0005.read', 'csr.tx-0007.read');
    const client = clientDiTest();
    renderConQuery(<AvanzamentoReport filtri={{}} />, client);
    // dal 24/12/2026 anche il rapporto "Impegnato sulla dotazione", che legge TX-0006
    await waitFor(() => expect(screen.getAllByText(NON_DISPONIBILE_PROFILO)).toHaveLength(3));
    expect(within(card('Distribuzione dotazione spesa pubblica')).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    expect(within(card(RF006)).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    expect(within(card('Impegnato sulla dotazione')).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
    await notifiche();
    expect(letture(client, '/api/finanziario/residuo-impegni')).toHaveLength(0);
  });

  // A-07: KPI e flussi rileggono dalla cache la transazione della sezione e in errore tacciono: l'avviso e' uno solo
  it('TX-0007 in errore: un solo avviso, quello della sezione RF007; le tessere del pagato e del residuo e i flussi non compaiono', async () => {
    servi();
    server.use(rispondi('/api/finanziario/residuo-pagamenti', problema(500, 'ERRORE_INTERNO'), 500));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await trovaCard(RF006);
    await regioneContiene('Totale impegnato', 'Non disponibile: fonte impegni non attiva');
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1));
    await notifiche();
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1));
    const avviso = screen.getByRole('alert');
    expect(within(avviso).getByRole('button', { name: 'Riprova' })).toBeTruthy();
    for (const nome of ['Importo pagato (lordo, elenchi di liquidazione)', 'Dotazione spesa pubblica', 'Distribuzione dotazione spesa pubblica', RF007]) {
      expect(screen.queryByRole('region', { name: nome })).toBeNull();
    }
    expect(screen.getByRole('region', { name: 'Importo stanziato' })).toBeTruthy();
    // l'avviso e' quello di TX-0007: con la lettura di nuovo a buon fine, Riprova riporta la sezione, le tessere e i flussi
    server.use(rispondi('/api/finanziario/residuo-pagamenti', F.RESIDUO_PAGAMENTI));
    await userEvent.click(within(avviso).getByRole('button', { name: 'Riprova' }));
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
    await regioneContiene('Importo pagato (lordo, elenchi di liquidazione)', '220.000,00 €');
    expect(screen.getByRole('region', { name: 'Distribuzione dotazione spesa pubblica' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('pagamenti netti non calcolabili: RF007 lo dice con il motivo, senza ripiegare sull importo pagato lordo', async () => {
    servi();
    server.use(rispondi('/api/finanziario/residuo-pagamenti', { ...F.RESIDUO_PAGAMENTI, pagamentiNettoRettifiche: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null } }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const rf007 = await trovaCard(RF007);
    expect(within(rf007).getByText(/^Grafico non disponibile: manca una delle due parti \(Pagamenti al netto delle rettifiche: non calcolabile/)).toBeTruthy();
    expect(valoreDi(within(rf007).getByRole('table'), 'Pagamenti al netto delle rettifiche')).toMatch(/^non calcolabile/);
    expect(valoreDi(within(rf007).getByRole('table'), 'Importo pagato (lordo, elenchi di liquidazione)')).toBe('220.000,00 €');
  });

  it('perimetro per sezione: dati di programma regionali accanto a misure ADA', async () => {
    servi();
    server.use(rispondi('/api/finanziario/pagamenti-su-impegnato', { ...F.PAGAMENTI, perimetro: 'ADA' }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(within(card(RF005)).getByText('Fonte: TX-0005 · Perimetro ADA')).toBeTruthy());
    expect(within(card(RF004)).getByText('Fonte: TX-0004 · Perimetro REGIONALE')).toBeTruthy();
  });

  it('perimetro ADA su RF007: sottotitolo che dichiara i valori non confrontabili, dotazione dichiarata regionale', async () => {
    servi();
    server.use(rispondi('/api/finanziario/residuo-pagamenti', { ...F.RESIDUO_PAGAMENTI, perimetro: 'ADA' }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
    expect(within(card(RF007)).getByText(/La dotazione è regionale, i pagamenti sono della tua area: non confrontabili\./)).toBeTruthy();
    await vediTabella(RF007);
    expect(within(card(RF007)).getByRole('rowheader', { name: 'Dotazione spesa pubblica (regionale)' })).toBeTruthy();
  });

  // regressione: col perimetro ADA il flusso non mette in rapporto i pagamenti dell'area e la dotazione regionale (il gauge, che
  // faceva lo stesso, non e' piu' in pagina dal 17/11/2026)
  it('perimetro ADA: il flusso della dotazione non si disegna (non confrontabile)', async () => {
    servi();
    server.use(rispondi('/api/finanziario/residuo-pagamenti', { ...F.RESIDUO_PAGAMENTI, perimetro: 'ADA' }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
    expect(screen.queryByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toBeNull();
    const flusso = await trovaCard('Distribuzione dotazione spesa pubblica');
    expect(within(flusso).getByText("Grafico non disponibile: perimetro ADA: la dotazione è regionale, impegni e pagamenti sono dell'area: il flusso non è confrontabile.")).toBeTruthy();
    expect(() => graficoDi('Distribuzione dotazione spesa pubblica')).toThrow();
  });

  it('selezione senza interventi (righe di TX-0002): quattro stati vuoti', async () => {
    servi();
    server.use(rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] }));
    renderConQuery(<AvanzamentoReport filtri={{ intervento: ['SRA99'] }} />);
    await waitFor(() => expect(screen.getAllByText(VUOTO_INTERVENTI)).toHaveLength(4));
    for (const s of SEZIONI) expect(screen.queryByRole('region', { name: s })).toBeNull();
  });

  it('con TX-0002 ancora in attesa le quattro sezioni restano in caricamento, senza mostrare prima i valori (R-15)', async () => {
    servi();
    const rilascia = trattenuta('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] });
    const client = clientDiTest();
    renderConQuery(<AvanzamentoReport filtri={{ intervento: ['SRA99'] }} />, client);
    const sezioni = ['stanziato', 'pagamenti-su-impegnato', 'residuo-impegni', 'residuo-pagamenti'].map((s) => `/api/finanziario/${s}`);
    await waitFor(() => expect(sezioni.every((p) => lettaConSuccesso(client, p))).toBe(true));
    await notifiche();
    // le quattro sezioni, il residuo per intervento (R08) e un solo caricamento per KPI e flussi
    expect(screen.getAllByText('Caricamento in corso…')).toHaveLength(6);
    for (const s of SEZIONI) expect(screen.queryByRole('region', { name: s })).toBeNull();
    expect(screen.queryByText(/manca una delle due parti/)).toBeNull();
    await rilascia();
    await waitFor(() => expect(screen.getAllByText(VUOTO_INTERVENTI)).toHaveLength(4));
  });

  // regressione R-15: KPI e flussi seguono il segnale di TX-0002 come le quattro sezioni (prima mostravano gli zeri)
  it('selezione senza interventi: nemmeno KPI e flussi mostrano zeri', async () => {
    servi();
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] }),
      rispondi('/api/finanziario/residuo-pagamenti', {
        perimetro: 'REGIONALE',
        dotazioneSpesaPubblica: ZERO,
        importoPagato: ZERO,
        // forma del contratto 1.5.0 (R08; review V1-12): le rettifiche al posto dei recuperi, e gli interventi
        importoRettifiche: ZERO,
        pagamentiNettoRettifiche: ZERO,
        dotazioneResidua: ZERO,
        interventi: [],
      }),
    );
    renderConQuery(<AvanzamentoReport filtri={{ intervento: ['SRA99'] }} />);
    await waitFor(() => expect(screen.getAllByText(VUOTO_INTERVENTI)).toHaveLength(4));
    // con la selezione vuota il residuo per intervento non aggiunge un quinto avviso (review V1-06)
    expect(screen.queryByText('Nessun dato da mostrare.')).toBeNull();
    expect(screen.queryAllByText(/^0,00\s€$/)).toHaveLength(0);
    expect(screen.queryAllByText(/0,00.€/)).toHaveLength(0);
  });

  it('importi a zero con interventi nella selezione: dati, non stato vuoto', async () => {
    servi();
    server.use(rispondi('/api/finanziario/stanziato', { perimetro: 'REGIONALE', importoStanziato: ZERO, importoDaStanziare: ZERO }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const rf004 = await trovaCard(RF004);
    expect(within(rf004).getByText('Grafico non disponibile: il totale è zero.')).toBeTruthy();
    expect(valoreDi(within(rf004).getByRole('table'), 'Importo stanziato')).toBe('0,00 €');
    await regioneContiene('Importo stanziato', '0,00 €');
    expect(screen.queryByText(VUOTO_INTERVENTI)).toBeNull();
  });

  it('un totale NON_VALORIZZATO e "non calcolabile" e rimanda al riepilogo per intervento', async () => {
    servi();
    server.use(rispondi('/api/finanziario/residuo-impegni', { ...F.RESIDUO_IMPEGNI, importoImpegnato: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null } }));
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const rf006 = await trovaCard(RF006);
    expect(valoreDi(within(rf006).getByRole('table'), 'Importo impegnato')).toBe(
      'non calcolabile (manca per almeno un intervento della selezione: vedi il riepilogo per intervento)',
    );
  });

  it('senza il grant di TX-0005 il KPI, la sezione e il flusso della dotazione (che usa TX-0005) lo dicono, le altre sezioni restano', async () => {
    servi();
    profilo('csr.tx-0004.read', 'csr.tx-0006.read', 'csr.tx-0007.read');
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    // dal 24/12/2026 anche il rapporto "Pagato sull'impegnato", che legge TX-0005
    await waitFor(() => expect(screen.getAllByText(NON_DISPONIBILE_PROFILO)).toHaveLength(4));
    expect(within(card(RF005)).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    expect(within(card("Pagato sull'impegnato")).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    expect(within(card('Totale impegnato')).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    expect(within(card('Distribuzione dotazione spesa pubblica')).getByText(NON_DISPONIBILE_PROFILO)).toBeTruthy();
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
  });

  // regressione R-09: KPI e flussi leggono nei figli di ConGrant (prima leggevano TX-0005 anche senza il grant)
  it('senza il grant di TX-0005 non si legge TX-0005 (R-09)', async () => {
    servi();
    profilo('csr.tx-0004.read', 'csr.tx-0006.read', 'csr.tx-0007.read');
    const client = clientDiTest();
    renderConQuery(<AvanzamentoReport filtri={{}} />, client);
    await waitFor(() => expect(lettaConSuccesso(client, '/api/finanziario/residuo-pagamenti')).toBe(true));
    await notifiche();
    expect(letture(client, '/api/finanziario/pagamenti-su-impegnato')).toHaveLength(0);
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF007).opzioni.length).toBeGreaterThan(0));
    await expectNoA11yViolations(container);
  });
});

describe('DomandeReport (TX-0008..TX-0010)', () => {
  const RF008 = 'Domande per anno di raccolta (RF008)';
  const RF010 = 'Importi per anno di raccolta (RF010)';
  const servi = () =>
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', F.DOMANDE_PER_ANNO),
      rispondi('/api/finanziario/importi-per-anno', F.IMPORTI_PER_ANNO),
    );

  it('KPI dei totali, due card con il grafico e le tabelle di dettaglio con la riga senza anno di raccolta', async () => {
    servi();
    conRouter(<DomandeReport filtri={{}} />);
    // it-IT non raggruppa le migliaia nei numeri di quattro cifre
    await regioneContiene('Domande presentate', '1.200');
    expect(testo(screen.getByRole('region', { name: 'di cui prima annualità' }).textContent)).toContain('400');
    expect(screen.getByText('Totale domande presentate (RF009) · Perimetro REGIONALE')).toBeTruthy();
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    expect(graficoDi(RF008).opzioni.length).toBeGreaterThan(0);
    expect(graficoDi(RF010).opzioni.length).toBeGreaterThan(0);
    expect(screen.getAllByRole('rowheader', { name: 'senza anno di raccolta' })).toHaveLength(2);
    const importi = screen.getByRole('table', { name: 'Importi per anno di raccolta' });
    expect(within(importi).getByRole('columnheader', { name: 'Importo decretato (elenchi di liquidazione)' })).toBeTruthy();
    expect(testo(importi.textContent)).toMatch(/non disponibile ?fonte quadro sinottico non attiva/);
    await vediTabella(RF010);
    expect(within(card(RF010)).getByRole('table', { name: 'Importi per anno di raccolta: stanziato, ammesso e decretato' })).toBeTruthy();
  });

  // V-15: le quattro tessere del wireframe domande
  it("quattro KPI: domande presentate e di prima annualita (TX-0009), importo ammesso somma degli anni con le domande senza ammesso, importo stanziato con il motivo", async () => {
    servi();
    conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(valoreKpi('Importo ammesso')).toBe('910.000,00 €'));
    expect(notaKpi('Importo ammesso')).toBe('90 domande senza importo ammesso: non entrano nella somma');
    expect(valoreKpi('Importo stanziato')).toBe('Non disponibile: fonte quadro sinottico non attiva');
    await waitFor(() => expect(valoreKpi('Domande presentate')).toBe('1.200'));
    expect(valoreKpi('di cui prima annualità')).toBe('400');
  });

  // N-14: l'anno si sceglie anche da tastiera; il controllo resta montato, il focus non si perde togliendo la scelta
  it("anno del dettaglio dal clic sul grafico o dalla scelta sopra la tabella; 'Tutti gli anni' la riporta intera", async () => {
    servi();
    conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF008).opzioni.length).toBeGreaterThan(0));
    const anni = () => within(screen.getByRole('table', { name: 'Domande per anno di raccolta' })).getAllByRole('rowheader').map((c) => c.textContent);
    const scelta = () => screen.getByRole('combobox', { name: 'Anno di raccolta' }) as HTMLSelectElement;
    expect(anni()).toEqual(['2024', 'senza anno di raccolta']);
    expect(Array.from(scelta().options).map((o) => o.textContent)).toEqual(['Tutti gli anni', '2024', 'senza anno di raccolta']);
    act(() => clicSu(graficoDi(RF008), { name: '2024', dataIndex: 0 }));
    await waitFor(() => expect(anni()).toEqual(['2024']));
    expect(scelta().value).toBe('2024');
    // il backend non filtra per anno: i file hanno tutti gli anni e la pagina lo dice (review v3 X-04)
    expect(screen.getByText('I file CSV e XLSX contengono tutti gli anni di raccolta, non solo il 2024.')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Scarica la tabella Domande per anno (tutti gli anni, non solo il 2024)' })).toBeTruthy();
    const controllo = scelta();
    await userEvent.selectOptions(controllo, 'Tutti gli anni');
    expect(anni()).toEqual(['2024', 'senza anno di raccolta']);
    expect(scelta()).toBe(controllo);
    // anche le domande senza anno di raccolta sono un anno che si puo' scegliere, dal grafico o dalla scelta
    await userEvent.selectOptions(controllo, 'senza anno di raccolta');
    expect(anni()).toEqual(['senza anno di raccolta']);
    act(() => clicSu(graficoDi(RF008), { name: '2024', dataIndex: 0 }));
    await waitFor(() => expect(anni()).toEqual(['2024']));
    // un nome che non e' un anno delle righe non filtra la tabella fino al vuoto
    act(() => clicSu(graficoDi(RF008), { name: 'Prima annualità', dataIndex: 0 }));
    await waitFor(() => expect(anni()).toEqual(['2024', 'senza anno di raccolta']));
  });

  // N-01: una selezione nuova e' un dettaglio nuovo, l'anno scelto prima non resta
  it("cambio dei filtri dopo la scelta di un anno: il dettaglio torna a tutti gli anni", async () => {
    servi();
    const { cambiaFiltri } = conFiltriVariabili(DomandeReport, {});
    await waitFor(() => expect(graficoDi(RF008).opzioni.length).toBeGreaterThan(0));
    const anni = () => within(screen.getByRole('table', { name: 'Domande per anno di raccolta' })).getAllByRole('rowheader').map((c) => c.textContent);
    act(() => clicSu(graficoDi(RF008), { name: '2024', dataIndex: 0 }));
    await waitFor(() => expect(anni()).toEqual(['2024']));
    cambiaFiltri({ og: ['OG2'] });
    await waitFor(() => expect(anni()).toEqual(['2024', 'senza anno di raccolta']));
    expect((screen.getByRole('combobox', { name: 'Anno di raccolta' }) as HTMLSelectElement).value).toBe('');
  });

  it('perimetro ADA senza domande: lo stato vuoto (status) nomina la propria area', async () => {
    servi();
    server.use(rispondi('/api/finanziario/domande-per-anno', { perimetro: 'ADA', righe: [] }));
    conRouter(<DomandeReport filtri={{}} />);
    const vuoto = await screen.findByText(/Nessun dato nella tua area \(perimetro ADA\)/);
    const stato = vuoto.closest('[role]') as HTMLElement;
    expect(stato.getAttribute('role')).toBe('status');
    expect(within(stato).getByText('Perimetro ADA')).toBeTruthy();
    expect(() => graficoDi(RF008)).toThrow();
  });

  it('senza il grant di TX-0009 il totale lo dice e non legge; le altre sezioni restano', async () => {
    servi();
    profilo('csr.tx-0008.read', 'csr.tx-0010.read');
    const client = clientDiTest();
    conRouter(<DomandeReport filtri={{}} />, '/prova', client);
    await sezioneNonDisponibile('Totale domande presentate (RF009)');
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    expect(letture(client, '/api/finanziario/totale-domande')).toHaveLength(0);
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    await screen.findByRole('region', { name: 'Domande presentate' });
    await expectNoA11yViolations(container);
  });
});

describe('SigcReport (TX-0012, TX-0013)', () => {
  const RF012 = 'Domande SIGC (RF012)';
  const RF013 = 'Importi SIGC (RF013)';
  const servi = () => server.use(rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE), rispondi('/api/finanziario/sigc/importi', F.SIGC_IMPORTI));
  const VUOTO_SIGC = 'Nessuna domanda SIGC per i filtri scelti. Modifica i filtri.';

  it('barre delle domande e cascata montate, voci in tabella con le definizioni (D-09 Rev. 4), nessuna nota sotto le tabelle', async () => {
    servi();
    conRouter(<SigcReport filtri={{}} />);
    const domande = await screen.findByRole('table', { name: 'Domande SIGC' });
    expect(valoreDi(domande, 'Presentate')).toBe('800');
    expect(valoreDi(domande, "Pagate (pagato maggiore di zero e almeno pari all'ammesso)")).toBe('380');
    expect(valoreDi(domande, "Pagate parzialmente (pagato maggiore di zero e minore dell'ammesso)")).toBe('120');
    expect(valoreDi(domande, 'Da pagare (ammesse e non pagate)')).toBe('200');
    expect(valoreDi(domande, 'Senza importi (non classificabili)')).toBe('60');
    expect(valoreDi(domande, 'Ammesso e pagato a zero (non ammesse e non pagate)')).toBe('40');
    // note di revisione del 17/11/2026 (punti 9 e 10): niente spiegazioni sotto le due tabelle
    expect(screen.queryByText(/^Pagate e da pagare vengono dagli importi della domanda/)).toBeNull();
    expect(screen.queryByText(/^Importi della domanda\. Ancora da pagare e pagato oltre l'ammesso/)).toBeNull();
    const importi = await screen.findByRole('table', { name: 'Importi SIGC' });
    expect(valoreDi(importi, 'Importo ammesso')).toBe('4.500.000,00 €');
    expect(valoreDi(importi, 'Importo pagato')).toBe('3.000.000,00 €');
    expect(valoreDi(importi, "Pagato oltre l'ammesso")).toBe('100.000,00 €');
    expect(valoreDi(importi, 'Ancora da pagare')).toBe('1.600.000,00 €');
    expect(screen.queryByText(/Fonti diverse|elenchi di liquidazione|dal DTO|presentate meno pagate/)).toBeNull();
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    expect(descrizione(graficoDi(RF012))).toContain('Le voci dopo le presentate non si sovrappongono e sommano alle presentate.');
    // R13 forma B: due barre impilate; il pagato oltre l'ammesso e' una nota fra le voci non nel grafico
    expect(testo(descrizione(graficoDi(RF013)))).toContain('ammesso 4,5 M€ = pagato 2,9 M€ + ancora da pagare 1,6 M€ (più 100.000,00 € pagati oltre l\'ammesso)');
    await vediTabella(RF013);
    expect(within(card(RF013)).getByRole('table', { name: "Importi delle domande SIGC: dal richiesto all'ancora da pagare" })).toBeTruthy();
  });

  it('grafici: PNG, CSV e XLSX; CSV e XLSX della TX dal backend coi filtri della pagina', async () => {
    servi();
    const richieste: string[] = [];
    server.use(
      http.get('*/api/finanziario/sigc/:report/:formato', ({ request }) => {
        const u = new URL(request.url);
        richieste.push(`${u.pathname}${u.search} ${request.headers.get('X-Requested-With')}`);
        return new HttpResponse('dati', { headers: { 'Content-Type': 'text/csv' } });
      }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    conRouter(<SigcReport filtri={{ intervento: ['SRA01'] }} />);
    const gruppo = await screen.findByRole('group', { name: `Scarica il grafico ${RF012}` });
    expect(within(gruppo).getAllByRole('button').map((b) => b.textContent)).toEqual(['PNG', 'CSV', 'XLSX']);
    await userEvent.click(screen.getByRole('button', { name: `Scarica il grafico ${RF012} in XLSX` }));
    await userEvent.click(screen.getByRole('button', { name: `Scarica il grafico ${RF013} in CSV` }));
    await waitFor(() => expect(richieste).toHaveLength(2));
    expect(richieste).toEqual(['/api/finanziario/sigc/domande/xlsx?intervento=SRA01 XMLHttpRequest', '/api/finanziario/sigc/importi/csv?intervento=SRA01 XMLHttpRequest']);
    expect(clic.mock.contexts.map((a) => (a as HTMLAnchorElement).download)).toEqual(['domande-sigc-rf012-tx-0012.xlsx', 'importi-sigc-rf013-tx-0013.csv']);
    clic.mockRestore();
  });

  it('importi a zero con domande presentate: dati, non stato vuoto', async () => {
    server.use(
      rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE),
      rispondi('/api/finanziario/sigc/importi', {
        ...F.SIGC_IMPORTI,
        richiesto: ZERO,
        ammesso: ZERO,
        pagato: ZERO,
        ancoraDaPagare: ZERO,
        pagatoOltreAmmesso: ZERO,
        domandeSenza: { richiesto: 0, ammesso: 0, pagato: 0 },
      }),
    );
    conRouter(<SigcReport filtri={{}} />);
    expect(valoreDi(await screen.findByRole('table', { name: 'Importi SIGC' }), 'Importo richiesto')).toBe('0,00 €');
    expect(screen.queryByText(VUOTO_SIGC)).toBeNull();
  });

  it('nessuna domanda SIGC nella selezione: stato vuoto del wireframe per domande e importi, non zeri', async () => {
    server.use(
      rispondi('/api/finanziario/sigc/domande', { perimetro: 'REGIONALE', presentate: 0, pagate: 0, daPagare: 0 }),
      rispondi('/api/finanziario/sigc/importi', { perimetro: 'REGIONALE', richiesto: ZERO, ammesso: ZERO, pagato: ZERO, ancoraDaPagare: ZERO, domandeSenza: { richiesto: 0, ammesso: 0, pagato: 0 } }),
    );
    conRouter(<SigcReport filtri={{ intervento: ['SRA99'] }} />);
    await waitFor(() => expect(screen.getAllByText(VUOTO_SIGC)).toHaveLength(2));
    expect(screen.queryAllByText(/0,00.€/)).toHaveLength(0);
    expect(graficiVivi()).toHaveLength(0);
  });

  it('con il solo grant degli importi non legge le domande SIGC, nemmeno per il segnale di vuoto (R-09)', async () => {
    servi();
    profilo('csr.tx-0013.read');
    const client = clientDiTest();
    conRouter(<SigcReport filtri={{}} />, '/prova', client);
    expect(valoreDi(await screen.findByRole('table', { name: 'Importi SIGC' }), 'Importo ammesso')).toBe('4.500.000,00 €');
    await sezioneNonDisponibile(RF012);
    expect(letture(client, '/api/finanziario/sigc/domande')).toHaveLength(0);
  });

  it('con TX-0012 ancora in attesa gli importi restano in caricamento, senza mostrare prima i valori (R-15)', async () => {
    servi();
    const rilascia = trattenuta('/api/finanziario/sigc/domande', F.SIGC_DOMANDE);
    const client = clientDiTest();
    conRouter(<SigcReport filtri={{}} />, '/prova', client);
    await waitFor(() => expect(lettaConSuccesso(client, '/api/finanziario/sigc/importi')).toBe(true));
    await notifiche();
    expect(screen.queryByRole('table', { name: 'Importi SIGC' })).toBeNull();
    expect(screen.getAllByText('Caricamento in corso…')).toHaveLength(2);
    expect(graficiVivi()).toHaveLength(0);
    await rilascia();
    expect(valoreDi(await screen.findByRole('table', { name: 'Importi SIGC' }), 'Importo ammesso')).toBe('4.500.000,00 €');
  });

  it('a11y: zero violazioni axe', async () => {
    servi();
    const { container } = conRouter(<SigcReport filtri={{}} />);
    await screen.findByRole('table', { name: 'Importi SIGC' });
    await waitFor(() => expect(graficiVivi()).toHaveLength(2));
    await expectNoA11yViolations(container);
  });
});

describe('RiservaReport (TX-0014)', () => {
  it('senza anno chiede di sceglierlo e non legge; la scelta si applica con Mostra', async () => {
    const onCambia = vi.fn();
    const client = clientDiTest();
    renderConQuery(<RiservaReport anno={undefined} onCambiaAnno={onCambia} />, client);
    expect(screen.getByRole('status').textContent).toBe("Scegli l'anno della riserva da consultare.");
    await userEvent.selectOptions(screen.getByLabelText('Anno di riferimento (anno n)'), '2025');
    expect(onCambia).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Mostra' }));
    expect(onCambia).toHaveBeenCalledWith(2025);
    expect(client.getQueryCache().getAll().filter((q) => String(q.queryKey[0]).startsWith('/api/finanziario/riserva'))).toHaveLength(0);
  });

  it('il 404 NOT_FOUND e uno stato vuoto spiegato (status), non un errore', async () => {
    server.use(rispondi('/api/finanziario/riserva/2025', problema(404, 'NOT_FOUND'), 404));
    renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    const vuoto = await screen.findByText('Nessuna riserva calcolata per il 2025. Scegli un altro anno.');
    expect(vuoto.closest('[role]')?.getAttribute('role')).toBe('status');
    expect(within(screen.getByRole('region', { name: "Riserva di efficacia (5% e 2%) dell'anno 2025 (RF014)" })).getByText(/^Nessuna riserva calcolata/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    // per un anno mai calcolato nessun pulsante di download: il backend risponderebbe 404 anche all'export
    expect(screen.queryByRole('group', { name: 'Scarica i dati della riserva 2025' })).toBeNull();
  });

  it("CSV e XLSX della riserva dell'anno dal backend, solo con la riserva caricata", async () => {
    let percorso = '';
    server.use(
      rispondi('/api/finanziario/riserva/2025', F.RISERVA),
      http.get('*/api/finanziario/riserva/2025/:formato', ({ request }) => {
        percorso = new URL(request.url).pathname;
        return new HttpResponse('dati', { headers: { 'Content-Type': 'text/csv' } });
      }),
    );
    URL.createObjectURL = vi.fn(() => 'blob:prova');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Scarica i dati della riserva 2025 in XLSX' }));
    await waitFor(() => expect(percorso).toBe('/api/finanziario/riserva/2025/xlsx'));
    expect((clic.mock.contexts[0] as HTMLAnchorElement).download).toBe('riserva-di-efficacia-2025-tx-0014.xlsx');
    clic.mockRestore();
  });

  // V-17: accumulato, congelato, utilizzato e residuo come tessere, sopra la tabella delle voci di contorno
  it("sei KPI (riserva al 5% e residuo al 2%, con percentuali e finestre) sopra la tabella delle voci, nella sezione dell'anno", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 1, 1));
    try {
      const riserva = {
        ...F.RISERVA,
        montantePagamenti: 100000000,
        importoAccumulato: 5000000,
        importoCongelato: 5000000,
        importoUtilizzato: 3000000,
        importoResiduoDisponibile: 2000000,
        importoUtilizzatoResiduo: 1000000,
        residuoAncoraDisponibile: 1000000,
        percentualeUtilizzoRiserva: 60,
        percentualeUtilizzoResiduo: 50,
        utilizzoProgressivo: [],
      };
      server.use(rispondi('/api/finanziario/riserva/2025', riserva));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      const sezione = await screen.findByRole('region', { name: "Riserva di efficacia (5% e 2%) dell'anno 2025 (RF014)" });
      const voci = await within(sezione).findByRole('table', { name: /^Riserva dell'anno 2025/ });
      const KPI = ['Importo accumulato', 'Importo congelato', 'Utilizzato riserva 5%', 'Residuo 2%', 'Utilizzato riserva 2%', 'Residuo 2% ancora disponibile'];
      expect(KPI.map(valoreKpi)).toEqual(['5,0 M€', '5,0 M€', '3,0 M€', '2,0 M€', '1,0 M€', '1,0 M€']);
      expect(notaKpi('Importo accumulato')).toBe('Fase: residuo (2% del montante, dal 01/01/2027)');
      // R4a e R4b (mail del 14/12/2026): percentuale d'uso e finestra delle date di ogni quota
      expect(notaKpi('Utilizzato riserva 5%')).toMatch(/^60 % della riserva congelata \(5,0.M€\); utilizzi dal 01\/07\/2026 al 31\/12\/2026$/);
      expect(notaKpi('Utilizzato riserva 2%')).toMatch(/^50 % del residuo \(2,0.M€\); utilizzi dal 01\/01\/2027 al 31\/12\/2027$/);
      expect(notaKpi('Residuo 2% ancora disponibile')).toBe('= residuo 2% meno utilizzato riserva 2%');
      for (const k of KPI) {
        const tessera = within(sezione).getByRole('region', { name: k });
        expect(tessera.compareDocumentPosition(voci) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
      expect(valoreDi(voci, 'Montante dei pagamenti')).toBe('100.000.000,00 €');
    } finally {
      vi.useRealTimers();
    }
  });

  it('un errore diverso dal 404 NOT_FOUND resta un errore (alert)', async () => {
    server.use(rispondi('/api/finanziario/riserva/2025', problema(403, 'ACCESSO_NEGATO'), 403));
    renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    expect((await screen.findByRole('alert')).textContent).toContain('Non hai i permessi');
  });

  it('scenario SC-FI_RISERVA: fase di oggi, importi dell estrazione dichiarati, residuo disponibile, utilizzo progressivo', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 3, 15));
    try {
      server.use(rispondi('/api/finanziario/riserva/2025', F.RISERVA));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      const valori = await screen.findByRole('table', { name: "Riserva dell'anno 2025: valori all'estrazione del 31/03/2027" });
      expect(valoreDi(valori, 'Fase (calcolata al giorno della consultazione)')).toBe('residuo (2% del montante, dal 01/01/2027)');
      expect(screen.queryByText(/precedente all'inizio della fase attuale/)).toBeNull();
      expect(valoreDi(valori, 'Utilizzato riserva 5%')).toBe('300,00 €');
      expect(valoreDi(valori, 'Residuo 2%')).toBe('200,00 €');
      expect(valoreDi(valori, 'Utilizzato riserva 2%')).toBe('50,00 €');
      expect(valoreDi(valori, 'Residuo 2% ancora disponibile')).toBe('150,00 €');
      expect(valori.textContent).not.toContain('previsto');
      expect(within(valori).getByText('fonte regola n+2 e vincolo di pagamento entro ottobre non attiva')).toBeTruthy();
      expect(screen.getByText('Regionale: tutte le domande della regione')).toBeTruthy();
      // R4a: utilizzi con data, riferimento (DGR) e quota; il cumulato riparte col residuo
      const utilizzo = screen.getByRole('table', { name: 'Utilizzo progressivo' });
      expect(within(utilizzo).getAllByRole('rowheader').map((c) => c.textContent)).toEqual(['15/07/2026', '10/09/2026', '15/02/2027']);
      expect(within(utilizzo).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Data', 'Riferimento', 'Quota', 'Importo', 'Cumulato della quota']);
      const ultima = within(utilizzo).getAllByRole('row').at(-1)!;
      expect(within(ultima).getAllByRole('cell').map((c) => c.textContent?.replace(/\s/g, ' '))).toEqual(['DGR 1/2027', 'Residuo 2%', '50,00 €', '50,00 €']);
      const titolo = 'Utilizzo progressivo cumulato';
      await waitFor(() => expect(graficoDi(titolo).opzioni.length).toBeGreaterThan(0));
      await vediTabella(titolo);
      expect(screen.getByRole('table', { name: /^Utilizzo progressivo della riserva \(riserva del 5%: 500,00.€; residuo del 2% assegnato: 200,00.€\)$/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('istantanea prima del congelamento: congelato e residuo spiegati con le date; utilizzo oltre la riserva segnalato', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 4, 10));
    try {
      server.use(
        rispondi('/api/finanziario/riserva/2025', {
          ...F.RISERVA,
          fase: 'ACCUMULO',
          dataEstrazione: '2026-05-06',
          importoCongelato: null,
          importoResiduoDisponibile: null,
          importoUtilizzato: 600,
          importoUtilizzatoResiduo: 0,
          residuoAncoraDisponibile: null,
          percentualeUtilizzoRiserva: 120,
          percentualeUtilizzoResiduo: null,
          utilizzoProgressivo: [],
        }),
      );
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      expect(await screen.findByText('accumulo (dal 01/10/2025 al 30/06/2026)')).toBeTruthy();
      expect(screen.getByText("non ancora congelato all'estrazione del 06/05/2026: si congela al 30/06/2026")).toBeTruthy();
      // residuo e residuo ancora disponibile non ancora calcolati: la stessa spiegazione nelle due voci (review step9 J19)
      expect(screen.getAllByText(/non ancora calcolato .* al congelamento del 30\/06\/2026/)).toHaveLength(2);
      expect(screen.getByText(/L'utilizzato della riserva al 5% supera la riserva/)).toBeTruthy();
      expect(screen.queryByText(/L'utilizzato della riserva al 2% supera il residuo/)).toBeNull();
      expect(screen.getByText('Nessun utilizzo registrato.')).toBeTruthy();
      expect(graficiVivi()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('review step9 J14 e J16: utilizzo oltre il residuo in ambra col resto negativo; i sei riquadri nell ordine del wireframe, gli ultimi due sotto', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 3, 15));
    try {
      server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, importoUtilizzatoResiduo: 250, residuoAncoraDisponibile: -50, percentualeUtilizzoResiduo: 125 }));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      expect(await screen.findByText(/L'utilizzato della riserva al 2% supera il residuo assegnato/)).toBeTruthy();
      expect(screen.queryByText(/L'utilizzato della riserva al 5% supera la riserva/)).toBeNull();
      expect(screen.getByRole('region', { name: 'Utilizzato riserva 2%' }).querySelector('.ui-tono-ambra')).toBeTruthy();
      expect(screen.getByRole('region', { name: 'Utilizzato riserva 5%' }).querySelector('.ui-tono-verde')).toBeTruthy();
      expect(notaKpi('Utilizzato riserva 2%')).toMatch(/^125 % del residuo \(200,00.€\); utilizzi dal 01\/01\/2027 al 31\/12\/2027; supera il residuo assegnato$/);
      expect(valoreKpi('Residuo 2% ancora disponibile')).toMatch(/^-50/);
      const sezione = screen.getByRole('region', { name: 'Riserva al 5% e residuo al 2%: importi e utilizzi' });
      const riquadri = within(sezione).getAllByRole('region');
      expect(riquadri.map((r) => r.getAttribute('aria-label'))).toEqual([
        'Importo accumulato',
        'Importo congelato',
        'Utilizzato riserva 5%',
        'Residuo 2%',
        'Utilizzato riserva 2%',
        'Residuo 2% ancora disponibile',
      ]);
      const genitori = riquadri.map((r) => r.parentElement);
      expect(new Set(genitori.slice(0, 4)).size).toBe(1);
      expect(new Set(genitori.slice(4)).size).toBe(1);
      expect(genitori[0]).not.toBe(genitori[4]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('review step9 J2: le finestre del backend vincono sul calendario anche nella pagina (residuo fino al 31/12/2028)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2028, 6, 1));
    try {
      server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, residuoAl: '2028-12-31' }));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      await screen.findByRole('region', { name: 'Utilizzato riserva 2%' });
      expect(notaKpi('Utilizzato riserva 5%')).toMatch(/^60 % della riserva congelata \(500,00.€\); utilizzi dal 01\/07\/2026 al 31\/12\/2026$/);
      expect(notaKpi('Utilizzato riserva 2%')).toMatch(/^25 % del residuo \(200,00.€\); utilizzi dal 01\/01\/2027 al 31\/12\/2028$/);
      // con la finestra del residuo ancora aperta il residuo ancora disponibile non e' "chiuso"
      expect(notaKpi('Residuo 2% ancora disponibile')).toBe('= residuo 2% meno utilizzato riserva 2%');
    } finally {
      vi.useRealTimers();
    }
  });

  it('review step9 J14: istantanea estratta prima dell inizio della fase attuale: la pagina lo dice', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 1, 1));
    try {
      server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, dataEstrazione: '2026-12-31' }));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      expect(await screen.findByText(/precedente all'inizio della fase attuale/)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('residuo calcolato ma non ancora disponibile: valore previsto con la data', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 8));
    try {
      server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, fase: 'UTILIZZO', dataEstrazione: '2026-09-30' }));
      renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
      expect(await screen.findByText(/200,00.€ previsto: disponibile dal 01\/01\/2027 se la riserva non è utilizzata completamente entro il 31\/12\/2026/)).toBeTruthy();
      expect(screen.queryByText(/precedente all'inizio della fase attuale/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a11y: zero violazioni axe', async () => {
    server.use(rispondi('/api/finanziario/riserva/2025', F.RISERVA));
    const { container } = renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    await screen.findByRole('table', { name: 'Utilizzo progressivo' });
    await expectNoA11yViolations(container);
  });
});

describe('Stato vuoto azionabile (V-21) e perimetro del vuoto (X-04)', () => {
  const SIGC_SENZA_DOMANDE = { presentate: 0, pagate: 0, daPagare: 0 };
  const SIGC_IMPORTI_ZERO = { richiesto: ZERO, ammesso: ZERO, pagato: ZERO, ancoraDaPagare: ZERO, domandeSenza: { richiesto: 0, ammesso: 0, pagato: 0 } };

  it('dentro una pagina con il pannello dei filtri il vuoto ha il bottone "Modifica i filtri", che apre il pannello', async () => {
    server.use(
      rispondi('/api/finanziario/sigc/domande', { perimetro: 'REGIONALE', ...SIGC_SENZA_DOMANDE }),
      rispondi('/api/finanziario/sigc/importi', { perimetro: 'REGIONALE', ...SIGC_IMPORTI_ZERO }),
    );
    const apriFiltri = vi.fn();
    conRouter(
      <ContestoFiltri.Provider value={apriFiltri}>
        <SigcReport filtri={{ intervento: ['SRA99'] }} />
      </ContestoFiltri.Provider>,
    );
    await waitFor(() => expect(screen.getAllByText('Nessuna domanda SIGC per i filtri scelti.')).toHaveLength(2));
    // l'invito non resta nel testo: e' il bottone
    expect(screen.queryByText(/Modifica i filtri\.$/)).toBeNull();
    const bottoni = screen.getAllByRole('button', { name: 'Modifica i filtri' });
    expect(bottoni).toHaveLength(2);
    await userEvent.click(bottoni[0]);
    expect(apriFiltri).toHaveBeenCalledTimes(1);
  });

  it("per un profilo ADA il vuoto delle misure per domanda (SIGC) nomina la sua area, quello dei dati di programma (righe di TX-0002) no", async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'ADA', righe: [] }),
      rispondi('/api/finanziario/sigc/domande', { perimetro: 'ADA', ...SIGC_SENZA_DOMANDE }),
      rispondi('/api/finanziario/sigc/importi', { perimetro: 'ADA', ...SIGC_IMPORTI_ZERO }),
    );
    conRouter(<Panoramica filtri={{ intervento: ['SRA99'] }} />);
    expect(await screen.findByText(VUOTO_INTERVENTI)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getAllByText('Nessun dato nella tua area (perimetro ADA) per i filtri scelti: le domande delle altre aree non rientrano nel tuo profilo. Modifica i filtri.')).toHaveLength(2),
    );
    expect(screen.getAllByText(/^Nessun dato nella tua area/)).toHaveLength(2);
  });
});

// revisioni del 24/12/2026 (D-16 del backend, wireframe domande): classi di annualita', interruttore e tabella per intervento
describe("DomandeReport: classi di annualita' e domande per intervento (D-16)", () => {
  const RF008 = 'Domande per anno di raccolta (RF008)';
  const voce = (classe: string, numero: number | null, presentate: number, conPagamento: number, ammesso: number) => ({
    classe,
    numero,
    presentate,
    conPagamento,
    importoRichiesto: euro(ammesso * 2),
    importoAmmesso: euro(ammesso),
    importoPagato: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null },
  });
  const DOMANDE = {
    perimetro: 'REGIONALE',
    righe: [
      {
        annoRaccolta: 2024,
        totali: 10,
        primaAnnualita: 4,
        altreAnnualita: 5,
        nonClassificate: 1,
        annualita: [voce('ANNUALITA', 1, 4, 2, 100), voce('ANNUALITA', 2, 3, 1, 50), voce('ANNUALITA', 6, 2, 0, 10), voce('DOMANDA_UNICA', null, 1, 1, 5)],
      },
    ],
    perIntervento: [
      { codiceIntervento: 'SRA01', annoRaccolta: 2024, annualita: [voce('ANNUALITA', 1, 4, 2, 100), voce('ANNUALITA', 6, 2, 0, 10)] },
      { codiceIntervento: 'SRD01', annoRaccolta: 2024, annualita: [voce('DOMANDA_UNICA', null, 1, 1, 5)] },
    ],
  };
  const servi = () =>
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', DOMANDE),
      rispondi('/api/finanziario/importi-per-anno', F.IMPORTI_PER_ANNO),
    );
  const nomiSerie = () => ((ultimeOpzioni(graficoDi(RF008)).series ?? []) as { name?: string }[]).map((s) => s.name);
  const valoriSerie = () => ((ultimeOpzioni(graficoDi(RF008)).series ?? []) as { data?: ({ value: number } | null)[] }[]).map((s) => s.data?.[0]?.value ?? null);

  it("barre per classe (la sesta va nella quinta e oltre), interruttore Presentate | Con pagamento, celle con presentate e con pagamento", async () => {
    servi();
    conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF008).opzioni.length).toBeGreaterThan(0));
    expect(nomiSerie()).toEqual(['1a annualità', '2a annualità', '5a annualità e oltre', 'NO SIGC: domanda unica']);
    expect(valoriSerie()).toEqual([4, 3, 2, 1]);
    const interruttore = screen.getByRole('group', { name: 'Domande mostrate' });
    await userEvent.click(within(interruttore).getByRole('button', { name: 'Con pagamento' }));
    await waitFor(() => expect(valoriSerie()).toEqual([2, 1, 0, 1]));
    expect(within(interruttore).getByRole('button', { name: 'Con pagamento' }).getAttribute('aria-pressed')).toBe('true');
    const dettaglio = screen.getByRole('table', { name: "Domande per anno di raccolta e annualità: presentate e, fra parentesi, con pagamento" });
    expect(within(dettaglio).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Anno di raccolta', 'Totale', '1a annualità', '2a annualità', '5a annualità e oltre', 'NO SIGC: domanda unica']);
    expect(testo(within(dettaglio).getByRole('row', { name: /^2024/ }).textContent)).toContain('4 (2)');
  });

  it("tabella per intervento, anno e annualita': il numero vero dell'annualita', gli importi e il link con il numero", async () => {
    servi();
    conRouter(<DomandeReport filtri={{ anno: ['2024'] }} />);
    const tabella = await screen.findByRole('table', { name: /^Domande per intervento, anno e annualità/ });
    const righe = within(tabella).getAllByRole('row').slice(1).map((r) => testo(r.textContent));
    expect(righe).toHaveLength(3);
    expect(righe[0]).toContain('1a annualità');
    expect(righe.some((r) => r.includes('6a annualità'))).toBe(true);
    expect(righe.some((r) => r.includes('NO SIGC: domanda unica'))).toBe(true);
    expect(righe[0]).toContain('100,00 €');
    expect(righe[0]).toContain('non valorizzato');
  });

  // review step9 del 24/12/2026, J3, e decisione D1: i link aprono esattamente l'insieme della cella
  it("link delle classi: la 6a apre il suo numero, la domanda unica tipo=SOSTEGNO, coi filtri correnti; le non classificate la nota (D1)", async () => {
    const conNonClassificate = {
      ...DOMANDE,
      righe: [{ ...DOMANDE.righe[0], annualita: [...DOMANDE.righe[0].annualita, voce('NON_CLASSIFICATA', null, 1, 0, 3)] }],
      perIntervento: [...DOMANDE.perIntervento, { codiceIntervento: 'SRA02', annoRaccolta: 2024, annualita: [voce('NON_CLASSIFICATA', null, 1, 0, 3), voce('BOH', null, 1, 0, 3)] }],
    };
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', conNonClassificate),
      rispondi('/api/finanziario/importi-per-anno', F.IMPORTI_PER_ANNO),
    );
    conRouter(<DomandeReport filtri={{ sigc: 'false' }} />);
    const tabella = await screen.findByRole('table', { name: /^Domande per intervento, anno e annualità/ });
    const riga = (testoRiga: RegExp) => within(tabella).getAllByRole('row').find((r) => testoRiga.test(testo(r.textContent))) as HTMLElement;
    const href = (r: HTMLElement) => within(r).queryByRole('link')?.getAttribute('href') ?? null;
    expect(href(riga(/^SRA01.*6a annualità/))).toBe('/elenco-operativo/domande?presentata=true&anno=2024&numeroAnnualita=6&intervento=SRA01&sigc=false');
    expect(href(riga(/^SRD01.*NO SIGC: domanda unica/))).toBe('/elenco-operativo/domande?presentata=true&anno=2024&tipo=SOSTEGNO&intervento=SRD01&sigc=false');
    const nonClassificata = riga(/^SRA02.*Non classificate/);
    expect(href(nonClassificata)).toBeNull();
    expect(testo(nonClassificata.textContent)).toContain("non apribile nell'elenco: l'elenco non ha un filtro esatto per le domande senza numero di annualità");
    // una voce non riconosciuta: nessun link (fail-closed)
    expect(href(riga(/^SRA02.*classe non riconosciuta/))).toBeNull();
    // la tabella per anno e classe: la cella delle non classificate dice la nota al posto del link
    const dettaglio = screen.getByRole('table', { name: "Domande per anno di raccolta e annualità: presentate e, fra parentesi, con pagamento" });
    const celle = within(within(dettaglio).getByRole('row', { name: /^2024/ })).getAllByRole('cell');
    const intestazioni = within(dettaglio).getAllByRole('columnheader').map((c) => c.textContent);
    const cellaNc = celle[intestazioni.indexOf('Non classificate') - 1];
    expect(within(cellaNc).queryByRole('link')).toBeNull();
    expect(testo(cellaNc.textContent)).toContain("non apribile nell'elenco");
    expect(within(celle[intestazioni.indexOf('1a annualità') - 1]).getByRole('link').getAttribute('href')).toBe('/elenco-operativo/domande?presentata=true&anno=2024&numeroAnnualita=1&sigc=false');
  });

  // review step9 passata 2, N1: la nota di D1 solo a chi vedrebbe i link (wireframe domande)
  it('senza il grant dell elenco la cella delle non classificate non ha ne link ne nota', async () => {
    profilo('csr.tx-0008.read', 'csr.tx-0009.read', 'csr.tx-0010.read');
    const conNonClassificate = {
      ...DOMANDE,
      righe: [{ ...DOMANDE.righe[0], annualita: [...DOMANDE.righe[0].annualita, voce('NON_CLASSIFICATA', null, 1, 0, 3)] }],
    };
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', conNonClassificate),
      rispondi('/api/finanziario/importi-per-anno', F.IMPORTI_PER_ANNO),
    );
    conRouter(<DomandeReport filtri={{ sigc: 'false' }} />);
    const dettaglio = await screen.findByRole('table', { name: "Domande per anno di raccolta e annualità: presentate e, fra parentesi, con pagamento" });
    const celle = within(within(dettaglio).getByRole('row', { name: /^2024/ })).getAllByRole('cell');
    const intestazioni = within(dettaglio).getAllByRole('columnheader').map((c) => c.textContent);
    const cellaNc = celle[intestazioni.indexOf('Non classificate') - 1];
    expect(testo(cellaNc.textContent)).not.toContain("non apribile nell'elenco");
    expect(within(dettaglio).queryAllByRole('link')).toHaveLength(0);
  });
});

// revisioni del 24/12/2026 (punti 14 e 15 della riunione del 18/12/2026, D-15): rapporti, oltre la dotazione, filtro anno
describe('AvanzamentoReport: rapporti, oltre la dotazione e filtro anno', () => {
  it("con il grant di TX-0003 la nota dell'eccedenza dice il top-up degli interventi selezionati", async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/stanziato', F.STANZIATO),
      rispondi('/api/finanziario/pagamenti-su-impegnato', F.PAGAMENTI),
      rispondi('/api/finanziario/residuo-impegni', { perimetro: 'REGIONALE', dotazioneSpesaPubblica: euro(100_000), importoImpegnato: euro(125_000), dotazioneResidua: euro(-25_000) }),
      rispondi('/api/finanziario/residuo-pagamenti', F.RESIDUO_PAGAMENTI),
      rispondi('/api/finanziario/distribuzione-dotazione', { ...F.DISTRIBUZIONE, importoTopUp: euro(30_000), totaleRisorse: euro(130_000) }),
    );
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(testo(card('Importo impegnato rispetto alla dotazione (RF006)').textContent)).toMatch(/l'eccedenza può essere coperta da top-up e risorse regionali; dotazione top-up degli interventi selezionati/));
  });

  const RF006 = 'Importo impegnato rispetto alla dotazione (RF006)';
  const RF005 = "Pagamenti rispetto all'importo impegnato (RF005)";
  const IMPEGNI = { perimetro: 'REGIONALE', dotazioneSpesaPubblica: euro(200_000), importoImpegnato: euro(125_000), dotazioneResidua: euro(75_000) };
  const PAGAMENTI = { ...F.PAGAMENTI, totaleImpegnato: euro(125_000), pagamentiTotali: euro(50_000), impegnatoDaPagare: euro(75_000) };
  const servi = (impegni: JsonBodyType = IMPEGNI) =>
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/stanziato', F.STANZIATO),
      rispondi('/api/finanziario/pagamenti-su-impegnato', PAGAMENTI),
      rispondi('/api/finanziario/residuo-impegni', impegni),
      rispondi('/api/finanziario/residuo-pagamenti', F.RESIDUO_PAGAMENTI),
    );
  const valore = (nome: string) => testo(card(nome).textContent);

  it("quattro rapporti con una cifra decimale; col filtro anno solo Pagato sull'impegnato, gli altri non calcolabili", async () => {
    servi();
    const { unmount } = renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(valore('Impegnato sulla dotazione')).toContain('62,5 %'));
    expect(valore("Pagato sull'impegnato")).toContain('40,0 %');
    // J26: la fonte sotto ogni rapporto e l'etichetta del wireframe
    expect(valore('Impegnato sulla dotazione')).toContain('TX-0006 (come la ciambella RF006)');
    expect(valore('Pagato sulla dotazione')).toContain('TX-0007: pagamenti al netto delle rettifiche sulla dotazione');
    unmount();
    servi();
    renderConQuery(<AvanzamentoReport filtri={{ anno: ['2024'] }} />);
    await waitFor(() => expect(valore('Impegnato sulla dotazione')).toContain('Non calcolabile con il filtro anno'));
    expect(valore('Stanziato sulla dotazione')).toContain('Non calcolabile con il filtro anno');
    expect(valore("Pagato sull'impegnato")).toContain('40,0 %');
    await waitFor(() => expect(within(card(RF006)).getByText(/non calcolabile con il filtro anno/)).toBeTruthy());
    await waitFor(() => expect(graficoDi(RF005).opzioni.length).toBeGreaterThan(0));
  });

  it("impegnato oltre la dotazione: barra impilata dotazione e oltre la dotazione, con la nota dell'eccedenza", async () => {
    servi({ ...IMPEGNI, dotazioneSpesaPubblica: euro(100_000), dotazioneResidua: euro(-25_000) });
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF006).opzioni.length).toBeGreaterThan(0));
    const serie = (ultimeOpzioni(graficoDi(RF006)).series ?? []) as { name?: string; data?: number[] }[];
    expect(serie.map((s) => [s.name, s.data?.[0]])).toEqual([
      ['Dotazione (100%)', 100_000],
      ['Oltre la dotazione', 25_000],
    ]);
    expect(testo(card(RF006).textContent)).toMatch(/L'impegnato supera la dotazione di .* \(\+25,0 ?%\): l'eccedenza può essere coperta da top-up e risorse regionali/);
    // J26: la linea della dotazione segnata
    expect(JSON.stringify((ultimeOpzioni(graficoDi(RF006)).series as { markLine?: unknown }[])[0].markLine)).toContain('100000');
  });

  // review step11 del 24/12/2026, J18: il residuo di TX-0006 senza la parte top-up dell'impegnato, come il riepilogo
  it("top-up nell'impegnato: la ciambella fra impegnato senza top-up e residuo, la nota del top-up in RF006 e nel flusso", async () => {
    // dotazione 200.000, impegnato 125.000 di cui top-up 25.000: residuo 200.000 - 100.000
    servi({ ...IMPEGNI, dotazioneResidua: euro(100_000) });
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF006).opzioni.length).toBeGreaterThan(0));
    const parti = ((ultimeOpzioni(graficoDi(RF006)).series as { data?: { name: string; value: number }[] }[])[0].data ?? []).map((d) => [d.name, d.value]);
    expect(parti).toEqual([
      ['Importo impegnato senza top-up', 100_000],
      ['Dotazione residua', 100_000],
    ]);
    const nota = /L'impegnato comprende .* di top-up, fuori dalla dotazione: la dotazione residua si calcola senza il top-up/;
    expect(testo(card(RF006).textContent)).toMatch(nota);
    expect(testo(card(RF006).textContent)).not.toMatch(/supera la dotazione/);
    await waitFor(() => expect(testo(card('Distribuzione dotazione spesa pubblica').textContent)).toMatch(nota));
    // il box e' la quota della ciambella (J1)
    expect(valore('Impegnato sulla dotazione')).toContain('50,0 %');
  });

  // review step9 del 24/12/2026, J1: una sola regola (lib/rapporti) per box, ciambella o barra, nota e flusso
  const partiDi = (nome: string) => ((ultimeOpzioni(graficoDi(nome)).series as { data?: { name: string; value: number }[] }[])[0].data ?? []).map((d) => [d.name, d.value]);

  it('dotazione 100, impegnato 105 di cui top-up 10, residuo +5: ciambella (non la barra) e box uguale alla ciambella', async () => {
    servi({ ...IMPEGNI, dotazioneSpesaPubblica: euro(100_000), importoImpegnato: euro(105_000), dotazioneResidua: euro(5_000) });
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF006).opzioni.length).toBeGreaterThan(0));
    expect(partiDi(RF006)).toEqual([
      ['Importo impegnato senza top-up', 95_000],
      ['Dotazione residua', 5_000],
    ]);
    await waitFor(() => expect(valore('Impegnato sulla dotazione')).toContain('95,0 %'));
    expect(testo(card(RF006).textContent)).not.toMatch(/supera la dotazione/);
    expect(testo(card(RF006).textContent)).toMatch(/L'impegnato comprende .* di top-up/);
  });

  it("residuo 0 con tutto l'oltre in top-up: ciambella piena, nota del top-up; eccedenza col top-up: barra dell'impegnato senza top-up", async () => {
    servi({ ...IMPEGNI, dotazioneSpesaPubblica: euro(100_000), importoImpegnato: euro(110_000), dotazioneResidua: euro(0) });
    const { unmount } = renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF006).opzioni.length).toBeGreaterThan(0));
    expect(partiDi(RF006)).toEqual([
      ['Importo impegnato senza top-up', 100_000],
      ['Dotazione residua', 0],
    ]);
    expect(testo(card(RF006).textContent)).toMatch(/L'impegnato comprende .* di top-up/);
    await waitFor(() => expect(valore('Impegnato sulla dotazione')).toContain('100,0 %'));
    unmount();
    servi({ ...IMPEGNI, dotazioneSpesaPubblica: euro(100_000), importoImpegnato: euro(130_000), dotazioneResidua: euro(-20_000) });
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    await waitFor(() => expect(graficoDi(RF006).opzioni.length).toBeGreaterThan(0));
    const serie = (ultimeOpzioni(graficoDi(RF006)).series ?? []) as { name?: string; data?: number[] }[];
    expect(serie.map((s) => [s.name, s.data?.[0]])).toEqual([
      ['Dotazione (100%)', 100_000],
      ['Oltre la dotazione', 20_000],
    ]);
    const nota = testo(card(RF006).textContent);
    expect(nota).toMatch(/L'impegnato senza top-up supera la dotazione di .* \(\+20,0 ?%\)/);
    expect(nota).toMatch(/L'impegnato comprende .* di top-up/);
    await waitFor(() => expect(valore('Impegnato sulla dotazione')).toContain('120,0 %'));
    // la nota del flusso e' la stessa di RF006
    await waitFor(() => expect(testo(card('Distribuzione dotazione spesa pubblica').textContent)).toMatch(/L'impegnato senza top-up supera la dotazione/));
  });
});

// revisioni del 24/12/2026 (D-17 e D-15 del backend, wireframe riepilogo): righe d'azione e filtro anno
// review step9 del 24/12/2026, J7: uno stato della tabella salvato prima del rilascio non rende visibili le colonne nuove nascoste
describe('RiepilogoReport: colonne salvate prima delle colonne D-18 (J7)', () => {
  it("con le nascoste salvate senza la firma delle colonne le nove colonne D-18 restano nascoste; con la firma la scelta resta", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    const conStato = (valore: unknown) => {
      const router = createMemoryRouter([{ path: '*', element: <RiepilogoReport filtri={{}} /> }], {
        initialEntries: [{ pathname: '/prova', state: { riepilogo: { firma: '', valore } } }],
      });
      return renderConQuery(<RouterProvider router={router} />);
    };
    const prima = conStato({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, nascoste: [] });
    const t = await tabellaDelRiepilogo(/^Tabella di riepilogo per intervento \(RF011\)/);
    expect(intestazioni(t)).not.toContain('Top-up della dotazione');
    prima.unmount();
    conStato({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, nascoste: [], colonne: ['codice', 'dotazioneTopUp'] });
    const dopo = await tabellaDelRiepilogo(/^Tabella di riepilogo per intervento \(RF011\)/);
    expect(intestazioni(dopo)).toContain('Top-up della dotazione');
  });
});

describe("RiepilogoReport: righe d'azione e filtro anno", () => {
  const NOME_TABELLA = /^Tabella di riepilogo per intervento \(RF011\)/;
  const azione = (codiceAzione: string | null, domande: number) => ({
    codiceAzione,
    domandePresentate: domande,
    impegnatoCofinanziatoFeasr: euro(10),
    impegnatoCofinanziatoFeasrENon: euro(20),
    impegnatoSpesaPubblica: euro(20),
    impegnatoStimato: euro(0),
    pagamentiLordi: euro(5),
  });
  const conAzioni = () => ({
    ...F.RIEPILOGO,
    righe: F.RIEPILOGO.righe.map((r, k) => (k === 0 ? { ...r, azioni: [azione('SRA01.1', 7), azione(null, 2)] } : r)),
  });

  it("Mostra le azioni apre le righe d'azione sotto l'intervento, rientrate, fuori dal totale; la ricerca trova il codice dell'azione", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', conAzioni()));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabellaDelRiepilogo(NOME_TABELLA);
    const codice = F.RIEPILOGO.righe[0].codiceIntervento;
    const prima = righeCorpo(t);
    await userEvent.click(within(t).getByRole('button', { name: 'Mostra le azioni (2)' }));
    const dopo = righeCorpo(t);
    expect(dopo).toHaveLength(prima.length + 2);
    const k = dopo.findIndex((c) => c?.startsWith(codice ?? ''));
    expect(dopo.slice(k + 1, k + 3)).toEqual(['SRA01.1 (azione)', 'Senza azione o non attribuibile']);
    expect(within(t).getAllByText('solo per intervento').length).toBeGreaterThan(0);
    // il totale conta solo gli interventi
    expect(testo((t as HTMLTableElement).tFoot?.rows[0].cells[0].textContent)).toMatch(/^Totale \(2 interventi\)/);
    expect(within(t).getByRole('button', { name: 'Nascondi le azioni (2)' }).getAttribute('aria-expanded')).toBe('true');
    // J5: le righe d'azione non hanno i link dell'intervento intero e il loro nome accessibile dice l'azione
    const rigaAzione = within(t).getByRole('row', { name: `Apri l'anteprima dell'intervento ${codice}, dalla riga dell'azione SRA01.1` });
    expect(within(rigaAzione).queryAllByRole('link')).toHaveLength(0);
    expect(within(t).getByRole('row', { name: `Apri l'anteprima dell'intervento ${codice}, dalla riga dell'azione Senza azione o non attribuibile` })).toBeTruthy();
    await userEvent.type(screen.getByRole('searchbox', { name: /Cerca/ }), 'SRA01.1');
    await waitFor(() => expect(righeCorpo(t).length).toBeGreaterThanOrEqual(1));
    expect(righeCorpo(t)[0]).toContain(codice ?? '');
  });

  it("col filtro anno i dati di programma non dipendono dall'anno e il grafico usa i pagamenti lordi", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', F.RIEPILOGO));
    conRouter(<RiepilogoReport filtri={{ anno: ['2024'] }} />);
    const t = await tabellaDelRiepilogo(NOME_TABELLA);
    expect(intestazioni(t)).toContain("Dotazione spesa pubblica (non dipende dall'anno)");
    expect(screen.getByText(/Con il filtro anno i pagamenti sono lordi/)).toBeTruthy();
    // la riga dell'Assistenza tecnica c'e' solo senza filtri, anno compreso (D-08 Rev. 1)
    expect(screen.queryByText(/Dotazione assistenza tecnica/)).toBeNull();
  });
});
