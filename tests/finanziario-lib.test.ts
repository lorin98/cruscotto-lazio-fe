import { describe, expect, it } from 'vitest';
// la route-table e' del progetto (piu' feature, ADR 0028): qui solo le route del finanziario, dai path del suo uiplan
import { ROTTE_FINANZIARIO } from './rotte-finanziario';
import { ariaSort, conColonna, didascalia, formatDate, formatEuro, formatPercentuale, importoBreve, versoSuccessivo } from '../src/shared/lib';
import { assenzaInFrase, descriviAssenza, descriviImporto, etichettaFonte, testoConNota, testoMotivato } from '../src/entities/importo';
import {
  CHIAVI_FILTRO,
  ETICHETTE_FILTRO,
  MAX_VALORI_FILTRO,
  PARAMETRI_DI_PAGINA,
  anniDellaRiserva,
  conFiltroAnno,
  filtriNellaBarra,
  filtriDaRicerca,
  isAnnoValido,
  ricercaConParametri,
  ricercaDaFiltri,
  ricercaDeiFiltriFinanziari,
  senzaAzioneSeNonDisponibile,
  senzaFiltri,
  valoreFiltroValido,
  annoRaccoltaValido,
} from '../src/features/finanziario/lib/filtri';
import { PERIMETRO_ADA, etichettaDellArea, etichettaDiProgramma, etichettaPerimetro, perimetroBreve, perimetroCombinato } from '../src/features/finanziario/lib/perimetro';
import { annoDiRaccolta, euroOpzionale, percentualeOpzionale } from '../src/features/finanziario/lib/formato';
import {
  DETTAGLIO_INTERVENTO,
  GRANT,
  PAGINE_FINANZIARIO,
  PERCORSI,
  codiceDaRicerca,
  codiceInterventoValido,
  conFiltri,
  pagineVisibili,
  percorsoIntervento,
  titoloH1,
  voceDi,
} from '../src/features/finanziario/lib/report';
import {
  aiutoRiserva,
  calendarioRiserva,
  dataBreve,
  etichettaFaseRiserva,
  finestreUtilizzo,
  inizioFase,
  istantaneaAnteriore,
  kpiRiserva,
  noteQuoteRiserva,
  riservaDelMontante,
  testoCongelato,
  testoQuota,
  testoFinestra,
  baseRiserva,
  percentualeUso,
  testoAncoraDisponibile,
  testoPercentuale,
  testoResiduo,
  utilizzoOltreResiduo,
  utilizzoOltreRiserva,
  valoreResiduo,
  valoreRiserva,
} from '../src/features/finanziario/lib/riserva';
import type { FaseRiserva } from '../src/features/finanziario/lib/riserva';
import { testoStima } from '../src/features/finanziario/lib/stima';

// gli spazi del formato it-IT sono non separabili: si confronta con spazi normali
const n = (s: string) => s.replace(/\s/g, ' ');

describe('formattatori di importi', () => {
  it('formatEuro: euro al centesimo, trattino se assente', () => {
    expect(n(formatEuro(3000000))).toBe('3.000.000,00 €');
    expect(n(formatEuro(0.5))).toBe('0,50 €');
    expect(formatEuro(null)).toBe('-');
    expect(formatEuro(undefined)).toBe('-');
  });
  it('formatPercentuale: al piu due decimali', () => {
    expect(formatPercentuale(12.5)).toBe('12,5 %');
    expect(formatPercentuale(33.3333)).toBe('33,33 %');
    expect(formatPercentuale(null)).toBe('-');
  });
  it('formatPercentuale: un valore non nullo non si scrive "0 %"', () => {
    expect(formatPercentuale(0.04)).toBe('0,04 %');
    expect(formatPercentuale(0.003)).toBe('< 0,01 %');
    expect(formatPercentuale(-0.003)).toBe('> -0,01 %');
    expect(formatPercentuale(0)).toBe('0 %');
  });
});

describe('formatDate', () => {
  it('una data AAAA-MM-GG senza ora si rende cosi com e, senza passare dal fuso orario', () => {
    expect(formatDate('2026-06-30')).toBe('30/06/2026');
    expect(formatDate('2025-12-31')).toBe('31/12/2025');
    // a ovest di Greenwich new Date('2026-01-01') e' ancora il 31/12/2025 locale: la data non deve slittare
    const fuso = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      expect(formatDate('2026-01-01')).toBe('01/01/2026');
      expect(formatDate('2026-10-01')).toBe('01/10/2026');
    } finally {
      if (fuso === undefined) delete process.env.TZ;
      else process.env.TZ = fuso;
    }
  });
  it('vuota, assente o non leggibile: stringa vuota o il testo grezzo, mai un errore', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate(null)).toBe('');
    expect(formatDate(undefined)).toBe('');
    expect(formatDate('non una data')).toBe('non una data');
  });
  it('un istante con l ora: data a quattro cifre per l anno', () => {
    expect(formatDate('2026-06-15T12:00:00Z')).toBe('15/06/2026');
  });
});

describe('resa dell Importo (mai uno zero al posto di un dato assente)', () => {
  it('valore presente', () => {
    const r = descriviImporto({ valore: 1221000, motivo: null, fonte: null });
    expect(r.disponibile).toBe(true);
    expect(n(r.testo)).toBe('1.221.000,00 €');
  });
  it('valore zero e un valore, non un assente', () => {
    expect(descriviImporto({ valore: 0 }).disponibile).toBe(true);
  });
  it('FONTE_NON_ATTIVA con la fonte attesa', () => {
    expect(descriviImporto({ valore: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'IMPEGNI' })).toEqual({
      disponibile: false,
      testo: 'non disponibile',
      nota: 'fonte impegni non attiva',
    });
  });
  it('NON_VALORIZZATO: nella fonte per un dato singolo, non calcolabile per un totale', () => {
    expect(descriviImporto({ valore: null, motivo: 'NON_VALORIZZATO' }).testo).toBe('non valorizzato');
    const totale = descriviImporto({ valore: null, motivo: 'NON_VALORIZZATO' }, true);
    expect(totale.testo).toBe('non calcolabile');
    expect(totale.nota).toMatch(/almeno un intervento della selezione/);
    expect(descriviImporto({ valore: null, motivo: 'FUORI_PERIMETRO' }).testo).toBe('fuori perimetro');
  });
  it('importo assente o motivo sconosciuto', () => {
    expect(descriviImporto(undefined)).toEqual({ disponibile: false, testo: 'non disponibile' });
    expect(descriviImporto({ valore: null, motivo: 'ALTRO' }).disponibile).toBe(false);
  });
  it("descriviAssenza: la stessa resa per l'assenza di ogni dato motivato (review delta 21/10 H1)", () => {
    const fonte = { motivo: 'FONTE_NON_ATTIVA', fonte: 'ATTO_CONCESSIONE' };
    expect(descriviAssenza(fonte)).toEqual({ disponibile: false, testo: 'non disponibile', nota: 'fonte atto di concessione non attiva' });
    expect(descriviAssenza({ motivo: 'FONTE_NON_ATTIVA', fonte: null })).toEqual(descriviImporto({ valore: null, motivo: 'FONTE_NON_ATTIVA' }));
    expect(descriviAssenza({ motivo: 'NON_VALORIZZATO' }, true)).toEqual(descriviImporto({ valore: null, motivo: 'NON_VALORIZZATO' }, true));
    expect(descriviAssenza(undefined)).toEqual({ disponibile: false, testo: 'non disponibile' });
  });
  it("descriviAssenza: i motivi dei report istituzionali con i testi approvati (OP-IS-08), mai il generico 'non disponibile'", () => {
    expect(descriviAssenza({ motivo: 'ANNO_NON_CONSERVATO' })).toEqual({ disponibile: false, testo: "non disponibile per l'anno scelto", nota: "l'avviso porta i dati del file più recente" });
    expect(testoConNota(descriviAssenza({ motivo: 'FONTE_AMBIGUA' }))).toBe('non attribuibile (riga presente sia nel monitoraggio SIGC sia nel NO SIGC)');
    // la resa non dipende da `aggregato`: non sono totali
    expect(descriviAssenza({ motivo: 'FONTE_AMBIGUA' }, true)).toEqual(descriviAssenza({ motivo: 'FONTE_AMBIGUA' }));
    expect(descriviImporto({ valore: null, motivo: 'ANNO_NON_CONSERVATO' }).testo).toBe("non disponibile per l'anno scelto");
    // revisioni del 24/12/2026 (D-15 e D-18 del finanziario)
    expect(descriviAssenza({ motivo: 'NON_CALCOLABILE_CON_FILTRO_ANNO' }).testo).toBe('non calcolabile con il filtro anno');
    expect(descriviAssenza({ motivo: 'FONTE_NON_ATTIVA', fonte: 'TOP_UP' }).nota).toBe('fonte top-up (Allegato V del PSP) non attiva');
    expect(etichettaFonte('IMPEGNI_TRASCINAMENTI')).toBe('impegni dei trascinamenti PSR 2014-2020');
    expect(etichettaFonte('TIPOLOGIA_FINANZIAMENTO')).toBe('tipologia di finanziamento');
  });
  it('testoConNota: la forma testuale unica di una resa, con la nota fra parentesi (review delta 21/10 passata 2 H3)', () => {
    expect(testoConNota(descriviAssenza({ motivo: 'FONTE_NON_ATTIVA', fonte: 'ATTO_CONCESSIONE' }))).toBe('non disponibile (fonte atto di concessione non attiva)');
    expect(testoConNota(descriviImporto({ valore: null, motivo: 'NON_VALORIZZATO' }))).toBe('non valorizzato (il dato non è presente nella fonte)');
    expect(testoConNota(descriviAssenza(undefined))).toBe('non disponibile');
    expect(testoConNota(descriviImporto({ valore: 1221000 }))).toBe(descriviImporto({ valore: 1221000 }).testo);
  });

  it('assenzaInFrase e testoMotivato dell entity (prima nell istituzionale; i KPI del finanziario e il procedurale li usano)', () => {
    expect(assenzaInFrase({ motivo: 'FONTE_NON_ATTIVA', fonte: 'IMPEGNI' })).toBe('Non disponibile: fonte impegni non attiva');
    expect(assenzaInFrase({ motivo: 'NON_VALORIZZATO' }, true)).toBe('Non calcolabile: manca per almeno un intervento della selezione: vedi il riepilogo per intervento');
    expect(testoMotivato({ valore: 3 }, String)).toBe('3');
    expect(testoMotivato({ valore: null, motivo: 'NON_VALORIZZATO' }, String, true)).toBe('non calcolabile (manca per almeno un intervento della selezione: vedi il riepilogo per intervento)');
  });
  it('etichettaFonte: tutti i codici FonteAttesa del backend, sconosciuta, assente', () => {
    expect(etichettaFonte('QUADRO_SINOTTICO')).toBe('quadro sinottico');
    expect(etichettaFonte('REGOLA_N2')).toBe('regola n+2 e vincolo di pagamento entro ottobre');
    expect(etichettaFonte('CSR_CON_SGR')).toBe('CSR con SGR');
    expect(etichettaFonte('NUOVA_FONTE')).toBe('NUOVA_FONTE');
    expect(etichettaFonte(null)).toBe('non indicata');
  });
});

describe('filtri di RF001 nell indirizzo della pagina', () => {
  it('filtriDaRicerca: chiavi note, valori ripetuti, vuoti e duplicati scartati', () => {
    expect(filtriDaRicerca('intervento=SRA01&intervento=SRA03&os=SO1&x=1&og=&intervento=SRA01')).toEqual({
      intervento: ['SRA01', 'SRA03'],
      os: ['SO1'],
    });
    expect(filtriDaRicerca('')).toEqual({});
  });
  it('valori fuori formato scartati (niente testo arbitrario in pagina): OG e OP solo come codici', () => {
    expect(filtriDaRicerca('intervento=<script>&os=OS-AKIS&op=OP1, OP2&op=OP4&azione=abc&og=OG1&og=Chiama 06-123')).toEqual({
      os: ['OS-AKIS'],
      og: ['OG1'],
      op: ['OP4'],
    });
    expect(valoreFiltroValido('intervento', 'sra01')).toBe(false);
    expect(valoreFiltroValido('azione', '3')).toBe(true);
  });
  it('al piu MAX_VALORI_FILTRO valori per chiave, come il backend', () => {
    const tanti = Array.from({ length: 120 }, (_, i) => `azione=${i + 1}`).join('&');
    expect(filtriDaRicerca(tanti).azione).toHaveLength(MAX_VALORI_FILTRO);
  });
  it('ricercaDaFiltri: formato del backend, ordine stabile delle chiavi', () => {
    expect(ricercaDaFiltri({ os: ['SO1'], intervento: ['SRA01', 'SRA03'] })).toBe('intervento=SRA01&intervento=SRA03&os=SO1');
    expect(ricercaDaFiltri({})).toBe('');
  });
  it('andata e ritorno', () => {
    const f = { intervento: ['SRA01'], op: ['OP2', 'OP4'], azione: ['3'] };
    expect(filtriDaRicerca(ricercaDaFiltri(f))).toEqual(f);
  });
  it('senzaAzioneSeNonDisponibile', () => {
    expect(senzaAzioneSeNonDisponibile({ azione: ['1'], os: ['OS4'] }, false)).toEqual({ os: ['OS4'] });
    expect(senzaAzioneSeNonDisponibile({ azione: ['1'] }, true)).toEqual({ azione: ['1'] });
    const senza = { os: ['OS4'] };
    expect(senzaAzioneSeNonDisponibile(senza, false)).toBe(senza);
  });
});

describe('chip dei filtri e parametri di pagina', () => {
  it('ETICHETTE_FILTRO: forma breve per la barra, estesa per il pannello, per ogni chiave', () => {
    expect(Object.keys(ETICHETTE_FILTRO).sort()).toEqual([...CHIAVI_FILTRO].sort());
    expect(ETICHETTE_FILTRO.os).toEqual({ breve: 'OS', estesa: 'Obiettivo specifico (OS)' });
    expect(ETICHETTE_FILTRO.azione.breve).toBe('Azione portante');
  });
  // dal 24/12/2026 l'anno e' il filtro per anno di raccolta (D-15): va coi filtri, non coi parametri di pagina
  it('ricercaConParametri: i filtri nuovi (anno compreso) e i parametri di pagina della ricerca corrente (scheda)', () => {
    expect(PARAMETRI_DI_PAGINA).toEqual(['annoRiserva', 'scheda']);
    expect(ricercaConParametri('scheda=sigc&x=1', {})).toBe('scheda=sigc');
    expect(ricercaConParametri('anno=2025&intervento=SRA01&x=1', { os: ['OS4'] })).toBe('os=OS4');
    expect(ricercaConParametri('?esercizio=2026&anno=2025', { intervento: ['SRA01'], anno: ['2025'] })).toBe('intervento=SRA01&anno=2025');
    expect(ricercaConParametri('intervento=SRA01', {})).toBe('');
    expect(ricercaConParametri('', { intervento: ['SRA01'] })).toBe('intervento=SRA01');
    expect(ricercaConParametri('anno=2025', {})).toBe('');
    expect(ricercaConParametri('scheda=sigc', { anno: ['2025', '2024'] })).toBe('anno=2024&anno=2025&scheda=sigc');
    expect(ricercaConParametri('anno=&scheda=', {})).toBe('');
  });

  it('filtro anno di raccolta: lettura, scrittura, chip e conservazione fra le pagine', () => {
    expect(filtriDaRicerca('anno=2025&anno=2024&anno=1999&anno=x&intervento=SRA01')).toEqual({ intervento: ['SRA01'], anno: ['2024', '2025'] });
    expect(filtriDaRicerca('anno=')).toEqual({});
    expect(ricercaDaFiltri({ anno: ['2025'], intervento: ['SRA01'] })).toBe('intervento=SRA01&anno=2025');
    expect(ricercaDeiFiltriFinanziari('anno=2024&scheda=sigc&x=1&os=SO4')).toBe('os=SO4&anno=2024');
    expect(conFiltroAnno({})).toBe(false);
    expect(conFiltroAnno({ anno: ['2024'] })).toBe(true);
    expect(senzaFiltri({ anno: ['2024'] })).toBe(false);
    const chip = filtriNellaBarra({ intervento: ['SRA01'], anno: ['2024', '2025'] });
    // J13: un solo chip per tutti gli anni scelti, la x li toglie tutti
    expect(chip.map((c) => [c.etichetta, c.valore])).toEqual([
      ['Intervento', 'SRA01'],
      ['Anno di raccolta', '2024, 2025'],
    ]);
    expect(chip[1]?.senza).toEqual({ intervento: ['SRA01'] });
    expect(filtriNellaBarra({ anno: ['2024'] })[0]?.senza).toEqual({});
    expect(annoRaccoltaValido('2024')).toBe(true);
    expect(['1999', '2101', '24', '20x4'].some(annoRaccoltaValido)).toBe(false);
  });
});

describe('etichette e anni', () => {
  it('etichettaPerimetro e perimetroBreve', () => {
    expect(etichettaPerimetro('REGIONALE')).toMatch(/^Regionale/);
    expect(etichettaPerimetro('ADA')).toMatch(/ADA/);
    expect(etichettaPerimetro(undefined)).toBe('non indicato');
    expect(perimetroBreve('ADA')).toBe('la tua area (ADA)');
    expect(perimetroBreve('REGIONALE')).toBe('regionale');
  });
  it('etichettaFaseRiserva con le date dell anno n', () => {
    expect(etichettaFaseRiserva('NON_INIZIATA', 2025)).toBe("non iniziata (l'accumulo parte il 01/10/2025)");
    expect(etichettaFaseRiserva('ACCUMULO', 2025)).toBe('accumulo (dal 01/10/2025 al 30/06/2026)');
    expect(etichettaFaseRiserva('UTILIZZO', 2025)).toBe('utilizzo (fino al 31/12/2026)');
    expect(etichettaFaseRiserva('RESIDUO', 2025)).toBe('residuo (2% del montante, dal 01/01/2027)');
    expect(etichettaFaseRiserva(null, 2025)).toBe('non disponibile');
  });
  it('etichettaFaseRiserva: una fase che il contratto non conosce resta "non disponibile", anche un nome del prototipo', () => {
    expect(etichettaFaseRiserva('SOSPESA' as FaseRiserva, 2025)).toBe('non disponibile');
    expect(etichettaFaseRiserva('toString' as FaseRiserva, 2025)).toBe('non disponibile');
    expect(etichettaFaseRiserva(undefined, 2025)).toBe('non disponibile');
  });
  it('isAnnoValido: intero 2000-2100', () => {
    expect(isAnnoValido(2025)).toBe(true);
    expect(isAnnoValido(2000)).toBe(true);
    expect(isAnnoValido(2101)).toBe(false);
    expect(isAnnoValido(2025.5)).toBe(false);
    expect(isAnnoValido(undefined)).toBe(false);
  });
  it('anniDellaRiserva: fino al 2029, anno corrente valido sempre presente', () => {
    expect(anniDellaRiserva()).toEqual([2023, 2024, 2025, 2026, 2027, 2028, 2029]);
    expect(anniDellaRiserva(2031).at(-1)).toBe(2031);
    expect(anniDellaRiserva(2025)).toHaveLength(7);
    expect(anniDellaRiserva(1999)).toHaveLength(7);
  });
});

describe('formato dei campi facoltativi', () => {
  it('assenti come "non disponibile", mai zero o cella vuota (numero, testo e anno facoltativi: tests/lib.test.ts)', () => {
    expect(euroOpzionale(null)).toBe('non disponibile');
    expect(n(euroOpzionale(10))).toBe('10,00 €');
    expect(percentualeOpzionale(undefined)).toBe('non disponibile');
    expect(percentualeOpzionale(12.5)).toBe('12,5 %');
  });
  it('anni: senza separatore delle migliaia, "senza anno di raccolta" per l anno di raccolta assente (D-09)', () => {
    expect(annoDiRaccolta(null)).toBe('senza anno di raccolta');
    expect(annoDiRaccolta(2024)).toBe('2024');
  });
});

describe('catalogo delle pagine (UI v2)', () => {
  it('voceDi, titoloH1: la panoramica apre il menu, il dettaglio non e una voce di menu', () => {
    expect(voceDi('/finanziario')?.titolo).toBe('Panoramica');
    expect(voceDi('/finanziario/sigc')?.grant).toEqual(['csr.tx-0012.read', 'csr.tx-0013.read']);
    expect(voceDi(DETTAGLIO_INTERVENTO.percorso)?.titolo).toBe("Dettaglio dell'intervento");
    expect(PAGINE_FINANZIARIO.map((p) => p.percorso)).not.toContain(DETTAGLIO_INTERVENTO.percorso);
    expect(PAGINE_FINANZIARIO[0].percorso).toBe('/finanziario');
    expect(voceDi('/altro')).toBeUndefined();
    expect(titoloH1('Riserva di efficacia (5% e 2%)')).toBe('Finanziario: riserva di efficacia (5% e 2%)');
  });
  it('titoli dei wireframe approvati: riserva di efficacia (le sigle restano maiuscole); senza la verifica SMP dal 29/10/2026', () => {
    const riserva = voceDi(PERCORSI.riserva);
    expect(riserva?.titolo).toBe('Riserva di efficacia (5% e 2%)');
    // richiesta dell'utente del 10/12/2026: la voce del menu dice l'ambito SIGC (il titolo della pagina resta)
    expect(riserva?.voceMenu).toBe('SIGC: riserva di efficacia');
    expect(titoloH1('Domande e importi SIGC')).toBe('Finanziario: domande e importi SIGC');
    // la verifica SMP SIGC (TX-0015) e' dell'istituzionale: il menu del finanziario resta di sette voci, nessun alias
    expect(voceDi('/finanziario/sigc/verifica-smp')).toBeUndefined();
    expect(PAGINE_FINANZIARIO.map((p) => p.voceMenu)).toEqual([
      'Panoramica',
      'Riepilogo per intervento',
      'Dotazione e spesa',
      'Avanzamento',
      'Domande e importi',
      'SIGC: domande e importi',
      'SIGC: riserva di efficacia',
    ]);
  });
  it('ogni pagina del menu ha la voce e il sottotitolo; il dettaglio non ha sottotitolo', () => {
    for (const p of PAGINE_FINANZIARIO) {
      expect(p.voceMenu.trim().length, p.percorso).toBeGreaterThan(0);
      expect(p.sottotitolo?.trim().length ?? 0, p.percorso).toBeGreaterThan(0);
    }
    expect(DETTAGLIO_INTERVENTO.sottotitolo).toBeUndefined();
  });
  it('GRANT: gli stessi grant della route-table, uno per transazione da TX-0001 a TX-0014', () => {
    const daTabella = new Set(ROTTE_FINANZIARIO.flatMap((r) => r.actions.map((a) => a.grant)));
    expect([...daTabella].sort()).toEqual(Object.values(GRANT).sort());
    expect(Object.values(GRANT)).toEqual(Array.from({ length: 14 }, (_, k) => `csr.tx-${String(k + 1).padStart(4, '0')}.read`));
    // ogni azione della route-table usa il grant della sua transazione
    for (const a of ROTTE_FINANZIARIO.flatMap((r) => r.actions)) expect(a.grant).toBe(`csr.${a.operationId.toLowerCase()}.read`);
  });
  it('PERCORSI: le route della route-table', () => {
    expect(Object.values(PERCORSI).sort()).toEqual(ROTTE_FINANZIARIO.map((r) => r.path).sort());
  });
  it('pagineVisibili: basta uno dei grant della pagina', () => {
    expect(pagineVisibili((g) => g === GRANT.distribuzioneDotazione).map((r) => r.percorso)).toEqual(['/finanziario/dotazione']);
    expect(pagineVisibili(() => false)).toEqual([]);
    // la panoramica si vede con uno qualunque dei suoi grant (qui TX-0009, che apre anche Domande)
    expect(pagineVisibili((g) => g === 'csr.tx-0009.read').map((r) => r.percorso)).toEqual(['/finanziario', '/finanziario/domande']);
    expect(pagineVisibili((g) => g === 'csr.tx-0014.read').map((r) => r.percorso)).toEqual(['/finanziario/sigc/riserva']);
  });
  it('codiceInterventoValido: stesso formato del filtro intervento, niente percorsi o markup', () => {
    expect(codiceInterventoValido('SRA01')).toBe(true);
    for (const v of ['', null, undefined, '<x>', '../riepilogo', 'SRA01/altro', 'a'.repeat(200)]) expect(codiceInterventoValido(v)).toBe(false);
  });
  it('percorsoIntervento: il codice entra codificato nella route di dettaglio', () => {
    expect(percorsoIntervento('SRA01')).toBe('/finanziario/interventi/SRA01');
    expect(percorsoIntervento('A B')).toBe('/finanziario/interventi/A%20B');
  });
  it('conFiltri: il percorso con i filtri nella query string, nel formato del backend; senza filtri il solo percorso', () => {
    expect(conFiltri(PERCORSI.dotazione, { os: ['OS4'], intervento: ['SRA01', 'SRA03'] })).toBe('/finanziario/dotazione?intervento=SRA01&intervento=SRA03&os=OS4');
    expect(conFiltri(percorsoIntervento('SRA01'), { azione: ['3'] })).toBe('/finanziario/interventi/SRA01?azione=3');
    expect(conFiltri(PERCORSI.panoramica, {})).toBe('/finanziario');
    expect(conFiltri(PERCORSI.panoramica, { og: [] })).toBe('/finanziario');
  });
});

describe('riserva: calendario, fase di oggi, importi dell istantanea', () => {
  it('calendarioRiserva: le date ISO dell anno n, unica fonte delle fasi', () => {
    expect(calendarioRiserva(2025)).toEqual({
      inizioAccumulo: '2025-10-01',
      congelamento: '2026-06-30',
      inizioUtilizzo: '2026-07-01',
      fineUtilizzo: '2026-12-31',
      inizioResiduo: '2027-01-01',
      fineResiduo: '2027-12-31',
    });
    expect(calendarioRiserva(2029).inizioResiduo).toBe('2031-01-01');
  });
  it('dataBreve: giorno e mese senza zeri iniziali', () => {
    expect(dataBreve('2025-10-01')).toBe('01/10/2025');
    expect(dataBreve('2026-06-30')).toBe('30/06/2026');
    expect(dataBreve('2026-12-31')).toBe('31/12/2026');
  });
  it('aiutoRiserva: le fasi in generale, o con le date dell anno scelto', () => {
    expect(aiutoRiserva()).toBe('Accumulo dal 1 ottobre n al 30 giugno n+1, utilizzo fino al 31 dicembre n+1, residuo dal 1 gennaio n+2.');
    expect(aiutoRiserva(2025)).toBe('Per il 2025: accumulo dal 01/10/2025 al 30/06/2026, utilizzo fino al 31/12/2026, residuo dal 01/01/2027.');
  });
  it('inizioFase e istantaneaAnteriore', () => {
    expect(inizioFase('ACCUMULO', 2025)).toBe('2025-10-01');
    expect(inizioFase('UTILIZZO', 2025)).toBe('2026-07-01');
    expect(inizioFase('RESIDUO', 2025)).toBe('2027-01-01');
    expect(inizioFase('NON_INIZIATA', 2025)).toBeNull();
    expect(istantaneaAnteriore('RESIDUO', 2025, '2026-12-31')).toBe(true);
    expect(istantaneaAnteriore('RESIDUO', 2025, '2027-01-02')).toBe(false);
    expect(istantaneaAnteriore('NON_INIZIATA', 2025, '2025-01-01')).toBe(false);
    expect(istantaneaAnteriore('ACCUMULO', 2025, null)).toBe(false);
  });
  it('testoCongelato e testoResiduo', () => {
    expect(testoCongelato(null, 2025, null)).toBe("non ancora congelato nell'istantanea: si congela al 30/06/2026");
    expect(testoCongelato(null, 2025, '2026-03-01')).toBe("non ancora congelato all'estrazione del 01/03/2026: si congela al 30/06/2026");
    expect(n(testoCongelato(500, 2025, '2026-12-31'))).toBe('500,00 €');
    expect(testoResiduo(null, 2025, null, '2026-05-01')).toBe("non ancora calcolato nell'istantanea: si calcola al congelamento del 30/06/2026");
    expect(n(testoResiduo(200, 2025, '2026-09-30', '2026-10-08'))).toBe(
      '200,00 € previsto: disponibile dal 01/01/2027 se la riserva non è utilizzata completamente entro il 31/12/2026',
    );
    expect(n(testoResiduo(200, 2025, '2026-12-31', '2027-01-01'))).toBe('200,00 €');
  });
  it('utilizzoOltreRiserva: confronto con il congelato, o con l accumulato prima del congelamento', () => {
    expect(utilizzoOltreRiserva({ importoUtilizzato: 300, importoCongelato: 500 })).toBe(false);
    expect(utilizzoOltreRiserva({ importoUtilizzato: 600, importoCongelato: null, importoAccumulato: 500 })).toBe(true);
    expect(utilizzoOltreRiserva({ importoUtilizzato: null, importoCongelato: 500 })).toBe(false);
    expect(utilizzoOltreRiserva({ importoUtilizzato: 10 })).toBe(false);
  });
});

describe('tabella interattiva: ordine, aria-sort, didascalia, colonne', () => {
  it('versoSuccessivo: sulla stessa colonna si inverte, una colonna nuova parte dal decrescente', () => {
    expect(versoSuccessivo({ chiave: 'dotazione', verso: 'crescente' }, 'dotazione')).toEqual({ chiave: 'dotazione', verso: 'decrescente' });
    expect(versoSuccessivo({ chiave: 'dotazione', verso: 'decrescente' }, 'dotazione')).toEqual({ chiave: 'dotazione', verso: 'crescente' });
    expect(versoSuccessivo({ chiave: 'dotazione', verso: 'crescente' }, 'pagato')).toEqual({ chiave: 'pagato', verso: 'decrescente' });
  });
  it('ariaSort: ascending o descending sulla colonna ordinata, none sulle altre', () => {
    expect(ariaSort({ chiave: 'dotazione', verso: 'crescente' }, 'dotazione')).toBe('ascending');
    expect(ariaSort({ chiave: 'dotazione', verso: 'decrescente' }, 'dotazione')).toBe('descending');
    expect(ariaSort({ chiave: 'dotazione', verso: 'crescente' }, 'pagato')).toBe('none');
  });
  it('didascalia: conteggio delle righe, la ricerca e, se le righe si aprono, come aprirle', () => {
    expect(didascalia('Interventi', 1, '', false)).toBe('Interventi: 1 riga.');
    expect(didascalia('Interventi', 0, '   ', false)).toBe('Interventi: 0 righe.');
    expect(didascalia('Interventi', 3, ' SRA ', true)).toBe('Interventi: 3 righe per «SRA». Clic o Invio su una riga per aprirla.');
  });
  it('conColonna: nasconde o mostra una colonna in un insieme nuovo, l originale non cambia', () => {
    const nascoste = new Set(['quotaFeasr']);
    const mostrata = conColonna(nascoste, 'quotaFeasr', true);
    expect([...mostrata]).toEqual([]);
    expect([...nascoste]).toEqual(['quotaFeasr']);
    expect([...conColonna(nascoste, 'stanziato', false)].sort()).toEqual(['quotaFeasr', 'stanziato']);
    expect([...conColonna(nascoste, 'stanziato', true)]).toEqual(['quotaFeasr']);
    expect(conColonna(nascoste, 'quotaFeasr', false)).not.toBe(nascoste);
  });
});

// ---------------------------------------------------------------- iterazione 3 della review v2

describe('perimetro: regole uniche (N-20)', () => {
  it('perimetroCombinato: ADA se anche una sola risposta lo e, regionale se ce n e, altrimenti non indicato', () => {
    expect(perimetroCombinato(['REGIONALE', 'ADA', undefined])).toBe(PERIMETRO_ADA);
    expect(perimetroCombinato(['REGIONALE', null])).toBe('REGIONALE');
    expect(perimetroCombinato([undefined, null])).toBeUndefined();
  });
  it('etichettaDiProgramma: con il perimetro ADA il dato di programma si dichiara regionale', () => {
    expect(etichettaDiProgramma('Dotazione', 'ADA')).toBe('Dotazione (regionale)');
    expect(etichettaDiProgramma('Dotazione', 'REGIONALE')).toBe('Dotazione');
    expect(etichettaDiProgramma('Dotazione', undefined)).toBe('Dotazione');
  });
  it("etichettaDellArea: con il perimetro ADA la misura per domanda e' dell'area del profilo", () => {
    expect(etichettaDellArea('Domande presentate', 'ADA')).toBe('Domande presentate della tua area');
    expect(etichettaDellArea('Domande presentate', 'REGIONALE')).toBe('Domande presentate');
    expect(etichettaDellArea('Domande presentate', null)).toBe('Domande presentate');
  });
});

describe('codiceDaRicerca (H-25)', () => {
  it('la prima parola in maiuscolo se e un codice di intervento, altrimenti niente', () => {
    expect(codiceDaRicerca('  sra01 Intervento di prova A')).toBe('SRA01');
    expect(codiceDaRicerca('SRD07')).toBe('SRD07');
    for (const t of ['', '   ', 'intervento', '<x>', '../riepilogo']) expect(codiceDaRicerca(t)).toBeUndefined();
  });
});

describe('R17: montante, riserva del 5% e residuo del 2% (review V1-09, V1-14)', () => {
  const m = { montantePagamenti: 20000, quotaRiserva: 0.05, quotaResiduo: 0.02, importoAccumulato: 500 };
  it('montante x quota al centesimo; senza montante o quota il riquadro non ripiega sull accumulato', () => {
    expect(riservaDelMontante(m)).toBe(1000);
    expect(valoreResiduo(m)).toBe(400);
    expect(riservaDelMontante({ ...m, montantePagamenti: null })).toBeNull();
    expect(riservaDelMontante({ ...m, quotaRiserva: null })).toBeNull();
    expect(valoreResiduo({ ...m, quotaResiduo: undefined })).toBeNull();
    expect(riservaDelMontante({ montantePagamenti: 333.33, quotaRiserva: 0.05 })).toBe(16.67);
  });
  it('la soglia del grafico ripiega sull accumulato, dichiarato', () => {
    expect(valoreRiserva(m)).toBe(1000);
    expect(valoreRiserva({ ...m, montantePagamenti: null })).toBe(500);
    expect(valoreRiserva({})).toBeNull();
  });
  it('testo della quota e note dei due riquadri', () => {
    expect([testoQuota(0.05, 'x'), testoQuota(0.025, 'x'), testoQuota(null, '5%')]).toEqual(['5%', '2,5%', '5%']);
    const note = noteQuoteRiserva(2025, m);
    expect(note.riserva).toBe('= 5% x montante; congelata il 30/06/2026: da quella data il valore è consuntivo, prima è una previsione');
    expect(note.residuo).toMatch(/^= 2% x montante; consuntivo dall'inizio della fase di residuo \(01\/01\/2027\), prima è una previsione\. Il residuo 2% qui sotto/);
  });
});

describe('kpiRiserva (N-09)', () => {
  const ANNO = 2024;
  const inizioResiduo = calendarioRiserva(ANNO).inizioResiduo;
  it('valori presenti: niente assenze; utilizzo oltre la riserva segnalato; residuo previsto prima dell inizio della fase', () => {
    const d = {
      fase: 'UTILIZZO' as FaseRiserva,
      dataEstrazione: '2025-06-30',
      importoAccumulato: 1000,
      importoCongelato: 900,
      importoUtilizzato: 950,
      importoResiduoDisponibile: 50,
      importoUtilizzatoResiduo: 0,
      residuoAncoraDisponibile: 50,
      percentualeUtilizzoRiserva: 105.56,
      percentualeUtilizzoResiduo: 0,
    };
    const k = kpiRiserva(d, ANNO, '2025-07-01');
    expect(k.accumulato).toEqual({ valore: 1000, nota: `Fase: ${etichettaFaseRiserva('UTILIZZO', ANNO)}` });
    expect(k.congelato).toEqual({ valore: 900, nota: undefined });
    // R4b (15/12/2026): percentuale sulla riserva congelata e finestra degli utilizzi del 5% (dal calendario: il contratto non le porta)
    expect(k.utilizzato).toEqual({
      valore: 950,
      nota: `105,6 % della riserva congelata (${importoBreve(900)}); utilizzi dal 01/07/2025 al 31/12/2025; supera la riserva di questa estrazione`,
      oltreRiserva: utilizzoOltreRiserva(d),
    });
    expect(k.utilizzato.oltreRiserva).toBe(true);
    expect(k.residuo.valore).toBe(50);
    expect(k.residuo.nota).toBe(`Assegnato se la riserva al 5% non è utilizzata tutta; previsto: disponibile dal ${dataBreve(inizioResiduo)}`);
    // dal primo giorno della fase il residuo non e' piu' "previsto"
    expect(kpiRiserva(d, ANNO, inizioResiduo).residuo.nota).toBe('Assegnato se la riserva al 5% non è utilizzata tutta');
    // R4c: il riquadro del 2% con percentuale e finestra, e il residuo ancora disponibile
    expect(k.utilizzatoResiduo).toEqual({ valore: 0, nota: `0 % del residuo (${importoBreve(50)}); utilizzi dal 01/01/2026 al 31/12/2026`, oltreResiduo: false });
    // prima della finestra del residuo anche il residuo ancora disponibile e' previsto (review step9 J3)
    expect(k.ancoraDisponibile).toEqual({ valore: 50, nota: '= residuo 2% meno utilizzato riserva 2%; previsto: disponibile dal 01/01/2026' });
    expect(kpiRiserva(d, ANNO, '2026-03-01').ancoraDisponibile.nota).toBe('= residuo 2% meno utilizzato riserva 2%');
    // le finestre del backend vincono sul calendario: la fine del residuo dipende dalla durata, qui due anni (review step9 J2)
    const durata2 = { ...d, residuoAl: '2027-12-31' };
    expect(kpiRiserva(durata2, ANNO, '2025-07-01').utilizzatoResiduo.nota).toBe(`0 % del residuo (${importoBreve(50)}); utilizzi dal 01/01/2026 al 31/12/2027`);
    expect(testoResiduo(50, ANNO, '2025-06-30', '2025-12-31', { residuoDal: '2026-01-01' })).toMatch(/^50,00.€ previsto: disponibile dal 01\/01\/2026/);
    expect(testoResiduo(50, ANNO, '2025-06-30', '2026-01-01', { residuoDal: '2026-01-01' })).toBe(formatEuro(50));
    // prima del congelamento la percentuale e' sull'accumulata (il residuo non e' ancora assegnato, nessun utilizzo del residuo)
    const accumulo = kpiRiserva({ fase: 'ACCUMULO', dataEstrazione: '2025-03-31', importoAccumulato: 1000, importoUtilizzato: 0 }, ANNO, '2025-04-15');
    expect(accumulo.utilizzato.nota).toMatch(/^0 % della riserva accumulata \(/);
    // utilizzo del residuo oltre l'assegnato, dentro la sua finestra (estrazione e consultazione dopo il 01/01/2026): 60 su 50 =
    // 120 %, resto negativo e niente "previsto" (review step9 J15, passata 2 N7)
    const oltre = kpiRiserva(
      { ...durata2, fase: 'RESIDUO', dataEstrazione: '2026-06-30', importoUtilizzato: 850, importoUtilizzatoResiduo: 60, residuoAncoraDisponibile: -10, percentualeUtilizzoResiduo: 120 },
      ANNO,
      '2026-07-01',
    );
    expect(oltre.utilizzatoResiduo.nota).toBe(`120 % del residuo (${importoBreve(50)}); utilizzi dal 01/01/2026 al 31/12/2027; supera il residuo assegnato`);
    expect(oltre.utilizzatoResiduo.oltreResiduo).toBe(true);
    expect(oltre.residuo.nota).toBe('Assegnato se la riserva al 5% non è utilizzata tutta');
    expect(oltre.ancoraDisponibile).toEqual({ valore: -10, nota: '= residuo 2% meno utilizzato riserva 2%' });
  });
  it('review step9 J5, passata 2 N4: percentuale con una cifra decimale, un solo arrotondamento dagli importi, il backend solo senza importi', () => {
    // 123.456 su 1.000.000 = 12,3456 %: dagli importi 12,3; dal 12,35 del backend sarebbe 12,4 (doppio arrotondamento)
    expect(percentualeUso(123_456, 1_000_000, 12.35)).toBe(12.3);
    expect(percentualeUso(2, 3, 66.67)).toBe(66.7);
    expect(percentualeUso(null, 900, 105.56)).toBe(105.6);
    expect(percentualeUso(10, 0, null)).toBeNull();
    expect(percentualeUso(null, null, null)).toBeNull();
    expect(testoPercentuale(66.7, 'della riserva', 2224645.48)).toBe(`66,7 % della riserva (${importoBreve(2224645.48)})`);
    expect(baseRiserva({ importoCongelato: 900, importoAccumulato: 1000 })).toEqual({ base: 900, di: 'della riserva congelata' });
    expect(baseRiserva({ importoAccumulato: 1000 })).toEqual({ base: 1000, di: 'della riserva accumulata' });
    // nei riquadri del 2% gli importi vincono sul dato del backend (qui volutamente diverso): 20 su 50 = 40 % (passata 3 M1)
    const r = kpiRiserva(
      { fase: 'RESIDUO', dataEstrazione: '2026-06-30', importoAccumulato: 1000, importoCongelato: 900, importoUtilizzato: 850, importoResiduoDisponibile: 50, importoUtilizzatoResiduo: 20, residuoAncoraDisponibile: 30, percentualeUtilizzoResiduo: 99 },
      2024,
      '2026-07-01',
    );
    expect(r.utilizzatoResiduo.nota).toMatch(/^40 % del residuo \(/);
    // senza importi il dato del backend, a una cifra decimale
    const soloBackend = kpiRiserva({ fase: 'RESIDUO', dataEstrazione: '2026-06-30', importoResiduoDisponibile: 50, percentualeUtilizzoResiduo: 12.35 }, 2024, '2026-07-01');
    expect(soloBackend.utilizzatoResiduo.nota).toMatch(/^12,4 % del residuo \(/);
  });
  it('R4, review step9 J3: residuo ancora disponibile con le date, previsto solo se positivo, finestra chiusa', () => {
    // anno 2023: congelamento 30/06/2024, utilizzi del 5% nel secondo semestre 2024, residuo nel 2025 (dati coerenti, N7)
    const d2023 = { fase: 'RESIDUO' as FaseRiserva, dataEstrazione: '2025-12-31', importoAccumulato: 500, importoCongelato: 500, importoUtilizzato: 300, importoResiduoDisponibile: 200, importoUtilizzatoResiduo: 50, residuoAncoraDisponibile: 150, residuoAl: '2025-12-31' };
    expect(kpiRiserva(d2023, 2023, '2026-03-01').ancoraDisponibile.nota).toBe('= residuo 2% meno utilizzato riserva 2%; finestra del residuo chiusa il 31/12/2025: non più utilizzabile');
    expect(testoAncoraDisponibile(d2023, 2023, '2026-03-01')).toMatch(/^150,00.€ finestra del residuo chiusa il 31\/12\/2025: non più utilizzabile$/);
    // estrazione del 30/09/2024, prima della finestra del residuo: assegnato, non ancora usato, previsto dal 01/01/2025
    const primaDelResiduo = { ...d2023, fase: 'UTILIZZO' as FaseRiserva, dataEstrazione: '2024-09-30', importoUtilizzatoResiduo: 0, residuoAncoraDisponibile: 200 };
    expect(testoAncoraDisponibile(primaDelResiduo, 2023, '2024-10-01')).toMatch(/^200,00.€ previsto: disponibile dal 01\/01\/2025$/);
    expect(testoAncoraDisponibile(primaDelResiduo, 2023, '2025-06-01')).toBe(formatEuro(200));
    // un residuo zero (riserva utilizzata tutta, nessun utilizzo del residuo) non e' mai "previsto"
    const zero = { ...primaDelResiduo, dataEstrazione: '2024-07-31', importoUtilizzato: 500, importoResiduoDisponibile: 0, residuoAncoraDisponibile: 0, residuoAl: undefined };
    expect(testoResiduo(0, 2023, '2024-07-01', '2024-08-01')).toBe(formatEuro(0));
    expect(testoAncoraDisponibile(zero, 2023, '2024-08-01')).toBe(formatEuro(0));
    expect(kpiRiserva(zero, 2023, '2024-08-01').residuo.nota).toBe('Assegnato se la riserva al 5% non è utilizzata tutta');
    // assente: la stessa spiegazione del residuo (review step9 J19)
    expect(testoAncoraDisponibile({ fase: 'ACCUMULO', dataEstrazione: '2024-06-30' }, 2024, '2024-07-01')).toBe(testoResiduo(null, 2024, '2024-06-30', '2024-07-01'));
  });
  it('R1 (D-27 Rev. 2, review step9 J16): la stima dice che il provvisorio viene dai procedimenti aperti', () => {
    const t = testoStima({ orizzonte: 2027, ultimaCampagnaRilevata: 2026, calcolatoIl: '2026-12-15', quotaDaRichiesto: { valore: 253_108_688.15 } });
    expect(t).toContain('vengono dal richiesto delle domande con il procedimento aperto: valore provvisorio.');
    expect(t).not.toContain('istruttoria');
    expect(testoStima({ orizzonte: 2027, quotaDaRichiesto: { valore: 0 } })).not.toContain('procedimento aperto');
  });
  it('R4, review step9 J8: il motivo della percentuale assente viene dai dati', () => {
    const base = { fase: 'RESIDUO' as FaseRiserva, dataEstrazione: '2026-03-01' };
    const zero = kpiRiserva({ ...base, importoAccumulato: 0, importoCongelato: 0, importoUtilizzato: 0, importoResiduoDisponibile: 0, importoUtilizzatoResiduo: 0 }, 2024, '2026-03-01');
    expect(zero.utilizzato.nota).toMatch(/^Percentuale non calcolabile: riserva zero;/);
    expect(zero.utilizzatoResiduo.nota).toMatch(/^Percentuale non calcolabile: riserva zero;/);
    const tutta = kpiRiserva({ ...base, importoAccumulato: 500, importoCongelato: 500, importoUtilizzato: 500, importoResiduoDisponibile: 0, importoUtilizzatoResiduo: 0, percentualeUtilizzoRiserva: 100 }, 2024, '2026-03-01');
    expect(tutta.utilizzatoResiduo.nota).toMatch(/^Percentuale non calcolabile: nessun residuo assegnato \(riserva al 5% utilizzata tutta\);/);
    // base positiva senza utilizzato e senza il dato del backend: non si inventa un motivo
    const senzaDato = kpiRiserva({ ...base, importoAccumulato: 500, importoCongelato: 500, importoUtilizzato: null, importoResiduoDisponibile: 200, importoUtilizzatoResiduo: null }, 2024, '2026-03-01');
    expect(senzaDato.utilizzato.nota).toMatch(/^Percentuale non disponibile;/);
    expect(senzaDato.utilizzatoResiduo.nota).toMatch(/^Percentuale non disponibile;/);
  });
  it('R4 (15/12/2026): finestre, percentuali e utilizzo oltre il residuo', () => {
    expect(finestreUtilizzo(2024, {})).toEqual({ utilizzoDal: '2025-07-01', utilizzoAl: '2025-12-31', residuoDal: '2026-01-01', residuoAl: '2026-12-31' });
    expect(finestreUtilizzo(2024, { residuoAl: '2027-12-31' }).residuoAl).toBe('2027-12-31');
    expect(testoFinestra('2025-07-01', '2025-12-31')).toBe('utilizzi dal 01/07/2025 al 31/12/2025');
    // il testo mostra la percentuale gia' arrotondata da percentualeUso, senza toccarla (passata 2 N4, passata 3 M2)
    expect(testoPercentuale(66.7, 'della riserva', 2224645.48)).toBe(`66,7 % della riserva (${importoBreve(2224645.48)})`);
    expect(testoPercentuale(12.3, 'della riserva', 10)).toBe(`12,3 % della riserva (${importoBreve(10)})`);
    expect(testoPercentuale(null, 'della riserva', 10)).toBeNull();
    expect(testoPercentuale(10, 'della riserva', null)).toBeNull();
    expect(utilizzoOltreResiduo({ importoUtilizzatoResiduo: 10, importoResiduoDisponibile: 10 })).toBe(false);
    expect(utilizzoOltreResiduo({ importoUtilizzatoResiduo: 10.01, importoResiduoDisponibile: 10 })).toBe(true);
    // senza residuo assegnato (non congelata) qualunque utilizzo del residuo lo supera, come l'avviso del backend
    expect(utilizzoOltreResiduo({ importoUtilizzatoResiduo: 1, importoResiduoDisponibile: null })).toBe(true);
    expect(utilizzoOltreResiduo({ importoUtilizzatoResiduo: 0, importoResiduoDisponibile: null })).toBe(false);
  });
  it('valori assenti: ogni KPI dice perche, con l iniziale maiuscola, come la tabella delle voci', () => {
    const d = { fase: 'ACCUMULO' as FaseRiserva, dataEstrazione: '2024-06-30' };
    const k = kpiRiserva(d, ANNO, '2024-07-01');
    expect(k.accumulato).toEqual({ valore: null, assente: 'Non disponibile', nota: `Fase: ${etichettaFaseRiserva('ACCUMULO', ANNO)}` });
    const congelato = testoCongelato(null, ANNO, d.dataEstrazione);
    expect(k.congelato.assente).toBe(`${congelato.charAt(0).toUpperCase()}${congelato.slice(1)}`);
    expect(k.utilizzato).toEqual({
      valore: null,
      assente: 'Non disponibile',
      nota: 'Percentuale non calcolabile: riserva non ancora disponibile; utilizzi dal 01/07/2025 al 31/12/2025',
      oltreRiserva: false,
    });
    const residuo = testoResiduo(null, ANNO, d.dataEstrazione, '2024-07-01');
    expect(k.residuo.assente).toBe(`${residuo.charAt(0).toUpperCase()}${residuo.slice(1)}`);
    expect(k.residuo.nota).toBe('Assegnato se la riserva al 5% non è utilizzata tutta');
    expect(k.utilizzatoResiduo).toEqual({
      valore: null,
      assente: 'Non disponibile',
      nota: 'Percentuale non calcolabile: il residuo si assegna al congelamento del 30/06/2025; utilizzi dal 01/01/2026 al 31/12/2026',
      oltreResiduo: false,
    });
    expect(k.ancoraDisponibile.assente).toBe(k.residuo.assente);
    // residuo assegnato zero (riserva al 5% utilizzata tutta): la percentuale del 2% non si calcola e lo dice
    const zero = kpiRiserva({ ...d, importoResiduoDisponibile: 0, importoUtilizzatoResiduo: 0 }, ANNO, '2026-02-01');
    expect(zero.utilizzatoResiduo.nota).toMatch(/^Percentuale non calcolabile: nessun residuo assegnato \(riserva al 5% utilizzata tutta\)/);
  });
});
