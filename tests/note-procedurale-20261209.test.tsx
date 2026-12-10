// Note del 09/12/2026 sull'ambito procedurale e fix del finanziario (scelte dell'utente del 10/12/2026): P1 grafico dello stato
// area programmazione senza la barra delle domande senza stato, P2 niente colonna "Altri stati", P3 differenza tra richiesto e
// ammesso (RF019), P4/P5/P7 determina, comparto e responsabile nell'elenco delle domande, P6 niente sottofasi; F1 la dotazione
// AT001 nel riepilogo solo senza filtri, F2 la voce di menu "SIGC: Riserva di efficacia".
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { server } from '../src/shared/api/mock/server';
import { expectNoA11yViolations } from '../src/shared/testing/axe';
import { trovaCard } from '../src/shared/testing/card-grafico';
import { renderPagina } from '../src/shared/testing/render-pagina';
import ROTTE from '../src/app/route-table.json';
import { senzaFiltri } from '../src/features/finanziario/lib/filtri';
import { PERCORSI as PERCORSI_FINANZIARIO, voceDi } from '../src/features/finanziario/lib/report';
import * as F from '../src/features/finanziario/testing/fixture';
import { tabellaDelRiepilogo } from '../src/features/finanziario/testing/riepilogo';
import { aDueRighe, graficoArea, graficoImporti } from '../src/features/procedurale/lib/grafici';
import { schedeVisibili } from '../src/features/procedurale/lib/intervento';
import { notaContributo } from '../src/features/procedurale/lib/kpi';
import { PAGINE_PROCEDURALE } from '../src/features/procedurale/lib/pagine';
import { SENZA_STATO, notaAltriStati, notaSenzaStato } from '../src/features/procedurale/lib/stati';
import type { VoceDistribuzione } from '../src/features/procedurale/lib/stati';
import { lettureProcedurale } from '../src/features/procedurale/testing/letture';
import { cellaDetermina, cellaResponsabile, testoComparto } from '../src/features/elenco-operativo/lib/formato';
import { LIMITE_ESPORTAZIONE } from '../src/features/elenco-operativo/api';
import { vistaDi } from '../src/features/elenco-operativo/lib/viste';
import { testoDeterminaAnteprima } from '../src/features/elenco-operativo/lib/voci';
import { AnteprimaDomanda } from '../src/features/elenco-operativo/ui/anteprime';
import { PAGINA_DOMANDE, SINOTTICO, VALORI } from '../src/features/elenco-operativo/testing/fixture';
import type { DomandaElenco } from '../src/features/elenco-operativo/api';
import PaginaRiepilogoFinanziario from '../src/pages/finanziario/riepilogo/page';
import PaginaPanoramicaProcedurale from '../src/pages/procedurale/panoramica/page';
import PaginaRiepilogoProcedurale from '../src/pages/procedurale/riepilogo/page';
import PaginaDomande from '../src/pages/elenco-operativo/domande/page';

const testo = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');
const voce = (chiave: string, etichetta: string, domande: number): VoceDistribuzione => ({ chiave, etichetta, domande, nonRilasciate: 0, altro: false });

describe('F1: la dotazione AT001 nel riepilogo finanziario solo senza alcun filtro', () => {
  it('senzaFiltri: nessun valore nei filtri del programma e "Tutti" nel controllo SIGC', () => {
    expect(senzaFiltri({})).toBe(true);
    expect(senzaFiltri({ intervento: [] })).toBe(true);
    expect([senzaFiltri({ intervento: ['SRA01'] }), senzaFiltri({ os: ['OS4'] }), senzaFiltri({ azione: ['1'] })]).toEqual([false, false, false]);
    expect([senzaFiltri({ sigc: 'true' }), senzaFiltri({ sigc: 'false' })]).toEqual([false, false]);
  });

  it.each(['?sigc=true', '?sigc=false', '?intervento=SRA01'])('con %s la riga AT001 non c e; senza filtri c e', async (ricerca) => {
    server.use(http.get('*/api/finanziario/riepilogo', () => HttpResponse.json(F.RIEPILOGO)));
    renderPagina(PaginaRiepilogoFinanziario, '/finanziario/riepilogo', `/finanziario/riepilogo${ricerca}`);
    const t = await tabellaDelRiepilogo(/^Tabella di riepilogo per intervento \(RF011\)/);
    expect(within(t).queryByRole('rowheader', { name: /Dotazione assistenza tecnica/ })).toBeNull();
  });
});

describe('F2: la voce di menu della riserva dice l ambito SIGC', () => {
  it('"SIGC: Riserva di efficacia" nel menu, il titolo della pagina resta', () => {
    const riserva = voceDi(PERCORSI_FINANZIARIO.riserva);
    expect(riserva?.voceMenu).toBe('SIGC: Riserva di efficacia');
    expect(riserva?.titolo).toBe('Riserva di efficacia (5%)');
  });
});

describe('P1: grafico dello stato area programmazione', () => {
  const voci = [voce('PRESENTATA', 'Presentata', 1987), voce('AMMESSA', 'Ammessa', 341), voce(SENZA_STATO, 'Senza stato area programmazione (nessuna determina aperta)', 64968)];

  it('le domande senza stato non sono una barra ma restano nella tabella; il numero a fine barra', () => {
    const g = graficoArea(voci, 'Domande per stato area programmazione', 67296);
    const serie = (g.opzioni as { series: { data: { codice: string }[]; label: { show: boolean } }[] }).series[0];
    expect(serie.data.map((d) => d.codice)).toEqual(['PRESENTATA', 'AMMESSA']);
    expect(serie.label.show).toBe(true);
    expect(g.tabella.righe.map((r) => r[0])).toEqual(['Presentata', 'Ammessa', 'Senza stato area programmazione (nessuna determina aperta)', 'Totale']);
  });

  it('la riga sotto il grafico: solo con domande senza stato, al singolare e al plurale', () => {
    expect(notaSenzaStato(voci)).toBe('64.968 domande senza stato area programmazione (nessuna determina aperta): non sono barre del grafico, sono nella vista Tabella e nei file.');
    expect(notaSenzaStato([voce(SENZA_STATO, 'x', 1)])).toBe('1 domanda senza stato area programmazione (nessuna determina aperta): non è una barra del grafico, è nella vista Tabella e nei file.');
    expect([notaSenzaStato([voce(SENZA_STATO, 'x', 0)]), notaSenzaStato(voci.slice(0, 2))]).toEqual([undefined, undefined]);
  });

  it('etichette su al piu due righe, a capo fra le parole, il resto coi puntini', () => {
    expect(aDueRighe('Presentata')).toBe('Presentata');
    expect(aDueRighe('Ammissibile ma non finanziabile')).toBe('Ammissibile ma non finanziabile');
    expect(aDueRighe('Senza stato area programmazione (nessuna determina aperta)')).toBe('Senza stato area programmazione\n(nessuna determina aperta)');
    const lunga = aDueRighe('Una descrizione di stato molto lunga che non sta in due righe di trentadue caratteri ciascuna');
    expect(lunga.split('\n')).toHaveLength(2);
    expect(lunga.endsWith('…')).toBe(true);
  });

  it('nella panoramica la card dice le domande senza stato sotto il grafico', async () => {
    server.use(...lettureProcedurale().handlers);
    renderPagina(PaginaPanoramicaProcedurale, '/procedurale');
    const card = await trovaCard('Domande per stato area programmazione');
    expect(within(card).getByText(/^\d+ domand[ae] senza stato area programmazione \(nessuna determina aperta\): non/)).toBeTruthy();
  });
});

describe('P2: niente colonna Altri stati; la riga sotto la tabella solo se ce ne sono', () => {
  it('nessuna riga senza altri stati; al plurale con piu domande', () => {
    expect(notaAltriStati(undefined)).toBeUndefined();
    expect(notaAltriStati({ voci: [], altriStati: [], domandeNonRilasciate: 0, totale: 0 } as never)).toBeUndefined();
    const due = { voci: [], altriStati: [{ codice: 'B', descrizione: null, domande: 2, domandeNonRilasciate: 0 }, { codice: 'A', descrizione: null, domande: 1, domandeNonRilasciate: 0 }], domandeNonRilasciate: 0, totale: 3 };
    expect(notaAltriStati(due as never)).toBe('3 domande in stati SIAN fuori dal catalogo di SR-01 (A 1; B 2): sono comprese nel totale e nel grafico, non hanno una colonna.');
  });
});

describe('P3: differenza tra richiesto e ammesso (RF019, dal backend)', () => {
  it('la nota del contributo la aggiunge solo valorizzata', () => {
    const r = { valore: 1000 };
    const c = { valore: 800 };
    expect(notaContributo(r, c, { valore: 150 })).toMatch(/; differenza tra richiesto e ammesso 150,00/);
    expect(notaContributo(r, c, { valore: null, motivo: 'NON_VALORIZZATO' })).not.toMatch(/differenza/);
    expect(notaContributo(r, c)).not.toMatch(/differenza/);
  });

  it('terza serie del grafico degli importi, dal valore del backend (non ricalcolata)', () => {
    const riga = { codiceIntervento: 'SRD01', perimetroIntervento: null, attivato: true, domandeAmmesse: 2, conAttoConcessione: { valore: 1 }, importoRichiesto: { valore: 1500 }, contributoAmmesso: { valore: 800 }, deltaRichiestoAmmesso: { valore: 200 } };
    const g = graficoImporti([riga], 'T');
    const serie = (g.opzioni as { series: { name: string; data: { value: unknown }[] }[] }).series;
    expect(serie.map((s) => s.name)).toEqual(['Importo richiesto', 'Contributo ammesso', 'Differenza tra richiesto e ammesso']);
    expect(serie[2].data[0].value).toBe(200);
  });

  it('nel riepilogo per intervento la colonna Differenza nella sezione delle ammesse', async () => {
    server.use(...lettureProcedurale().handlers);
    renderPagina(PaginaRiepilogoProcedurale, '/procedurale/riepilogo');
    await trovaCard('Domande per intervento');
    await userEvent.click(within(screen.getByRole('group', { name: 'Vista del riepilogo' })).getByRole('button', { name: 'Tabella' }));
    const t = await screen.findByRole('table', { name: /^Riepilogo per intervento: tutte le misure procedurali/ });
    expect(within(t).getByRole('columnheader', { name: /^Differenza/ })).toBeTruthy();
  });
});

describe('P4, P5, P7: determina, comparto e responsabile nell elenco delle domande', () => {
  const CON: DomandaElenco = {
    ...PAGINA_DOMANDE.righe![0],
    determinaCodice: 'G1',
    determinaData: '2025-02-10',
    responsabileProcedimento: { valore: 'Funzionario A', motivo: null },
    provinciaDetermina: 'LT',
    adaDetermina: 'ADA LATINA',
    compartoCodice: 'C01',
    compartoDescrizione: 'Cereali',
  };
  const SENZA: DomandaElenco = { ...PAGINA_DOMANDE.righe![1], determinaCodice: null, determinaData: null, responsabileProcedimento: { valore: null, motivo: 'NON_VALORIZZATO' }, compartoCodice: null };

  it('le celle: "nessuna determina", "non esposto" senza l area procedurale, il comparto in codice e descrizione', () => {
    expect([cellaDetermina(CON, CON.determinaCodice), cellaDetermina(CON, null), cellaDetermina(SENZA, 'X')]).toEqual(['G1', 'non indicata', 'nessuna determina']);
    expect(cellaResponsabile(CON)).toBe('Funzionario A');
    expect(cellaResponsabile(SENZA)).toBe('nessuna determina');
    expect(cellaResponsabile({ ...CON, responsabileProcedimento: { valore: null, motivo: 'NON_ESPOSTO' } })).toBe('non esposto');
    expect(cellaResponsabile({ ...SENZA, responsabileProcedimento: { valore: null, motivo: 'NON_ESPOSTO' } })).toBe('non esposto');
    expect(cellaResponsabile({ ...CON, responsabileProcedimento: { valore: null, motivo: 'NON_VALORIZZATO' } })).toBe('non indicato nella determina');
    expect([testoComparto(CON), testoComparto({ compartoCodice: 'C02' }), testoComparto(SENZA)]).toEqual(['C01 - Cereali', 'C02', 'non valorizzato']);
  });

  it('le viste: generale con quattro colonne dopo lo Stato SIAN, procedurale con tutte e sei; export a 1.666 domande', () => {
    const generale = vistaDi('generale').colonne;
    expect(generale.slice(generale.indexOf('statoDescrizione') + 1, generale.indexOf('statoDescrizione') + 5)).toEqual(['determina', 'dataDetermina', 'comparto', 'responsabile']);
    expect(vistaDi('procedurale').colonne).toEqual(expect.arrayContaining(['determina', 'dataDetermina', 'comparto', 'responsabile', 'provinciaDetermina', 'adaDetermina']));
    expect(vistaDi('finanziario').colonne).not.toContain('determina');
    expect(LIMITE_ESPORTAZIONE.domande).toBe(1666);
  });

  it('la riga Determina dell anteprima; senza determina "nessuna determina aperta"; il responsabile non esposto non compare', () => {
    expect(testoDeterminaAnteprima(CON)).toBe('G1 del 10/02/2025 - AMMESSA; responsabile Funzionario A; provincia LT, ADA ADA LATINA');
    expect(testoDeterminaAnteprima({ ...CON, responsabileProcedimento: { valore: null, motivo: 'NON_ESPOSTO' } })).toBe('G1 del 10/02/2025 - AMMESSA; provincia LT, ADA ADA LATINA');
    expect(testoDeterminaAnteprima(SENZA)).toBe('nessuna determina aperta');
  });

  it('il link "Determine della domanda" solo con una determina e col grant di TX-0020', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AnteprimaDomanda domanda={CON} onChiudi={() => {}} conScheda={false} conDetermine />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Determine della domanda' }).getAttribute('href')).toBe('/procedurale/determine/04230000001');
    rerender(
      <MemoryRouter>
        <AnteprimaDomanda domanda={CON} onChiudi={() => {}} conScheda={false} conDetermine={false} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Determine della domanda' })).toBeNull();
    rerender(
      <MemoryRouter>
        <AnteprimaDomanda domanda={SENZA} onChiudi={() => {}} conScheda={false} conDetermine />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Determine della domanda' })).toBeNull();
  });

  it('la tabella della pagina: le colonne nuove nella vista generale, le celle senza determina; nessuna violazione axe', async () => {
    server.use(
      http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
      http.get('*/api/elenco-operativo/domande/sinottico', () => HttpResponse.json(SINOTTICO)),
      http.get('*/api/elenco-operativo/domande', () => HttpResponse.json({ ...PAGINA_DOMANDE, righe: [CON, SENZA] })),
    );
    const { container } = renderPagina(PaginaDomande, '/elenco-operativo/domande');
    const t = await screen.findByRole('table', { name: /Elenco operativo delle domande/ });
    // il testo dell'intestazione senza il segno dell'ordinamento (le colonne nuove non si ordinano)
    const intestazioni = within(t).getAllByRole('columnheader').map((c) => testo(c.textContent).replace(/[▲▼↕]/g, '').trim());
    const stato = intestazioni.indexOf('Stato SIAN');
    expect(intestazioni.slice(stato + 1, stato + 5)).toEqual(['Determina', 'Data determina', 'Comparto', 'Responsabile del procedimento']);
    expect(testo(within(t).getByRole('row', { name: "Apri l'anteprima della domanda 04230000001" }).textContent)).toContain('G110/02/2025C01 - CerealiFunzionario A');
    expect(testo(within(t).getByRole('row', { name: "Apri l'anteprima della domanda 54230000001" }).textContent)).toContain('nessuna determinanessuna determinanon valorizzatonessuna determina');
    await userEvent.click(within(t).getByRole('row', { name: "Apri l'anteprima della domanda 04230000001" }));
    const drawer = await screen.findByRole('dialog', { name: /04230000001/ });
    expect(testo(drawer.textContent)).toContain('G1 del 10/02/2025');
    await expectNoA11yViolations(container);
  });
});

describe('P6: niente sottofasi di ammissibilita', () => {
  it('nessuna rotta, nessuna voce di menu, nessuna scheda del dettaglio, nemmeno coi grant di TX-0031 e TX-0032', () => {
    expect(ROTTE.routes.map((r) => r.path)).not.toContain('/procedurale/sottofasi');
    expect(PAGINE_PROCEDURALE.map((p) => p.voceMenu)).not.toContain('Sottofasi di ammissibilità');
    expect(schedeVisibili(() => true)).toEqual(['stati', 'area']);
  });
});
