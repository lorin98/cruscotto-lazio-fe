// Revisioni del 04/11/2026 (secondo feedback di Leonardo/Deloitte): l'avviso degli impegnati diversi in Dotazione e spesa (tolto
// con le note di revisione del 17/11/2026) e la paginazione che dice cosa conta ("Pagamenti per pagina", non "Righe per pagina").
import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../src/shared/api/mock/server';
import { renderPagina } from '../src/shared/testing/render-pagina';
import { DISTRIBUZIONE, RIEPILOGO, SPESA } from '../src/features/finanziario/testing/fixture';
import { Paginazione } from '../src/shared/ui/tabella/Paginazione';
import PaginaDotazione from '../src/pages/finanziario/dotazione/page';

const DIVERSO = { ...RIEPILOGO.righe[0], codiceIntervento: 'SRA03', impegnatoCofinanziatoFeasr: { valore: 24323222.99 }, impegnatoCofinanziatoFeasrENon: { valore: 45273920.69 } };

function servi(riepilogo: Record<string, unknown>) {
  let letture = 0;
  server.use(
    http.get('*/api/finanziario/spesa-per-intervento', () => HttpResponse.json(SPESA)),
    http.get('*/api/finanziario/distribuzione-dotazione', () => HttpResponse.json(DISTRIBUZIONE)),
    http.get('*/api/finanziario/riepilogo', () => {
      letture += 1;
      return HttpResponse.json(riepilogo as never);
    }),
  );
  return () => letture;
}

describe('Dotazione e spesa: niente avviso degli impegnati diversi (note di revisione del 17/11/2026, punto 11)', () => {
  it('anche con i due impegnati diversi nessun avviso, e TX-0011 non si legge piu', async () => {
    const letture = servi({ ...RIEPILOGO, righe: [DIVERSO, RIEPILOGO.righe[1]] });
    renderPagina(PaginaDotazione, '/finanziario/dotazione');
    await screen.findByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.queryByText(/Impegnato cofinanziato FEASR diverso/)).toBeNull();
    expect(letture()).toBe(0);
    expect(screen.getByRole('region', { name: 'Dotazione, impegnato e pagamenti per intervento' })).toBeTruthy();
  });
});

describe('Paginazione: la scelta per pagina dice cosa conta', () => {
  it('"Pagamenti per pagina" e il totale coi separatori delle migliaia', () => {
    render(<Paginazione pagina={0} dimensione={25} totale={62370} unita={['pagamento', 'pagamenti']} onPagina={() => {}} onDimensione={() => {}} />);
    expect(screen.getByRole('combobox', { name: 'Pagamenti per pagina' })).toBeTruthy();
    expect(screen.getByText('Pagina 1 di 2.495 - 62.370 pagamenti')).toBeTruthy();
  });

  it('un solo risultato al singolare: "1 pagamento", "1 domanda" (J-17)', () => {
    const { unmount } = render(<Paginazione pagina={0} dimensione={25} totale={1} unita={['pagamento', 'pagamenti']} onPagina={() => {}} onDimensione={() => {}} />);
    expect(screen.getByText('Pagina 1 di 1 - 1 pagamento')).toBeTruthy();
    unmount();
    render(<Paginazione pagina={0} dimensione={25} totale={1} unita={['domanda', 'domande']} onPagina={() => {}} onDimensione={() => {}} />);
    expect(screen.getByText('Pagina 1 di 1 - 1 domanda')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Domande per pagina' })).toBeTruthy();
  });
});
