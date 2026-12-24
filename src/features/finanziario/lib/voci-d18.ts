// voci-d18.ts — il dizionario unico delle voci D-18 del finanziario (revisioni del 24/12/2026: top-up dell'Allegato V del
// PSP, trascinamenti PSR 2014-2020, pagato per quota e per tipologia di finanziamento). Campo del contratto, titolo, titolo
// breve (solo dove il wireframe lo vuole: le colonne del riepilogo) e dato di programma: da qui le colonne del riepilogo e
// della Dotazione, le voci del dettaglio e la tabella del grafico per intervento (review step9 del 24/12/2026, J24).

/** I campi D-18 delle righe di TX-0002 e TX-0011. */
export type CampoD18 =
  | 'dotazioneTopUp'
  | 'impegnatoTopUp'
  | 'impegnatoTrascinamenti'
  | 'pagatoTrascinamenti'
  | 'pagatoQuotaFeasr'
  | 'pagatoQuotaNazionale'
  | 'pagatoQuotaRegionale'
  | 'pagatoTopUp'
  | 'pagatoAiutiRegionali';

export interface VoceD18 {
  campo: CampoD18;
  /** Il titolo pieno: dettaglio dell'intervento, Dotazione, tabella del grafico. */
  titolo: string;
  /** Il titolo del dettaglio dell'intervento, dove il wireframe lo vuole piu' lungo (review step9 passata 2, N2). */
  esteso?: string;
  /** Il titolo breve delle colonne del riepilogo (wireframe riepilogo: "Colonne nuove nel selettore"). */
  breve?: string;
  /** Dato di programma (il filtro anno non lo filtra: "non dipende dall'anno"). */
  programma?: true;
}

/** Le voci nell'ordine del riepilogo (wireframe). */
export const VOCI_D18: readonly VoceD18[] = [
  { campo: 'dotazioneTopUp', titolo: 'Top-up della dotazione', esteso: 'Top-up della dotazione (Allegato V del PSP)', programma: true },
  { campo: 'impegnatoTopUp', titolo: 'Impegnato di cui top-up' },
  { campo: 'impegnatoTrascinamenti', titolo: 'Impegnato di cui trascinamenti PSR 2014-2020', breve: 'Impegnato di cui trascinamenti' },
  { campo: 'pagatoTrascinamenti', titolo: 'Pagamenti lordi di cui trascinamenti' },
  { campo: 'pagatoQuotaFeasr', titolo: 'Pagamenti lordi: quota FEASR', breve: 'Pagato quota FEASR' },
  { campo: 'pagatoQuotaNazionale', titolo: 'Pagamenti lordi: quota nazionale', breve: 'Pagato quota nazionale' },
  { campo: 'pagatoQuotaRegionale', titolo: 'Pagamenti lordi: quota regionale', breve: 'Pagato quota regionale' },
  { campo: 'pagatoTopUp', titolo: 'Pagamenti lordi di cui top-up', breve: 'Di cui top-up' },
  { campo: 'pagatoAiutiRegionali', titolo: 'Pagamenti lordi di cui aiuti regionali aggiuntivi', breve: 'Di cui aiuti regionali aggiuntivi' },
];

/** La voce di un campo. */
export function voceD18(campo: CampoD18): VoceD18 {
  return VOCI_D18.find((v) => v.campo === campo) as VoceD18;
}

/** Il titolo pieno di un campo. */
export function titoloD18(campo: CampoD18): string {
  return voceD18(campo).titolo;
}

/** Le voci dei campi dati, nell'ordine dato (le pagine che non mostrano tutte le nove voci). */
export function vociD18(campi: readonly CampoD18[]): VoceD18[] {
  return campi.map(voceD18);
}
