// Test L1 delle parti comuni spostate nelle entity (codice comune del fisico): i filtri del programma (entities/filtri,
// prima nel lib del finanziario, che li riesporta) e il contratto della scheda della domanda (entities/domanda, prima nel
// lib dell'elenco operativo). Chiamate dirette, niente render.
import { describe, expect, it } from 'vitest';
import {
  AZIONE_NON_APPLICATA,
  CHIAVI_FILTRO,
  ETICHETTE_FILTRO,
  codiceDelPercorso,
  conFamiglia,
  conFamiglieNellaBarra,
  descrizioneIntervento,
  famigliaIntervento,
  filtriAttivi,
  filtriDaRicerca,
  filtriNellaBarra,
  interventiPerFamiglia,
  ricercaDaFiltri,
  ricercaDeiSoliFiltri,
  rigaDellIntervento,
  sceltaFamiglia,
  senzaAzioneSeNonDisponibile,
  senzaValore,
  valoreFiltroValido,
  vociDelPannello,
} from '../src/entities/filtri';
import { codiceABarreValido, etichettaTipoDomanda, percorsoSchedaDomanda, riferimentoDomandaValido } from '../src/entities/domanda';
import * as Finanziario from '../src/features/finanziario/lib/filtri';
import * as BarrelFinanziario from '../src/features/finanziario';
import * as Collegamenti from '../src/features/elenco-operativo/lib/collegamenti';
import { etichettaTipo } from '../src/features/elenco-operativo/lib/formato';

describe('entities/filtri: i filtri del programma comuni a finanziario e fisico', () => {
  it('formato ammesso per chiave; i valori fuori formato si scartano dall indirizzo', () => {
    expect(valoreFiltroValido('intervento', 'SRB01')).toBe(true);
    expect(valoreFiltroValido('intervento', 'srb01')).toBe(false);
    expect(valoreFiltroValido('azione', '12')).toBe(true);
    expect(valoreFiltroValido('og', 'testo libero')).toBe(false);
    expect(filtriDaRicerca('?intervento=SRB01&intervento=SRB01&intervento=<x>&os=OS4&campagna=2025')).toEqual({ intervento: ['SRB01'], os: ['OS4'] });
    expect(filtriDaRicerca('')).toEqual({});
  });

  it('codiceDelPercorso (prima nell istituzionale, ora anche del procedurale): il codice nel formato del filtro, altrimenti null', () => {
    expect(codiceDelPercorso('SRD01')).toBe('SRD01');
    for (const nonValido of ['SRD01/..', 'srd01', ' SRD01', '', null, undefined, 'SRD01%2F', 'SRD01/x']) expect(codiceDelPercorso(nonValido)).toBeNull();
  });

  it('rigaDellIntervento (prima in shared/lib, review H2 del procedurale): la riga col codice della route, anche col codice facoltativo', () => {
    expect(rigaDellIntervento([{ codiceIntervento: 'SRA01' }, {}, { codiceIntervento: 'SRD01', n: 2 }], 'SRD01')).toEqual({ codiceIntervento: 'SRD01', n: 2 });
    expect(rigaDellIntervento<{ codiceIntervento?: string }>([], 'SRD01')).toBeUndefined();
    expect(rigaDellIntervento(undefined, 'SRD01')).toBeUndefined();
  });

  it('scrittura nell ordine delle chiavi, chiave ripetuta per valore', () => {
    expect(ricercaDaFiltri({ os: ['OS4'], intervento: ['SRB01', 'SRA29'] })).toBe('intervento=SRB01&intervento=SRA29&os=OS4');
    expect(ricercaDaFiltri({})).toBe('');
  });

  it('ricercaDeiSoliFiltri (review H7 dell istituzionale, prima nell app e nell istituzionale): i soli filtri validi, nell ordine', () => {
    expect(ricercaDeiSoliFiltri('?os=OS4&anno=2024&intervento=SRB01&intervento=<x>&pagina=3')).toBe('intervento=SRB01&os=OS4');
    expect(ricercaDeiSoliFiltri('anno=2024')).toBe('');
    expect(ricercaDeiSoliFiltri('')).toBe('');
  });

  it('chip, valore tolto e azione senza legame: le chiavi in piu (es. la campagna del fisico) restano', () => {
    expect(filtriAttivi({ intervento: ['SRB01'], azione: ['3'] }).map((f) => `${f.etichetta}: ${f.valore}`)).toEqual(['Intervento: SRB01', 'Azione portante: 3']);
    expect(senzaValore({ intervento: ['SRB01'], campagna: 2025 }, 'intervento', 'SRB01')).toEqual({ campagna: 2025 });
    expect(senzaAzioneSeNonDisponibile({ azione: ['3'], campagna: 2025 }, false)).toEqual({ campagna: 2025 });
    expect(senzaAzioneSeNonDisponibile({ azione: ['3'] }, true)).toEqual({ azione: ['3'] });
    expect(AZIONE_NON_APPLICATA).toMatch(/^non applicato: /);
    expect(CHIAVI_FILTRO.map((k) => ETICHETTE_FILTRO[k].breve)).toEqual(['Intervento', 'OS', 'OG', 'OP', 'Azione portante']);
  });

  it('filtriAttivi e senzaValore: nessun chip senza valori; la chiave rimasta vuota sparisce; l originale non cambia', () => {
    expect(filtriAttivi({ os: ['OS4'], intervento: ['SRA01', 'SRA03'] })).toEqual([
      { chiave: 'intervento', valore: 'SRA01', etichetta: 'Intervento' },
      { chiave: 'intervento', valore: 'SRA03', etichetta: 'Intervento' },
      { chiave: 'os', valore: 'OS4', etichetta: 'OS' },
    ]);
    expect(filtriAttivi({})).toEqual([]);
    expect(filtriAttivi({ og: [] })).toEqual([]);
    const filtri = { intervento: ['SRA01', 'SRA03'], os: ['OS4'] };
    expect(senzaValore(filtri, 'intervento', 'SRA01')).toEqual({ intervento: ['SRA03'], os: ['OS4'] });
    const senzaOs = senzaValore(filtri, 'os', 'OS4');
    expect(senzaOs).toEqual({ intervento: ['SRA01', 'SRA03'] });
    expect(senzaOs).not.toHaveProperty('os');
    expect(senzaValore(filtri, 'op', 'OP1')).toEqual(filtri);
    expect(filtri).toEqual({ intervento: ['SRA01', 'SRA03'], os: ['OS4'] });
  });

  it('voci del pannello: quelle lette, o i codici della risposta; descrizione dell intervento fra le voci (prima nel fisico)', () => {
    const valori = { interventi: [{ chiave: 'SRA29', descrizione: 'Agricoltura biologica' }], legameAzioniDisponibile: false };
    expect(vociDelPannello(valori, ['SRB01'])).toBe(valori);
    expect(vociDelPannello(undefined, ['SRA29', 'SRB01'])).toEqual({ interventi: [{ chiave: 'SRA29' }, { chiave: 'SRB01' }] });
    expect(vociDelPannello(undefined, [])).toEqual({ interventi: [] });
    expect(descrizioneIntervento(valori.interventi, 'SRA29')).toBe('Agricoltura biologica');
    expect(descrizioneIntervento(valori.interventi, 'SRZ99')).toBeUndefined();
    expect(descrizioneIntervento(undefined, 'SRA29')).toBeUndefined();
    expect(descrizioneIntervento([{ chiave: 'SRA29', descrizione: null }], 'SRA29')).toBeUndefined();
  });

  // dal 24/12/2026 il finanziario ha anche l'anno di raccolta (D-15): lettura e scrittura estendono quelle della entity, che per
  // i filtri del programma resta l'unica regola
  it('il finanziario usa le regole della entity per i filtri del programma e vi aggiunge solo l anno di raccolta', () => {
    const ricerca = 'intervento=SRA01&intervento=SRB01&os=SO4&sigc=NO_SIGC&azione=x';
    expect(Finanziario.filtriDaRicerca(ricerca)).toEqual(filtriDaRicerca(ricerca));
    expect(Finanziario.ricercaDaFiltri(filtriDaRicerca(ricerca))).toBe(ricercaDaFiltri(filtriDaRicerca(ricerca)));
    expect(Finanziario.filtriDaRicerca(`${ricerca}&anno=2024`)).toEqual({ ...filtriDaRicerca(ricerca), anno: ['2024'] });
    expect(filtriDaRicerca(`${ricerca}&anno=2024`)).toEqual(filtriDaRicerca(ricerca));
    expect(Finanziario.ETICHETTE_FILTRO).toBe(ETICHETTE_FILTRO);
  });

  it("il barrel del finanziario non le espone: fuori dalla feature si usano dall'entity (review H2 dell'istituzionale v1 iter2)", () => {
    expect(Object.keys(BarrelFinanziario)).not.toContain('filtriDaRicerca');
    expect(Object.keys(BarrelFinanziario)).not.toContain('ricercaDaFiltri');
  });
});

describe('entities/domanda: codice a barre e scheda della domanda comuni a elenco operativo e fisico', () => {
  it('codice a barre: sole cifre, al piu 30', () => {
    expect(codiceABarreValido('54810769585')).toBe(true);
    expect(codiceABarreValido('1'.repeat(30))).toBe(true);
    for (const c of ['1'.repeat(31), '5481A', '5481-0769', ' 54810769585', '', null, undefined]) expect(codiceABarreValido(c), String(c)).toBe(false);
  });

  it('scheda della domanda solo con un riferimento valido', () => {
    expect(riferimentoDomandaValido('PAGAMENTO', '54810769585')).toBe(true);
    expect(riferimentoDomandaValido('ALTRO', '54810769585')).toBe(false);
    expect(percorsoSchedaDomanda('PAGAMENTO', '54810769585')).toBe('/elenco-operativo/domande/PAGAMENTO/54810769585');
    expect(percorsoSchedaDomanda('SOSTEGNO', '..%2F')).toBeNull();
  });

  it('etichetta del tipo; l elenco operativo usa le stesse funzioni', () => {
    expect(etichettaTipoDomanda('SOSTEGNO')).toBe('Sostegno');
    expect(etichettaTipoDomanda('NUOVO')).toBe('NUOVO');
    expect(etichettaTipoDomanda(null)).toBe('');
    expect(etichettaTipo).toBe(etichettaTipoDomanda);
    expect(Collegamenti.percorsoDettaglio).toBe(percorsoSchedaDomanda);
    expect(Collegamenti.riferimentoValido).toBe(riferimentoDomandaValido);
  });
});

// revisioni del 24/12/2026, F1 (scelta D3): famiglia di intervento nel pannello e nella barra, senza parametri nuovi
describe('entities/filtri: famiglia di intervento (F1)', () => {
  const voci = [{ chiave: 'SRA01' }, { chiave: 'SRB01' }, { chiave: 'SRA03' }, { chiave: 'SRD07' }, { chiave: '' }];
  it('famiglia = prefisso alfabetico del codice; interventi raggruppati per famiglia in ordine', () => {
    expect(famigliaIntervento('SRA29')).toBe('SRA');
    expect(famigliaIntervento('AT001')).toBe('AT');
    // J19: la regola unica, la stessa della treemap del finanziario
    expect(famigliaIntervento('123')).toBe('Altro');
    expect(famigliaIntervento('sra01')).toBe('SRA');
    expect(famigliaIntervento('XX')).toBe('Altro');
    expect([...interventiPerFamiglia(voci).entries()]).toEqual([
      ['SRA', ['SRA01', 'SRA03']],
      ['SRB', ['SRB01']],
      ['SRD', ['SRD07']],
    ]);
    expect(interventiPerFamiglia(undefined).size).toBe(0);
  });
  it('stato della famiglia e scelta o tolta per intero', () => {
    expect(sceltaFamiglia(['SRA01', 'SRA03'], [])).toBe('nessuno');
    expect(sceltaFamiglia(['SRA01', 'SRA03'], ['SRA01', 'SRB01'])).toBe('parte');
    expect(sceltaFamiglia(['SRA01', 'SRA03'], ['SRA03', 'SRA01'])).toBe('tutti');
    expect(conFamiglia(['SRB01', 'SRA01'], ['SRA01', 'SRA03'], true)).toEqual(['SRB01', 'SRA01', 'SRA03']);
    expect(conFamiglia(['SRB01', 'SRA01'], ['SRA01', 'SRA03'], false)).toEqual(['SRB01']);
  });
  it('nella barra una famiglia intera (piu di un intervento) e un solo chip che li toglie tutti; una parte resta a chip singoli', () => {
    const tutta = { intervento: ['SRA01', 'SRA03', 'SRB01'], os: ['SO4'] };
    const chip = conFamiglieNellaBarra(filtriNellaBarra(tutta), tutta, voci);
    expect(chip.map((c) => `${c.etichetta}: ${c.valore}`)).toEqual(['Famiglia SRA: tutti gli interventi (2)', 'Intervento: SRB01', 'OS: SO4']);
    expect(chip[0]?.senza).toEqual({ intervento: ['SRB01'], os: ['SO4'] });
    const parte = { intervento: ['SRA01', 'SRB01'] };
    expect(conFamiglieNellaBarra(filtriNellaBarra(parte), parte, voci).map((c) => c.valore)).toEqual(['SRA01', 'SRB01']);
    // senza le voci degli interventi (valori non letti) i chip restano singoli
    expect(conFamiglieNellaBarra(filtriNellaBarra(tutta), tutta, undefined)).toEqual(filtriNellaBarra(tutta));
    const sola = { intervento: ['SRA01', 'SRA03'] };
    expect(conFamiglieNellaBarra(filtriNellaBarra(sola), sola, voci)[0]?.senza).toEqual({});
  });
});
