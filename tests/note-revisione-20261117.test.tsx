// Note di revisione del 17/11/2026 (scelte dell'utente del 18/11/2026): "Azzera" che toglie subito i filtri anche negli ambiti
// col pannello comune, le voci a punti elenco della tessera (panoramica delle domande), il motivo dei grafici con una parte
// negativa (stanziato o impegnato oltre la dotazione) e la nota delle somme parziali del riepilogo degli importi.
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../src/shared/api/mock/server';
import { expectNoA11yViolations } from '../src/shared/testing/axe';
import { trovaCard } from '../src/shared/testing/card-grafico';
import { renderPagina } from '../src/shared/testing/render-pagina';
import { Kpi } from '../src/shared/ui';
import { graficoDueParti } from '../src/shared/lib';
import { PannelloFiltriProgramma } from '../src/entities/filtri/ui/PannelloFiltriProgramma';
import { PannelloFiltriProcedurale } from '../src/features/procedurale/ui/PannelloFiltriProcedurale';
import { graficoPartiImporto } from '../src/features/finanziario/lib/grafici';
import { PAGAMENTI, RESIDUO_IMPEGNI, RESIDUO_PAGAMENTI, SPESA, STANZIATO, dato } from '../src/features/finanziario/testing/fixture';
import { PAGINA_DOMANDE, SINOTTICO, VALORI } from '../src/features/elenco-operativo/testing/fixture';
import PaginaAvanzamento from '../src/pages/finanziario/avanzamento/page';
import PaginaDomande from '../src/pages/elenco-operativo/domande/page';

const IMPEGNATO = "Grafico non disponibile: sono presenti valori negativi in quanto l'importo impegnato risulta superiore alla dotazione spesa pubblica.";
const STANZIATO_OLTRE = "Grafico non disponibile: sono presenti valori negativi in quanto l'importo stanziato risulta superiore alla dotazione spesa pubblica.";

describe('punto 1: Azzera toglie subito i filtri anche nel pannello comune (fisico, istituzionale, procedurale)', () => {
  it('pannello del programma: un clic su Azzera applica i criteri vuoti', async () => {
    const onApplica = vi.fn();
    render(
      <PannelloFiltriProgramma
        aperto
        titolo="Filtri di prova"
        criteri={{ intervento: ['SRA01'] }}
        valori={null}
        codiciRisposta={['SRA01']}
        nessuno={{}}
        onApplica={onApplica}
        onChiudi={() => {}}
        nota="Nota di prova."
      />,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Azzera' }));
    expect(onApplica).toHaveBeenCalledTimes(1);
    expect(onApplica).toHaveBeenCalledWith({});
  });

  it('dettaglio del procedurale (solo lo stato): un clic su Azzera applica i criteri vuoti', async () => {
    const onApplica = vi.fn();
    render(<PannelloFiltriProcedurale aperto forma="soloStato" criteri={{ stato: ['AMMESSA'] }} valori={null} statiArea={null} codiciRisposta={[]} onApplica={onApplica} onChiudi={() => {}} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Azzera' }));
    expect(onApplica).toHaveBeenCalledWith({});
  });
});

describe('Kpi con le voci a punti elenco', () => {
  it('valore e "Di cui:" con le voci; senza valore la tessera e\' il solo elenco, mai un valore vuoto', async () => {
    const { container } = render(
      <>
        <Kpi etichetta="Domande totali" valore="1.284" icona="it-files" elenco={{ intestazione: 'Di cui:', voci: [{ chiave: 'a', contenuto: '412 di sostegno' }, { chiave: 'b', contenuto: '872 di pagamento' }] }} />
        <Kpi etichetta="Stato" icona="it-check-circle" elenco={{ voci: [{ chiave: 'p', contenuto: '10 pagate' }] }} />
      </>,
    );
    const totali = screen.getByRole('region', { name: 'Domande totali' });
    expect(within(totali).getByText('1.284')).toBeTruthy();
    expect(within(totali).getByText('Di cui:')).toBeTruthy();
    expect(within(totali).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['412 di sostegno', '872 di pagamento']);
    const stato = screen.getByRole('region', { name: 'Stato' });
    expect(stato.querySelector('.ui-kpi__valore')).toBeNull();
    expect(within(stato).getAllByRole('listitem')).toHaveLength(1);
    await expectNoA11yViolations(container);
  });
});

describe('punto 4: grafici con una parte negativa', () => {
  it('il motivo per nome della parte negativa; senza motivo resta il testo generico', () => {
    const tabella = { caption: 'x', colonne: ['Voce', 'Importo'], righe: [] };
    const parti = [
      { nome: 'Importo impegnato', valore: 120, assenza: '' },
      { nome: 'Dotazione residua', valore: -20, assenza: '' },
    ] as const;
    expect(graficoDueParti('x', parti, tabella, { 'Dotazione residua': 'motivo detto' }).motivoAssenza).toBe('motivo detto');
    expect(graficoDueParti('x', parti, tabella).motivoAssenza).toBe('una delle due parti è negativa: le proporzioni non avrebbero senso');
    expect(graficoPartiImporto('x', [['A', dato(5)], ['B', dato(-1)]], [], true, { A: 'non questo' }).motivoAssenza).toBe('una delle due parti è negativa: le proporzioni non avrebbero senso');
  });

  it('Avanzamento: stanziato e impegnato oltre la dotazione (es. SRG06 e SRA03), RF004, RF006 e il flusso dicono la causa', async () => {
    server.use(
      http.get('*/api/finanziario/stanziato', () => HttpResponse.json({ ...STANZIATO, importoStanziato: dato(73_000_000), importoDaStanziare: dato(-13_923_375.45) })),
      http.get('*/api/finanziario/pagamenti-su-impegnato', () =>
        HttpResponse.json({ ...PAGAMENTI, totaleImpegnato: dato(45_273_920.69), pagamentiTotali: dato(20_565_741.85), impegnatoDaPagare: dato(24_708_178.84) }),
      ),
      http.get('*/api/finanziario/residuo-impegni', () =>
        HttpResponse.json({ ...RESIDUO_IMPEGNI, dotazioneSpesaPubblica: dato(24_323_222.99), importoImpegnato: dato(45_273_920.69), dotazioneResidua: dato(-20_950_697.7) }),
      ),
      http.get('*/api/finanziario/residuo-pagamenti', () => HttpResponse.json(RESIDUO_PAGAMENTI)),
      http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json(SPESA)),
    );
    renderPagina(PaginaAvanzamento, '/finanziario/avanzamento');
    expect(within(await trovaCard('Importo stanziato rispetto alla dotazione (RF004)')).getByText(STANZIATO_OLTRE)).toBeTruthy();
    expect(within(await trovaCard('Importo impegnato rispetto alla dotazione (RF006)')).getByText(IMPEGNATO)).toBeTruthy();
    expect(within(await trovaCard('Distribuzione dotazione spesa pubblica')).getByText(IMPEGNATO)).toBeTruthy();
    // la tabella equivalente resta, coi valori negativi
    expect(within(await trovaCard('Importo stanziato rispetto alla dotazione (RF004)')).getByRole('table').textContent).toContain('-13.923.375,45');
  });
});

describe('punto 6: il riepilogo degli importi dice le somme parziali solo se ci sono domande senza importo', () => {
  const servi = (sinottico: object) =>
    server.use(
      http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
      http.get('*/api/elenco-operativo/domande/sinottico', () => HttpResponse.json(sinottico)),
      http.get('*/api/elenco-operativo/domande', () => HttpResponse.json(PAGINA_DOMANDE)),
    );

  it('con domande senza importo la nota le conta per importo; senza, niente nota', async () => {
    servi(SINOTTICO);
    const { unmount } = renderPagina(PaginaDomande, '/elenco-operativo/domande');
    const importi = await screen.findByRole('region', { name: 'Riepilogo degli importi' });
    expect(importi.textContent).toContain("Somme delle domande con l'importo: senza importo richiesto 12, ammesso 40, da pagare 40");
    // il valore pieno per i lettori di schermo accanto al compatto (R09)
    expect(within(importi).getByText('12.345.678,90 €')).toBeTruthy();
    unmount();
    const somma = <T extends object>(x: T | undefined) => ({ ...x, senzaValore: 0 });
    servi({ ...SINOTTICO, richiesto: somma(SINOTTICO.richiesto), ammesso: somma(SINOTTICO.ammesso), pagato: somma(SINOTTICO.pagato), ancoraDaPagare: somma(SINOTTICO.ancoraDaPagare) });
    renderPagina(PaginaDomande, '/elenco-operativo/domande');
    const senza = await screen.findByRole('region', { name: 'Riepilogo degli importi' });
    expect(senza.textContent).not.toContain('Somme delle domande');
  });
});
