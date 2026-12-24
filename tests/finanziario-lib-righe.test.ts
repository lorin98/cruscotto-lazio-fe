// Funzioni pure spostate dai componenti in lib (review step9 del 24/12/2026, J22): righe d'azione del riepilogo, righe e
// ordine della tabella per intervento delle domande, dotazione dello stanziato.
import { describe, expect, it } from 'vitest';
import { conAzioniAperte, nomeAzione, rigaAzione, testoDomandePresentate, testoRicercaAzioni } from '../src/features/finanziario/lib/riepilogo-azioni';
import { ordineVoce, righeInterventoAnno } from '../src/features/finanziario/lib/annualita';
import { dotazioneDelloStanziato } from '../src/features/finanziario/lib/rapporti';
import { tabellaImportiPerClasse } from '../src/features/finanziario/lib/grafici';

const imp = (valore: number) => ({ valore, motivo: null, fonte: null });

describe("righe d'azione del riepilogo (lib/riepilogo-azioni)", () => {
  const azioni = [
    { codiceAzione: 'SRA29.1', domandePresentate: 3, pagamentiLordi: imp(10) },
    { codiceAzione: null, domandePresentate: 1 },
  ];
  const sra29 = { codiceIntervento: 'SRA29', dotazioneSpesaPubblica: imp(100), azioni };
  const sra01 = { codiceIntervento: 'SRA01', azioni: [] };

  it("la riga d'azione porta i valori dell'azione, il codice dell'intervento e il padre", () => {
    const r = rigaAzione(sra29, azioni[0]);
    expect(r.codiceIntervento).toBe('SRA29');
    expect(r.azioneDi?.padre).toBe(sra29);
    expect((r as { pagamentiLordi?: unknown }).pagamentiLordi).toEqual(imp(10));
    expect((r as { dotazioneSpesaPubblica?: unknown }).dotazioneSpesaPubblica).toBeUndefined();
  });

  it('le azioni seguono il loro intervento solo se aperte; la ricerca trova il codice delle azioni', () => {
    expect(conAzioniAperte([sra29, sra01], new Set()).map((r) => r.azioneDi?.azione.codiceAzione ?? r.codiceIntervento)).toEqual(['SRA29', 'SRA01']);
    const aperte = conAzioniAperte([sra29, sra01], new Set(['SRA29']));
    expect(aperte).toHaveLength(4);
    expect(aperte.map((r) => (r.azioneDi ? nomeAzione(r.azioneDi.azione) : r.codiceIntervento))).toEqual(['SRA29', 'SRA29.1', 'Senza azione o non attribuibile', 'SRA01']);
    expect(testoRicercaAzioni(aperte[2])).toBe('SRA29 SRA29.1 ');
  });
});

describe('tabella per intervento delle domande (lib/annualita)', () => {
  it("una riga per voce di classe, con la chiave stabile; l'ordine: il numero, poi non classificate e domanda unica", () => {
    const righe = righeInterventoAnno({ perIntervento: [{ codiceIntervento: 'SRA01', annoRaccolta: 2024, annualita: [{ classe: 'ANNUALITA', numero: 6 }, { classe: 'DOMANDA_UNICA' }] }, { codiceIntervento: 'SRA02', annoRaccolta: null, annualita: [] }] });
    expect(righe.map((r) => r.chiave)).toEqual(['SRA01|2024|ANNUALITA|6', 'SRA01|2024|DOMANDA_UNICA|']);
    expect(righeInterventoAnno({})).toEqual([]);
    const ordine = [{ classe: 'DOMANDA_UNICA' }, { classe: 'NON_CLASSIFICATA' }, { classe: 'ANNUALITA', numero: 6 }, { classe: 'BOH' }].map(ordineVoce);
    expect(ordine[2]).toBeLessThan(ordine[1]);
    expect(ordine[1]).toBeLessThan(ordine[0]);
    expect(ordine[0]).toBeLessThan(ordine[3]);
  });
});

describe('dotazione dello stanziato (lib/rapporti)', () => {
  it('stanziato piu da stanziare, solo con entrambi valorizzati', () => {
    expect(dotazioneDelloStanziato({ importoStanziato: imp(60.1), importoDaStanziare: imp(39.9) })).toEqual(imp(100));
    expect(dotazioneDelloStanziato({ importoStanziato: imp(60), importoDaStanziare: { valore: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'QUADRO_SINOTTICO' } })).toBeUndefined();
  });
});

describe('testo delle domande presentate di un azione (J27)', () => {
  it('numero formattato, singolare, assenza dichiarata invece dello zero', () => {
    expect([testoDomandePresentate(12000), testoDomandePresentate(1), testoDomandePresentate(null)]).toEqual(['12.000 domande presentate', '1 domanda presentata', 'domande presentate non disponibili']);
  });
});

// review step9 del 24/12/2026, J16: nel dettaglio la tabella per anno e annualita' con gli importi di ogni voce
describe('tabellaImportiPerClasse (J16)', () => {
  const euro = (valore: number) => ({ valore, motivo: null, fonte: null });
  it('una riga per voce: anni in ordine (senza anno in coda), annualita per numero, importi resi come nella pagina Domande', () => {
    const t = tabellaImportiPerClasse([
      { annoRaccolta: null, totali: 1, annualita: [{ classe: 'ANNUALITA', numero: 1, presentate: 1, conPagamento: 0, importoRichiesto: euro(10), importoAmmesso: euro(5), importoPagato: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null } }] },
      { annoRaccolta: 2024, totali: 3, annualita: [{ classe: 'ANNUALITA', numero: 2, presentate: 1, conPagamento: 1, importoRichiesto: euro(20), importoAmmesso: euro(20), importoPagato: euro(20) }, { classe: 'ANNUALITA', numero: 1, presentate: 2, conPagamento: 1, importoRichiesto: euro(30), importoAmmesso: euro(25), importoPagato: euro(12.5) }] },
    ]);
    expect(t?.colonne).toEqual(['Anno di raccolta', 'Annualità', 'Presentate', 'Con pagamento', 'Importo richiesto', 'Importo ammesso', 'Importo pagato']);
    expect(t?.righe.map((r) => r.slice(0, 4))).toEqual([
      ['2024', '1a annualità', '2', '1'],
      ['2024', '2a annualità', '1', '1'],
      ['senza anno di raccolta', '1a annualità', '1', '0'],
    ]);
    expect(t?.righe[0][6]).toMatch(/^12,50\s€$/);
    expect(t?.righe[2][6]).toMatch(/^non valorizzato/);
    expect(t?.colonneTesto).toEqual([1]);
  });
  it('senza voci (backend prima di D-16) nessuna tabella', () => {
    expect(tabellaImportiPerClasse([{ annoRaccolta: 2024, totali: 3, primaAnnualita: 3 }])).toBeNull();
  });
});
