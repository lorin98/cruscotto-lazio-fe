import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../../../shared/api/mock/server';
import { expectNoA11yViolations } from '../../../shared/testing/axe';
import { renderPagina } from '../../../shared/testing/render-pagina';
import { PAGINA_DOMANDE, SINOTTICO, VALORI } from '../../../features/elenco-operativo/testing/fixture';
import Pagina from './page';

describe('RA002: pagina /elenco-operativo/domande (TX-0056, TX-0057, TX-0060)', () => {
  it("compone l'interrogazione delle domande dal barrel: h1, sinottico, tabella", async () => {
    server.use(
      http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
      http.get('*/api/elenco-operativo/domande/sinottico', () => HttpResponse.json(SINOTTICO)),
      http.get('*/api/elenco-operativo/domande', () => HttpResponse.json(PAGINA_DOMANDE)),
    );
    const { container } = renderPagina(Pagina, '/elenco-operativo/domande');
    expect(await screen.findByRole('heading', { level: 1, name: 'Elenco operativo delle domande' })).toBeTruthy();
    expect(await screen.findByRole('table', { name: /Elenco operativo delle domande/ })).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it('Panoramica domande a punti elenco: domande totali, stato di pagamento in cinque voci esclusive, anche con numeri grandi (note di revisione del 17/11/2026)', async () => {
    server.use(
      http.get('*/api/elenco-operativo/filtri', () => HttpResponse.json(VALORI)),
      http.get('*/api/elenco-operativo/domande/sinottico', () =>
        HttpResponse.json({ ...SINOTTICO, domande: 68085, sostegno: 3150, pagamento: 64935, pagate: 16014, pagateInParte: 20832, daPagare: 10763, senzaImporti: 3191, ammessoEPagatoZero: 17285 }),
      ),
      http.get('*/api/elenco-operativo/domande', () => HttpResponse.json(PAGINA_DOMANDE)),
    );
    const { container } = renderPagina(Pagina, '/elenco-operativo/domande');
    expect(await screen.findByRole('heading', { level: 2, name: 'Panoramica domande' })).toBeTruthy();
    const totali = await screen.findByRole('region', { name: 'Domande totali' });
    expect(totali.textContent).toContain('68.085');
    expect(within(totali).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['3.150 domande di sostegno', '64.935 domande di pagamento']);
    const stato = screen.getByRole('region', { name: 'Riepilogo domande per stato di pagamento' });
    expect(within(stato).getByText('Di cui:')).toBeTruthy();
    const righe = within(stato).getAllByRole('listitem').map((li) => li.textContent);
    expect(righe).toEqual(['16.014 pagate', '20.832 pagate parzialmente', '10.763 da pagare', '3.191 senza importi', '17.285 con ammesso e pagato a zero']);
    // le voci sono esclusive (D-05 Rev. 3 del backend): niente nota sulla sovrapposizione
    expect(stato.textContent).not.toContain('pagata in parte e\' tra le pagate');
    for (const tolta of ['Presentate', 'Richiesto', 'Ammesso', 'Pagato', 'Ancora da pagare']) expect(screen.queryByRole('region', { name: tolta })).toBeNull();
    await expectNoA11yViolations(container);
  });
});
