// Colonne della tabella Domande per anno di raccolta (TX-0008): ogni cella, anno per annualita' e totale dell'anno, porta
// il link all'elenco operativo con quell'anno e quell'annualita' (wireframe domande; nel dettaglio dell'intervento e' la
// tabella equivalente del grafico, percorso da tastiera del clic sui segmenti). Senza il grant dell'elenco restano i numeri.
// Titoli e formato delle celle sono quelli della tabella equivalente del grafico (ANNUALITA_DOMANDE, numeroOpzionale): con o
// senza il grant la vista Tabella ha le stesse intestazioni e gli stessi testi, link a parte.
// Dal 24/12/2026 (D-16) con le classi del backend una colonna per classe presente: presentate e, fra parentesi, con
// pagamento; il link porta il numero dell'annualita' (lib/link-elenco, criteriCellaAnno). Le non classificate non si aprono:
// al posto del link la nota (decisione D1 del 24/12/2026).
import { ApriNellElenco } from '../../../entities/domanda';
import { numeroOpzionale } from '../../../shared/lib';
import type { Colonna } from '../../../shared/ui';
import type { DomandePerAnnoRiga } from '../api';
import type { ClasseDomande } from '../lib/annualita';
import { annoDiRaccolta } from '../lib/formato';
import { ANNUALITA_DOMANDE, cellaClasse, cellaTotaleClassi } from '../lib/grafici';
import { NOTA_NON_APRIBILE, classeNonApribile } from '../lib/link-elenco';
import type { CellaDomandeAnno } from '../lib/link-elenco';

const CELLE_ANNO: { titolo: string; campo: 'primaAnnualita' | 'altreAnnualita' | 'nonClassificate' | 'totali'; cella: CellaDomandeAnno }[] = [
  ...ANNUALITA_DOMANDE.map((a) => ({ titolo: a.nome, campo: a.campo, cella: { annualita: a.codice } })),
  { titolo: 'Totale', campo: 'totali', cella: {} },
];

/** Indirizzo dell'elenco per la riga e la cella (annualita' o classe; vuota = tutto l'anno); null senza il grant. */
export type IndirizzoCellaAnno = (riga: DomandePerAnnoRiga, cella: CellaDomandeAnno) => string | null;

function descrizione(r: DomandePerAnnoRiga, oggetto: string, titolo: string | null): string {
  return `le domande${oggetto} ${r.annoRaccolta == null ? annoDiRaccolta(null) : `del ${r.annoRaccolta}`}${titolo ? `, ${titolo.toLowerCase()}` : ''}`;
}

/**
 * `oggetto` completa la descrizione accessibile del link (es. " dell'intervento SRA01"); `classi`: le classi presenti (D-16),
 * altrimenti le colonne prima, altre, non classificate.
 */
export function colonneDomandePerAnno(indirizzo: IndirizzoCellaAnno, oggetto = '', classi: readonly ClasseDomande[] = []): Colonna<DomandePerAnnoRiga>[] {
  if (classi.length > 0) {
    // il totale dopo l'anno (wireframe domande, J27), poi una colonna per classe
    return [
      [
        'Totale',
        (r) => (
          <>
            <span className="font-monospace">{cellaTotaleClassi(r)}</span>
            <ApriNellElenco variante="testo" indirizzo={indirizzo(r, {})} descrizione={descrizione(r, oggetto, null)} />
          </>
        ),
      ],
      ...classi.map((c): Colonna<DomandePerAnnoRiga> => [
        c.nome,
        (r) => {
          const testo = cellaClasse(r.annualita, c);
          return (
            <>
              <span className="font-monospace">{testo}</span>
              {/* la nota di D1 solo a chi vedrebbe i link: il link del totale fa da prova del grant dell'elenco (review step9 passata 2, N1) */}
              {testo !== '-' && (classeNonApribile(c) ? indirizzo(r, {}) != null && <span className="d-block small">{NOTA_NON_APRIBILE}</span> : <ApriNellElenco variante="testo" indirizzo={indirizzo(r, { classe: c })} descrizione={descrizione(r, oggetto, c.nome)} />)}
            </>
          );
        },
      ]),
    ];
  }
  return CELLE_ANNO.map((c) => [
    c.titolo,
    (r) => (
      <>
        <span className="font-monospace">{numeroOpzionale(r[c.campo])}</span>
        <ApriNellElenco variante="testo" indirizzo={indirizzo(r, c.cella)} descrizione={descrizione(r, oggetto, c.cella.annualita ? c.titolo : null)} />
      </>
    ),
  ]);
}
