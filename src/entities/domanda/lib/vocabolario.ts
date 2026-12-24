// vocabolario.ts — il vocabolario della domanda condiviso dalle feature (finanziario ed elenco operativo): i codici sono il
// contratto dei link e dei filtri dell'elenco operativo (parametri annualita', pagamento e anno di TX-0056), le etichette
// sono quelle mostrate. Una sola fonte: le feature non riscrivono codici ne' etichette.

/** Annualita' della domanda (TX-0008, parametro annualita' dell'elenco). */
export type Annualita = 'PRIMA' | 'ALTRE' | 'NON_CLASSIFICATE';

export const ETICHETTE_ANNUALITA: Readonly<Record<Annualita, string>> = {
  PRIMA: 'Prima annualità',
  ALTRE: 'Altre annualità',
  NON_CLASSIFICATE: 'Non classificate',
};

/**
 * Esito del pagamento della domanda (TX-0012, parametro pagamento dell'elenco): cinque voci esclusive che coprono tutte le
 * domande (D-09 Rev. 4 del backend, note di revisione del 17/11/2026). Pagata = per intero; da pagare = ammessa e non pagata.
 */
export type EsitoPagamentoDomanda = 'PAGATA' | 'PAGATA_IN_PARTE' | 'DA_PAGARE' | 'SENZA_IMPORTI' | 'AMMESSO_E_PAGATO_ZERO';

/** Le etichette nell'ordine dello stato di pagamento (filtro, grafici e riepilogo dell'elenco operativo). */
export const ETICHETTE_ESITO_PAGAMENTO: Readonly<Record<EsitoPagamentoDomanda, string>> = {
  PAGATA: 'Pagate',
  PAGATA_IN_PARTE: 'Pagate parzialmente',
  DA_PAGARE: 'Da pagare',
  SENZA_IMPORTI: 'Senza importi',
  AMMESSO_E_PAGATO_ZERO: 'Ammesso e pagato a zero',
};

/** Il campo dei conteggi dello stato di pagamento nei DTO (DomandeSigc di TX-0012, SinotticoElenco di TX-0057). */
export type CampoStatoPagamento = 'pagate' | 'pagateInParte' | 'daPagare' | 'senzaImporti' | 'ammessoEPagatoZero';

/**
 * Lo stato di pagamento in un'unica tabella per esito (review step9 del 18/11/2026, J-06): il campo dei DTO e le forme della
 * voce nelle tessere ("1 pagata", "3 pagate"). Un Record: un esito dimenticato non compila.
 */
const STATO_PAGAMENTO: Readonly<Record<EsitoPagamentoDomanda, { campo: CampoStatoPagamento; singolare: string; plurale: string }>> = {
  PAGATA: { campo: 'pagate', singolare: 'pagata', plurale: 'pagate' },
  PAGATA_IN_PARTE: { campo: 'pagateInParte', singolare: 'pagata parzialmente', plurale: 'pagate parzialmente' },
  DA_PAGARE: { campo: 'daPagare', singolare: 'da pagare', plurale: 'da pagare' },
  SENZA_IMPORTI: { campo: 'senzaImporti', singolare: 'senza importi', plurale: 'senza importi' },
  AMMESSO_E_PAGATO_ZERO: { campo: 'ammessoEPagatoZero', singolare: 'con ammesso e pagato a zero', plurale: 'con ammesso e pagato a zero' },
};

/** Il campo dei DTO di ogni esito (es. le voci del grafico delle domande SIGC). */
export const CAMPO_DELL_ESITO: Readonly<Record<EsitoPagamentoDomanda, CampoStatoPagamento>> = Object.fromEntries(
  (Object.keys(STATO_PAGAMENTO) as EsitoPagamentoDomanda[]).map((e) => [e, STATO_PAGAMENTO[e].campo]),
) as Record<EsitoPagamentoDomanda, CampoStatoPagamento>;

/** Le voci dello stato di pagamento nell'ordine delle etichette (filtro, grafici, tessera). */
export const VOCI_STATO_PAGAMENTO: readonly { esito: EsitoPagamentoDomanda; campo: CampoStatoPagamento; singolare: string; plurale: string }[] = (
  Object.keys(ETICHETTE_ESITO_PAGAMENTO) as EsitoPagamentoDomanda[]
).map((esito) => ({ esito, ...STATO_PAGAMENTO[esito] }));

/** Valore del parametro anno per le domande senza anno di raccolta. */
export const ANNO_SENZA = 'SENZA';

/**
 * Il numero d'annualita' piu' alto del contratto dell'elenco (numeroAnnualita, D-02 Rev. 8: intero da 1 a 10): lo usano la
 * convalida dell'indirizzo dell'elenco e i link del finanziario (review step9 del 24/12/2026, J21).
 */
export const MAX_NUMERO_ANNUALITA = 10;

/**
 * Il testo del numero d'annualita' della domanda, con la grafia dei wireframe ("1a annualità", "6a annualità"): l'unica
 * regola per il finanziario e l'elenco lungo tutto il drill-down (review step9 del 24/12/2026, J8).
 */
export function testoNumeroAnnualita(numero: number): string {
  return `${numero}a annualità`;
}

/**
 * Le domande senza anno di raccolta (D-09 del backend: ne' campagna ne' anno di rilascio). Un solo concetto, due forme
 * dichiarate: `breve` per i chip e le opzioni dei filtri, `esteso` nelle descrizioni e nelle tabelle dei report.
 */
export const ANNO_ASSENTE = { breve: 'Senza anno', esteso: 'senza anno di raccolta' } as const;

/** Tipo della domanda (SOSTEGNO, PAGAMENTO): "Sostegno", "Pagamento"; un codice nuovo resta il codice. */
export const ETICHETTE_TIPO_DOMANDA: Readonly<Record<string, string>> = { SOSTEGNO: 'Sostegno', PAGAMENTO: 'Pagamento' };

export function etichettaTipoDomanda(tipo: string | null | undefined): string {
  return tipo ? (ETICHETTE_TIPO_DOMANDA[tipo] ?? tipo) : '';
}
