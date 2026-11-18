import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { descrizioneDi, graficoDi, tabellaDi, trovaCard } from '../../../shared/testing/card-grafico';
import { PAGAMENTI, RESIDUO_IMPEGNI, RESIDUO_PAGAMENTI, SPESA, STANZIATO } from '../../../features/finanziario/testing/fixture';
import { renderPagina } from '../../../shared/testing/render-pagina';
import Pagina from './page';

const servi = () =>
  server.use(
    http.get('*/api/finanziario/stanziato', () => HttpResponse.json(STANZIATO)),
    http.get('*/api/finanziario/pagamenti-su-impegnato', () => HttpResponse.json(PAGAMENTI)),
    http.get('*/api/finanziario/residuo-impegni', () => HttpResponse.json(RESIDUO_IMPEGNI)),
    http.get('*/api/finanziario/residuo-pagamenti', () => HttpResponse.json(RESIDUO_PAGAMENTI)),
    // le righe per intervento di TX-0002 dicono se la selezione e' vuota (mai gli importi a zero)
    http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json(SPESA)),
  );
const voci = async (titolo: string) => (await tabellaDi(await trovaCard(titolo))).textContent ?? '';

describe('RF004: importo stanziato e importo da stanziare', () => {
  it('senza fonte attiva il grafico lo dichiara, la tabella spiega la fonte e il KPI non diventa zero', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/avanzamento');
    const card = await trovaCard('Importo stanziato rispetto alla dotazione (RF004)');
    expect(graficoDi(card)).toBeUndefined();
    expect(within(card).getByText(/^Grafico non disponibile: manca una delle due parti/)).toBeTruthy();
    expect(await voci('Importo stanziato rispetto alla dotazione (RF004)')).toContain('fonte quadro sinottico non attiva');
    const kpi = await screen.findByRole('region', { name: 'Importo stanziato' });
    expect(kpi.textContent).toContain('Non disponibile: fonte quadro sinottico non attiva');
    expect(kpi.textContent).not.toMatch(/0,0/);
  });
});

describe('RF005: totale impegnato tra pagamenti e impegnato ancora da pagare', () => {
  it("voci del pagato sull'impegnato", async () => {
    servi();
    renderPagina(Pagina, '/finanziario/avanzamento');
    const t = await voci("Pagamenti rispetto all'importo impegnato (RF005)");
    expect(t).toContain('Totale impegnato');
    expect(t).toContain('Pagamenti totali (lordi, elenchi di liquidazione)');
    expect(t.replace(/\s/g, ' ')).toContain('200.000,00 €');
    expect(t).toContain('fonte impegni non attiva');
  });
});

describe('RF006: dotazione tra importo impegnato e dotazione residua', () => {
  it('voci del residuo sugli impegni; senza impegni il flusso va dalla dotazione al pagato e dichiara il ramo mancante', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/avanzamento');
    expect(await voci('Importo impegnato rispetto alla dotazione (RF006)')).toContain('Dotazione residua');
    const flusso = await trovaCard('Distribuzione dotazione spesa pubblica');
    expect(graficoDi(flusso)).toBeTruthy();
    expect(descrizioneDi(flusso)).toMatch(/pagamenti netti .*dotazione residua/);
    expect(within(flusso).getByText(/Impegnato non disponibile \(fonte impegni non attiva\): il ramo dell'impegnato non si disegna/)).toBeTruthy();
  });
});

describe('RF007: dotazione tra importo pagato e dotazione residua', () => {
  it('ciambella e voci del residuo sui pagamenti, gauge del pagato netto (come il residuo)', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/avanzamento');
    const card = await trovaCard('Pagamenti rispetto alla dotazione (RF007)');
    // R06: importi e percentuali, il totale al centro; R08: le rettifiche al posto del recuperato
    expect(descrizioneDi(card)).toMatch(/^Pagamenti rispetto alla dotazione \(RF007\), suddivisione della dotazione fra pagamenti al netto delle rettifiche e dotazione residua: totale [^;]+; Pagamenti al netto delle rettifiche [^(]+\(20\s?%\), Dotazione residua [^(]+\(80\s?%\)\.$/);
    const t = await voci('Pagamenti rispetto alla dotazione (RF007)');
    expect(t).toContain('Rettifiche');
    expect(t).toContain('Importo pagato (lordo, elenchi di liquidazione)');
    // note di revisione del 17/11/2026 (punto 2): il gauge non e' piu' in pagina (resta nel dettaglio dell'intervento)
    expect(screen.queryByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toBeNull();
  });
  it('perimetro ADA: dotazione regionale dichiarata nella tabella e grafico dichiarato non confrontabile', async () => {
    servi();
    server.use(http.get('*/api/finanziario/residuo-pagamenti', () => HttpResponse.json({ ...RESIDUO_PAGAMENTI, perimetro: 'ADA' })));
    renderPagina(Pagina, '/finanziario/avanzamento');
    const card = await trovaCard('Pagamenti rispetto alla dotazione (RF007)');
    expect(card.textContent).toContain('La dotazione è regionale, i pagamenti sono della tua area: non confrontabili.');
    expect(await voci('Pagamenti rispetto alla dotazione (RF007)')).toContain('Dotazione spesa pubblica (regionale)');
    // la tabella della ciambella non disegnata non prende il nome del gauge (J-07), che dal 17/11/2026 non e' in pagina
    expect(screen.queryAllByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toHaveLength(0);
    // le tabelle compatte sono solo di Domande e importi (J-11)
    expect(document.querySelector('.ui-tabelle-compatte')).toBeNull();
  });
  it('errore di un report: un solo avviso nella pagina, le altre sezioni si vedono', async () => {
    servi();
    server.use(http.get('*/api/finanziario/residuo-pagamenti', () => new HttpResponse(null, { status: 404 })));
    renderPagina(Pagina, '/finanziario/avanzamento');
    const avviso = await screen.findByRole('alert');
    expect(avviso.textContent).toContain('Dati non trovati');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(await voci('Importo impegnato rispetto alla dotazione (RF006)')).toContain('Dotazione residua');
  });
  // A-07: con il backend che non risponde un solo avviso per la pagina; "Riprova" rilegge tutte le sezioni in errore
  it('backend non disponibile: un solo avviso di pagina, sezioni senza alert, Riprova rilegge tutto', async () => {
    let letture = 0;
    server.use(
      http.get('*/api/finanziario/*', () => {
        letture += 1;
        return new HttpResponse(null, { status: 503 });
      }),
    );
    const { container } = renderPagina(Pagina, '/finanziario/avanzamento');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/\d sezioni della pagina non si sono caricate\./));
    const avviso = screen.getByRole('alert');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(within(avviso).getAllByRole('button')).toHaveLength(1);
    expect(screen.getAllByText(/^Dati non caricati: l'avviso in cima alla pagina/).length).toBeGreaterThan(1);
    const prima = letture;
    await userEvent.click(within(avviso).getByRole('button', { name: 'Riprova' }));
    await waitFor(() => expect(letture).toBeGreaterThan(prima));
    await expectNoA11yViolations(container);
  });
  it('nessuna violazione axe', async () => {
    servi();
    const { container } = renderPagina(Pagina, '/finanziario/avanzamento');
    await trovaCard('Pagamenti rispetto alla dotazione (RF007)');
    await trovaCard("Pagamenti rispetto all'importo impegnato (RF005)");
    await expectNoA11yViolations(container);
  });
});

describe('Revisioni del 31/10/2026: residuo sui pagamenti per intervento con le rettifiche (R08) e R15', () => {
  it('la tabella per intervento con la fonte delle rettifiche; "Si: 2 righe" apre le righe nel pannello laterale', async () => {
    servi();
    renderPagina(Pagina, '/finanziario/avanzamento');
    // la sezione arriva con la lettura di TX-0007 (prima il caricamento della sezione col grant)
    await screen.findByText('Rettifiche: documento "FEASR 23.27 Report", data di riferimento 28/02/2026');
    const sezione = screen.getByRole('region', { name: 'Dotazione residua sui pagamenti per intervento (RF007)' });
    // note di revisione del 17/11/2026 (punto 2): il gauge (R15) non e' piu' in pagina; il flusso c'e', a tutta larghezza
    expect(await screen.findByRole('region', { name: 'Distribuzione dotazione spesa pubblica' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toBeNull();
    const riga = within(sezione).getByRole('row', { name: /SRA01/ });
    expect(riga.textContent).toContain('220.000,00');
    await userEvent.click(within(riga).getByRole('button', { name: "Sì: 2 rettifiche: apri le rettifiche dell'intervento SRA01" }));
    const pannello = await screen.findByRole('dialog', { name: 'SRA01' });
    const righe = within(pannello).getByRole('table', { name: "Rettifiche dell'intervento SRA01" });
    expect(righe.textContent).toContain('CSR 2023-2027 (nel netto)');
    expect(righe.textContent).toContain('Trascinamenti PSR (fuori dal netto)');
  });
});
