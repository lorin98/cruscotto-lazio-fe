// Kit dell'interfaccia UI v2 (ADR 0027, shared/ui e shared/lib/tabella): componenti generici, dati di prova inventati.
// Il grafico e' quello finto di src/shared/test/setup.ts (jsdom non disegna).
import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BarraFiltri, CardGrafico, ContestoIntestazione, Grafico, Kpi, NumeroAnimato, PannelloLaterale, PulsantiScarica, Sezione, TabellaDati, TabellaInterattiva, TabellaRighe, TabellaServer, TabellaStatica, TabellaVoci, VistaQuery, blobDaDataUrl, statoTabellaValido, useStatoNellaHistory } from '../src/shared/ui';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { pngDelGrafico } from '../src/shared/ui/grafici/echarts';
import type { StatoQuery } from '../src/shared/ui';
import type { ColonnaTabella, DatiGrafico } from '../src/shared/ui';
import { filtraRighe, firmaColonne, nascosteConColonneNuove, numeroPagine, ordinaRighe, paginaDi } from '../src/shared/lib';
import { expectNoA11yViolations } from '../src/shared/testing/axe';
import { clicSu, graficiVivi } from '../src/shared/testing/grafico-finto';

// ---------------------------------------------------------------- shared/lib/tabella

describe('tabella: funzioni pure', () => {
  const righe = [
    { c: 'Bèta', v: 2 },
    { c: 'alfa', v: null },
    { c: 'Gamma', v: 10 },
    { c: 'delta', v: 2 },
  ];
  it('filtraRighe: senza maiuscole e accenti; testo vuoto = tutte (copia)', () => {
    expect(filtraRighe(righe, 'BETA', (r) => r.c).map((r) => r.c)).toEqual(['Bèta']);
    const tutte = filtraRighe(righe, '  ', (r) => r.c);
    expect(tutte).toEqual(righe);
    expect(tutte).not.toBe(righe);
  });
  it('ordinaRighe: numeri come numeri, stabile a parita, null sempre in fondo in entrambi i versi', () => {
    expect(ordinaRighe(righe, (r) => r.v, 'crescente').map((r) => r.c)).toEqual(['Bèta', 'delta', 'Gamma', 'alfa']);
    expect(ordinaRighe(righe, (r) => r.v, 'decrescente').map((r) => r.c)).toEqual(['Gamma', 'Bèta', 'delta', 'alfa']);
    expect(ordinaRighe(righe, (r) => r.c, 'crescente').map((r) => r.c)).toEqual(['alfa', 'Bèta', 'delta', 'Gamma']);
    expect(ordinaRighe([{ c: 'SRA10' }, { c: 'SRA2' }], (r) => r.c, 'crescente').map((r) => r.c)).toEqual(['SRA2', 'SRA10']);
  });
  it('paginazione: almeno una pagina, pagina richiesta riportata nell intervallo', () => {
    expect(numeroPagine(0, 10)).toBe(1);
    expect(numeroPagine(21, 10)).toBe(3);
    expect(numeroPagine(5, 0)).toBe(5);
    const dati = Array.from({ length: 21 }, (_, i) => i);
    expect(paginaDi(dati, 2, 10)).toEqual({ righe: [20], pagina: 2, pagine: 3 });
    expect(paginaDi(dati, 9, 10).pagina).toBe(2);
    expect(paginaDi(dati, -1, 10).righe).toEqual(dati.slice(0, 10));
  });
});

// ---------------------------------------------------------------- TabellaInterattiva

interface Riga {
  codice: string;
  importo: number | null;
  nota: string;
}
const RIGHE: Riga[] = Array.from({ length: 12 }, (_, i) => ({ codice: `X${String(i + 1).padStart(2, '0')}`, importo: i === 3 ? null : (i + 1) * 100, nota: i % 2 ? 'pari' : 'dispari' }));
const COLONNE: ColonnaTabella<Riga>[] = [
  { chiave: 'codice', titolo: 'Codice', valore: (r) => r.codice, fissa: true },
  { chiave: 'importo', titolo: 'Importo', valore: (r) => r.importo, resa: (r) => (r.importo == null ? 'non disponibile' : `${r.importo} euro`), numerica: true },
  { chiave: 'nota', titolo: 'Nota', valore: (r) => r.nota, nascosta: true },
];

function tabella(props: Partial<Parameters<typeof TabellaInterattiva<Riga>>[0]> = {}) {
  return render(
    <TabellaInterattiva<Riga>
      caption="Righe di prova"
      righe={RIGHE}
      colonne={COLONNE}
      chiaveRiga={(r) => r.codice}
      testoRicerca={(r) => r.codice}
      // 10 righe per pagina: le 12 righe di prova stanno su due pagine (il default e' 25, R12)
      perPagina={10}
      {...props}
    />,
  );
}
const codici = () => within(screen.getByRole('table')).getAllByRole('rowheader').map((c) => c.textContent);

describe('TabellaInterattiva', () => {
  it('nota della ricerca: compare solo con una ricerca attiva (review v3 X-04)', async () => {
    tabella({ notaRicerca: 'I file contengono tutte le righe.' });
    expect(screen.queryByText('I file contengono tutte le righe.')).toBeNull();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }), 'X1');
    expect(screen.getByText('I file contengono tutte le righe.')).toBeTruthy();
    await userEvent.clear(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }));
    expect(screen.queryByText('I file contengono tutte le righe.')).toBeNull();
  });
  it('25 righe per pagina di default (R12, revisioni del 31/10/2026) e prima colonna ferma nelle tabelle larghe', () => {
    const molte = Array.from({ length: 30 }, (_, k) => ({ ...RIGHE[0], codice: `Y${String(k).padStart(2, '0')}` }));
    const larghe: ColonnaTabella<Riga>[] = [...COLONNE, ...Array.from({ length: 5 }, (_, k) => ({ chiave: `c${k}`, titolo: `C${k}`, valore: () => k }))];
    const { container } = render(<TabellaInterattiva<Riga> caption="Molte righe" righe={molte} colonne={larghe} chiaveRiga={(r) => r.codice} testoRicerca={(r) => r.codice} />);
    expect(codici()).toHaveLength(25);
    expect(container.querySelector('table')?.classList.contains('ui-tabella--larga')).toBe(true);
    expect(screen.getByRole('navigation', { name: 'Pagine della tabella' }).textContent).toContain('Pagina 1 di 2');
  });
  it('caption con il conteggio, colonne nascoste di default, paginazione', async () => {
    tabella();
    expect(screen.getByRole('table', { name: 'Righe di prova: 12 righe.' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''))).toEqual(['Codice', 'Importo']);
    expect(codici()).toHaveLength(10);
    const pagine = screen.getByRole('navigation', { name: 'Pagine della tabella' });
    expect(pagine.textContent).toContain('Pagina 1 di 2');
    await userEvent.click(within(pagine).getByRole('button', { name: 'Pagina 2' }));
    expect(codici()).toEqual(['X11', 'X12']);
    expect(within(pagine).getByRole('button', { name: 'Pagina 2' }).getAttribute('aria-current')).toBe('page');
  });

  it('ordinamento per colonna con aria-sort; assenti in fondo', async () => {
    tabella({ perPagina: 20 });
    const [codice, importo] = screen.getAllByRole('columnheader');
    expect(codice.getAttribute('aria-sort')).toBe('ascending');
    expect(importo.getAttribute('aria-sort')).toBe('none');
    await userEvent.click(within(importo).getByRole('button'));
    expect(importo.getAttribute('aria-sort')).toBe('descending');
    expect(codice.getAttribute('aria-sort')).toBe('none');
    expect(codici().slice(0, 2)).toEqual(['X12', 'X11']);
    expect(codici().at(-1)).toBe('X04');
    await userEvent.click(within(importo).getByRole('button'));
    expect(importo.getAttribute('aria-sort')).toBe('ascending');
    expect(codici()[0]).toBe('X01');
    expect(codici().at(-1)).toBe('X04');
  });

  it('ricerca: filtra, aggiorna la caption e riparte dalla prima pagina', async () => {
    tabella();
    await userEvent.click(screen.getByRole('button', { name: 'Pagina 2' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }), 'x1');
    expect(screen.getByRole('table', { name: 'Righe di prova: 3 righe per «x1».' })).toBeTruthy();
    expect(codici()).toEqual(['X10', 'X11', 'X12']);
    expect(screen.queryByRole('navigation', { name: 'Pagine della tabella' })).toBeNull();
  });

  it('scelta delle colonne: la fissa non si nasconde, le altre si mostrano e si nascondono', async () => {
    tabella();
    await userEvent.click(screen.getByText('Colonne'));
    const scelta = screen.getByRole('group', { name: 'Colonne visibili' });
    expect(within(scelta).getAllByRole('checkbox').map((c) => c.parentElement?.textContent)).toEqual(['Importo', 'Nota']);
    await userEvent.click(within(scelta).getByRole('checkbox', { name: 'Nota' }));
    await userEvent.click(within(scelta).getByRole('checkbox', { name: 'Importo' }));
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''))).toEqual(['Codice', 'Nota']);
  });

  it('riga apribile con clic, Invio e spazio; senza onRiga le righe non sono focalizzabili', async () => {
    const aperte: string[] = [];
    const { unmount } = tabella({ onRiga: (r) => aperte.push(r.codice), etichettaRiga: (r) => `Apri ${r.codice}` });
    expect(screen.getByRole('table', { name: 'Righe di prova: 12 righe. Clic o Invio su una riga per aprirla.' })).toBeTruthy();
    await userEvent.click(screen.getByRole('row', { name: 'Apri X01' }));
    screen.getByRole('row', { name: 'Apri X02' }).focus();
    await userEvent.keyboard('{Enter}');
    screen.getByRole('row', { name: 'Apri X03' }).focus();
    await userEvent.keyboard(' ');
    expect(aperte).toEqual(['X01', 'X02', 'X03']);
    unmount();
    tabella();
    expect(within(screen.getByRole('table')).getAllByRole('row').some((r) => r.hasAttribute('tabindex'))).toBe(false);
  });

  it('totali sulle righe filtrate', async () => {
    tabella({ totali: (rr) => ({ codice: `Totale (${rr.length})`, importo: String(rr.reduce((a, r) => a + (r.importo ?? 0), 0)) }) });
    expect(within(screen.getByRole('table')).getByRole('rowheader', { name: 'Totale (12)' }).nextElementSibling?.textContent).toBe('7400');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }), 'x1');
    expect(within(screen.getByRole('table')).getByRole('rowheader', { name: 'Totale (3)' }).nextElementSibling?.textContent).toBe('3300');
  });

  it('segnaposto della ricerca neutro o dichiarato; righe di piede indipendenti dalla ricerca', async () => {
    const { unmount } = tabella();
    expect(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }).getAttribute('placeholder')).toBe('Cerca nella tabella');
    unmount();
    tabella({ segnapostoRicerca: 'Cerca per codice', righePiede: [{ codice: 'Valore fuori tabella', importo: '42' }] });
    expect(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }).getAttribute('placeholder')).toBe('Cerca per codice');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }), 'x01');
    expect(within(screen.getByRole('table')).getByRole('rowheader', { name: 'Valore fuori tabella' }).nextElementSibling?.textContent).toBe('42');
  });

  it('nessuna violazione axe', async () => {
    const { container } = tabella({ onRiga: () => undefined, etichettaRiga: (r) => `Apri ${r.codice}`, totali: () => ({}) });
    await expectNoA11yViolations(container);
  });

  // review v4 V-03 e H-05: ricerca, ordine e pagina si ritrovano insieme; la notifica parte solo dai cambi dell'utente
  it('statoIniziale vince su ordineIniziale e riapre ricerca e pagina; onStato mai al montaggio', () => {
    const notifiche: unknown[] = [];
    tabella({
      ordineIniziale: { chiave: 'importo', verso: 'decrescente' },
      statoIniziale: { ordine: { chiave: 'codice', verso: 'decrescente' }, pagina: 1, cercato: 'X' },
      onStato: (s) => notifiche.push(s),
    });
    expect((screen.getByRole('searchbox', { name: 'Cerca nella tabella' }) as HTMLInputElement).value).toBe('X');
    expect(screen.getAllByRole('columnheader')[0].getAttribute('aria-sort')).toBe('descending');
    expect(codici()).toEqual(['X02', 'X01']);
    expect(notifiche).toEqual([]);
  });
  it('onStato a ordinamento, cambio di pagina e ricerca, con lo stato completo', async () => {
    const notifiche: unknown[] = [];
    tabella({ onStato: (s) => notifiche.push(s) });
    await userEvent.click(screen.getByRole('button', { name: 'Pagina 2' }));
    expect(notifiche.at(-1)).toEqual({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 1, cercato: '', nascoste: ['nota'], colonne: ['codice', 'importo', 'nota'] });
    await userEvent.click(within(screen.getAllByRole('columnheader')[1]).getByRole('button'));
    expect(notifiche.at(-1)).toEqual({ ordine: { chiave: 'importo', verso: 'decrescente' }, pagina: 0, cercato: '', nascoste: ['nota'], colonne: ['codice', 'importo', 'nota'] });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Cerca nella tabella' }), 'x1');
    expect(notifiche.at(-1)).toEqual({ ordine: { chiave: 'importo', verso: 'decrescente' }, pagina: 0, cercato: 'x1', nascoste: ['nota'], colonne: ['codice', 'importo', 'nota'] });
  });
  // review step9 del 24/12/2026, J7: una colonna nata nascosta dopo il salvataggio dello stato resta nascosta
  it('colonne salvate prima di una colonna nuova nascosta: la nuova resta nascosta, le scelte salvate restano', () => {
    // stato di prima del rilascio: nessuna firma, nessuna colonna nascosta (l'utente aveva mostrato tutto)
    tabella({ statoIniziale: { ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, nascoste: [] } });
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''))).toEqual(['Codice', 'Importo']);
    cleanup();
    // stato con la firma che conosce gia' la colonna Nota mostrata dall'utente: resta mostrata
    tabella({ statoIniziale: { ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, nascoste: [], colonne: ['codice', 'importo', 'nota'] } });
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''))).toEqual(['Codice', 'Importo', 'Nota']);
  });
  it('nascosteConColonneNuove: senza stato le iniziali; con lo stato le salvate piu le nate nascoste non note alla firma', () => {
    const colonne = [{ chiave: 'a' }, { chiave: 'b', nascosta: true }, { chiave: 'c', nascosta: true }];
    expect(nascosteConColonneNuove(undefined, undefined, colonne)).toEqual(['b', 'c']);
    expect(nascosteConColonneNuove([], undefined, colonne)).toEqual(['b', 'c']);
    expect(nascosteConColonneNuove(['a'], ['a', 'b'], colonne)).toEqual(['a', 'c']);
    expect(nascosteConColonneNuove([], ['a', 'b', 'c'], colonne)).toEqual([]);
    expect(firmaColonne(colonne)).toEqual(['a', 'b', 'c']);
  });
  it('statoTabellaValido: uno stato salvato fuori forma vale come assente', () => {
    const valido = statoTabellaValido(['codice', 'importo']);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 2, cercato: 'X' })).toBe(true);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0 })).toBe(true);
    expect(valido({ ordine: { chiave: 'altro', verso: 'crescente' }, pagina: 0 })).toBe(false);
    expect(valido({ ordine: { chiave: 'codice', verso: 'su' }, pagina: 0 })).toBe(false);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: -1 })).toBe(false);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 1.5 })).toBe(false);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, cercato: 3 })).toBe(false);
    expect(valido('x')).toBe(false);
    expect(valido(null)).toBe(false);
    // la firma delle colonne: un elenco di chiavi, anche di colonne che oggi non ci sono piu' (J7)
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, colonne: ['codice', 'vecchia'] })).toBe(true);
    expect(valido({ ordine: { chiave: 'codice', verso: 'crescente' }, pagina: 0, colonne: 'codice' })).toBe(false);
  });
});

// ---------------------------------------------------------------- riga apribile con controlli interni (review v4 X-01)

/** Una riga con un link e un pulsante interni: i loro clic e tasti non aprono la riga, quelli della riga si'. */
interface RigaConControlli {
  codice: string;
}
const RIGHE_CONTROLLI: RigaConControlli[] = [{ codice: 'R1' }];
const resaControlli = (r: RigaConControlli) => (
  <>
    <a href={`#${r.codice}`} onClick={(e) => e.preventDefault()}>{`Link ${r.codice}`}</a>
    <button type="button">{`Pulsante ${r.codice}`}</button>
  </>
);

function provaRigaApribile(nome: string, renderTabella: (onRiga: (r: RigaConControlli) => void) => void) {
  it(`${nome}: clic e Invio su un link o un pulsante interno non aprono la riga; clic e Invio sulla riga si'`, async () => {
    const aperte: string[] = [];
    renderTabella((r) => aperte.push(r.codice));
    const riga = screen.getByRole('row', { name: 'Apri R1' });
    await userEvent.click(within(riga).getByRole('link', { name: 'Link R1' }));
    await userEvent.click(within(riga).getByRole('button', { name: 'Pulsante R1' }));
    within(riga).getByRole('link', { name: 'Link R1' }).focus();
    await userEvent.keyboard('{Enter}');
    within(riga).getByRole('button', { name: 'Pulsante R1' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(aperte).toEqual([]);
    await userEvent.click(riga);
    riga.focus();
    await userEvent.keyboard('{Enter}');
    expect(aperte).toEqual(['R1', 'R1']);
  });
}

describe('riga apribile con controlli interni', () => {
  provaRigaApribile('TabellaInterattiva', (onRiga) =>
    render(
      <TabellaInterattiva<RigaConControlli>
        caption="Righe con controlli"
        righe={RIGHE_CONTROLLI}
        colonne={[
          { chiave: 'codice', titolo: 'Codice', valore: (r) => r.codice, fissa: true },
          { chiave: 'azioni', titolo: 'Azioni', valore: () => null, resa: resaControlli },
        ]}
        chiaveRiga={(r) => r.codice}
        testoRicerca={(r) => r.codice}
        onRiga={onRiga}
        etichettaRiga={(r) => `Apri ${r.codice}`}
      />,
    ),
  );
  provaRigaApribile('TabellaServer', (onRiga) =>
    render(
      <TabellaServer<RigaConControlli>
        caption="Righe con controlli"
        righe={RIGHE_CONTROLLI}
        colonne={[
          { chiave: 'codice', titolo: 'Codice', resa: (r) => r.codice },
          { chiave: 'azioni', titolo: 'Azioni', resa: resaControlli },
        ]}
        chiaveRiga={(r) => r.codice}
        ordinamento={{ campo: 'codice', verso: 'asc' }}
        onOrdina={() => undefined}
        onRiga={onRiga}
        etichettaRiga={(r) => `Apri ${r.codice}`}
      />,
    ),
  );
});

// ---------------------------------------------------------------- Grafico e CardGrafico

const DATI: DatiGrafico = {
  opzioni: { aria: { enabled: true, label: { description: 'Barre di prova: A 1, B 2.' } }, series: [{ type: 'bar', data: [1, 2] }] },
  tabella: { caption: 'Barre di prova', colonne: ['Voce', 'Valore'], righe: [['A', '1,00 €'], ['B', 'non disponibile (fonte non attiva)']] },
  omessi: [],
};

describe('Grafico: ciclo di vita del wrapper ECharts', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('crea il grafico, passa le opzioni, rilancia il clic, lo dismette allo smontaggio', async () => {
    const clic = vi.fn();
    // il browser dichiara di non chiedere meno movimento: il grafico si anima
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q }));
    const { rerender, unmount } = render(<Grafico opzioni={{ series: [] }} onClic={clic} />);
    const [g] = graficiVivi();
    expect(g.opzioni).toHaveLength(1);
    expect(g.opzioni[0]).toMatchObject({ series: [], animation: true });
    clicSu(g, { name: 'A', dataIndex: 0 });
    expect(clic).toHaveBeenCalledWith({ name: 'A', dataIndex: 0 });
    // un nuovo gestore non ricrea il grafico; nuove opzioni le sostituiscono (notMerge)
    const clic2 = vi.fn();
    rerender(<Grafico opzioni={{ series: [{ type: 'bar' }] }} onClic={clic2} />);
    expect(graficiVivi()).toHaveLength(1);
    expect(g.opzioni).toHaveLength(2);
    clicSu(g, { name: 'B' });
    expect(clic2).toHaveBeenCalledTimes(1);
    unmount();
    expect(g.dismesso).toBe(true);
    expect(graficiVivi()).toHaveLength(0);
  });

  it('stesse opzioni ricreate da un nuovo render: nessun nuovo setOption (zoom e drill-down restano)', () => {
    const opzioni = () => ({ series: [{ type: 'bar' as const, data: [1, 2] }], tooltip: { formatter: (p: unknown) => String(p) } });
    const { rerender } = render(<Grafico opzioni={opzioni()} />);
    const [g] = graficiVivi();
    rerender(<Grafico opzioni={opzioni()} />);
    rerender(<Grafico opzioni={opzioni()} />);
    expect(g.opzioni).toHaveLength(1);
    // impostazioni: le opzioni sostituiscono le precedenti, non si fondono
    expect(g.impostazioni[0]).toEqual({ notMerge: true });
    rerender(<Grafico opzioni={{ ...opzioni(), series: [{ type: 'bar' as const, data: [1, 3] }] }} />);
    expect(g.opzioni).toHaveLength(2);
  });

  it('tooltip disegnato nel grafico (richText), mai HTML: niente stili inline bloccati dalla CSP', () => {
    render(<Grafico opzioni={{ series: [], tooltip: { trigger: 'axis' } }} />);
    expect(graficiVivi()[0].opzioni[0]).toMatchObject({ tooltip: { trigger: 'axis', renderMode: 'richText' } });
  });

  it('il ResizeObserver ridisegna solo un contenitore nel documento e con dimensioni (review v3 A-01)', () => {
    let osserva: ResizeObserverCallback = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(f: ResizeObserverCallback) {
          osserva = f;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<Grafico opzioni={{ series: [] }} />);
    const g = graficiVivi()[0];
    const voce = (target: Element, width: number, height: number) => [{ target, contentRect: { width, height } }] as unknown as ResizeObserverEntry[];
    osserva(voce(g.el, 800, 320), {} as ResizeObserver);
    expect(g.ridimensionamenti).toBe(1);
    // a dimensione zero (contenitore nascosto o in uscita) e staccato dal documento: nessun resize
    osserva(voce(g.el, 0, 320), {} as ResizeObserver);
    osserva(voce(document.createElement('div'), 800, 320), {} as ResizeObserver);
    expect(g.ridimensionamenti).toBe(1);
  });

  it('senza matchMedia (il browser non sa dirlo) niente animazioni: la stessa regola dei numeri animati', () => {
    vi.stubGlobal('matchMedia', undefined);
    render(<Grafico opzioni={{ series: [] }} />);
    expect(graficiVivi()[0].opzioni[0]).toMatchObject({ animation: false });
  });

  it('con prefers-reduced-motion niente animazioni', () => {
    // jsdom non ha matchMedia: lo si fornisce solo per questo test
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q }));
    render(<Grafico opzioni={{ series: [] }} />);
    expect(graficiVivi()[0].opzioni[0]).toMatchObject({ animation: false });
  });
});

describe('CardGrafico', () => {
  it('regione col titolo, interruttore Grafico/Tabella con aria-pressed, tabella equivalente con i valori a destra', async () => {
    render(<CardGrafico titolo="Prova" sottotitolo="Sotto" dati={DATI} fonte="Fonte: prova" />);
    const card = screen.getByRole('region', { name: 'Prova' });
    expect(card.textContent).toContain('Fonte: prova');
    const [vGrafico, vTabella] = within(within(card).getByRole('group', { name: 'Vista di Prova' })).getAllByRole('button');
    expect(vGrafico.getAttribute('aria-pressed')).toBe('true');
    expect(within(card).queryByRole('table')).toBeNull();
    await userEvent.click(vTabella);
    expect(vTabella.getAttribute('aria-pressed')).toBe('true');
    const t = within(card).getByRole('table', { name: 'Barre di prova' });
    const celle = within(t).getAllByRole('cell');
    // le colonne dopo la prima sono valori: numeri e assenze (che vanno a capo) allineati a destra
    expect(celle.map((c) => c.className)).toEqual(['ui-num', 'ui-num']);
    // il grafico resta montato (nascosto): tornando alla vista grafico non si ricrea
    expect(graficiVivi()).toHaveLength(1);
    await userEvent.click(vGrafico);
    expect(graficiVivi()).toHaveLength(1);
  });

  it('non disegnabile: dice perche, mostra subito la tabella, niente interruttore ne download', () => {
    render(<CardGrafico titolo="Prova" dati={{ ...DATI, opzioni: null, motivoAssenza: 'manca la dotazione' }} fonte="Fonte: prova" />);
    const card = screen.getByRole('region', { name: 'Prova' });
    expect(card.textContent).toContain('Grafico non disponibile: manca la dotazione.');
    expect(within(card).getByRole('table')).toBeTruthy();
    expect(within(card).queryByRole('button')).toBeNull();
    expect(graficiVivi()).toHaveLength(0);
  });

  it('il motivo continua la frase cosi come lo scrive il builder; senza motivo: dati insufficienti', () => {
    const { rerender } = render(<CardGrafico titolo="Prova" dati={{ ...DATI, opzioni: null, motivoAssenza: "l'ammesso supera il richiesto" }} fonte="Fonte: prova" />);
    expect(screen.getByText("Grafico non disponibile: l'ammesso supera il richiesto.")).toBeTruthy();
    rerender(<CardGrafico titolo="Prova" dati={{ ...DATI, opzioni: null, motivoAssenza: 'SRA01 senza dotazione' }} fonte="Fonte: prova" />);
    expect(screen.getByText('Grafico non disponibile: SRA01 senza dotazione.')).toBeTruthy();
    rerender(<CardGrafico titolo="Prova" dati={{ ...DATI, opzioni: null }} fonte="Fonte: prova" />);
    expect(screen.getByText('Grafico non disponibile: dati insufficienti.')).toBeTruthy();
  });

  it('voci omesse dichiarate; clic sul grafico al chiamante; download PNG del grafico come si vede', async () => {
    const clic = vi.fn();
    const scaricato = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const oggetto = vi.spyOn(URL, 'createObjectURL');
    render(<CardGrafico titolo="Dotazione per intervento" dati={{ ...DATI, omessi: ['X: assente', 'Y: negativo'] }} fonte="Fonte: prova" onClic={clic} />);
    expect(screen.getByText('2 voci non nel grafico')).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((v) => v.textContent)).toEqual(['X: assente', 'Y: negativo']);
    clicSu(graficiVivi()[0], { name: 'A' });
    expect(clic).toHaveBeenCalledWith({ name: 'A' });
    await userEvent.click(screen.getByRole('button', { name: 'Scarica il grafico Dotazione per intervento in PNG' }));
    expect(scaricato).toHaveBeenCalledTimes(1);
    expect((scaricato.mock.contexts[0] as HTMLAnchorElement).download).toBe('dotazione-per-intervento.png');
    // lo stesso salvataggio dei file del kit (salvaFile): un Blob con il tipo dell'immagine
    expect((oggetto.mock.calls[0][0] as Blob).type).toBe('image/png');
    expect(await screen.findByText('Immagine PNG scaricata.')).toBeTruthy();
    scaricato.mockRestore();
    oggetto.mockRestore();
  });

  it("PNG con l'intestazione di NFR-50: titolo, fonte, righe della pagina, data di estrazione, uso interno (review v3 V-01)", async () => {
    const scaricato = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const png = vi.mocked(pngDelGrafico);
    png.mockClear();
    render(
      <ContestoIntestazione.Provider value={['Filtri applicati: Intervento SRA01', 'Profilo: consultazione', 'Ultimo dato sincronizzato: DS-12 02/03/2026 10:15']}>
        <CardGrafico titolo="Stanziato" dati={DATI} fonte="Fonte: TX-0004" scaricamenti={[{ formato: 'CSV', file: 'stanziato-rf004.csv', scarica: () => undefined }]} />
      </ContestoIntestazione.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Scarica il grafico Stanziato in PNG' }));
    const [istanza, { intestazione }] = png.mock.calls[0];
    expect(istanza).toBe(graficiVivi()[0]);
    expect(intestazione.slice(0, 5)).toEqual([
      'Cruscotto CSR Lazio - Stanziato',
      'Fonte: TX-0004',
      'Filtri applicati: Intervento SRA01',
      'Profilo: consultazione',
      'Ultimo dato sincronizzato: DS-12 02/03/2026 10:15',
    ]);
    expect(intestazione[5]).toMatch(/^Estratto il \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(Europe\/Rome\)$/);
    expect(intestazione[6]).toBe('Uso: Documento ad uso interno di ARSIAL e della Regione Lazio: dati riservati, non diffondere');
    // il PNG prende il nome dei file dei dati della card (review v3 H-06)
    expect((scaricato.mock.contexts[0] as HTMLAnchorElement).download).toBe('stanziato-rf004.png');
    scaricato.mockRestore();
  });

  it('nessuna violazione axe (vista grafico e vista tabella)', async () => {
    const { container } = render(<CardGrafico titolo="Prova" dati={{ ...DATI, omessi: ['X: assente'] }} fonte="Fonte: prova" />);
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole('button', { name: 'Tabella' }));
    await expectNoA11yViolations(container);
  });
});

// ---------------------------------------------------------------- Kpi

describe('Kpi', () => {
  it('valore, unita, nota e quota come barra con la percentuale', () => {
    render(<Kpi etichetta="Pagato" valore="1,5" unita="M€" nota="sulla dotazione" quota={0.237} icona="it-card" />);
    const kpi = screen.getByRole('region', { name: 'Pagato' });
    expect(kpi.textContent).toContain('1,5M€');
    expect(within(kpi).getByRole('img', { name: '23,7%' })).toBeTruthy();
  });
  it('assente: il testo completo al posto del valore, nessuna barra, mai zero', () => {
    render(<Kpi etichetta="Impegnato" valore="0" assente="Non disponibile: fonte impegni non attiva" quota={0.5} icona="it-card" />);
    const kpi = screen.getByRole('region', { name: 'Impegnato' });
    expect(kpi.textContent).toBe('ImpegnatoNon disponibile: fonte impegni non attiva');
    expect(within(kpi).queryByRole('img')).toBeNull();
  });
  it('quota oltre 1: barra piena ma testo accessibile col valore vero (review v3 X-05); negativa senza barra', () => {
    const { container, rerender } = render(<Kpi etichetta="Q" valore="x" quota={1.3} icona="it-card" />);
    expect(screen.getByRole('img', { name: '130%' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: '100%' })).toBeNull();
    expect(container.querySelector('.ui-barra__100')).not.toBeNull();
    rerender(<Kpi etichetta="Q" valore="x" quota={-0.1} icona="it-card" />);
    expect(screen.queryByRole('img')).toBeNull();
  });
});

// ---------------------------------------------------------------- BarraFiltri e PannelloLaterale

describe('BarraFiltri', () => {
  it('chip rimovibili, Togli tutti, contatore sul bottone; senza onApri niente bottone', async () => {
    const tolti: string[] = [];
    const tutti = vi.fn();
    const apri = vi.fn();
    const chip = [
      { chiave: 'a:1', etichetta: 'A', valore: '1', onTogli: () => tolti.push('a:1') },
      { chiave: 'b:2', etichetta: 'B', valore: '2', onTogli: () => tolti.push('b:2') },
    ];
    const { rerender, container } = render(<BarraFiltri chip={chip} onApri={apri} onTogliTutti={tutti} destra={<span>Dati al</span>} />);
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    const bottone = within(barra).getByRole('button', { name: /^Filtri/ });
    expect(bottone.textContent).toContain('2');
    expect(bottone.getAttribute('aria-haspopup')).toBe('dialog');
    await userEvent.click(bottone);
    expect(apri).toHaveBeenCalledTimes(1);
    await userEvent.click(within(barra).getByRole('button', { name: 'Togli il filtro B 2' }));
    expect(tolti).toEqual(['b:2']);
    await userEvent.click(within(barra).getByRole('button', { name: 'Togli tutti' }));
    expect(tutti).toHaveBeenCalledTimes(1);
    expect(barra.textContent).toContain('Dati al');
    await expectNoA11yViolations(container);
    rerender(<BarraFiltri chip={[]} onTogliTutti={tutti} vuoto="Nessun filtro" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Nessun filtro')).toBeTruthy();
  });
});

function ConPannello() {
  const [aperto, setAperto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAperto(true)}>
        Apri
      </button>
      <PannelloLaterale aperto={aperto} onChiudi={() => setAperto(false)} titolo="Pannello" sopratitolo="Sopra" descrizione="Descrizione" azioni={<button type="button">Conferma</button>}>
        <p>Corpo</p>
      </PannelloLaterale>
    </>
  );
}

describe('BarraFiltri: chip fissi', () => {
  it('un chip senza onTogli non si toglie e non c e "Togli tutti"', () => {
    render(<BarraFiltri chip={[{ chiave: 'i:SRA01', etichetta: 'Intervento', valore: 'SRA01' }]} onTogliTutti={() => undefined} />);
    const barra = screen.getByRole('region', { name: 'Filtri attivi' });
    expect(barra.textContent).toContain('Intervento SRA01');
    expect(within(barra).queryByRole('button')).toBeNull();
  });
});

describe('Sezione e tabelle semplici', () => {
  it('Sezione: regione col titolo, sottotitolo e strumenti; TabellaRighe e TabellaVoci con intestazioni di riga', async () => {
    const { container } = render(
      <Sezione titolo="Prova" sottotitolo="Sotto" livello={3} strumenti={<button type="button">Azione</button>}>
        <TabellaRighe caption="Righe" intestazione="Anno" chiave={(r: { a: string; v: number }) => r.a} colonne={[['Valore', (r) => r.v]]} righe={[{ a: '2024', v: 1 }, { a: '2024', v: 2 }]} />
        <TabellaVoci caption="Voci" voci={[{ etichetta: 'Totale', valore: '3' }]} />
      </Sezione>,
    );
    const sezione = screen.getByRole('region', { name: 'Prova' });
    expect(within(sezione).getByRole('heading', { level: 3, name: 'Prova' })).toBeTruthy();
    expect(within(sezione).getByRole('button', { name: 'Azione' })).toBeTruthy();
    // righe con la stessa intestazione (stessa data): entrambe rese
    expect(within(screen.getByRole('table', { name: 'Righe' })).getAllByRole('rowheader').map((c) => c.textContent)).toEqual(['2024', '2024']);
    expect(within(screen.getByRole('table', { name: 'Voci' })).getByRole('rowheader', { name: 'Totale' }).nextElementSibling?.textContent).toBe('3');
    await expectNoA11yViolations(container);
  });
});

describe('VistaQuery: attesa esplicita', () => {
  const stato = (parziale: Partial<StatoQuery<number>>): StatoQuery<number> => ({ data: undefined, isPending: false, isError: false, fetchStatus: 'idle', error: null, refetch: () => undefined, ...parziale });
  it('inAttesa mostra il caricamento anche con i dati; un errore resta un errore', () => {
    const { rerender } = render(<VistaQuery stato={stato({ data: 3 })} inAttesa>{(d) => <p>{`dati ${d}`}</p>}</VistaQuery>);
    expect(screen.queryByText('dati 3')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('Caricamento');
    rerender(<VistaQuery stato={stato({ data: 3 })}>{(d) => <p>{`dati ${d}`}</p>}</VistaQuery>);
    expect(screen.getByText('dati 3')).toBeTruthy();
    rerender(<VistaQuery stato={stato({ data: 3 })} eVuoto={() => true}>{(d) => <p>{`dati ${d}`}</p>}</VistaQuery>);
    expect(screen.getByRole('status').textContent).toBe('Nessun dato da mostrare.');
  });
});

describe('PannelloLaterale', () => {
  it('dialogo col titolo; Esc e il bottone Chiudi lo chiudono e il focus torna al controllo che lo ha aperto', async () => {
    render(<ConPannello />);
    const apri = screen.getByRole('button', { name: 'Apri' });
    await userEvent.click(apri);
    const dialogo = await screen.findByRole('dialog', { name: 'Pannello' });
    expect(dialogo.textContent).toContain('Corpo');
    expect(within(dialogo).getByRole('button', { name: 'Conferma' })).toBeTruthy();
    await waitFor(() => expect(dialogo.contains(document.activeElement)).toBe(true));
    await expectNoA11yViolations(dialogo);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(apri));
    await userEvent.click(apri);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Chiudi: Pannello' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

// review v2 H-03 dell'elenco operativo: la tabella statica con le colonne a scelta e gli importi a destra sta nel kit
describe('TabellaStatica: colonne testuali e numeriche, colonne a scelta', () => {
  interface Riga {
    codice: string;
    data: string;
    importo: string;
    nota: string;
  }
  const RIGHE: Riga[] = [
    { codice: 'D1', data: '10/02/2025', importo: '10.000,00\u00a0€', nota: 'prima' },
    { codice: 'D2', data: '11/02/2025', importo: 'non disponibile (fonte non attiva)', nota: 'seconda' },
  ];
  const COLONNE = [
    { chiave: 'codice', titolo: 'Codice', resa: (r: Riga) => r.codice },
    { chiave: 'data', titolo: 'Data', resa: (r: Riga) => r.data },
    { chiave: 'importo', titolo: 'Importo', resa: (r: Riga) => r.importo, numerica: true },
    { chiave: 'nota', titolo: 'Nota', resa: (r: Riga) => r.nota, nascosta: true },
  ];

  it('la prima colonna e l intestazione di riga; le numeriche hanno ui-num; la colonna a scelta si mostra da Colonne', async () => {
    const { container } = render(<TabellaStatica caption="Determine di prova" colonne={COLONNE} righe={RIGHE} chiaveRiga={(r) => r.codice} />);
    const tabella = () => screen.getByRole('table', { name: 'Determine di prova' });
    expect(within(tabella()).getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Codice', 'Data', 'Importo']);
    expect(within(tabella()).getAllByRole('rowheader').map((c) => c.textContent)).toEqual(['D1', 'D2']);
    expect(within(tabella()).getByRole('columnheader', { name: 'Importo' }).classList.contains('ui-num')).toBe(true);
    expect(within(tabella()).getByRole('cell', { name: '10.000,00\u00a0€' }).classList.contains('ui-num')).toBe(true);
    expect(within(tabella()).getByRole('cell', { name: '10/02/2025' }).classList.contains('ui-num')).toBe(false);
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByText('Colonne'));
    expect(screen.queryByRole('checkbox', { name: 'Codice' })).toBeNull();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Nota' }));
    expect(within(tabella()).getByRole('columnheader', { name: 'Nota' })).toBeTruthy();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Importo' }));
    expect(within(tabella()).queryByRole('columnheader', { name: 'Importo' })).toBeNull();
  });

  it('senza colonne a scelta non c e il bottone Colonne', () => {
    render(<TabellaStatica caption="Senza scelta" colonne={COLONNE.slice(0, 3)} righe={RIGHE} chiaveRiga={(r) => r.codice} />);
    expect(screen.queryByText('Colonne')).toBeNull();
  });
});

describe('TabellaServer: colonne nascoste tenute dal chiamante', () => {
  function ConColonne({ onNascoste }: { onNascoste: (n: ReadonlySet<string>) => void }) {
    const [nascoste, setNascoste] = useState<ReadonlySet<string>>(new Set(['nota']));
    const [montata, setMontata] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setMontata((m) => !m)}>
          Smonta
        </button>
        {montata && (
          <TabellaServer<{ codice: string; nota: string }>
            caption="Righe del server"
            righe={[{ codice: 'A', nota: 'n' }]}
            colonne={[
              { chiave: 'codice', titolo: 'Codice', resa: (r) => r.codice, fissa: true },
              { chiave: 'nota', titolo: 'Nota', resa: (r) => r.nota, nascosta: true },
            ]}
            chiaveRiga={(r) => r.codice}
            ordinamento={{ campo: 'codice', verso: 'asc' }}
            onOrdina={() => undefined}
            nascoste={nascoste}
            onNascoste={(n) => {
              setNascoste(n);
              onNascoste(n);
            }}
          />
        )}
      </>
    );
  }

  it('la scelta passa al chiamante e resta quando la tabella si smonta e si rimonta', async () => {
    const onNascoste = vi.fn();
    render(<ConColonne onNascoste={onNascoste} />);
    await userEvent.click(screen.getByText('Colonne'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Nota' }));
    expect([...(onNascoste.mock.calls.at(-1)?.[0] as ReadonlySet<string>)]).toEqual([]);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Smonta' }));
    expect(screen.queryByRole('table', { name: 'Righe del server' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Smonta' }));
    expect(within(screen.getByRole('table', { name: 'Righe del server' })).getByRole('columnheader', { name: 'Nota' })).toBeTruthy();
  });
});

describe('tabelle semplici: regione scorrevole e assenze a capo (N-12)', () => {
  it('TabellaDati: contenitore raggiungibile da tastiera con il nome della tabella, celle che vanno a capo negli spazi', async () => {
    const { container } = render(
      <TabellaDati tabella={{ caption: 'Voci di prova', colonne: ['Voce', 'Importo'], righe: [['A', '1.000,00\u00a0€'], ['B', 'non disponibile (fonte di prova non attiva)']] }} />,
    );
    const regione = screen.getByRole('region', { name: 'Voci di prova' });
    expect(regione.getAttribute('tabindex')).toBe('0');
    expect(within(regione).getByRole('table', { name: 'Voci di prova' }).classList.contains('ui-tabella--semplice')).toBe(true);
    expect(within(regione).getByRole('cell', { name: 'non disponibile (fonte di prova non attiva)' }).classList.contains('ui-num')).toBe(true);
    await expectNoA11yViolations(container);
  });

  // review step9 J10 (passata 2 N6): le colonne dichiarate di testo stanno a sinistra, intestazione compresa; le altre restano numeri
  it('TabellaDati: colonneTesto allinea a sinistra solo le colonne dichiarate; senza il campo tutto come prima', () => {
    render(
      <TabellaDati
        tabella={{ caption: 'Con testi', colonne: ['Data', 'Riferimento', 'Importo'], colonneTesto: [1], righe: [['01/08/2025', 'DGR n. 1/2025', '1.000,00\u00a0€']] }}
      />,
    );
    const tabella = screen.getByRole('table', { name: 'Con testi' });
    const classi = (nome: string) => within(tabella).getByRole('columnheader', { name: nome }).classList.contains('ui-num');
    expect([classi('Data'), classi('Riferimento'), classi('Importo')]).toEqual([false, false, true]);
    expect(within(tabella).getByRole('cell', { name: 'DGR n. 1/2025' }).classList.contains('ui-num')).toBe(false);
    expect(within(tabella).getByRole('cell', { name: '1.000,00\u00a0€' }).classList.contains('ui-num')).toBe(true);
    render(<TabellaDati tabella={{ caption: 'Senza testi', colonne: ['Data', 'Riferimento'], righe: [['01/08/2025', 'DGR n. 2/2025']] }} />);
    expect(within(screen.getByRole('table', { name: 'Senza testi' })).getByRole('cell', { name: 'DGR n. 2/2025' }).classList.contains('ui-num')).toBe(true);
  });
});

describe('blobDaDataUrl (H-25)', () => {
  it('testo codificato per URL e base64, con il tipo del data URL', async () => {
    const svg = blobDaDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg>à</svg>')}`);
    expect(svg.type).toBe('image/svg+xml');
    expect(await svg.text()).toBe('<svg>à</svg>');
    const png = blobDaDataUrl(`data:image/png;base64,${btoa('PNG')}`);
    expect(png.type).toBe('image/png');
    expect(await png.text()).toBe('PNG');
  });
});

// ---------------------------------------------------------------- PulsantiScarica

describe('PulsantiScarica', () => {
  it('un pulsante per formato: sigla visibile, nome accessibile completo, esito in role=status', async () => {
    const scaricati: string[] = [];
    render(
      <PulsantiScarica
        oggetto="il grafico Prova"
        scaricamenti={[
          { formato: 'PNG', scarica: () => void scaricati.push('PNG') },
          { formato: 'CSV', scarica: async () => void scaricati.push('CSV') },
          { formato: 'XLSX', scarica: async () => void scaricati.push('XLSX') },
        ]}
      />,
    );
    const gruppo = screen.getByRole('group', { name: 'Scarica il grafico Prova' });
    expect(within(gruppo).getAllByRole('button').map((b) => [b.getAttribute('aria-label'), b.textContent])).toEqual([
      ['Scarica il grafico Prova in PNG', 'PNG'],
      ['Scarica il grafico Prova in CSV', 'CSV'],
      ['Scarica il grafico Prova in XLSX', 'XLSX'],
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Scarica il grafico Prova in XLSX' }));
    expect(await screen.findByText('File XLSX scaricato.')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('File XLSX scaricato.');
    expect(scaricati).toEqual(['XLSX']);
  });

  it('un file alla volta: pulsanti aria-disabled mentre si prepara, il focus resta sul pulsante attivato (review v3 A-02)', async () => {
    let chiudi: () => void = () => undefined;
    const xlsx = vi.fn();
    render(<PulsantiScarica oggetto="la tabella Prova" scaricamenti={[{ formato: 'CSV', scarica: () => new Promise<void>((r) => (chiudi = r)) }, { formato: 'XLSX', scarica: xlsx }]} />);
    const csv = screen.getByRole('button', { name: 'Scarica la tabella Prova in CSV' });
    csv.focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('status').textContent).toBe('File CSV in preparazione…');
    expect(screen.getAllByRole('button').every((b) => b.getAttribute('aria-disabled') === 'true' && !(b as HTMLButtonElement).disabled)).toBe(true);
    expect(document.activeElement).toBe(csv);
    // durante la preparazione un altro formato non parte (clic senza spostare il focus)
    fireEvent.click(screen.getByRole('button', { name: 'Scarica la tabella Prova in XLSX' }));
    expect(xlsx).not.toHaveBeenCalled();
    chiudi();
    await waitFor(() => expect(screen.getAllByRole('button').some((b) => b.hasAttribute('aria-disabled'))).toBe(false));
    expect(screen.getByRole('status').textContent).toBe('File CSV scaricato.');
    expect(document.activeElement).toBe(csv);
  });

  it('errore: avviso col motivo, accordato al formato; nessun pulsante senza scaricamenti', async () => {
    const { container } = render(<PulsantiScarica oggetto="il grafico Prova" scaricamenti={[{ formato: 'PNG', scarica: () => { throw new Error('rotto'); } }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Scarica il grafico Prova in PNG' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Immagine PNG non scaricata. Errore inatteso nella pagina.');
    await expectNoA11yViolations(container);
    const { container: vuoto } = render(<PulsantiScarica oggetto="x" scaricamenti={[]} />);
    expect(vuoto.innerHTML).toBe('');
  });

  it('CardGrafico: PNG solo nella vista Grafico, gli scaricamenti del chiamante sempre', async () => {
    render(<CardGrafico titolo="Prova" dati={DATI} fonte="Fonte: prova" scaricamenti={[{ formato: 'CSV', scarica: () => undefined }]} />);
    const sigle = () => within(screen.getByRole('group', { name: 'Scarica il grafico Prova' })).getAllByRole('button').map((b) => b.textContent);
    expect(sigle()).toEqual(['PNG', 'CSV']);
    await userEvent.click(screen.getByRole('button', { name: 'Tabella' }));
    expect(sigle()).toEqual(['CSV']);
  });
});

describe('NumeroAnimato', () => {
  afterEach(() => vi.unstubAllGlobals());
  const formato = (v: number) => `${Math.round(v)} pezzi`;

  it('senza preferenze di movimento dichiarate (jsdom) mostra subito il valore finale, una volta sola', () => {
    render(<NumeroAnimato valore={42} formato={formato} />);
    expect(screen.getAllByText('42 pezzi')).toHaveLength(1);
  });

  it('con il movimento consentito scorre fino al valore; i lettori di schermo leggono solo quello finale', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    const frame: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frame.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const { container } = render(<NumeroAnimato valore={100} formato={formato} />);
    // prima resa: il numero parte da zero, il valore finale e' gia' nel testo per i lettori di schermo
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('0 pezzi');
    expect(container.querySelector('.visually-hidden')?.textContent).toBe('100 pezzi');
    // a fine animazione resta il solo valore finale
    act(() => frame.shift()?.(performance.now() + 10_000));
    expect(container.textContent).toBe('100 pezzi');
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('con prefers-reduced-motion niente animazione', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener: () => {}, removeEventListener: () => {} }));
    const { container } = render(<NumeroAnimato valore={7} formato={formato} />);
    expect(container.textContent).toBe('7 pezzi');
  });
});

// review v4 iter3 H-01: il hook del kit (firma, `valido` obbligatorio, altre chiavi dello state conservate)
describe('useStatoNellaHistory: stato della pagina nello state della history', () => {
  const eNumero = (v: unknown): v is number => typeof v === 'number';
  function Sonda({ firma, valido = eNumero }: { firma: string; valido?: (v: unknown) => v is number }) {
    const [valore, salva] = useStatoNellaHistory<number>('k', firma, valido);
    return (
      <>
        <output>{valore === undefined ? 'assente' : String(valore)}</output>
        <button type="button" onClick={() => salva(3)}>
          salva
        </button>
      </>
    );
  }
  function monta(firma: string, valido?: (v: unknown) => v is number) {
    const router = createMemoryRouter([{ path: '/p', element: <Sonda firma={firma} valido={valido} /> }], {
      initialEntries: [{ pathname: '/p', search: '?a=1', state: { altra: 1, k: { firma: 'f', valore: 2 } } }],
    });
    render(<RouterProvider router={router} />);
    return router;
  }
  it('con la stessa firma ritrova il valore; con un\'altra firma o un valore rifiutato da `valido` vale come assente', () => {
    monta('f');
    expect(screen.getByRole('status').textContent).toBe('2');
  });
  it('firma diversa: assente', () => {
    monta('g');
    expect(screen.getByRole('status').textContent).toBe('assente');
  });
  it('valore che `valido` rifiuta: assente', () => {
    monta('f', (v: unknown): v is number => typeof v === 'number' && v > 10);
    expect(screen.getByRole('status').textContent).toBe('assente');
  });
  it('salva con replace: stesso indirizzo, le altre chiavi dello state restano', async () => {
    const router = monta('f');
    const voci = router.state.historyAction;
    await userEvent.click(screen.getByRole('button', { name: 'salva' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('3'));
    expect(router.state.location.pathname).toBe('/p');
    expect(router.state.location.search).toBe('?a=1');
    expect(router.state.historyAction).toBe('REPLACE');
    expect(voci).toBe('POP');
    expect((router.state.location.state as Record<string, unknown>).altra).toBe(1);
    expect((router.state.location.state as Record<string, unknown>).k).toEqual({ firma: 'f', valore: 3 });
  });
});
