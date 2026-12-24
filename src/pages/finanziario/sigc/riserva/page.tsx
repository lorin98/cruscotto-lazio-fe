// Pagina /finanziario/sigc/riserva (green-fe step6): riserva al 5% (TX-0014). L'anno n sta nell'indirizzo in un parametro
// suo (?annoRiserva=, review step9 del 24/12/2026, J2), non nel filtro per anno di raccolta; i filtri del finanziario non si
// applicano (dato regionale, OP-FE-03).
import { PARAMETRO_ANNO_RISERVA, RiservaReport } from '../../../../features/finanziario';
import { useAnnoNellIndirizzo } from '../../../../shared/ui';
import { PaginaFinanziario } from '../../../../widgets/report-finanziario';

export default function Pagina() {
  const [anno, impostaAnno] = useAnnoNellIndirizzo(PARAMETRO_ANNO_RISERVA);
  return (
    <PaginaFinanziario percorso="/finanziario/sigc/riserva" conBarraFiltri={false} parametri={anno === undefined ? [] : [`Anno: ${anno}`]}>
      {() => <RiservaReport anno={anno} onCambiaAnno={impostaAnno} />}
    </PaginaFinanziario>
  );
}
