// Test L1 delle funzioni PURE del procedurale (lib/): grant e pagine, criteri nell'indirizzo, link dello uiplan, testi,
// distribuzioni per stato, KPI, riepilogo, dettaglio dell'intervento, determine di una domanda (dal fisico il
// 29/10/2026; le Unit Amount sono del fisico) e builder dei grafici.
// Chiamate dirette, niente render; i dati sono quelli degli scenari del backend (fixture del procedurale).
import type { BarSeriesOption } from 'echarts';
import { describe, expect, it } from 'vitest';
import { GRANT, puoLeggere } from '../src/features/procedurale/lib/grant';
import { PAGINE_PROCEDURALE, PERCORSI, pagineVisibili, ricercaConservata } from '../src/features/procedurale/lib/pagine';
import { GRANT_DETERMINE_DELLA_DOMANDA, PERCORSO_DETERMINE_DELLA_DOMANDA } from '../src/entities/domanda';
import {
  ETICHETTA_STATO,
  chiaveStatoValida,
  conCriteri,
  conFiltri,
  criteriDaRicerca,
  criteriDelReport,
  criteriDellIntervento,
  criteriNellaBarra,
  etichettaStatoArea,
  notaStatiEsclusi,
  ricercaDaCriteri,
  ricercaDeiCriteri,
  statoAmmette,
  testiCriteri,
  testoStato,
  vociDelloStatoNelPannello,
} from '../src/features/procedurale/lib/criteri';
import {
  LINK_ELENCO,
  LINK_STATO,
  apreConAtto,
  apreLaVoce,
  apreLaVoceDellArea,
  apreLeAmmesse,
  indirizzoElenco,
  motivoSenzaLink,
  paginaDegliStati,
  panoramicaDellIntervento,
  percorsoIntervento,
  puntoDelloStato,
  quanteDomande,
  testiLinkAmmesse,
  testiLinkArea,
  testiLinkConAtto,
  testiLinkStato,
} from '../src/features/procedurale/lib/collegamenti';
import { nellaTuaArea, perimetroDelle, pillPerimetro, siNo, testoNessunIntervento, testoVuoto } from '../src/features/procedurale/lib/formato';
import { MOTIVI_NO_SIGC, letturaNoSigc } from '../src/features/procedurale/lib/natura';
import {
  SENZA_STATO,
  VOCE_TOLTA,
  diTipo,
  fraseSintesiStati,
  righeConLaVoce,
  righeStati,
  rilasciate,
  senzaDomande,
  testoAltriStati,
  testoFiltroDellaVoce,
  titoloBreve,
  voceDi,
  vociDegliStati,
  vociDellArea,
} from '../src/features/procedurale/lib/stati';
import type { VoceDistribuzione } from '../src/features/procedurale/lib/stati';
import { interventiSenzaContributo, kpiDegliStati, kpiDelleAmmesse, kpiDomandeDellIntervento, kpiInterventi, notaContributoKpi, testoSenzaContributo } from '../src/features/procedurale/lib/kpi';
import {
  ARRIVO_SU_DETERMINE,
  MAX_CIFRE,
  badgeDetermine,
  badgePerimetro,
  codiceDaCercare,
  codiceDalPercorso,
  eCorrente,
  fonteDi,
  messaggioAltroTipo,
  messaggioDomandaNonTrovata,
  percorsoDetermine,
  percorsoSchedaDellaDomanda,
  percorsoSchedaDiPartenza,
  soloCifre,
  sopratitoloDetermine,
  testoSchedaDiPartenza,
  testoTipoDomanda,
  tipoDiPartenzaDiverso,
  titoloDetermine,
  badgeTipologia,
  campiDellaCard,
  notaDeterminaAttuale,
  statoInParole,
  testoDaQuestaDetermina,
  testoNessunaDeterminaValida,
  titoloCardDetermina,
} from '../src/features/procedurale/lib/determine';
import { TITOLI_SEZIONI, codiceDellaRiga, colonneVoci, distribuzioneDi, domandeDellaVoce, righeRiepilogo, senzaStatoDi, testoConNonRilasciate, voceDellaColonna } from '../src/features/procedurale/lib/riepilogo';
import {
  SENZA_DATI,
  TITOLI_SCHEDE,
  badgeIntervento,
  schedaAttiva,
  schedeVisibili,
  senzaDomande as senzaDomandeDellIntervento,
  sopratitoloIntervento,
  testoNessunaDomanda,
  testoSenzaStato,
  titoloDocumentoIntervento,
  titoloIntervento,
} from '../src/features/procedurale/lib/intervento';
import {
  MISURA_DOMANDE,
  attoSenzaFonte,
  graficoAmmesseConAtto,
  graficoArea,
  graficoImporti,
  graficoRiepilogo,
  graficoStati,
  tabellaStati,
  testoDomande,
  testoImporto,
  testoNonRilasciate,
} from '../src/features/procedurale/lib/grafici';
import { DETERMINE, DETERMINE_CHIUSA, DETERMINE_NESSUNA, DETERMINE_SCHEDE, DETERMINE_TIPO, STATI_AREA, ammessePer, riepilogoPer, statiPer } from '../src/features/procedurale/testing/fixture';
import type { Ammesse, Determina, Determine, RigaAmmesse } from '../src/features/procedurale/lib/dto';
import { anteprimaAmmesse, domandeDiSostegno, etichetteAnteprima, testoInterventi } from '../src/features/procedurale/lib/anteprima';
import { GRIGLIA_CON_ETICHETTE, asseCategorieOrizzontale } from '../src/shared/lib';

const q = (s = '') => new URLSearchParams(s);
const n = (s: string) => s.replace(/\s/g, ' ');
const SOSTEGNO = statiPer('SOSTEGNO', q());
const SOSTEGNO_NR = statiPer('SOSTEGNO', q(), { nonRilasciate: true });
const PAGAMENTO = statiPer('PAGAMENTO', q());
const AMMESSE = ammessePer(q());
const RIEPILOGO = riepilogoPer(q());
const RIGA = (codice: string) => (AMMESSE.righe ?? []).find((r) => r.codiceIntervento === codice) as RigaAmmesse;

describe('procedurale: grant e pagine (menu e Home, G1)', () => {
  it('grant verbatim del catalogo e predicato hasGrant; senza stato nessun grant', () => {
    expect(Object.values(GRANT)).toEqual([
      'csr.tx-0024.read',
      'csr.tx-0025.read',
      'csr.tx-0026.read',
      'csr.tx-0027.read',
      'csr.tx-0028.read',
      'csr.tx-0029.read',
      'csr.tx-0020.read',
      'csr.tx-0056.read',
      'csr.tx-0058.read',
    ]);
    const status = { authenticated: true, user: { username: 'u', profile: 'p', roles: ['csr.tx-0027.read'] } };
    expect([puoLeggere(status, 'statiSostegno'), puoLeggere(status, 'ammesse'), puoLeggere(undefined, 'statiSostegno')]).toEqual([true, false, false]);
  });

  it('pagine nell ordine del menu dei wireframe, visibili con almeno una delle letture; i filtri restano dal menu', () => {
    expect(PAGINE_PROCEDURALE.map((p) => [p.voceMenu, p.percorso])).toEqual([
      ['Panoramica', '/procedurale'],
      ['Stati delle domande di sostegno', '/procedurale/stati-sostegno'],
      ['Stati delle domande di pagamento', '/procedurale/stati-pagamento'],
      ['Domande ammesse', '/procedurale/ammesse'],
      ['Riepilogo per intervento', '/procedurale/riepilogo'],
      ['Determine di una domanda', '/procedurale/determine'],
    ]);
    // le determine sono l'ultima voce, corrente anche coi sottopercorsi (/procedurale/determine/<codice>); Unit Amount al fisico
    expect(PAGINE_PROCEDURALE.at(-1)?.conSottopercorsi).toBe(true);
    expect(pagineVisibili((g) => g === GRANT.determine).map((p) => p.percorso)).toEqual(['/procedurale/determine']);
    expect(pagineVisibili((g) => g === 'csr.tx-0030.read')).toEqual([]);
    expect(pagineVisibili((g) => g === GRANT.statiPagamento).map((p) => p.percorso)).toEqual(['/procedurale', '/procedurale/stati-pagamento']);
    // note del 09/12/2026 (P6): niente pagina delle sottofasi, nemmeno col grant di TX-0031 o TX-0032
    expect(pagineVisibili((g) => g === 'csr.tx-0031.read' || g === 'csr.tx-0032.read')).toEqual([]);
    expect(pagineVisibili(() => false)).toEqual([]);
    expect(ricercaConservata('?intervento=SRD01&azione=3&stato=AMMESSA&campagna=2025')).toBe('intervento=SRD01&stato=AMMESSA');
    expect(PERCORSI.interventi).toBe('/procedurale/interventi');
  });

  it('voce di menu e grant delle determine dal contratto condiviso dell elenco operativo, nessuna copia (review step9 PRO-03)', () => {
    expect(PERCORSI.determine).toBe(PERCORSO_DETERMINE_DELLA_DOMANDA);
    expect(GRANT.determine).toBe(GRANT_DETERMINE_DELLA_DOMANDA);
    expect(percorsoDetermine()).toBe(PERCORSO_DETERMINE_DELLA_DOMANDA);
    expect(percorsoDetermine('54810769585')).toBe(`${PERCORSO_DETERMINE_DELLA_DOMANDA}/54810769585`);
  });
});

describe('procedurale: criteri nell indirizzo (RF024: intervento, OS, OG, OP e stato; mai l azione portante)', () => {
  it('lettura e scrittura: chiavi note, formato ammesso, senza azione; lo stato con le chiavi di TX-0025', () => {
    expect(criteriDaRicerca('?intervento=SRD01&os=OS4&azione=3&stato=AMMESSA&stato=senza_stato&stato=%20&stato=<b>')).toEqual({ intervento: ['SRD01'], os: ['OS4'], stato: ['AMMESSA', 'senza_stato'] });
    expect(criteriDaRicerca('')).toEqual({});
    expect(ricercaDaCriteri({ stato: ['REVOCATA'], op: ['OP1'], intervento: ['SRA01', 'SRD01'] })).toBe('intervento=SRA01&intervento=SRD01&op=OP1&stato=REVOCATA');
    expect(ricercaDeiCriteri('?stato=AMMESSA&og=OG2')).toBe('og=OG2&stato=AMMESSA');
    expect(conCriteri('/procedurale/riepilogo', { stato: ['AMMESSA'] })).toBe('/procedurale/riepilogo?stato=AMMESSA');
    expect(conCriteri('/procedurale', {})).toBe('/procedurale');
    expect([conFiltri({}), conFiltri({ stato: ['AMMESSA'] }), conFiltri({ intervento: [] })]).toEqual([false, true, false]);
  });

  it("anno di raccolta (revisioni del 28/12/2026): ripetibile, anni validi in ordine, fra il programma e lo stato; conta come filtro", () => {
    expect(criteriDaRicerca('?anno=2025&anno=2024&anno=2025&anno=1999&anno=abc&stato=AMMESSA')).toEqual({ anno: ['2024', '2025'], stato: ['AMMESSA'] });
    expect(ricercaDaCriteri({ stato: ['AMMESSA'], anno: ['2025', '2024'], os: ['OS4'] })).toBe('os=OS4&anno=2024&anno=2025&stato=AMMESSA');
    expect(conFiltri({ anno: ['2025'] })).toBe(true);
    expect(criteriDelReport({ anno: ['2025'], azione: ['3'] })).toEqual({ anno: ['2025'] });
    expect(criteriDellIntervento('SRD01', ['AMMESSA'], ['2025'])).toEqual({ intervento: ['SRD01'], anno: ['2025'], stato: ['AMMESSA'] });
    expect(criteriDellIntervento('SRD01', undefined, [])).toEqual({ intervento: ['SRD01'] });
  });

  it('chip della barra: un chip per anno di raccolta, fra il programma e lo stato; togliere l ultimo toglie il filtro', () => {
    const chip = criteriNellaBarra({ intervento: ['SRD01'], anno: ['2024', '2025'], stato: ['AMMESSA'] }, STATI_AREA.valori);
    expect(chip.map((c) => [c.chiave, c.etichetta, c.valore])).toEqual([
      ['intervento:SRD01', 'Intervento', 'SRD01'],
      ['anno:2024', 'Anno di raccolta', '2024'],
      ['anno:2025', 'Anno di raccolta', '2025'],
      ['stato:AMMESSA', ETICHETTA_STATO, 'Ammessa'],
    ]);
    expect(chip[1].senza).toEqual({ intervento: ['SRD01'], anno: ['2025'], stato: ['AMMESSA'] });
    expect(criteriNellaBarra({ anno: ['2025'] }, undefined)[0].senza).toEqual({});
  });

  it('chiavi di stato: voci, codici osservati e SIAN fuori catalogo; niente spazi ai bordi, markup o testo lungo', () => {
    for (const ok of ['AMMESSA', 'SENZA_STATO', 'REVOCATA', 'NUL', 'SOSPESA', 'PROPOSTO AL PAGAMENTO-ESTRAZ. CAMPIONE-DA ESEGUIRE', 'RETTIFICATA - SOSTITUITA']) expect(chiaveStatoValida(ok)).toBe(true);
    for (const no of ['', ' AMMESSA', 'AMMESSA ', '<x>', 'a'.repeat(101), null, undefined]) expect(chiaveStatoValida(no)).toBe(false);
  });

  it('criteri delle letture: i cinque filtri dei report, quelli del dettaglio', () => {
    const c = { intervento: ['SRD01'], os: ['OS4'], azione: ['3'], stato: ['AMMESSA'] };
    expect(criteriDelReport(c)).toEqual({ intervento: ['SRD01'], os: ['OS4'], stato: ['AMMESSA'] });
    expect(criteriDellIntervento('SRD01', ['REVOCATA'])).toEqual({ intervento: ['SRD01'], stato: ['REVOCATA'] });
    expect(criteriDellIntervento('SRD01', [])).toEqual({ intervento: ['SRD01'] });
  });

  it('chip della barra: il programma col codice, lo stato con la descrizione di TX-0025; ogni chip coi criteri senza di lui', () => {
    const chip = criteriNellaBarra({ intervento: ['SRD01'], stato: ['AMMESSA', 'REVOCATA'] }, STATI_AREA.valori);
    expect(chip.map((c) => [c.chiave, c.etichetta, c.valore])).toEqual([
      ['intervento:SRD01', 'Intervento', 'SRD01'],
      ['stato:AMMESSA', ETICHETTA_STATO, 'Ammessa'],
      ['stato:REVOCATA', ETICHETTA_STATO, 'Revocata'],
    ]);
    expect(chip.map((c) => c.senza)).toEqual([{ stato: ['AMMESSA', 'REVOCATA'] }, { intervento: ['SRD01'], stato: ['REVOCATA'] }, { intervento: ['SRD01'], stato: ['AMMESSA'] }]);
    expect(criteriNellaBarra({ stato: ['AMMESSA'] }, undefined)[0].valore).toBe('AMMESSA');
    expect(criteriNellaBarra({ stato: ['AMMESSA'] }, undefined)[0].senza).toEqual({});
    expect(testiCriteri({ op: ['OP1'], stato: ['SENZA_STATO'] }, STATI_AREA.valori)).toEqual(['OP: OP1', 'Stato area programmazione: Senza stato area programmazione']);
  });

  it('voci di TX-0025 nel pannello e nei chip; il filtro per stato ammette una voce (vuoto = tutte, maiuscole indifferenti)', () => {
    const [catalogo, , , , , , , , , , osservato, senza] = STATI_AREA.valori ?? [];
    expect([etichettaStatoArea(catalogo), etichettaStatoArea(osservato), etichettaStatoArea(senza)]).toEqual([
      'Presentata',
      'Revocata (stato osservato fuori catalogo)',
      'Senza stato area programmazione (nessuna determina valida)',
    ]);
    expect([testoStato('AMMESSA', STATI_AREA.valori), testoStato('BOH', STATI_AREA.valori)]).toEqual(['Ammessa', 'BOH']);
    expect([statoAmmette({}, 'AMMESSA'), statoAmmette({ stato: ['ammessa'] }, 'AMMESSA'), statoAmmette({ stato: ['REVOCATA'] }, 'AMMESSA')]).toEqual([true, true, false]);
  });

  it('il pannello propone solo le voci di TX-0025 che l indirizzo esprime e dice quante ne esclude (A3 iter2)', () => {
    const catalogo = STATI_AREA.valori ?? [];
    const accentata = { chiave: 'REVOCATÀ', descrizione: 'revocatà', origine: 'OSSERVATO' as const };
    const conSegni = { chiave: 'SOSPESA: A&B', descrizione: 'sospesa', origine: 'OSSERVATO' as const };
    const { voci, escluse } = vociDelloStatoNelPannello([...catalogo.slice(0, 11), accentata, conSegni, ...catalogo.slice(11)]);
    expect(voci.map((v) => v.chiave)).toEqual(catalogo.map((v) => v.chiave));
    expect(escluse).toBe(2);
    expect(vociDelloStatoNelPannello(catalogo)).toEqual({ voci: catalogo, escluse: 0 });
    expect(notaStatiEsclusi(2)).toBe("Stati osservati con un codice che l'indirizzo non esprime, non selezionabili come filtro: 2.");
  });
});

describe('procedurale: link dello uiplan (fail-closed, solo i parametri della query del link)', () => {
  it('dettaglio dell intervento col codice codificato e lo stato; panoramica e stati coi criteri', () => {
    expect(percorsoIntervento('SRD01', ['AMMESSA'])).toBe('/procedurale/interventi/SRD01?stato=AMMESSA');
    expect(percorsoIntervento('SR/D01')).toBe('/procedurale/interventi/SR%2FD01');
    expect(panoramicaDellIntervento('SRD01', ['REVOCATA'])).toBe('/procedurale?intervento=SRD01&stato=REVOCATA');
    expect(paginaDegliStati('statiPagamento', { os: ['OS4'], stato: ['AMMESSA'] })).toBe('/procedurale/stati-pagamento?os=OS4&stato=AMMESSA');
    // l'anno di raccolta passa fra le pagine e al dettaglio, prima dello stato (url_params dello uiplan)
    expect(percorsoIntervento('SRD01', ['AMMESSA'], ['2024', '2025'])).toBe('/procedurale/interventi/SRD01?anno=2024&anno=2025&stato=AMMESSA');
    expect(panoramicaDellIntervento('SRD01', undefined, ['2025'])).toBe('/procedurale?intervento=SRD01&anno=2025');
    expect(paginaDegliStati('statiSostegno', { anno: ['2025'], stato: ['AMMESSA'] })).toBe('/procedurale/stati-sostegno?anno=2025&stato=AMMESSA');
  });

  it('elenco operativo: la query di ogni link verbatim dallo uiplan, coi criteri della pagina e il punto del report', () => {
    expect(LINK_ELENCO['elenco-con-atto-riepilogo']).toEqual(['concessione', 'tipo', 'voceProgrammazione', 'intervento', 'anno']);
    expect(LINK_STATO.PAGAMENTO).toEqual({ pagina: 'elenco-stato-pagamento', riga: 'elenco-stato-pagamento-riga', intervento: 'elenco-stato-pagamento-intervento' });
    expect([puntoDelloStato('SOSTEGNO', 'RILASCIATO'), puntoDelloStato('PAGAMENTO', 'FINANZIATO', 'SRD01')]).toEqual([{ statoSostegno: 'RILASCIATO' }, { statoPagamento: 'FINANZIATO', intervento: 'SRD01' }]);
    const c = { intervento: ['SRD01', 'SRA01'], os: ['OS4'], stato: ['AMMESSA', 'SENZA_STATO'] };
    expect(indirizzoElenco('elenco-ammesse-panoramica', c, { voceProgrammazione: 'AMMESSA' })).toBe('/elenco-operativo/domande?voceProgrammazione=AMMESSA&intervento=SRD01&intervento=SRA01&os=OS4');
    expect(indirizzoElenco('elenco-con-atto', c, { concessione: true })).toBe(
      '/elenco-operativo/domande?concessione=true&tipo=SOSTEGNO&voceProgrammazione=AMMESSA&voceProgrammazione=SENZA_STATO&intervento=SRD01&intervento=SRA01&os=OS4',
    );
    expect(indirizzoElenco('elenco-stato-sostegno-riga', c, { statoSostegno: 'RILASCIATO', intervento: 'SRD01' })).toBe('/elenco-operativo/domande?statoSostegno=RILASCIATO&voceProgrammazione=AMMESSA&voceProgrammazione=SENZA_STATO&intervento=SRD01');
    expect(indirizzoElenco('elenco-stato-pagamento', {}, { statoPagamento: 'PROPOSTO AL PAGAMENTO-ESTRAZ. CAMPIONE-DA ESEGUIRE' })).toBe(
      '/elenco-operativo/domande?statoPagamento=PROPOSTO+AL+PAGAMENTO-ESTRAZ.+CAMPIONE-DA+ESEGUIRE',
    );
    expect(indirizzoElenco('elenco-area-programmazione-intervento', c, { voceProgrammazione: SENZA_STATO, intervento: 'SRD01' })).toBe('/elenco-operativo/domande?voceProgrammazione=SENZA_STATO&intervento=SRD01');
    // fail-closed: un codice o una chiave che non si possono esprimere non danno un link piu' largo
    expect(indirizzoElenco('elenco-ammesse-riga', c, { voceProgrammazione: 'AMMESSA', intervento: 'SR/D01' })).toBeNull();
    expect(indirizzoElenco('elenco-stato-sostegno', c, { statoSostegno: ' <x>' })).toBeNull();
    // l'anno di raccolta della pagina (revisioni del 28/12/2026) chiude la query di ogni link, anche per riga
    const conAnno = { ...c, anno: ['2024', '2025'] };
    expect(indirizzoElenco('elenco-ammesse-panoramica', conAnno, { voceProgrammazione: 'AMMESSA' })).toBe(
      '/elenco-operativo/domande?voceProgrammazione=AMMESSA&intervento=SRD01&intervento=SRA01&os=OS4&anno=2024&anno=2025',
    );
    expect(indirizzoElenco('elenco-stato-sostegno-riga', conAnno, { statoSostegno: 'RILASCIATO', intervento: 'SRD01' })).toBe(
      '/elenco-operativo/domande?statoSostegno=RILASCIATO&voceProgrammazione=AMMESSA&voceProgrammazione=SENZA_STATO&intervento=SRD01&anno=2024&anno=2025',
    );
  });

  // revisioni del 31/10/2026 (R01), review step9 J-06: sigc nell'elenco vale per intervento come nei report
  it('filtro SIGC nei link di programma: lo stato area programmazione lo porta sempre, i dati NO SIGC come la loro lettura', () => {
    const conSigc = { os: ['OS4'], sigc: 'true' as const };
    const noSigc = { os: ['OS4'], sigc: 'false' as const };
    // stato area programmazione (misto): sempre
    expect(indirizzoElenco('elenco-area-programmazione-panoramica', conSigc, { voceProgrammazione: SENZA_STATO })).toBe('/elenco-operativo/domande?voceProgrammazione=SENZA_STATO&os=OS4&sigc=true');
    expect(indirizzoElenco('elenco-area-programmazione-panoramica', noSigc, { voceProgrammazione: SENZA_STATO })).toBe('/elenco-operativo/domande?voceProgrammazione=SENZA_STATO&os=OS4&sigc=false');
    // ammesse, con atto, stati (soli NO SIGC): sigc=false si', sigc=true no (la card e' non pertinente e conta senza filtro)
    for (const id of ['elenco-ammesse-panoramica', 'elenco-ammesse', 'elenco-con-atto-panoramica', 'elenco-con-atto'] as const) {
      expect(indirizzoElenco(id, noSigc, { voceProgrammazione: 'AMMESSA' })).toMatch(/&os=OS4&sigc=false$/);
      expect(indirizzoElenco(id, conSigc, { voceProgrammazione: 'AMMESSA' })).not.toContain('sigc');
    }
    expect(indirizzoElenco('elenco-stato-sostegno', noSigc, { statoSostegno: 'RILASCIATO' })).toBe('/elenco-operativo/domande?statoSostegno=RILASCIATO&os=OS4&sigc=false');
    expect(indirizzoElenco('elenco-stato-pagamento', conSigc, { statoPagamento: 'FINANZIATO' })).toBe('/elenco-operativo/domande?statoPagamento=FINANZIATO&os=OS4');
    // per riga o intervento l'intervento e' fissato: niente sigc
    expect(indirizzoElenco('elenco-stato-sostegno-riga', noSigc, { statoSostegno: 'RILASCIATO', intervento: 'SRD01' })).toBe('/elenco-operativo/domande?statoSostegno=RILASCIATO&intervento=SRD01');
    expect(indirizzoElenco('elenco-area-programmazione-intervento', conSigc, { voceProgrammazione: SENZA_STATO, intervento: 'SRD01' })).toBe('/elenco-operativo/domande?voceProgrammazione=SENZA_STATO&intervento=SRD01');
  });

  it('letturaNoSigc: col filtro SIGC non pertinente e senza filtro (il dato reale), altrimenti normale coi criteri del report', () => {
    const conSigc = letturaNoSigc({ os: ['OS4'], sigc: 'true', stato: ['AMMESSA'] }, 'statiSostegno');
    expect(conSigc.criteri).toEqual({ os: ['OS4'], stato: ['AMMESSA'] });
    expect(conSigc.np).toEqual({ filtro: 'SIGC', motivo: MOTIVI_NO_SIGC.statiSostegno });
    const noSigc = letturaNoSigc({ os: ['OS4'], sigc: 'false' }, 'ammesse');
    expect(noSigc).toEqual({ np: null, criteri: criteriDelReport({ os: ['OS4'], sigc: 'false' }) });
    expect(letturaNoSigc({ os: ['OS4'] }, 'statiPagamento')).toEqual({ np: null, criteri: { os: ['OS4'] } });
  });

  it('quando i link ci sono: ammesse con un numero e lo stato che ammette AMMESSA, atto con la fonte, voce con le rilasciate', () => {
    expect([apreLeAmmesse({}, 2), apreLeAmmesse({}, 0), apreLeAmmesse({ stato: ['REVOCATA'] }, 2), apreLeAmmesse({}, undefined)]).toEqual([true, false, false, false]);
    expect([apreConAtto({ valore: 1 }), apreConAtto({ valore: 0 }), apreConAtto({ valore: null, motivo: 'FONTE_NON_ATTIVA' }), apreConAtto(undefined)]).toEqual([true, false, false, false]);
    const [inCompilazione, stampato, , rilasciato] = vociDegliStati(SOSTEGNO_NR.righe?.[1]?.stati);
    expect([apreLaVoce(inCompilazione), apreLaVoce(stampato), apreLaVoce(rilasciato)]).toEqual([false, true, true]);
    expect(apreLaVoce(vociDegliStati(SOSTEGNO.totale)[0])).toBe(false);
  });

  it('il motivo della voce senza link: fonte, domande, rilasciate (solo gli stati), codice di stato non esprimibile', () => {
    const voci = vociDegliStati(SOSTEGNO.totale);
    const nr = vociDegliStati(SOSTEGNO_NR.righe?.[1]?.stati);
    expect([motivoSenzaLink(voci[0], true), motivoSenzaLink(voci[2], true), motivoSenzaLink(nr[0], true)]).toEqual(['nessun link (fonte non attiva)', 'nessuna domanda', 'nessuna domanda rilasciata']);
    // un codice osservato accentato: il backend lo accetta com'e' nel database, l'indirizzo dell'elenco no
    const accentata: VoceDistribuzione = { chiave: 'REVOCATÀ', etichetta: 'Revocatà (stato osservato fuori catalogo)', domande: 2, nonRilasciate: 0, altro: true };
    expect(indirizzoElenco('elenco-area-programmazione-panoramica', {}, { voceProgrammazione: accentata.chiave })).toBeNull();
    expect([motivoSenzaLink(accentata, false), motivoSenzaLink(accentata, true)]).toEqual(["non apribile nell'elenco (codice di stato non esprimibile)", "non apribile nell'elenco (codice di stato non esprimibile)"]);
    // l'area programmazione non ha domande non rilasciate: mai "nessuna domanda rilasciata"
    const area = vociDellArea(RIEPILOGO.totale?.statiAreaProgrammazione);
    expect(area.map((v) => motivoSenzaLink(v, false))).not.toContain('nessuna domanda rilasciata');
    expect([apreLaVoceDellArea(area[2]), apreLaVoceDellArea(area[0]), apreLaVoceDellArea(accentata)]).toEqual([true, false, true]);
  });

  it('testi dei link: quante domande apre, la parte rilasciata nel testo visibile, la voce o il codice', () => {
    expect([quanteDomande(1, 'ammessa', 'ammesse'), quanteDomande(12000, 'ammessa', 'ammesse'), quanteDomande(2)]).toEqual(['la domanda ammessa', 'le 12.000 domande ammesse', 'le 2 domande']);
    const voci = vociDegliStati(SOSTEGNO_NR.righe?.[1]?.stati);
    expect(testiLinkStato(voci[1], 'SOSTEGNO', 'SRD01')).toEqual({ testo: "Apri nell'elenco (1 rilasciata)", descrizione: 'la domanda di sostegno rilasciata di SRD01 nello stato Stampato' });
    expect(testiLinkStato(voci[3], 'SOSTEGNO')).toEqual({ descrizione: 'le 2 domande di sostegno nello stato Rilasciato' });
    const altro = vociDegliStati(PAGAMENTO.totale).at(-1);
    expect(altro && testiLinkStato(altro, 'PAGAMENTO')).toEqual({ descrizione: 'la domanda di pagamento nello stato PROPOSTO AL PAGAMENTO-ESTRAZ. CAMPIONE-DA ESEGUIRE' });
    const area = vociDellArea(RIEPILOGO.righe?.[1]?.statiAreaProgrammazione);
    expect(testiLinkArea(area[2], 'SRD01')).toEqual({ descrizione: 'le 2 domande di SRD01 con stato area programmazione Ammessa' });
    expect(testiLinkArea(area.at(-1) ?? area[0])).toEqual({ descrizione: 'le 3 domande senza stato area programmazione' });
    expect(testiLinkAmmesse(2, 'SRD01')).toEqual({ descrizione: 'le 2 domande ammesse di SRD01' });
    expect(testiLinkConAtto(1, 'SRD01')).toEqual({ descrizione: 'la domanda di sostegno con atto di concessione di SRD01' });
  });
});

describe('procedurale: distribuzioni per stato (SC-PC_STATI_SOSTEGNO, SC-PC_STATI_PAGAMENTO, SC-PC_IN_COMPILAZIONE)', () => {
  it('le undici voci nell ordine del backend, poi gli altri stati; In compilazione senza fonte: null, mai 0 (scelta 5)', () => {
    const voci = vociDegliStati(SOSTEGNO.totale);
    expect(voci.map((v) => v.chiave)).toEqual([
      'IN_COMPILAZIONE',
      'STAMPATO',
      'FIRMATA',
      'RILASCIATO',
      'IN_ISTRUTTORIA_ENTE_COMPETENTE',
      'PRESO_IN_CARICO',
      'NON_RICEVIBILE',
      'ISTRUTTORIA_AMMISSIBILE',
      'ISTRUTTORIA_NON_AMMISSIBILE',
      'RICEVIBILE',
      'ESITO_POSITIVO_TUTTE_LE_MISURE',
      'SOSPESA',
    ]);
    expect(voci[0]).toEqual({ chiave: 'IN_COMPILAZIONE', etichetta: 'In compilazione', domande: null, nonRilasciate: null, assenza: { motivo: 'FONTE_NON_ATTIVA', fonte: 'DOMANDE_IN_COMPILAZIONE' }, altro: false });
    expect(voci[3]).toMatchObject({ etichetta: 'Rilasciato', domande: 2, nonRilasciate: 0 });
    expect(voci.at(-1)).toEqual({ chiave: 'SOSPESA', etichetta: 'Altro stato: SOSPESA (codice SIAN fuori catalogo)', domande: 1, nonRilasciate: 0, altro: true });
    expect([rilasciate(voci[0]), rilasciate(voci[3])]).toEqual([null, 2]);
    expect(vociDegliStati(undefined)).toEqual([]);
    expect(SOSTEGNO.totale?.totale).toBe(4);
  });

  it('con le non rilasciate In compilazione conta, il di cui e la parte rilasciata per voce', () => {
    const srd01 = vociDegliStati(SOSTEGNO_NR.righe?.[1]?.stati);
    expect(srd01.slice(0, 2).map((v) => [v.etichetta, v.domande, v.nonRilasciate, rilasciate(v)])).toEqual([
      ['In compilazione', 2, 2, 0],
      ['Stampato', 4, 3, 1],
    ]);
    expect([SOSTEGNO_NR.totale?.totale, SOSTEGNO_NR.totale?.domandeNonRilasciate]).toEqual([10, 5]);
  });

  it('stato area programmazione: le dieci voci, gli stati osservati, le domande senza stato', () => {
    const voci = vociDellArea(RIEPILOGO.righe?.[1]?.statiAreaProgrammazione);
    expect(voci.map((v) => [v.etichetta, v.domande])).toEqual([
      ['Presentata', 0],
      ['Istruttoria', 0],
      ['Ammessa', 2],
      ['Ammissibile ma non finanziabile', 0],
      ['Non ammissibile', 0],
      ['Decadenza totale', 0],
      ['Decadenza parziale', 0],
      ['Rinunciata', 0],
      ['Annullata su SIAN', 0],
      ['Rettificata/sostituita', 0],
      // note del 09/12/2026 (P1): "(fuori catalogo)", piu' corta, per stare nell'etichetta del grafico
      ['Revocata (fuori catalogo)', 1],
      ['Senza stato area programmazione (nessuna determina valida)', 3],
    ]);
    expect(voci.at(-1)?.chiave).toBe(SENZA_STATO);
    expect(vociDellArea(undefined)).toEqual([]);
  });

  it('intestazioni brevi solo se parte della descrizione; tipo, altri stati, voce e righe della tabella per intervento', () => {
    expect(titoloBreve({ stato: 'PROPOSTA_AUTORIZZAZIONE_ENTE', descrizione: 'proposta al pagamento - autorizzazione ente territoriale' })).toBe('Autorizzazione ente');
    expect(titoloBreve({ stato: 'PROPOSTA_AUTORIZZAZIONE_ENTE', descrizione: 'altro testo' })).toBe('Altro testo');
    expect(titoloBreve({ stato: 'RILASCIATO', descrizione: 'rilasciato' })).toBe('Rilasciato');
    expect([diTipo('SOSTEGNO'), diTipo('PAGAMENTO')]).toEqual(['di sostegno', 'di pagamento']);
    expect([testoAltriStati(SOSTEGNO.totale), testoAltriStati(PAGAMENTO.righe?.[0]?.stati), testoAltriStati(undefined)]).toEqual(['SOSPESA 1', 'nessuno', 'nessuno']);
    expect(voceDi(PAGAMENTO.totale, 'PROPOSTA_DA_REVISIONARE')?.domande).toBe(1);
    expect(righeStati(SOSTEGNO).map((r) => r.codiceIntervento)).toEqual(['SRA01', 'SRD01', 'SRD02']);
    expect(righeStati({ righe: [{ stati: SOSTEGNO.totale }] })).toEqual([]);
    expect([senzaDomande(SOSTEGNO), senzaDomande(statiPer('SOSTEGNO', q('os=OS5'))), senzaDomande({ righe: [] })]).toEqual([false, true, true]);
    expect(righeConLaVoce(righeStati(SOSTEGNO), 'SOSPESA').map((r) => r.codiceIntervento)).toEqual(['SRA01']);
    expect(righeConLaVoce(righeStati(SOSTEGNO), 'RILASCIATO').map((r) => r.codiceIntervento)).toEqual(['SRD01']);
  });

  it('i messaggi di stato del filtro della tabella sulla voce: la voce e quante righe restano, la voce tolta (V1 iter2)', () => {
    expect(testoFiltroDellaVoce('Altro stato: SOSPESA (codice SIAN fuori catalogo)', 1)).toBe('Tabella per intervento filtrata sulla voce Altro stato: SOSPESA (codice SIAN fuori catalogo): 1 intervento.');
    expect(testoFiltroDellaVoce('Rilasciato', 2)).toBe('Tabella per intervento filtrata sulla voce Rilasciato: 2 interventi.');
    expect(VOCE_TOLTA).toBe('Filtro della voce tolto: la voce non è più nella risposta coi filtri scelti.');
  });

  it('il filtro per stato restringe l universo: le non rilasciate contano solo con SENZA_STATO (SC-PC_FILTRO_STATO)', () => {
    const ammessa = statiPer('SOSTEGNO', q('stato=AMMESSA'), { nonRilasciate: true });
    expect(ammessa.totale?.totale).toBe(3);
    expect(ammessa.totale?.domandeNonRilasciate).toBe(0);
    const senza = statiPer('SOSTEGNO', q('stato=SENZA_STATO'), { nonRilasciate: true });
    expect([senza.totale?.totale, senza.totale?.domandeNonRilasciate]).toEqual([7, 5]);
  });
});

describe('procedurale: testi, KPI e assenze', () => {
  it('pill del perimetro per le domande (le Unit Amount sono del fisico, le sottofasi uscite il 09/12/2026)', () => {
    expect([pillPerimetro('REGIONALE'), pillPerimetro('ADA'), pillPerimetro(undefined)]).toEqual([
      'Perimetro: regionale',
      'Perimetro: ADA del tuo profilo (solo le domande della tua ADA)',
      null,
    ]);
    expect([perimetroDelle([undefined, 'ADA', 'REGIONALE']), perimetroDelle([undefined])]).toEqual(['ADA', undefined]);
  });

  it('stati vuoti: coi filtri dicono di cambiarli, senza no; col perimetro ADA le domande dicono la propria area', () => {
    expect(testoVuoto('Nessuna domanda di sostegno', true)).toBe('Nessuna domanda di sostegno per i filtri scelti.');
    expect(testoVuoto('Nessuna domanda', false)).toBe('Nessuna domanda.');
    expect(testoVuoto('Nessuna domanda di pagamento CSR-DP', true, 'ADA')).toBe('Nessuna domanda di pagamento CSR-DP nella tua area (perimetro ADA) per i filtri scelti.');
    expect([nellaTuaArea('ADA'), nellaTuaArea('REGIONALE'), nellaTuaArea(undefined)]).toEqual([' nella tua area (perimetro ADA)', '', '']);
  });

  it('nessun intervento: il testo dei wireframe, mai il perimetro ADA (gli interventi sono dati di programma)', () => {
    expect([testoNessunIntervento(true), testoNessunIntervento(false)]).toEqual(['Nessun intervento per i filtri scelti.', 'Nessun intervento.']);
  });

  it('si e no (le assenze brevi sono dell entity importo: tests/lib.test.ts)', () => {
    expect([siNo(true), siNo(false)]).toEqual(['sì', 'no']);
  });

  it('KPI delle ammesse (SC-PC_AMMESSE): senza atto la fonte non attiva in una frase, la quota del contributo solo con i due importi', () => {
    const t = AMMESSE.totale ?? {};
    const kpi = kpiDelleAmmesse(t, { criteri: {}, link: { ammesse: 'elenco-ammesse-panoramica', conAtto: 'elenco-con-atto-panoramica' } });
    expect(kpi.map((k) => [k.etichetta, n(k.valore ?? k.assente ?? '')])).toEqual([
      ['Domande ammesse', '3'],
      ['Domande con atto di concessione', 'Non disponibile: fonte atto di concessione non attiva'],
      // revisione del procedurale del 22/12/2026 (P1): l'importo richiesto ha il suo riquadro, prima del contributo
      ['Importo richiesto', '1.500,00 €'],
      ['Contributo ammesso', '800,00 €'],
    ]);
    expect(kpi[2].nota).toBe('delle domande ammesse: contributo richiesto nelle determine, altrimenti importo richiesto SIAN');
    expect(kpi[0].elenco).toEqual({ id: 'elenco-ammesse-panoramica', punto: { voceProgrammazione: 'AMMESSA', intervento: undefined }, descrizione: 'le domande ammesse' });
    expect(kpi[1].elenco).toBeUndefined();
    // note del 09/12/2026 (P3): la differenza del backend (RF019) dopo la quota; P1 del 22/12/2026: il richiesto non si ripete
    expect(n(kpi[3].nota ?? '')).toBe('53,3 % del richiesto; differenza tra richiesto e ammesso 200,00 €');
    const conAtto = kpiDelleAmmesse(RIGA('SRD01'), { criteri: { stato: ['REVOCATA'] }, link: { ammesse: 'elenco-ammesse-intervento', conAtto: 'elenco-con-atto-intervento' }, intervento: 'SRD01' });
    expect(conAtto[0].elenco).toBeUndefined();
    const atto = kpiDelleAmmesse(ammessePer(q('intervento=SRD01'), { atto: true }).righe?.[0] as RigaAmmesse, { criteri: {}, link: { ammesse: 'elenco-ammesse-intervento', conAtto: 'elenco-con-atto-intervento' }, intervento: 'SRD01' });
    expect(atto[1]).toMatchObject({ valore: '1', elenco: { id: 'elenco-con-atto-intervento', punto: { concessione: true, intervento: 'SRD01' }, descrizione: 'le domande di sostegno con atto di concessione di SRD01' } });
    // la quota solo con entrambi gli importi e il richiesto maggiore di zero; senza niente da dire, nessuna nota
    expect(notaContributoKpi({ valore: null, motivo: 'NON_VALORIZZATO' }, { valore: 3 })).toBe('');
    expect(notaContributoKpi({ valore: 0 }, { valore: 0 })).toBe('');
    expect(kpiDelleAmmesse({ ...t, deltaRichiestoAmmesso: undefined, importoRichiesto: { valore: null, motivo: 'NON_VALORIZZATO' } }, { criteri: {}, link: { ammesse: 'elenco-ammesse-panoramica', conAtto: 'elenco-con-atto-panoramica' } })[3].nota).toBeUndefined();
    expect(kpiInterventi(t)).toMatchObject({ etichetta: 'Interventi attivati', valore: '2 su 3' });
  });

  it('frase della card di sintesi degli stati nella panoramica (scelta D5 del 24/12/2026): con la fonte il numero, senza il motivo (mai 0)', () => {
    const conFonte = SOSTEGNO_NR.totale;
    expect(fraseSintesiStati('SOSTEGNO', conFonte)).toBe(`${conFonte?.totale ?? 0} domande di sostegno, di cui ${conFonte?.domandeNonRilasciate ?? 0} non ancora rilasciate (in compilazione o stampate).`);
    const senza = statiPer('SOSTEGNO', q()).totale;
    expect(fraseSintesiStati('SOSTEGNO', senza)).toMatch(/, di cui non rilasciate: non disponibile \(fonte non attiva\)\.$/);
    const pagamento = statiPer('PAGAMENTO', q()).totale;
    expect(fraseSintesiStati('PAGAMENTO', pagamento)).toBe(`${pagamento?.totale ?? 0} domande di pagamento (CSR-DP), di cui non rilasciate: non disponibile (fonte non attiva); le domande SIGC non hanno questi stati.`);
    expect(fraseSintesiStati('PAGAMENTO', { voci: [], altriStati: [], totale: 1, domandeNonRilasciate: 0, senzaStato: 0 })).toBe('1 domanda di pagamento (CSR-DP), di cui 0 non ancora rilasciate; le domande SIGC non hanno questi stati.');
  });

  it('KPI degli stati e del dettaglio: domande e di cui non rilasciate, la regola del filtro per stato', () => {
    expect(kpiDegliStati(SOSTEGNO_NR.totale, 'SOSTEGNO', false).map((k) => [k.etichetta, k.valore])).toEqual([
      ['Domande di sostegno', '10'],
      ['Di cui non rilasciate', '5'],
    ]);
    expect(kpiDegliStati(PAGAMENTO.totale, 'PAGAMENTO', true)[1].nota).toMatch(/^non ancora nell'elenco operativo\. Con il filtro per stato area programmazione/);
    expect(kpiDegliStati(PAGAMENTO.totale, 'PAGAMENTO', false)[0].nota).toBe('CSR-DP: voci, altri stati e domande non rilasciate comprese');
    // col filtro anno le non rilasciate non si contano: il di cui lo dice (D-04 Rev. 7, motivoNonRilasciate)
    expect(kpiDegliStati(SOSTEGNO_NR.totale, 'SOSTEGNO', true, 'NON_FILTRABILE_PER_ANNO')[1].nota).toBe("con il filtro Anno di raccolta non si contano: non hanno l'anno");
    expect(kpiDegliStati(SOSTEGNO_NR.totale, 'SOSTEGNO', false, null)[1].nota).toBe("in compilazione o stampate, non ancora nell'elenco operativo");
    const sostegno = SOSTEGNO_NR.righe?.[1]?.stati;
    const pagamento = PAGAMENTO.righe?.[1]?.stati;
    expect(kpiDomandeDellIntervento(sostegno, pagamento)).toMatchObject({ etichetta: 'Domande di sostegno', valore: '9', nota: 'di cui non rilasciate 5; domande di pagamento 3' });
    expect(kpiDomandeDellIntervento(undefined, pagamento)).toMatchObject({ etichetta: 'Domande di pagamento', valore: '3', nota: 'di cui non rilasciate 0' });
    expect(kpiDomandeDellIntervento(sostegno, undefined)?.nota).toBe('di cui non rilasciate 5');
    expect(kpiDomandeDellIntervento(undefined, undefined)).toBeNull();
  });
});

describe('procedurale: riepilogo per intervento (SC-PC_RIEPILOGO) e dettaglio dell intervento', () => {
  it('sezioni, colonne delle voci dal totale, valori della riga, righe col codice', () => {
    expect(Object.values(TITOLI_SEZIONI)).toEqual(['Domande ammesse', 'Area programmazione', 'Sostegno', 'Pagamento']);
    const riga = RIEPILOGO.righe?.[1];
    expect(distribuzioneDi(riga, 'pagamento')?.totale).toBe(3);
    expect(distribuzioneDi(RIEPILOGO.totale, 'area')?.senzaStato).toBe(3);
    expect(distribuzioneDi(undefined, 'sostegno')).toBeUndefined();
    expect(colonneVoci(RIEPILOGO.totale, 'pagamento').map((c) => [c.chiave, c.titolo, c.nomeEsteso])).toEqual([
      ['pagamento:IN_COMPILAZIONE', 'In compilazione', 'In compilazione (Pagamento)'],
      ['pagamento:RILASCIATO', 'Rilasciato', 'Rilasciato (Pagamento)'],
      ['pagamento:PROPOSTA_DA_REVISIONARE', 'Da revisionare', 'Da revisionare (Pagamento)'],
      ['pagamento:PROPOSTA_AUTORIZZAZIONE_ENTE', 'Autorizzazione ente', 'Autorizzazione ente (Pagamento)'],
      ['pagamento:FINANZIATO', 'Finanziato', 'Finanziato (Pagamento)'],
    ]);
    expect([domandeDellaVoce(riga?.statiSostegno, 'RILASCIATO'), domandeDellaVoce(riga?.statiSostegno, 'IN_COMPILAZIONE'), domandeDellaVoce(undefined, 'X')]).toEqual([2, null, null]);
    // la voce della colonna porta motivo e fonte della voce senza fonte, nella riga e nel totale
    expect(voceDellaColonna(RIEPILOGO.totale, 'pagamento', 'IN_COMPILAZIONE')).toMatchObject({ domande: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'DOMANDE_IN_COMPILAZIONE' });
    expect([voceDellaColonna(riga, 'sostegno', 'RILASCIATO')?.domande, voceDellaColonna(undefined, 'area', 'AMMESSA')]).toEqual([2, undefined]);
    expect(righeRiepilogo(RIEPILOGO).map(codiceDellaRiga)).toEqual(['SRA01', 'SRD01', 'SRD02']);
    expect(righeRiepilogo({ righe: [{}] })).toEqual([]);
    expect([testoConNonRilasciate(riga?.statiSostegno), testoConNonRilasciate(undefined)]).toEqual(['3, di cui non rilasciate 0', '-']);
    expect([senzaStatoDi(riga), senzaStatoDi(RIEPILOGO.totale), senzaStatoDi(undefined)]).toEqual([3, 3, null]);
  });

  it('testata, badge, titolo del documento, schede per grant nell ordine del wireframe, scheda attiva, senza domande', () => {
    expect([titoloIntervento('SRD01', 'Investimenti'), titoloIntervento('SRD01', undefined), sopratitoloIntervento('SRD01'), titoloDocumentoIntervento('SRD01')]).toEqual([
      'SRD01 - Investimenti',
      'Intervento SRD01',
      'Intervento SRD01 - procedurale',
      'Intervento SRD01 - Procedurale',
    ]);
    expect(badgeIntervento(RIGA('SRD01'))).toEqual(['Perimetro: SIGC no', 'Attivato: sì']);
    expect(badgeIntervento(RIGA('SRD02'))).toEqual(['Perimetro: non valorizzato', 'Attivato: no']);
    expect(badgeIntervento(undefined)).toEqual([]);
    // la scheda Unit Amount e' uscita col riallineamento degli ambiti del 29/10/2026 (TX-0030 al fisico), la scheda
    // Sottofasi con le note del 09/12/2026 (P6)
    expect(Object.values(TITOLI_SCHEDE)).toEqual(['Stati delle domande', 'Area programmazione']);
    expect(schedeVisibili(() => true)).toEqual(['stati', 'area']);
    expect(schedeVisibili((l) => l === 'statiPagamento' || l === 'riepilogo')).toEqual(['stati', 'area']);
    expect([schedaAttiva(['stati', 'area'], 'area'), schedaAttiva(['stati'], 'area'), schedaAttiva(['stati', 'area'], null), schedaAttiva([], null)]).toEqual(['area', 'stati', 'stati', undefined]);
    const zero = ammessePer(q('intervento=SRD02')).righe?.[0];
    expect(senzaDomandeDellIntervento(zero, statiPer('SOSTEGNO', q('intervento=SRD02')).righe?.[0]?.stati, undefined)).toBe(true);
    expect(senzaDomandeDellIntervento(RIGA('SRD01'), undefined, undefined)).toBe(false);
    expect(senzaDomandeDellIntervento(undefined, undefined, undefined)).toBe(false);
    expect(SENZA_DATI).toMatch(/^Nessun dato per questo intervento nei report procedurali/);
  });

  it('nessuna domanda e barra senza stato: col perimetro ADA dicono la propria area (la regola di testoVuoto)', () => {
    expect([testoNessunaDomanda('SRD01', false, 'REGIONALE'), testoNessunaDomanda('SRD01', true, undefined)]).toEqual([
      'Nessuna domanda di SRD01 nei report procedurali.',
      'Nessuna domanda di SRD01 per lo stato area programmazione scelto.',
    ]);
    expect([testoNessunaDomanda('SRD01', false, 'ADA'), testoNessunaDomanda('SRD01', true, 'ADA')]).toEqual([
      'Nessuna domanda di SRD01 nella tua area (perimetro ADA).',
      'Nessuna domanda di SRD01 nella tua area (perimetro ADA) per lo stato area programmazione scelto.',
    ]);
    expect([testoSenzaStato('REGIONALE'), testoSenzaStato('ADA')]).toEqual(["Nessun filtro per stato: tutte le domande dell'intervento", "Nessun filtro per stato: tutte le domande dell'intervento nella tua ADA"]);
  });
});

describe('procedurale: builder dei grafici (tabella equivalente, valori assenti omessi e dichiarati)', () => {
  const serie = (o: unknown) => (o as { series: BarSeriesOption[] }).series;
  const descrizione = (o: unknown) => n((o as { aria: { label: { description: string } } }).aria.label.description);

  it('stati: barre orizzontali impilate rilasciate e non rilasciate (col tratteggio); In compilazione omessa e dichiarata', () => {
    const voci = vociDegliStati(SOSTEGNO_NR.righe?.[1]?.stati).filter((v) => (v.domande ?? 0) > 0);
    const g = graficoStati(voci, { titolo: 'Domande di sostegno per stato', caption: 'Domande di sostegno per stato', voce: 'Stato' }, { domande: 9, nonRilasciate: 5 });
    const [ril, nonRil] = serie(g.opzioni);
    expect(ril.data?.[1]).toEqual({ value: 1, name: 'Stampato', codice: 'STAMPATO', dettaglio: 'Stampato: 1 rilasciate' });
    expect((nonRil.itemStyle as { decal?: unknown }).decal).toBeTruthy();
    expect(descrizione(g.opzioni)).toBe('Domande di sostegno per stato: barre orizzontali impilate delle domande rilasciate e non ancora rilasciate per 4 stati: In compilazione 2 (di cui 2 non rilasciate), Stampato 4 (di cui 3 non rilasciate), Rilasciato 2, Istruttoria con esito positivo su tutte le misure 1.');
    expect(g.tabella.righe.at(-1)).toEqual(['Totale', '9', '5']);
    // l'asse e la griglia comuni delle barre orizzontali del kit (review H6), senza containLabel deprecato
    const o = g.opzioni as { yAxis: unknown; grid: unknown };
    expect([o.yAxis, o.grid]).toEqual([asseCategorieOrizzontale(voci.map((v) => v.etichetta)), GRIGLIA_CON_ETICHETTE]);
    const senza = graficoStati(vociDegliStati(SOSTEGNO.totale), { titolo: 'T', caption: 'C', voce: 'Stato' });
    expect(senza.omessi).toEqual(['In compilazione: non disponibile (fonte domande in compilazione non attiva)']);
    expect(senza.tabella.righe[0]).toEqual(['In compilazione', 'non disponibile (fonte domande in compilazione non attiva)', 'non disponibile']);
    expect(graficoStati([vociDegliStati(SOSTEGNO.totale)[0]], { titolo: 'T', caption: 'C', voce: 'Stato' }).motivoAssenza).toBe('nessuno stato con le domande');
    expect(tabellaStati([], { titolo: 'T', caption: 'C', voce: 'Voce' })).toEqual({ caption: 'C', colonne: ['Voce', 'Domande', 'Di cui non rilasciate'], righe: [] });
    expect([testoDomande(vociDegliStati(SOSTEGNO.totale)[3]), testoNonRilasciate(vociDegliStati(SOSTEGNO.totale)[0])]).toEqual(['2', 'non disponibile']);
  });

  it('stato area programmazione: barre orizzontali con la chiave della voce, il totale nella tabella', () => {
    const g = graficoArea(vociDellArea(RIEPILOGO.totale?.statiAreaProgrammazione), 'Domande per stato area programmazione', 7);
    expect(serie(g.opzioni)[0].data?.[2]).toEqual({ value: 3, name: 'Ammessa', codice: 'AMMESSA', dettaglio: 'Ammessa: 3' });
    expect(g.tabella.righe.at(-1)).toEqual(['Totale', '7']);
    expect((g.opzioni as { grid: unknown }).grid).toBe(GRIGLIA_CON_ETICHETTE);
    expect(graficoArea([], 'T').motivoAssenza).toBe('nessuna domanda per stato area programmazione');
  });

  it('importi e ammesse con atto per intervento: assenze dichiarate; senza la fonte dell atto la seconda serie omessa una volta', () => {
    const righe = AMMESSE.righe ?? [];
    const importi = graficoImporti(righe, 'Importo richiesto e contributo ammesso per intervento');
    expect(importi.omessi).toEqual([
      'SRA01, importo richiesto: non valorizzato (il dato non è presente nella fonte)',
      'SRA01, contributo ammesso: non valorizzato (il dato non è presente nella fonte)',
      'SRA01, differenza tra richiesto e ammesso: non valorizzato (il dato non è presente nella fonte)',
    ]);
    // note del 09/12/2026 (P3): la terza serie e la colonna della differenza (S1: 1000 - 800; S2 senza ammesso non entra)
    expect(n(importi.tabella.righe[1].join('|'))).toBe('SRD01|1.500,00 €|800,00 €|200,00 €');
    expect(importi.tabella.colonne).toEqual(['Intervento', 'Importo richiesto', 'Contributo ammesso', 'Differenza tra richiesto e ammesso']);
    expect(n(testoImporto({ valore: 300 }))).toBe('300,00 €');
    const atto = graficoAmmesseConAtto(righe, 'Domande ammesse e con atto di concessione per intervento');
    expect(serie(atto.opzioni).map((s) => s.name)).toEqual(['Domande ammesse']);
    expect(atto.omessi).toEqual(['Domande con atto di concessione: non disponibile (fonte atto di concessione non attiva) per tutti gli interventi']);
    expect(atto.tabella.righe[1]).toEqual(['SRD01', '2', 'non disponibile (fonte atto di concessione non attiva)']);
    expect(attoSenzaFonte(righe)).toBe(true);
    expect(attoSenzaFonte([])).toBe(false);
    const conAtto = graficoAmmesseConAtto(ammessePer(q(), { atto: true }).righe ?? [], 'T');
    expect(serie(conAtto.opzioni).map((s) => s.name)).toEqual(['Domande ammesse', 'Con atto di concessione']);
    expect(MISURA_DOMANDE.descrizione).toBe('numeri di domande');
  });

  it('riepilogo: barre raggruppate di sostegno, pagamento CSR-DP e ammesse per intervento', () => {
    const g = graficoRiepilogo(RIEPILOGO.righe ?? [], 'Domande per intervento');
    expect(serie(g.opzioni).map((s) => s.name)).toEqual(['Domande di sostegno', 'Domande di pagamento CSR-DP', 'Domande ammesse']);
    expect(g.tabella.righe).toEqual([
      ['SRA01', '1', '0', '1'],
      ['SRD01', '3', '3', '2'],
      ['SRD02', '0', '0', '0'],
    ]);
    expect(graficoRiepilogo([{}], 'T').motivoAssenza).toBe('nessun intervento');
  });

});

describe('RF026 e RF027: card della Home coi numeri della panoramica (OP-PR-10, decisione dell utente del 26/10/2026)', () => {
  const senzaFiltri = new URLSearchParams();

  it('domande ammesse, contributo e interventi attivati sul perimetro ufficiale, come i KPI della panoramica', () => {
    const d = ammessePer(senzaFiltri);
    const a = anteprimaAmmesse(d);
    // SRA01 ha una domanda ammessa senza contributo: il totale del backend (800) non la comprende e la nota lo dice (D1)
    expect(a).toEqual({ domandeAmmesse: 3, contributo: { valore: 800, nota: 'Manca il contributo di 1 intervento (SRA01).' }, interventi: { attivati: 2, perimetroUfficiale: 3, quota: 66.7 } });
    expect(a && testoInterventi(a.interventi)).toBe('2 su 3 (66,7 %)');
    // lo stesso "n su m" del KPI Interventi attivati della panoramica
    expect(d.totale && kpiInterventi(d.totale).valore).toBe('2 su 3');
  });

  it('contributo assente: la sua frase, mai uno 0; senza i totali nessun numero; perimetro ufficiale vuoto: nessuna quota', () => {
    const base: Ammesse = ammessePer(senzaFiltri);
    const senzaFonte = anteprimaAmmesse({ ...base, totale: { ...base.totale, contributoAmmesso: { valore: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'ATTO_CONCESSIONE' } } });
    expect(senzaFonte?.contributo).toEqual({ valore: null, motivo: 'Non disponibile: fonte atto di concessione non attiva' });
    expect(anteprimaAmmesse({ ...base, totale: undefined })).toBeNull();
    const vuoto = anteprimaAmmesse({ ...base, totale: { ...base.totale, interventiAttivati: 0, interventiPerimetroUfficiale: 0 } });
    expect(vuoto?.interventi.quota).toBeNull();
    expect(vuoto && testoInterventi(vuoto.interventi)).toBe('0 su 0');
  });

  it('domande di sostegno: il totale di TX-0027, non rilasciate comprese; senza totale nessun numero', () => {
    expect(domandeDiSostegno(statiPer('SOSTEGNO', senzaFiltri))).toBe(4);
    expect(domandeDiSostegno(statiPer('SOSTEGNO', senzaFiltri, { nonRilasciate: true }))).toBe(10);
    expect(domandeDiSostegno({})).toBeNull();
  });

  it('col perimetro ADA le etichette sono dell area del profilo; il perimetro ufficiale resta del programma', () => {
    expect(etichetteAnteprima('ADA')).toEqual({
      ammesse: 'Domande ammesse della tua area',
      contributo: 'Contributo ammesso della tua area',
      interventi: 'Interventi attivati con domande della tua area',
      sostegno: 'Domande di sostegno della tua area',
    });
    expect(etichetteAnteprima('REGIONALE')).toEqual({ ammesse: 'Domande ammesse', contributo: 'Contributo ammesso', interventi: 'Interventi attivati', sostegno: 'Domande di sostegno' });
  });
});

describe('RF026: contributo ammesso con interventi senza contributo (decisione D1 dell utente del 26/10/2026)', () => {
  const senzaFiltri = new URLSearchParams();
  const link = { ammesse: 'elenco-ammesse-panoramica', conAtto: 'elenco-con-atto-panoramica' } as const;

  it('gli interventi con domande ammesse e contributo assente, non quelli senza ammesse', () => {
    const d = ammessePer(senzaFiltri);
    expect(interventiSenzaContributo(d.righe ?? [])).toEqual(['SRA01']);
    // SRD02 non ha domande: contributo 0, non e' una mancanza
    expect((d.righe ?? []).find((r) => r.codiceIntervento === 'SRD02')?.contributoAmmesso.valore).toBe(0);
    expect(testoSenzaContributo([])).toBe('');
    expect(testoSenzaContributo(['SRA01', 'SRA02'])).toBe('manca il contributo di 2 interventi (SRA01, SRA02)');
    // oltre tre interventi solo il numero
    expect(testoSenzaContributo(['A', 'B', 'C', 'D'])).toBe('manca il contributo di 4 interventi');
  });

  it('la nota del KPI Contributo della panoramica aggiunge gli interventi senza contributo; senza, resta quella di prima', () => {
    const d = ammessePer(senzaFiltri);
    const totale = d.totale ?? {};
    const contributo = (senzaContributo?: readonly string[]) => kpiDelleAmmesse(totale, { criteri: {}, link, senzaContributo }).find((k) => k.chiave === 'contributo');
    const prima = notaContributoKpi(totale.importoRichiesto, totale.contributoAmmesso, totale.deltaRichiestoAmmesso);
    expect(contributo()?.nota).toBe(prima);
    expect(contributo([])?.nota).toBe(prima);
    expect(contributo(interventiSenzaContributo(d.righe ?? []))?.nota).toBe(`${prima}; manca il contributo di 1 intervento (SRA01)`);
  });

  it('la card non mette la nota quando ogni intervento con domande ammesse ha il contributo', () => {
    const d: Ammesse = ammessePer(senzaFiltri);
    const righe = (d.righe ?? []).map((r) => (r.contributoAmmesso.valore == null ? { ...r, contributoAmmesso: { valore: 100, motivo: null, fonte: null } } : r));
    expect(anteprimaAmmesse({ ...d, righe })?.contributo).toEqual({ valore: 800 });
  });
});

// le determine di una domanda (TX-0020) sono del procedurale dal 29/10/2026: gli stessi casi del fisico, con la route nuova
describe('RF020: determine di una domanda (codice, link e testi)', () => {
  it('codice del percorso: assente, valido o non valido (nessuna lettura)', () => {
    expect(codiceDalPercorso(undefined)).toEqual({ stato: 'assente' });
    expect(codiceDalPercorso('')).toEqual({ stato: 'assente' });
    expect(codiceDalPercorso('54810769585')).toEqual({ stato: 'valido', codice: '54810769585' });
    expect(codiceDalPercorso('5481A')).toEqual({ stato: 'non-valido' });
  });

  it('modulo di ricerca: le sole cifre, almeno una e al piu 30', () => {
    expect(soloCifre(' 5481-0769 585 ')).toBe('54810769585');
    expect(codiceDaCercare(' 5481 0769585')).toEqual({ codice: '54810769585' });
    expect(codiceDaCercare('abc')).toEqual({ errore: 'Scrivi il codice a barre della domanda: contano solo le cifre.' });
    expect(codiceDaCercare('1'.repeat(MAX_CIFRE + 1))).toEqual({ errore: 'Il codice a barre ha al più 30 cifre: ne hai scritte 31.' });
  });

  it('link cerca-domanda (stessa route, nel procedurale) e scheda-domanda (elenco operativo, col grant e domanda non chiusa)', () => {
    expect(percorsoDetermine()).toBe('/procedurale/determine');
    expect(percorsoDetermine('54810769585')).toBe('/procedurale/determine/54810769585');
    expect(percorsoSchedaDellaDomanda(DETERMINE, true)).toBe('/elenco-operativo/domande/PAGAMENTO/54810769585');
    expect(percorsoSchedaDellaDomanda(DETERMINE, false)).toBeNull();
    expect(percorsoSchedaDellaDomanda(DETERMINE_CHIUSA, true)).toBeNull();
  });

  it('testata (P8 del 22/12/2026): tipo, "non più negli scarichi" solo se serve, determine valide, perimetro in testo', () => {
    expect(testoTipoDomanda('SOSTEGNO')).toBe('Domanda di sostegno');
    expect(badgeDetermine(DETERMINE)).toEqual(['Domanda di pagamento', '3 determine valide', 'Perimetro: regionale']);
    expect(badgeDetermine(DETERMINE_CHIUSA)).toEqual(['Domanda di pagamento', 'Domanda non più negli scarichi SIAN', '1 determina valida', 'Perimetro: regionale']);
    expect(badgeDetermine({ ...DETERMINE_NESSUNA, perimetro: 'ADA' })).toEqual(['Domanda di pagamento', '0 determine valide', 'Perimetro: ADA, domande della tua area']);
    // nessun termine tecnico nei testi (P8): niente "riga aperta", "corrente", "domanda corrente"
    expect([DETERMINE, DETERMINE_CHIUSA, DETERMINE_SCHEDE].flatMap(badgeDetermine).join(' ')).not.toMatch(/riga aperta|corrente/i);
    expect(sopratitoloDetermine(DETERMINE)).toBe('Domanda di pagamento 54810769585 - fonte delle informazioni');
    expect(titoloDetermine('54810769585')).toBe('Determine della domanda 54810769585');
  });

  it('card (P8, D-13): badge della tipologia in testo, stato in parole, sottotitolo della determina attuale', () => {
    const det = (tipologia: Determina['tipologia'], statoAssegnato: string | null = null) => ({ tipologia, statoAssegnato });
    expect(
      (['PRESENTAZIONE', 'ISTRUTTORIA', 'PRESENTAZIONE_E_ISTRUTTORIA', 'AMMISSIBILITA', 'ALTRO_ATTO'] as const).map((t) => badgeTipologia(det(t, 'AMMESSA'))),
    ).toEqual(['Determina di presentazione', 'Determina di istruttoria', 'Determina di presentazione e istruttoria', 'Determina di ammissibilità', 'Altro atto: ammessa']);
    expect(badgeTipologia(det('ALTRO_ATTO'))).toBe('Altro atto');
    expect(badgeTipologia(det('ALTRO_ATTO', 'ANNULLATA SU SIAN'))).toBe('Altro atto: annullata su SIAN');
    expect([statoInParole('DECADENZA PARZIALE'), statoInParole('RETTIFICATA/SOSTITUITA'), statoInParole('NON_AMMISSIBILE')]).toEqual(['decadenza parziale', 'rettificata/sostituita', 'non ammissibile']);
    const [g5, g4] = DETERMINE_SCHEDE.elenco;
    expect(notaDeterminaAttuale(g5)).toBe('del 01/10/2025, altro atto (decadenza parziale): la più recente (data, poi codice)');
    expect(notaDeterminaAttuale(g4)).toBe('del 14/07/2025, determina di ammissibilità: la più recente (data, poi codice)');
    expect(titoloCardDetermina(g5)).toBe('G01005 del 01/10/2025');
    expect(testoNessunaDeterminaValida('54810769585')).toBe('Nessuna determina valida per la domanda 54810769585: la domanda non è in nessuna determina caricata, o le sue righe sono state ritirate.');
  });

  it('campi della card secondo la tipologia; le assenze in testo, diverse per la determina e per la domanda', () => {
    const n = (s: string) => s.replace(/\u00a0/g, ' ');
    const campi = (i: number, d: Pick<Determine, 'protocolloAgea' | 'dataPresentazione'> = DETERMINE_SCHEDE) => campiDellaCard(DETERMINE_SCHEDE.elenco[i], d).map((c) => `${c.termine}: ${n(c.valore)}`);
    expect(campi(4)).toEqual(['Data di presentazione: 25/10/2024', 'Protocollo AGEA: AGEA.ASR.2024.1500770', 'Importo richiesto: 30.000,00 €']);
    expect(campi(2)).toEqual(['Importo richiesto: 30.000,00 €', 'Responsabile del procedimento: ROSSI MARIO', 'ADA di riferimento: ADA01']);
    expect(campi(3)).toEqual(['Data di presentazione: 25/10/2024', 'Protocollo AGEA: AGEA.ASR.2024.1500770', 'Importo richiesto: 30.000,00 €', "Responsabile del procedimento (incaricato dell'istruttoria): ROSSI MARIO"]);
    expect(campi(1)).toEqual(['Esito istruttorio: Ammessa', 'Importo richiesto: 30.000,00 €', 'Importo ammesso: 28.500,00 €']);
    expect(campi(0)).toEqual(['Stato assegnato alla domanda: Decadenza parziale', 'Importo richiesto: 30.000,00 €', 'Importo ammesso: 20.000,00 €']);
    // senza protocollo e data (domanda di pagamento): "non disponibile"; senza importi, responsabile, ADA o stato: "non indicato nella determina"
    const senza = { protocolloAgea: { valore: null, motivo: 'NON_VALORIZZATO' }, dataPresentazione: { valore: null, motivo: 'NON_VALORIZZATO' } };
    expect(campi(4, senza).slice(0, 2)).toEqual(['Data di presentazione: non disponibile', 'Protocollo AGEA: non disponibile']);
    const vuota = { ...DETERMINE_SCHEDE.elenco[2], contributoRichiesto: { valore: null, motivo: 'NON_VALORIZZATO' }, responsabileProcedimento: null, adaRiferimento: ' ', statoAssegnato: null };
    expect(campiDellaCard(vuota, senza).map((c) => c.valore)).toEqual(['non indicato nella determina', 'non indicato nella determina', 'non indicato nella determina']);
    expect(campiDellaCard({ ...vuota, tipologia: 'ALTRO_ATTO' }, senza)[0].valore).toBe('non indicato nella determina');
    // "Da questa determina la domanda prende": solo se ne prende qualcosa
    expect([testoDaQuestaDetermina({ fonteStatoAreaProgrammazione: true, fonteComparto: true }), testoDaQuestaDetermina({ fonteStatoAreaProgrammazione: false, fonteComparto: true }), testoDaQuestaDetermina({ fonteStatoAreaProgrammazione: false, fonteComparto: false })]).toEqual(['lo stato area programmazione e il comparto', 'il comparto', null]);
  });

  it('perimetro (scelta 2 del dossier): regionale, oppure ADA con le sole domande della propria area', () => {
    expect(badgePerimetro('REGIONALE')).toBe('Perimetro: regionale');
    expect(badgePerimetro('ADA')).toBe('Perimetro: ADA, domande della tua area');
  });

  it('domanda non trovata (scelta 3 del dossier): un solo messaggio, inesistente o fuori dal perimetro del profilo ADA', () => {
    expect(messaggioDomandaNonTrovata('99999999999')).toBe('Domanda non trovata: nessuna domanda con il codice a barre 99999999999 fra quelle che puoi consultare.');
    // il testo non nomina il perimetro: non distingue i due casi e vale anche per i profili regionali
    expect(messaggioDomandaNonTrovata('1')).not.toMatch(/perimetro|ADA|area/i);
  });

  it('determina corrente, fonti dei campi (la piu recente che li valorizza) e si/no in testo', () => {
    expect(DETERMINE.elenco.map((d) => eCorrente(d, DETERMINE.corrente))).toEqual([true, false, false]);
    expect(eCorrente(DETERMINE.elenco[0], DETERMINE_NESSUNA.corrente)).toBe(false);
    expect(fonteDi(DETERMINE.elenco, 'fonteStatoAreaProgrammazione')?.codice).toBe('G00001');
    expect(fonteDi(DETERMINE.elenco, 'fonteComparto')?.codice).toBe('G00002');
    expect(fonteDi(DETERMINE_NESSUNA.elenco, 'fonteComparto')).toBeUndefined();
    // un solo siNo nella lib (review step9 PRO-03), col sì facoltativo della colonna della corrente
    expect(siNo(true, 'sì, corrente')).toBe('sì, corrente');
    expect(siNo(false, 'sì, corrente')).toBe('no');
  });

  // decisione D1 dell'utente del 30/10/2026 (review step9 EO-01), SC-PC_DETERMINA_TIPO: dalla scheda SOSTEGNO 34810022870
  // TX-0020 risponde con la PAGAMENTO
  it('domanda dell altro tipo: avviso solo con un tipo di partenza diverso da quello della risposta, e il link scheda-di-partenza', () => {
    expect(tipoDiPartenzaDiverso('SOSTEGNO', DETERMINE_TIPO)).toBe('SOSTEGNO');
    expect(tipoDiPartenzaDiverso('PAGAMENTO', DETERMINE_TIPO)).toBeNull();
    expect(tipoDiPartenzaDiverso(null, DETERMINE_TIPO)).toBeNull();
    expect(tipoDiPartenzaDiverso('SOSTEGNO', undefined)).toBeNull();
    // testo neutro, vero anche quando la domanda di partenza non ha determine aperte (decisione D4 del 30/10/2026)
    expect(messaggioAltroTipo('34810022870', 'PAGAMENTO', 'SOSTEGNO')).toBe(
      'Il codice a barre 34810022870 è anche di una domanda di pagamento: questa pagina mostra quella domanda, non la domanda di sostegno da cui arrivi.',
    );
    expect(messaggioAltroTipo('1', 'SOSTEGNO', 'PAGAMENTO')).toBe('Il codice a barre 1 è anche di una domanda di sostegno: questa pagina mostra quella domanda, non la domanda di pagamento da cui arrivi.');
    expect(testoSchedaDiPartenza('SOSTEGNO')).toBe('Apri la scheda della domanda di sostegno, scheda Determine');
    expect(percorsoSchedaDiPartenza('SOSTEGNO', '34810022870', true)).toBe('/elenco-operativo/domande/SOSTEGNO/34810022870');
    expect(percorsoSchedaDiPartenza('SOSTEGNO', '34810022870', false)).toBeNull();
    expect(percorsoSchedaDiPartenza('SOSTEGNO', '3481A', true)).toBeNull();
    // il link apre la scheda della domanda sulla scheda Determine, come promette il suo testo
    expect(ARRIVO_SU_DETERMINE).toEqual({ schedaIniziale: 'determine' });
  });
});
