// Dati di prova dei report del finanziario per i test: forma delle spec, valori TONDI E INVENTATI (nessun conteggio o
// importo preso dall'ambiente con i dati reali). I codici di intervento e obiettivo sono quelli pubblici del CSR.
// Stanno nella feature (review v2 H-20): li importano i test (tests/ e i test delle pagine), mai il codice di produzione
// (Z-02, eslint.config.js).
// Dati col motivo dell'assenza (Importo): il valore, la fonte non attiva, il dato non valorizzato. Li usano queste fixture
// (review delta 21/10 H4); i test anteriori tengono ancora i propri costruttori (euro, nv, NON_VALORIZZATO; passata 2 H4).
// La verifica SMP SIGC (TX-0015) e le sue fixture sono dell'istituzionale dal riallineamento degli ambiti del 29/10/2026.
export const dato = <T>(valore: T) => ({ valore, motivo: null, fonte: null });
export const nd = (fonte: string) => ({ valore: null, motivo: 'FONTE_NON_ATTIVA', fonte });
export const nv = () => ({ valore: null, motivo: 'NON_VALORIZZATO', fonte: null });
const euro = (valore: number) => dato(valore);

export const FILTRI = {
  interventi: [
    // il tipo dalla programmazione (revisioni del 31/10/2026, VoceFiltro.perimetro)
    { chiave: 'SRA01', descrizione: 'Intervento di prova A', perimetro: 'SIGC' },
    { chiave: 'SRA03', descrizione: 'Intervento di prova B', perimetro: 'SIGC' },
  ],
  obiettiviSpecifici: [{ chiave: 'OS4', descrizione: null }],
  obiettiviGenerali: ['OG2'],
  obiettiviPolicy: ['OP1', 'OP2', 'OP4', 'OP5'],
  azioniPortanti: [{ chiave: '1', descrizione: 'Azione portante di prova' }],
  legameAzioniDisponibile: false,
  // NFR-25 (b): istanti inventati; in ora italiana 02/03/2026 10:15 e 03/03/2026 09:30
  ultimiDatiSincronizzati: [
    { flusso: 'DS-12', conclusoIl: '2026-03-02T09:15:00Z' },
    { flusso: 'PROSA_DS04', conclusoIl: '2026-03-03T08:30:00Z' },
  ],
};

export const RIEPILOGO = {
  perimetro: 'REGIONALE',
  dotazioneAssistenzaTecnica: euro(100000),
  righe: [
    {
      codiceIntervento: 'SRA01',
      domandePresentate: 12,
      dotazioneSpesaPubblica: euro(1000000),
      risorseQuotaFeasr: euro(400000),
      importoStanziato: nd('QUADRO_SINOTTICO'),
      impegnatoCofinanziatoFeasr: nd('IMPEGNI'),
      impegnatoCofinanziatoFeasrENon: nd('IMPEGNI'),
      pagamentiNettoRettifiche: euro(200000),
      dotazioneResiduaSuImpegni: nd('IMPEGNI'),
      dotazioneResiduaSuPagamenti: euro(800000),
      // revisioni del 31/10/2026 (R08): lordi, rettifiche e le loro righe
      pagamentiLordi: euro(220000),
      importoRettifiche: euro(20000),
      conRettifiche: true,
      rettifiche: [
        { progressivo: 1, programmazione: 'CSR_2023_2027', importo: -20000, codiceAzione: 'SRA01.2', riferimento: 'riga 12 del foglio' },
        { progressivo: 2, programmazione: 'TRASCINAMENTI_PSR', importo: -500, codiceAzione: null, riferimento: 'riga 13 del foglio' },
      ],
    },
    {
      codiceIntervento: 'SRA03',
      domandePresentate: 3,
      dotazioneSpesaPubblica: euro(500000),
      risorseQuotaFeasr: euro(200000),
      importoStanziato: nd('QUADRO_SINOTTICO'),
      impegnatoCofinanziatoFeasr: nd('IMPEGNI'),
      impegnatoCofinanziatoFeasrENon: nd('IMPEGNI'),
      pagamentiNettoRettifiche: euro(0),
      dotazioneResiduaSuImpegni: nd('IMPEGNI'),
      dotazioneResiduaSuPagamenti: euro(500000),
      pagamentiLordi: euro(0),
      importoRettifiche: euro(0),
      conRettifiche: false,
      rettifiche: [],
    },
  ],
};

export const SPESA = {
  perimetro: 'REGIONALE',
  righe: [
    {
      codiceIntervento: 'SRA01',
      dotazioneSpesaPubblica: euro(1000000),
      impegnatoCofinanziatoFeasrENon: nd('IMPEGNI'),
      impegnatoSpesaPubblica: nd('IMPEGNI'),
      pagamentiTotali: euro(200000),
      // revisioni del 31/10/2026: via quote Stato/Regione, LEADER e contributo ambientale (R14, R21, X3); impegnato stimato
      impegnatoStimato: nd('IMPEGNI'),
    },
  ],
};
export const DISTRIBUZIONE = { perimetro: 'REGIONALE', dotazioneSpesaPubblica: euro(1000000), quotaFeasr: euro(400000), quotaNonFeasr: euro(600000) };
export const STANZIATO = { perimetro: 'REGIONALE', importoStanziato: nd('QUADRO_SINOTTICO'), importoDaStanziare: nd('QUADRO_SINOTTICO') };
export const PAGAMENTI = { perimetro: 'REGIONALE', totaleImpegnato: nd('IMPEGNI'), pagamentiTotali: euro(200000), impegnatoDaPagare: nd('IMPEGNI') };
export const RESIDUO_IMPEGNI = { perimetro: 'REGIONALE', dotazioneSpesaPubblica: euro(1000000), importoImpegnato: nd('IMPEGNI'), dotazioneResidua: nd('IMPEGNI') };
export const RESIDUO_PAGAMENTI = {
  perimetro: 'REGIONALE',
  dotazioneSpesaPubblica: euro(1000000),
  importoPagato: euro(220000),
  importoRettifiche: euro(20000),
  // revisioni del 31/10/2026 (R08): la fonte delle rettifiche e il residuo per intervento
  fonteRettifiche: { documento: 'FEASR 23.27 Report', dataRiferimento: '2026-02-28' },
  interventi: [
    {
      codiceIntervento: 'SRA01',
      dotazioneSpesaPubblica: euro(1000000),
      pagatoLordo: euro(220000),
      importoRettifiche: euro(20000),
      pagamentiNettoRettifiche: euro(200000),
      dotazioneResidua: euro(800000),
      conRettifiche: true,
      rettifiche: [
        { progressivo: 1, programmazione: 'CSR_2023_2027', importo: -20000, codiceAzione: 'SRA01.2', riferimento: 'riga 12 del foglio' },
        { progressivo: 2, programmazione: 'TRASCINAMENTI_PSR', importo: -500, codiceAzione: null, riferimento: 'riga 13 del foglio' },
      ],
    },
  ],
  pagamentiNettoRettifiche: euro(200000),
  dotazioneResidua: euro(800000),
};
export const TOTALE_DOMANDE = { perimetro: 'REGIONALE', presentate: 1200, primaAnnualita: 400 };
export const DOMANDE_PER_ANNO = {
  perimetro: 'REGIONALE',
  righe: [
    { annoRaccolta: 2024, primaAnnualita: 300, altreAnnualita: 200, nonClassificate: 10, totali: 510 },
    { annoRaccolta: null, primaAnnualita: 0, altreAnnualita: 0, nonClassificate: 40, totali: 40 },
  ],
};
export const IMPORTI_PER_ANNO = {
  perimetro: 'REGIONALE',
  righe: [
    { annoRaccolta: 2024, importoStanziato: nd('QUADRO_SINOTTICO'), importoAmmesso: euro(900000), importoDecretato: euro(700000), domandeSenzaAmmesso: 50 },
    { annoRaccolta: null, importoStanziato: nd('QUADRO_SINOTTICO'), importoAmmesso: euro(10000), importoDecretato: euro(0), domandeSenzaAmmesso: 40 },
  ],
};
// TX-0012 come la definisce il backend (D-09 Rev. 4): cinque voci esclusive che sommano alle 800 presentate: 380 pagate per
// intero, 120 in parte, 200 da pagare (ammesse e non pagate), 60 senza importi, 40 con ammesso e pagato a zero
export const SIGC_DOMANDE = { perimetro: 'REGIONALE', presentate: 800, pagate: 380, pagateInParte: 120, daPagare: 200, senzaImporti: 60, ammessoEPagatoZero: 40 };
// TX-0013, somme per domanda: ammesso = pagato + ancora da pagare - pagato oltre l'ammesso; le domande senza importi
// sono le stesse per i tre importi (campagne senza ASR2-20)
export const SIGC_IMPORTI = {
  perimetro: 'REGIONALE',
  richiesto: euro(5000000),
  ammesso: euro(4500000),
  pagato: euro(3000000),
  ancoraDaPagare: euro(1600000),
  pagatoOltreAmmesso: euro(100000),
  domandeSenza: { richiesto: 60, ammesso: 60, pagato: 60 },
};
// Riserva come nello scenario SC-FI_RISERVA del backend (D-14, 15/12/2026): anno n = 2025, istantanea estratta il 31/03/2027
// (dopo il congelamento del 30/6/2026: congelato e residuo valorizzati), due utilizzi della riserva al 5% e uno del residuo
// al 2%, fase calcolata al giorno della consultazione.
export const RISERVA = {
  anno: 2025,
  perimetro: 'REGIONALE',
  fase: 'RESIDUO',
  dataEstrazione: '2027-03-31',
  dataCongelamento: '2026-06-30',
  montantePagamenti: 10000,
  // revisioni del 31/10/2026 (R17): quote e natura
  quotaRiserva: 0.05,
  quotaResiduo: 0.02,
  naturaRiserva: 'CONSUNTIVO',
  // fase RESIDUO: il residuo e' consuntivo (PREVISIONE prima della fase RESIDUO; review V1-14)
  naturaResiduo: 'CONSUNTIVO',
  importoAccumulato: 500,
  importoCongelato: 500,
  importoUtilizzato: 300,
  importoResiduoDisponibile: 200,
  importoUtilizzatoResiduo: 50,
  residuoAncoraDisponibile: 150,
  percentualeUtilizzoRiserva: 60,
  percentualeUtilizzoResiduo: 25,
  utilizzoDal: '2026-07-01',
  utilizzoAl: '2026-12-31',
  residuoDal: '2027-01-01',
  residuoAl: '2027-12-31',
  regolaN2: nd('REGOLA_N2'),
  utilizzoProgressivo: [
    { data: '2026-07-15', quota: 'RISERVA', riferimento: 'DGR 1/2026', importo: 100, cumulato: 100 },
    { data: '2026-09-10', quota: 'RISERVA', riferimento: 'DGR 2/2026', importo: 200, cumulato: 300 },
    { data: '2027-02-15', quota: 'RESIDUO', riferimento: 'DGR 1/2027', importo: 50, cumulato: 50 },
  ],
};
