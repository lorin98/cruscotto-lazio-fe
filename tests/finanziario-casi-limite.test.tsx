import { describe, expect, it } from 'vitest';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { server } from '../src/shared/api/mock/server';
import { trovaCard } from '../src/shared/testing/card-grafico';
import { graficiVivi } from '../src/shared/testing/grafico-finto';
import { rispondi } from '../src/shared/testing/msw';
import { renderConQuery } from '../src/shared/testing/render';
import {
  AvanzamentoReport,
  DettaglioIntervento,
  DomandeReport,
  DotazioneReport,
  PannelloFiltri,
  Panoramica,
  RiepilogoReport,
  RiservaReport,
  SigcReport,
  UltimoAggiornamento,
} from '../src/features/finanziario';
import type { Filtri } from '../src/features/finanziario';
import * as F from '../src/features/finanziario/testing/fixture';
import { senzaLinkElenco } from '../src/features/finanziario/testing/tabelle';
import { tabellaDelRiepilogo } from '../src/features/finanziario/testing/riepilogo';

// Casi limite dei DTO (tutti i campi sono opzionali nella spec): liste vuote, campi assenti o null, voci incomplete,
// legame delle azioni attivo. Regola trasversale: un dato assente non diventa mai uno zero ne' una cella vuota.
const nessunaAzione = () => {};
const testo = (s: string | null | undefined) => (s ?? '').replace(/\s/g, ' ');
const ruolo = (el: HTMLElement) => el.closest('[role]')?.getAttribute('role');
const euro = (valore: number) => ({ valore, motivo: null, fonte: null });
const ZERO = euro(0);
const VUOTO_SIGC = 'Nessuna domanda SIGC per i filtri scelti. Modifica i filtri.';
const NON_DISPONIBILE_GRAFICO = /^Grafico non disponibile: /;

// Router in memoria (come shared/testing/render-pagina.tsx) per i componenti che navigano o hanno link.
function conRouter(ui: ReactElement) {
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: ['/prova'] });
  return { ...renderConQuery(<RouterProvider router={router} />), router };
}
const titoloGrafico = (g: { el: HTMLElement }) => g.el.closest('section')?.querySelector('h2, h3')?.textContent;
const valoreKpi = (nome: string) => testo(screen.getByRole('region', { name: nome }).querySelector('.ui-kpi__valore')?.textContent);
const notaKpi = (nome: string) => testo(screen.getByRole('region', { name: nome }).querySelector('.ui-kpi__nota')?.textContent);
// il valore della voce, senza il link di drill-down verso l'elenco operativo che la cella puo' portare (senzaLinkElenco)
const valoreDi = (tabella: HTMLElement, voce: string) => testo(senzaLinkElenco(within(tabella).getByRole('rowheader', { name: voce }).nextElementSibling));
/** Le quattro colonne in piu' del riepilogo, nascoste all'apertura dal 04/11/2026: si mostrano dal selettore Colonne. */
async function mostraColonneInPiu() {
  await userEvent.click(screen.getByText('Colonne'));
  for (const nome of ['di cui stimato', 'Pagamenti lordi', 'Rettifiche', 'Con rettifiche']) await userEvent.click(screen.getByRole('checkbox', { name: nome }));
}
const intestazioni = (tabella: HTMLElement) => within(tabella).getAllByRole('columnheader').map((c) => c.textContent?.replace(/[▲▼↕]/g, ''));
// Cella di una tabella interattiva: la riga per nome (l'etichetta della riga apribile), la colonna per intestazione.
function cella(tabella: HTMLElement, riga: string, colonna: string) {
  const indice = intestazioni(tabella).indexOf(colonna);
  return testo((within(tabella).getByRole('row', { name: riga }) as HTMLTableRowElement).cells[indice].textContent);
}
const NON_VALORIZZATO = { valore: null, motivo: 'NON_VALORIZZATO', fonte: null };
const FUORI_PERIMETRO = { valore: null, motivo: 'FUORI_PERIMETRO', fonte: null };

describe('PannelloFiltri: casi limite', () => {
  function Aperto({ valori, onApplica }: { valori: Filtri; onApplica: (f: Filtri) => void }) {
    const [aperto, setAperto] = useState(true);
    return <PannelloFiltri aperto={aperto} valori={valori} onApplica={onApplica} onChiudi={() => setAperto(false)} />;
  }

  it("con il legame delle azioni portanti il filtro e attivo, la scelta dall'indirizzo resta e si applica", async () => {
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, legameAzioniDisponibile: true }));
    const applicati: Filtri[] = [];
    renderConQuery(<Aperto valori={{ azione: ['1'] }} onApplica={(f) => applicati.push(f)} />);
    const azione = (await screen.findByRole('checkbox', { name: '1 Azione portante di prova' })) as HTMLInputElement;
    expect((screen.getByRole('group', { name: 'Azione portante' }) as HTMLFieldSetElement).disabled).toBe(false);
    expect(azione.checked).toBe(true);
    expect(screen.queryByText(/Non disponibile finché nessun intervento/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Applica i filtri' }));
    expect(applicati).toEqual([{ azione: ['1'] }]);
  });

  it('senza interventi in programmazione: stato vuoto informativo (status), niente caselle', async () => {
    server.use(rispondi('/api/finanziario/filtri', { legameAzioniDisponibile: false }));
    renderConQuery(<Aperto valori={{}} onApplica={nessunaAzione} />);
    expect(ruolo(await screen.findByText('Nessun intervento in programmazione: i filtri non sono disponibili.'))).toBe('status');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('voci senza chiave scartate, voci senza descrizione mostrano il codice; liste assenti senza scelte', async () => {
    server.use(rispondi('/api/finanziario/filtri', { interventi: [{ chiave: 'SRA01' }, { descrizione: 'senza chiave' }], obiettiviSpecifici: [{ chiave: 'SO4', descrizione: null }] }));
    renderConQuery(<Aperto valori={{}} onApplica={nessunaAzione} />);
    await screen.findByRole('checkbox', { name: 'SRA01' });
    // la casella dell'intervento e quella della sua famiglia (revisioni del 24/12/2026, F1)
    expect(within(screen.getByRole('group', { name: 'Intervento' })).getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: 'Tutta la famiglia SRA (1 intervento)' })).toBeTruthy();
    expect(screen.queryByText('senza chiave')).toBeNull();
    expect(within(screen.getByRole('group', { name: 'Obiettivo specifico (OS)' })).getByRole('button').textContent).toBe('SO4');
    expect(within(screen.getByRole('group', { name: 'Obiettivo di policy (OP)' })).queryAllByRole('button')).toHaveLength(0);
  });
});

describe('UltimoAggiornamento: casi limite', () => {
  const pill = () => screen.findByRole('button', { name: /^Ultimo dato sincronizzato: dati al/ });

  it('voci incomplete escluse dalla data e dal popover', async () => {
    server.use(
      rispondi('/api/finanziario/filtri', {
        ...F.FILTRI,
        ultimiDatiSincronizzati: [{ flusso: 'DS-12', conclusoIl: '2026-03-02T09:15:00Z' }, { flusso: 'PROSA_DS04' }, { conclusoIl: '2026-03-05T10:00:00Z' }],
      }),
    );
    renderConQuery(<UltimoAggiornamento />);
    const p = await pill();
    expect(p.textContent).toBe('Dati al 02/03/2026');
    await userEvent.click(p);
    const voci = within(await screen.findByRole('dialog')).getAllByRole('listitem');
    expect(voci.map((li) => Array.from(li.children, (c) => c.textContent))).toEqual([['DS-12', '02/03/2026 10:15']]);
  });

  it('nessuna voce completa: "nessuna acquisizione conclusa", senza popover', async () => {
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, ultimiDatiSincronizzati: [{ flusso: 'DS-12' }] }));
    renderConQuery(<UltimoAggiornamento />);
    expect(await screen.findByText('Ultimo dato sincronizzato: nessuna acquisizione conclusa')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it("microsecondi del backend e ora italiana: un istante UTC dopo le 23 e gia' il giorno dopo", async () => {
    server.use(rispondi('/api/finanziario/filtri', { ...F.FILTRI, ultimiDatiSincronizzati: [{ flusso: 'DS-12', conclusoIl: '2026-03-02T23:30:00.123456Z' }] }));
    renderConQuery(<UltimoAggiornamento />);
    const p = await pill();
    expect(p.textContent).toBe('Dati al 03/03/2026');
    await userEvent.click(p);
    expect(within(await screen.findByRole('dialog')).getByRole('listitem').lastElementChild?.textContent).toBe('03/03/2026 00:30');
  });
});

describe('Panoramica: casi limite', () => {
  // H-01: i KPI vengono da lib/aggregati, "non calcolabile" con gli interventi che mancano (mai somme parziali)
  it('righe senza importi: KPI "non calcolabile" con il motivo, grafici non disegnati con il motivo, mai zeri', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [{ codiceIntervento: 'SRA01' }] }),
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE),
      rispondi('/api/finanziario/sigc/importi', F.SIGC_IMPORTI),
    );
    conRouter(<Panoramica filtri={{}} />);
    const avanzamento = await trovaCard('Avanzamento per intervento');
    expect(within(avanzamento).getByText('Grafico non disponibile: nessun intervento con dotazione e pagato valorizzati.')).toBeTruthy();
    expect(within(avanzamento).getByText('1 voce non nel grafico')).toBeTruthy();
    expect(within(await trovaCard('Dotazione per famiglia di intervento')).getByText('Grafico non disponibile: nessun intervento con dotazione valorizzata e positiva.')).toBeTruthy();
    expect(valoreKpi('Dotazione spesa pubblica')).toBe('Non calcolabile: manca per 1 intervento (SRA01)');
    expect(valoreKpi('Pagamenti totali (lordi, elenchi di liquidazione)')).toBe('Non calcolabile: manca per 1 intervento (SRA01)');
    expect(valoreKpi('Pagato lordo sulla dotazione')).toBe('Non calcolabile: manca il totale della dotazione e dei pagamenti');
    expect(within(screen.getByRole('region', { name: 'Pagato lordo sulla dotazione' })).queryByRole('img')).toBeNull();
    expect(screen.queryAllByText(/0,0 M€/)).toHaveLength(0);
    await waitFor(() => expect(graficiVivi().map(titoloGrafico)).toEqual(['Domande SIGC: presentate e stato di pagamento', 'Importi SIGC: richiesto, ammesso, pagato e ancora da pagare']));
  });

  // regressione: le card SIGC seguono il segnale di TX-0012 come SigcReport (prima la cascata disegnava gli zeri)
  it('selezione senza domande SIGC: le due card dichiarano il vuoto (come la pagina SIGC) invece di disegnare zeri', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/sigc/domande', { perimetro: 'REGIONALE', presentate: 0, pagate: 0, daPagare: 0 }),
      rispondi('/api/finanziario/sigc/importi', { perimetro: 'REGIONALE', richiesto: ZERO, ammesso: ZERO, pagato: ZERO, ancoraDaPagare: ZERO }),
    );
    conRouter(<Panoramica filtri={{ intervento: ['SRA01'] }} />);
    await waitFor(() => expect(screen.getAllByText(VUOTO_SIGC)).toHaveLength(2));
    for (const v of screen.getAllByText(VUOTO_SIGC)) expect(ruolo(v)).toBe('status');
    await waitFor(() => expect(graficiVivi().length).toBeGreaterThanOrEqual(2));
    expect(graficiVivi().map(titoloGrafico)).not.toContain('Importi SIGC');
    expect(graficiVivi().map(titoloGrafico)).not.toContain('Domande SIGC: presentate e stato di pagamento');
  });
});

describe('DettaglioIntervento: casi limite', () => {
  it('scheda SIGC di un intervento senza domande SIGC: vuoto dichiarato, nessuna cascata di zeri (review v3 X-01)', async () => {
    server.use(
      rispondi('/api/finanziario/filtri', F.FILTRI),
      rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, righe: [F.RIEPILOGO.righe[0]] }),
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/sigc/domande', { perimetro: 'REGIONALE', presentate: 0, pagate: 0, daPagare: 0 }),
      rispondi('/api/finanziario/sigc/importi', { perimetro: 'REGIONALE', richiesto: ZERO, ammesso: ZERO, pagato: ZERO, ancoraDaPagare: ZERO }),
    );
    conRouter(<DettaglioIntervento codice="SRA01" />);
    await userEvent.click(await screen.findByRole('tab', { name: 'SIGC' }));
    // filtri fissi nel dettaglio: nessun invito a modificarli (review v3 N-03); il vuoto lo dichiarano le due card (domande e
    // importi): ne' grafico ne' link verso un elenco vuoto, nessun clic promesso (review v4 V-04)
    const vuoti = await screen.findAllByText('Nessuna domanda SIGC per questo intervento.', { exact: false });
    expect(vuoti).toHaveLength(2);
    for (const vuoto of vuoti) {
      expect(ruolo(vuoto)).toBe('status');
      expect(vuoto.closest('[role="status"]')?.textContent).not.toContain('Modifica i filtri');
    }
    expect(graficiVivi().map(titoloGrafico)).not.toContain('Importi SIGC');
    expect(graficiVivi().map(titoloGrafico)).not.toContain('Domande SIGC');
    expect(screen.queryByRole('group', { name: 'Scarica il grafico Importi SIGC' })).toBeNull();
    const scheda = screen.getByRole('tabpanel', { name: 'SIGC' });
    expect(scheda.textContent).not.toContain('Clic su una barra');
    expect(within(scheda).queryAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/elenco-operativo'))).toEqual([]);
  });

  // il titolo (h1) e' della pagina (H-04): il componente porta il codice nella testata, anche fuori da TX-0001
  it('codice non fra i valori di TX-0001 e riga senza importi: testata col codice, KPI e grafici dichiarano le assenze', async () => {
    server.use(
      rispondi('/api/finanziario/filtri', F.FILTRI),
      rispondi('/api/finanziario/riepilogo', { perimetro: 'REGIONALE', righe: [{ codiceIntervento: 'SRD99', domandePresentate: 0 }] }),
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'REGIONALE', righe: [] }),
    );
    conRouter(<DettaglioIntervento codice="SRD99" />);
    const testata = await screen.findByRole('region', { name: 'Intervento SRD99' });
    expect(within(testata).getByText('Intervento SRD99')).toBeTruthy();
    // campi assenti nel DTO: KpiImporto dice "non disponibile", mai uno zero
    for (const kpi of ['Dotazione spesa pubblica', 'Risorse quota FEASR', 'Pagamenti al netto delle rettifiche']) expect(valoreKpi(kpi)).toBe('Non disponibile');
    // un conteggio a zero e' un dato
    expect(valoreKpi('Domande presentate')).toBe('0');
    const barre = await trovaCard('Dalla dotazione al residuo');
    expect(within(barre).getByText(NON_DISPONIBILE_GRAFICO).textContent).toBe(
      'Grafico non disponibile: il grafico di SRD99 richiede dotazione e pagamenti lordi; dotazione: non disponibile; pagamenti lordi: non disponibile.',
    );
    expect(within(await trovaCard('Avanzamento dei pagamenti rispetto alla dotazione')).getByText(NON_DISPONIBILE_GRAFICO).textContent).toBe(
      'Grafico non disponibile: la percentuale richiede pagamenti netti e dotazione; pagamenti netti: non disponibile; dotazione: non disponibile.',
    );
    expect(screen.queryByText(/^Contributo ambientale/)).toBeNull();
    expect(graficiVivi()).toHaveLength(0);
  });
});

describe('RiepilogoReport: casi limite', () => {
  const tabella = () => tabellaDelRiepilogo();

  it('tutte le colonne valorizzate: nessuna colonna nascosta e nessuna nota', async () => {
    const piena = {
      codiceIntervento: 'SRA01',
      domandePresentate: 10,
      dotazioneSpesaPubblica: euro(100000),
      risorseQuotaFeasr: euro(40000),
      importoStanziato: euro(90000),
      impegnatoCofinanziatoFeasr: euro(30000),
      impegnatoCofinanziatoFeasrENon: euro(70000),
      pagamentiNettoRettifiche: euro(50000),
      dotazioneResiduaSuImpegni: euro(30000),
      dotazioneResiduaSuPagamenti: euro(50000),
      // revisioni del 31/10/2026 (R08, R04)
      impegnatoStimato: euro(10000),
      pagamentiLordi: euro(52000),
      importoRettifiche: euro(2000),
      conRettifiche: true,
      rettifiche: [{ progressivo: 1, programmazione: 'CSR_2023_2027', importo: -2000, codiceAzione: 'SRA01.1', riferimento: 'riga 3' }],
    };
    server.use(rispondi('/api/finanziario/riepilogo', { perimetro: 'REGIONALE', righe: [piena] }));
    conRouter(<RiepilogoReport filtri={{}} />);
    // le 10 colonne di RF011; di cui stimato, pagamenti lordi, rettifiche e "Con rettifiche" (R08) nascoste all'apertura
    expect(within(await tabella()).getAllByRole('columnheader')).toHaveLength(10);
    await mostraColonneInPiu();
    expect(within(await tabella()).getAllByRole('columnheader')).toHaveLength(14);
    expect(screen.queryByText(/^Colonne nascoste/)).toBeNull();
  });

  // V-05: nessuna colonna parte nascosta, nemmeno senza valori; ogni cella dice il suo motivo (anche per un profilo ADA)
  it('nessun intervento con un valore: le colonne restano visibili, ogni cella dice il suo motivo, anche i totali (N-02)', async () => {
    const riga = {
      codiceIntervento: 'SRA01',
      domandePresentate: 10,
      dotazioneSpesaPubblica: euro(100000),
      risorseQuotaFeasr: NON_VALORIZZATO,
      importoStanziato: { valore: null, motivo: 'FONTE_NON_ATTIVA', fonte: 'QUADRO_SINOTTICO' },
      pagamentiNettoRettifiche: euro(50000),
      dotazioneResiduaSuPagamenti: FUORI_PERIMETRO,
    };
    server.use(rispondi('/api/finanziario/riepilogo', { perimetro: 'ADA', righe: [riga] }));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = await tabella();
    expect(intestazioni(t)).toHaveLength(10);
    await mostraColonneInPiu();
    expect(intestazioni(t)).toHaveLength(14);
    // senza rettifiche nel database (conRettifiche assente): la colonna lo dice
    expect(cella(t, "Apri l'anteprima dell'intervento SRA01", 'Con rettifiche')).toBe('fonte non attiva: rettifiche');
    expect(screen.queryByText(/^Colonne nascoste/)).toBeNull();
    const nome = "Apri l'anteprima dell'intervento SRA01";
    expect(cella(t, nome, 'Risorse quota FEASR (regionale)')).toMatch(/^non valorizzato ?il dato non è presente nella fonte$/);
    expect(cella(t, nome, 'Importo stanziato (regionale)')).toMatch(/^non disponibile ?fonte quadro sinottico non attiva$/);
    expect(cella(t, nome, 'Dotazione residua sui pagamenti')).toMatch(/^fuori perimetro ?non visibile nel perimetro del profilo$/);
    // campo assente nel DTO: "non disponibile", mai una cella vuota
    expect(cella(t, nome, 'Impegnato cofinanziato FEASR')).toBe('non disponibile');
    const totali = (t as HTMLTableElement).tFoot?.rows[0] as HTMLTableRowElement;
    const totale = (colonna: string) => testo(totali.cells[intestazioni(t).indexOf(colonna)].textContent);
    expect(totale('Dotazione spesa pubblica (regionale)')).toBe('100.000,00 €');
    // un'assenza con lo stesso motivo in tutte le righe dice il motivo; un non valorizzato o un campo mancante no
    expect(totale('Importo stanziato (regionale)')).toBe('non disponibile (fonte quadro sinottico non attiva)');
    expect(totale('Dotazione residua sui pagamenti')).toBe('fuori perimetro (non visibile nel perimetro del profilo)');
    for (const c of ['Risorse quota FEASR (regionale)', 'Impegnato cofinanziato FEASR']) expect(totale(c)).toBe('non calcolabile');
  });

  it("anteprima: una voce per campo (dt e dd raggruppati), assenze con il motivo, dati di programma regionali nell'ADA", async () => {
    server.use(rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, perimetro: 'ADA' }));
    conRouter(<RiepilogoReport filtri={{}} />);
    await userEvent.click(within(await tabella()).getByRole('row', { name: "Apri l'anteprima dell'intervento SRA01" }));
    const anteprima = await screen.findByRole('dialog', { name: 'SRA01' });
    const dl = anteprima.querySelector('dl') as HTMLDListElement;
    expect(Array.from(dl.children).every((c) => c.tagName === 'DIV')).toBe(true);
    const voci = Array.from(dl.children, (c) => [c.querySelector('dt')?.textContent, testo(c.querySelector('dd')?.textContent)]);
    // i campi di prima, di cui stimato, lordi, rettifiche e "Con rettifiche" (R08)
    // 13 voci di RF011 e, dal 24/12/2026, le nove di D-18
    expect(voci).toHaveLength(22);
    // l'ordine del wireframe (J-01, P2-01): i nove di RF011 nell'ordine del requisito, lo stimato dopo l'impegnato che lo
    // contiene, lordi, rettifiche e "Con rettifiche" prima dei pagamenti netti
    expect(voci.map((v) => v[0])).toEqual([
      'Dotazione spesa pubblica (regionale)',
      'Risorse quota FEASR (regionale)',
      'Importo stanziato (regionale)',
      'Domande presentate',
      'Impegnato cofinanziato FEASR',
      'Impegnato cofinanziato FEASR e non',
      'di cui stimato',
      'Pagamenti lordi',
      'Rettifiche',
      'Con rettifiche',
      'Pagamenti al netto delle rettifiche',
      'Dotazione residua sugli impegni',
      'Dotazione residua sui pagamenti',
      'Top-up della dotazione (regionale)',
      'Impegnato di cui top-up',
      'Impegnato di cui trascinamenti',
      'Pagamenti lordi di cui trascinamenti',
      'Pagato quota FEASR',
      'Pagato quota nazionale',
      'Pagato quota regionale',
      'Di cui top-up',
      'Di cui aiuti regionali aggiuntivi',
    ]);
    expect(voci[3]).toEqual(['Domande presentate', '12']);
    expect(voci).toContainEqual(['Dotazione spesa pubblica (regionale)', '1.000.000,00 €']);
    expect(voci).toContainEqual(['Importo stanziato (regionale)', 'non disponibilefonte quadro sinottico non attiva']);
  });

  // regressione: il totale delle domande con un conteggio assente e' non calcolabile, come quelli degli importi
  it('un conteggio di domande assente non entra nel totale come zero', async () => {
    const [prima, seconda] = F.RIEPILOGO.righe;
    const senzaConteggio: Partial<typeof seconda> = { ...seconda };
    delete senzaConteggio.domandePresentate;
    server.use(rispondi('/api/finanziario/riepilogo', { ...F.RIEPILOGO, righe: [prima, senzaConteggio] }));
    conRouter(<RiepilogoReport filtri={{}} />);
    const t = (await tabella()) as HTMLTableElement;
    // la colonna delle domande e' la quinta (dopo intervento e i tre dati di programma, 04/11/2026)
    expect(t.tFoot?.rows[0].cells[4].textContent).toBe('non calcolabile');
  });
});

describe('DotazioneReport: casi limite', () => {
  // V-06: tutte le colonne visibili anche senza valori, ogni cella con la sua assenza
  it('righe senza importi e distribuzione senza valori: nessun grafico inventato, tutte le colonne con le assenze dichiarate, perimetro ADA dichiarato', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'ADA', righe: [{ codiceIntervento: 'SRA01' }] }),
      rispondi('/api/finanziario/distribuzione-dotazione', { perimetro: 'ADA' }),
    );
    conRouter(<DotazioneReport filtri={{}} />);
    expect(within(await trovaCard('Dotazione, impegnato e pagamenti per intervento')).getByText('Grafico non disponibile: nessun intervento con impegnato o pagamenti totali (lordi, elenchi di liquidazione) valorizzati.')).toBeTruthy();
    // R14: la card del contributo ambientale non c'e' piu'
    expect(screen.queryByRole('region', { name: 'Contributo ambientale per intervento' })).toBeNull();
    const quote = await trovaCard('Quota FEASR, non FEASR e top-up');
    expect(within(quote).getByText(NON_DISPONIBILE_GRAFICO).textContent).toBe(
      'Grafico non disponibile: manca una delle due parti (Quota FEASR: non disponibile; Quota non FEASR: non disponibile).',
    );
    // la dotazione del contratto manca: niente quote sulla dotazione
    expect(valoreDi(within(quote).getByRole('table'), 'Dotazione spesa pubblica')).toBe('non disponibile');
    expect(within(quote).getByText('Fonte: TX-0003 · Perimetro ADA')).toBeTruthy();
    expect(screen.getByText('Area decentrata (ADA): solo le domande della propria area')).toBeTruthy();
    expect(screen.queryByText(/^Colonne nascoste/)).toBeNull();
    const t = screen.getByRole('table', { name: /^Dotazione, impegni e pagamenti per intervento/ });
    expect(intestazioni(t)).toEqual([
      'Intervento',
      'Dotazione spesa pubblica (regionale)',
      'Impegnato cofinanziato FEASR e non',
      'Impegnato spesa pubblica',
      'di cui stimato',
      'Pagamenti totali (lordi, elenchi di liquidazione)',
      // D-18 (24/12/2026)
      'Top-up della dotazione (regionale)',
      'Impegnato di cui top-up',
      'Impegnato di cui trascinamenti PSR 2014-2020',
      'Pagamenti lordi di cui top-up',
      'Pagamenti lordi di cui trascinamenti',
    ]);
    const celle = Array.from((within(t).getByRole('row', { name: /SRA01/ }) as HTMLTableRowElement).cells, (c) => testo(c.textContent)).slice(1);
    expect(celle.every((c) => c === 'non disponibile')).toBe(true);
    expect(graficiVivi()).toHaveLength(0);
  });

  // X-04: le righe di TX-0002 sono dati di programma, uguali per ogni profilo: il vuoto non dipende dall'area del profilo ADA
  it('selezione senza interventi nel perimetro ADA: il vuoto viene da dati di programma (TX-0002) e non nomina la propria area', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', { perimetro: 'ADA', righe: [] }),
      rispondi('/api/finanziario/distribuzione-dotazione', { perimetro: 'ADA' }),
    );
    conRouter(<DotazioneReport filtri={{ intervento: ['SRA01'] }} />);
    await waitFor(() => expect(screen.getAllByText('Nessun intervento per i filtri scelti. Modifica i filtri.')).toHaveLength(2));
    expect(screen.queryByText(/Nessun dato nella tua area/)).toBeNull();
  });

  // V-04: la tabella della ciambella porta la dotazione del contratto con il suo motivo, non la somma delle quote
  it('dotazione di TX-0003 non valorizzata: la tabella la dichiara "non calcolabile" e le quote sulla dotazione pure', async () => {
    server.use(
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
      rispondi('/api/finanziario/distribuzione-dotazione', { ...F.DISTRIBUZIONE, dotazioneSpesaPubblica: NON_VALORIZZATO }),
    );
    conRouter(<DotazioneReport filtri={{}} />);
    const quote = await trovaCard('Quota FEASR, non FEASR e top-up');
    await userEvent.click(within(quote).getByRole('button', { name: 'Tabella' }));
    const t = within(quote).getByRole('table', { name: 'Dotazione: quota FEASR e quota non FEASR' });
    const celle = (voce: string) => Array.from((within(t).getByRole('rowheader', { name: voce }).closest('tr') as HTMLTableRowElement).cells, (c) => testo(c.textContent)).slice(1);
    expect(celle('Dotazione spesa pubblica')).toEqual(['non calcolabile (manca per almeno un intervento della selezione: vedi il riepilogo per intervento)', 'non calcolabile']);
    expect(celle('Quota FEASR')).toEqual(['400.000,00 €', 'non calcolabile']);
    expect(within(t).queryByRole('rowheader', { name: /^Scarto/ })).toBeNull();
  });
});

describe('AvanzamentoReport: casi limite', () => {
  it('DTO senza importi: KPI "Non disponibile", nessuna ciambella, tabelle con le voci dichiarate', async () => {
    server.use(
      rispondi('/api/finanziario/stanziato', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/pagamenti-su-impegnato', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/residuo-impegni', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/residuo-pagamenti', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/spesa-per-intervento', F.SPESA),
    );
    renderConQuery(<AvanzamentoReport filtri={{}} />);
    const rf007 = await trovaCard('Pagamenti rispetto alla dotazione (RF007)');
    expect(within(rf007).getByText(/^Grafico non disponibile: manca una delle due parti/)).toBeTruthy();
    expect(valoreDi(within(rf007).getByRole('table'), 'Rettifiche')).toBe('non disponibile');
    await waitFor(() => expect(valoreKpi('Importo pagato (lordo, elenchi di liquidazione)')).toBe('Non disponibile'));
    for (const kpi of ['Importo stanziato', 'Totale impegnato', 'Dotazione spesa pubblica']) expect(valoreKpi(kpi)).toBe('Non disponibile');
    // note di revisione del 17/11/2026 (punto 2): il gauge non e' piu' in pagina
    expect(screen.queryByRole('region', { name: 'Avanzamento dei pagamenti rispetto alla dotazione' })).toBeNull();
    // nemmeno il flusso ridotto da TX-0007: senza pagamenti netti e residuo non si disegna
    expect(within(await trovaCard('Distribuzione dotazione spesa pubblica')).getByText(NON_DISPONIBILE_GRAFICO).textContent).toBe(
      'Grafico non disponibile: il flusso richiede pagamenti netti: non disponibile; dotazione residua: non disponibile.',
    );
    expect(graficiVivi()).toHaveLength(0);
  });
});

describe('DomandeReport: casi limite', () => {
  it('liste vuote o assenti: stati vuoti (status) per anno e per importi, totale senza conteggi', async () => {
    server.use(
      rispondi('/api/finanziario/totale-domande', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/domande-per-anno', { perimetro: 'REGIONALE' }),
      rispondi('/api/finanziario/importi-per-anno', { perimetro: 'REGIONALE', righe: [] }),
    );
    conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(screen.getAllByText('Nessuna domanda per i filtri scelti. Modifica i filtri.')).toHaveLength(2));
    screen.getAllByText('Nessuna domanda per i filtri scelti. Modifica i filtri.').forEach((v) => expect(ruolo(v)).toBe('status'));
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(valoreKpi('Domande presentate')).toBe('-'));
    expect(valoreKpi('di cui prima annualità')).toBe('-');
    expect(graficiVivi()).toHaveLength(0);
  });

  it('righe con campi assenti: nessun crash, grafici non disegnati con il motivo, valori dichiarati', async () => {
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', { righe: [{ annoRaccolta: 2025 }] }),
      rispondi('/api/finanziario/importi-per-anno', { righe: [{ annoRaccolta: null }] }),
    );
    conRouter(<DomandeReport filtri={{}} />);
    const t = await screen.findByRole('table', { name: 'Importi per anno di raccolta' });
    expect(within(t).getByRole('rowheader').textContent).toBe('senza anno di raccolta');
    expect(t.textContent).toContain('non disponibile');
    expect(within(await trovaCard('Importi per anno di raccolta (RF010)')).getByText('Grafico non disponibile: nessun importo valorizzato per anno di raccolta.')).toBeTruthy();
    expect(within(await trovaCard('Domande per anno di raccolta (RF008)')).getByText('Grafico non disponibile: nessun numero di domande valorizzato.')).toBeTruthy();
    const perAnno = screen.getAllByRole('table', { name: 'Domande per anno di raccolta' });
    expect(perAnno.every((x) => within(x).getByRole('rowheader').textContent === '2025')).toBe(true);
  });

  // V-15: l'importo ammesso e' la somma degli anni solo se ogni anno e' valorizzato (mai una somma parziale)
  it('importo ammesso mancante per un anno: KPI "non calcolabile", stanziato con il motivo, nessuna somma parziale', async () => {
    const [primo, senzaCampagna] = F.IMPORTI_PER_ANNO.righe;
    server.use(
      rispondi('/api/finanziario/totale-domande', F.TOTALE_DOMANDE),
      rispondi('/api/finanziario/domande-per-anno', F.DOMANDE_PER_ANNO),
      rispondi('/api/finanziario/importi-per-anno', { perimetro: 'REGIONALE', righe: [primo, { ...senzaCampagna, importoAmmesso: NON_VALORIZZATO, domandeSenzaAmmesso: null }] }),
    );
    conRouter(<DomandeReport filtri={{}} />);
    await waitFor(() => expect(valoreKpi('Importo ammesso')).toBe('Non calcolabile: manca per almeno un anno di raccolta'));
    // con un conteggio assente il totale delle domande senza ammesso non si dichiara: la nota dice che manca
    expect(notaKpi('Importo ammesso')).toBe('domande senza importo ammesso: conteggio non disponibile per almeno un anno');
    expect(valoreKpi('Importo stanziato')).toBe('Non disponibile: fonte quadro sinottico non attiva');
    // l'anno valorizzato resta nella tabella, ma non diventa il totale
    expect(testo(screen.getByRole('region', { name: 'Importo ammesso' }).textContent)).not.toContain('900.000');
  });
});

describe('SigcReport: casi limite', () => {
  it('domande senza conteggi: non e uno stato vuoto, barre non disegnate con il motivo, importi mostrati', async () => {
    server.use(rispondi('/api/finanziario/sigc/domande', { perimetro: 'REGIONALE' }), rispondi('/api/finanziario/sigc/importi', F.SIGC_IMPORTI));
    conRouter(<SigcReport filtri={{}} />);
    const domande = await trovaCard('Domande SIGC (RF012)');
    expect(within(domande).getByText('Grafico non disponibile: domande presentate non disponibili: il grafico non si può disegnare.')).toBeTruthy();
    expect(valoreDi(screen.getByRole('table', { name: 'Domande SIGC' }), 'Presentate')).toBe('-');
    expect(valoreDi(await screen.findByRole('table', { name: 'Importi SIGC' }), 'Importo richiesto')).toBe('5.000.000,00 €');
    expect(screen.queryByText(VUOTO_SIGC)).toBeNull();
  });

  // D-09: un importo vuoto su tutte le domande selezionate e' NON_VALORIZZATO, il dato assente nella fonte (non 0,00)
  it('importi senza valori: "non disponibile" o "non valorizzato" (mai zero) e cascata non disegnata', async () => {
    server.use(rispondi('/api/finanziario/sigc/domande', F.SIGC_DOMANDE), rispondi('/api/finanziario/sigc/importi', { perimetro: 'REGIONALE', pagato: { valore: null, motivo: 'NON_VALORIZZATO', fonte: null } }));
    conRouter(<SigcReport filtri={{}} />);
    const voci = await screen.findByRole('table', { name: 'Importi SIGC' });
    expect(valoreDi(voci, 'Importo richiesto')).toBe('non disponibile');
    expect(valoreDi(voci, 'Importo pagato')).toBe('non valorizzatoil dato non è presente nella fonte');
    expect(valoreDi(voci, "Pagato oltre l'ammesso")).toBe('non disponibile');
    expect(valoreDi(voci, 'Domande senza importo richiesto')).toBe('-');
    expect(within(await trovaCard('Importi SIGC (RF013)')).getByText(/^Grafico non disponibile: il grafico richiede ammesso, pagato oltre l'ammesso, pagato e ancora da pagare: ammesso non disponibile, /)).toBeTruthy();
  });
});

describe('RiservaReport: casi limite', () => {
  it('fase non iniziata, date assenti e nessun utilizzo: lo dice invece di mostrare tabelle vuote', async () => {
    server.use(rispondi('/api/finanziario/riserva/2027', { anno: 2027, fase: 'NON_INIZIATA', dataEstrazione: null, utilizzoProgressivo: [] }));
    renderConQuery(<RiservaReport anno={2027} onCambiaAnno={nessunaAzione} />);
    expect(await screen.findByText('Nessun utilizzo registrato.')).toBeTruthy();
    const voci = screen.getByRole('table', { name: "Riserva dell'anno 2027" }).textContent ?? '';
    expect(voci).toContain("non iniziata (l'accumulo parte il 01/10/2027)");
    expect(voci).toContain('non disponibile');
    expect(voci).toContain("non ancora congelato nell'istantanea: si congela al 30/06/2028");
    expect(screen.queryByText(/precedente all'inizio della fase attuale/)).toBeNull();
    expect(graficiVivi()).toHaveLength(0);
  });

  // V-17: le quattro tessere non mostrano mai uno zero al posto di un valore che non c'e' ancora
  it('KPI della riserva senza valori: "non disponibile" o quando ci saranno, mai uno zero', async () => {
    server.use(rispondi('/api/finanziario/riserva/2027', { anno: 2027, fase: 'NON_INIZIATA', dataEstrazione: null, utilizzoProgressivo: [] }));
    renderConQuery(<RiservaReport anno={2027} onCambiaAnno={nessunaAzione} />);
    await screen.findByText('Nessun utilizzo registrato.');
    expect(valoreKpi('Importo accumulato')).toBe('Non disponibile');
    expect(notaKpi('Importo accumulato')).toBe("Fase: non iniziata (l'accumulo parte il 01/10/2027)");
    expect(valoreKpi('Importo congelato')).toBe("Non ancora congelato nell'istantanea: si congela al 30/06/2028");
    expect(valoreKpi('Utilizzato riserva 5%')).toBe('Non disponibile');
    expect(valoreKpi('Residuo 2%')).toBe("Non ancora calcolato nell'istantanea: si calcola al congelamento del 30/06/2028");
    expect(valoreKpi('Utilizzato riserva 2%')).toBe('Non disponibile');
    expect(valoreKpi('Residuo 2% ancora disponibile')).toBe("Non ancora calcolato nell'istantanea: si calcola al congelamento del 30/06/2028");
    expect(screen.queryAllByText(/0,0 M€/)).toHaveLength(0);
  });

  it('fase assente: "non disponibile", nessuna data inventata', async () => {
    server.use(rispondi('/api/finanziario/riserva/2026', { anno: 2026 }));
    renderConQuery(<RiservaReport anno={2026} onCambiaAnno={nessunaAzione} />);
    const t = await screen.findByRole('table', { name: "Riserva dell'anno 2026" });
    expect(valoreDi(t, 'Fase (calcolata al giorno della consultazione)')).toBe('non disponibile');
    expect(valoreDi(t, 'Data di estrazione')).toBe('non disponibile');
  });

  it('movimento senza data: il grafico lo dichiara fra le voci omesse', async () => {
    server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, utilizzoProgressivo: [...F.RISERVA.utilizzoProgressivo, { importo: 50, cumulato: 350 }] }));
    renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    const c = await trovaCard('Utilizzo progressivo cumulato');
    expect(within(c).getByText('1 movimento senza data')).toBeTruthy();
  });

  // regressione: un movimento senza data ha l'intestazione "senza data", come nella tabella del grafico
  it('movimento senza data: la tabella dell utilizzo non lascia la data vuota', async () => {
    server.use(rispondi('/api/finanziario/riserva/2025', { ...F.RISERVA, utilizzoProgressivo: [{ importo: 50, cumulato: 50 }] }));
    renderConQuery(<RiservaReport anno={2025} onCambiaAnno={nessunaAzione} />);
    const t = await screen.findByRole('table', { name: 'Utilizzo progressivo' });
    expect(within(t).getByRole('rowheader').textContent).not.toBe('');
  });
});
