// SinotticoDomande — sinottico sopra le righe (pattern interrogazione, ADR 0029; wireframe domande): indicatori e grafici
// della vista per ambito, tutti campi di SinotticoElenco (TX-0057) calcolati dal server sull'INTERO insieme filtrato, mai
// somme della pagina. Un importo assente non e' mai zero (il motivo lo dice la tessera). Mentre arriva il sinottico dei
// criteri nuovi restano i numeri precedenti, dichiarati in aggiornamento (aria-busy e avviso: review v1 V-03). Il clic su
// una barra aggiunge il filtro della voce; la vista Tabella della card ha lo stesso comando per voce, il percorso da
// tastiera (V-18). Le voci che il filtro non accetta non hanno clic (vedi lib/grafici); con le chiavi dei report
// procedurali il grafico per stato non ha clic e lo dice (review v2 X-04). Kit UI v2: Kpi, CardGrafico, TabellaStatica.
// Note di revisione del 17/11/2026 (punto 6): "Panoramica domande" con le card a punti elenco (domande totali, stato di
// pagamento con le cinque voci esclusive di D-05 Rev. 3 del backend, riepilogo degli importi).
import { Fragment, useMemo } from 'react';
import type { ReactNode } from 'react';
import { VOCI_STATO_PAGAMENTO } from '../../../entities/domanda';
import { NON_DISPONIBILE, formatNumber } from '../../../shared/lib';
import type { TabellaEquivalente } from '../../../shared/lib';
import { AvvisoAggiornamento, CardGrafico, Griglia, Kpi, TabellaStatica, ValoreCompatto } from '../../../shared/ui';
import type { ClicGrafico, ColonnaStatica } from '../../../shared/ui';
import type { SinotticoElenco } from '../api';
import { unitaElenco } from '../lib/criteri';
import type { Voce, VoceAnnoAnnualita } from '../lib/dto';
import {
  TESTI_RIPARTIZIONE,
  codiceVoceAnnualita,
  filtroDalClic,
  filtroDellaVoce,
  graficoAnnoAnnualita,
  graficoRipartizione,
  nomeAnno,
  nomeAnnualita,
  nomeVoce,
  voceDelCodice,
} from '../lib/grafici';
import type { Ripartizione } from '../lib/grafici';
import { testoAggregato, testoConteggio, testoQuotaPagata, testoSenzaImporto, testoSommaCompatta } from '../lib/formato';
import type { Indicatore, Vista } from '../lib/viste';

const FONTE = 'Fonte: panoramica delle domande (TX-0057), calcolata dal server su tutte le domande filtrate, non sulla pagina.';

/** Tessera di una somma: la nota delle domande senza importo e, se c'e', una nota in piu' (quota, liquidato e recuperato). */
function KpiSomma({ etichetta, somma, icona, altro }: { etichetta: string; somma: SinotticoElenco['richiesto']; icona: 'it-chart-line' | 'it-card'; altro?: string }) {
  const t = testoSommaCompatta(somma);
  const nota = [t.nota, altro].filter(Boolean).join(' - ') || undefined;
  return <Kpi etichetta={etichetta} valore={t.valore} valorePieno={t.pieno} nota={nota} icona={icona} />;
}

function KpiAggregato({ etichetta, campo, s, tono, icona }: { etichetta: string; campo: 'liquidato' | 'recuperato'; s: SinotticoElenco; tono: 'verde' | 'ambra'; icona: 'it-card' | 'it-refresh' }) {
  const t = testoAggregato(s[campo], campo);
  return <Kpi etichetta={etichetta} valore={t.valore} valorePieno={t.pieno} nota={t.nota} icona={icona} tono={tono} />;
}

const n = (v: number | undefined) => formatNumber(v ?? 0);

/**
 * Una voce dell'elenco col numero in grassetto e la sua voce al singolare o al plurale ("3.150 domande di sostegno"). Un
 * conteggio assente nella risposta non diventa zero: la voce dice "non disponibile" (review step9 del 18/11/2026, J-01).
 */
function voceNumero(chiave: string, v: number | null | undefined, singolare: string, plurale: string) {
  return {
    chiave,
    contenuto:
      v == null ? (
        <>
          {`${plurale}: `}
          <strong>{NON_DISPONIBILE}</strong>
        </>
      ) : (
        <>
          <strong>{formatNumber(v)}</strong> {v === 1 ? singolare : plurale}
        </>
      ),
  };
}

/** Una voce "SIGC: 645" (card Presentate, P9): un conteggio assente dice "non disponibile", mai zero. */
function voceEtichetta(chiave: string, etichetta: string, v: number | null | undefined) {
  return {
    chiave,
    contenuto: (
      <>
        {`${etichetta}: `}
        <strong>{v == null ? NON_DISPONIBILE : formatNumber(v)}</strong>
      </>
    ),
  };
}

/** Una voce del riepilogo degli importi: la somma compatta col valore pieno per i lettori di schermo e il suggerimento (R09). */
function voceImporto(chiave: string, etichetta: string, somma: SinotticoElenco['richiesto']) {
  const t = testoSommaCompatta(somma);
  return {
    chiave,
    contenuto: (
      <>
        {`${etichetta}: `}
        <strong>
          <ValoreCompatto valore={t.valore} pieno={t.pieno} />
        </strong>
      </>
    ),
  };
}

/** "liquidato 1,2 M - recuperato 3 k" (wireframe: nota della tessera Ancora da pagare nella vista generale). */
function notaLiquidatoRecuperato(s: SinotticoElenco): string {
  return `liquidato ${testoAggregato(s.liquidato, 'liquidato').valore} - recuperato ${testoAggregato(s.recuperato, 'recuperato').valore}`;
}

// un indicatore per voce della vista (lib/viste): tutti campi del sinottico, mai calcoli sulle righe. Pagato e Ancora da
// pagare portano quota e liquidato/recuperato quando la vista non ha le tessere proprie (wireframe, review v1 V-09).
const INDICATORI: Record<Indicatore, (s: SinotticoElenco, vista: Vista) => ReactNode> = {
  // note di revisione del 17/11/2026 (punto 6): il totale e, a punti elenco, le domande di sostegno e di pagamento
  domande: (s) => (
    <Kpi
      etichetta="Domande totali"
      valore={n(s.domande)}
      elenco={{
        intestazione: 'Di cui:',
        voci: [voceNumero('sostegno', s.sostegno, 'domanda di sostegno', 'domande di sostegno'), voceNumero('pagamento', s.pagamento, 'domanda di pagamento', 'domande di pagamento')],
      }}
      icona="it-files"
    />
  ),
  // revisione interna del procedurale del 22/12/2026 (P9): "Di cui:" SIGC e NO SIGC per domanda, che sommano alle presentate
  presentate: (s) => (
    <Kpi
      etichetta="Presentate"
      valore={n(s.presentate)}
      elenco={{
        intestazione: 'Di cui:',
        voci: [voceEtichetta('sigc', 'SIGC', s.sigc), voceEtichetta('noSigc', 'NO SIGC', s.presentateNoSigc)],
      }}
      icona="it-file-signed"
      tono="verde"
    />
  ),
  beneficiari: (s) => <Kpi etichetta="Beneficiari distinti" valore={n(s.beneficiari)} icona="it-user" tono="scuro" />,
  // le cinque voci esclusive dello stato di pagamento (D-05 Rev. 3 del backend): sommano alle domande totali
  esitiPagamento: (s) => (
    <Kpi
      etichetta="Riepilogo domande per stato di pagamento"
      elenco={{
        intestazione: 'Di cui:',
        // le voci dal vocabolario della domanda (una sola tabella, J-06)
        voci: VOCI_STATO_PAGAMENTO.map((v) => voceNumero(v.campo, s[v.campo], v.singolare, v.plurale)),
      }}
      icona="it-check-circle"
      tono="ambra"
    />
  ),
  riepilogoImporti: (s) => (
    <Kpi
      etichetta="Riepilogo degli importi"
      elenco={{
        voci: [
          voceImporto('richiesto', 'Totale importo richiesto', s.richiesto),
          voceImporto('ammesso', 'Totale importo ammesso', s.ammesso),
          voceImporto('pagato', 'Totale importo pagato', s.pagato),
          voceImporto('daPagare', 'Totale importo da pagare', s.ancoraDaPagare),
        ],
      }}
      nota={testoSenzaImporto(s)}
      icona="it-card"
      tono="verde"
    />
  ),
  richiesto: (s) => <KpiSomma etichetta="Richiesto" somma={s.richiesto} icona="it-chart-line" />,
  ammesso: (s) => <KpiSomma etichetta="Ammesso" somma={s.ammesso} icona="it-chart-line" />,
  pagato: (s, v) => (
    <KpiSomma etichetta="Pagato" somma={s.pagato} icona="it-card" altro={v.indicatori.includes('quotaPagata') ? undefined : `quota pagata sull'ammesso: ${testoQuotaPagata(s.quotaPagata)}`} />
  ),
  ancoraDaPagare: (s, v) => <KpiSomma etichetta="Ancora da pagare" somma={s.ancoraDaPagare} icona="it-card" altro={v.indicatori.includes('liquidato') ? undefined : notaLiquidatoRecuperato(s)} />,
  liquidato: (s) => <KpiAggregato etichetta="Liquidato negli elenchi" campo="liquidato" s={s} icona="it-card" tono="verde" />,
  recuperato: (s) => <KpiAggregato etichetta="Recuperato" campo="recuperato" s={s} icona="it-refresh" tono="ambra" />,
  quotaPagata: (s) => (
    <Kpi etichetta="Quota pagata sull'ammesso" valore={testoQuotaPagata(s.quotaPagata)} quota={s.quotaPagata == null ? null : s.quotaPagata / 100} icona="it-chart-line" />
  ),
};

interface RigaRipartizione {
  voce: Voce;
  /** La riga della tabella equivalente del grafico per la stessa voce: voce e numero. */
  dati: readonly string[];
}

/**
 * Tabella equivalente della card con il comando "Filtra" per voce (tabella del kit, review v2 H-03): gli stessi valori
 * della tabella del grafico, calcolati una volta. La riga ha la chiave della voce, mai la posizione: una voce che sale in
 * cima dopo il filtro resta la stessa riga e il focus resta sul suo comando (review v2 X-03). Senza clic (statoSenzaClic)
 * la colonna Filtro non c'e'.
 */
function TabellaRipartizione({ r, voci, tabella, onFiltra }: { r: Ripartizione; voci: readonly Voce[]; tabella: TabellaEquivalente; onFiltra?: (r: Ripartizione, valore: string) => void }) {
  const t = TESTI_RIPARTIZIONE[r];
  const righe: RigaRipartizione[] = voci.map((voce, k) => ({ voce, dati: tabella.righe[k] ?? [] }));
  const colonne: ColonnaStatica<RigaRipartizione>[] = [
    { chiave: 'voce', titolo: tabella.colonne[0] ?? t.colonna, resa: (x) => x.dati[0] },
    { chiave: 'domande', titolo: tabella.colonne[1] ?? 'Domande', resa: (x) => x.dati[1], numerica: true },
  ];
  if (onFiltra) {
    colonne.push({
      chiave: 'filtro',
      titolo: 'Filtro',
      resa: ({ voce }) => {
        const valore = filtroDellaVoce(r, voce);
        return valore ? (
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => onFiltra(r, valore)}>
            {`Filtra per ${t.nellaFrase} ${nomeVoce(r, voce)}`}
          </button>
        ) : (
          ''
        );
      },
    });
  }
  return <TabellaStatica caption={tabella.caption} colonne={colonne} righe={righe} chiaveRiga={({ voce }, k) => voce.chiave ?? `voce-${k}`} />;
}

/** Perche' il grafico per stato non filtra con le chiavi dei report procedurali (review v2 X-04). */
const NOTA_SENZA_CLIC =
  "Con il filtro sullo stato della domanda di sostegno o di pagamento (report procedurale) lo stato SIAN vale in alternativa: il clic su una barra allargherebbe l'insieme, quindi non filtra. Togli quel filtro per filtrare dal grafico.";

function GraficoRipartizione({ r, sinottico, onFiltra, senzaClic }: { r: Ripartizione; sinottico: SinotticoElenco; onFiltra: (r: Ripartizione, valore: string) => void; senzaClic: boolean }) {
  const voci = sinottico[r];
  const dati = useMemo(() => graficoRipartizione(r, voci), [r, voci]);
  const testi = TESTI_RIPARTIZIONE[r];
  const onClic = (p: ClicGrafico) => {
    const valore = filtroDalClic(p);
    if (valore) onFiltra(r, valore);
  };
  return (
    <CardGrafico
      titolo={testi.titolo}
      sottotitolo={senzaClic ? NOTA_SENZA_CLIC : `Clic su una barra, o "Filtra" nella vista Tabella: aggiunge il filtro ${testi.nellaFrase}.`}
      dati={dati}
      fonte={`Fonte: TX-0057 (${r}).`}
      altezza={r === 'perStato' ? 'alto' : 'normale'}
      onClic={senzaClic ? undefined : onClic}
      tabella={<TabellaRipartizione r={r} voci={voci ?? []} tabella={dati.tabella} onFiltra={senzaClic ? undefined : onFiltra} />}
    />
  );
}

/** La tabella della card per anno e annualita' col comando "Filtra per 2025, 1a annualità" per voce (percorso da tastiera). */
function TabellaAnnoAnnualita({ voci, onFiltra }: { voci: readonly VoceAnnoAnnualita[]; onFiltra: (v: VoceAnnoAnnualita) => void }) {
  const tabella = graficoAnnoAnnualita(voci).tabella;
  const righe = voci.map((voce, k) => ({ voce, dati: tabella.righe[k] ?? [] }));
  const colonne: ColonnaStatica<(typeof righe)[number]>[] = tabella.colonne.map((titolo, c) => ({ chiave: `c${c}`, titolo, resa: (x) => x.dati[c], numerica: c >= 2 }));
  colonne.push({
    chiave: 'filtro',
    titolo: 'Filtro',
    resa: ({ voce }) => (
      <button type="button" className="btn btn-link btn-sm p-0" onClick={() => onFiltra(voce)}>
        {`Filtra per ${nomeAnno(voce.anno)}, ${nomeAnnualita(voce.annualita, true)}`}
      </button>
    ),
  });
  // la chiave e' la voce, senza la posizione (review step9 J4): dopo "Filtra per" la card si ricalcola sull'insieme filtrato, la riga
  // della voce resta montata e il focus resta sul comando (wireframe domande, note WCAG)
  return <TabellaStatica caption={tabella.caption} colonne={colonne} righe={righe} chiaveRiga={({ voce }) => codiceVoceAnnualita(voce)} />;
}

/** Quante domande non hanno un importo nelle voci della card: la nota sotto la tabella, solo se serve. */
function notaSenzaImporto(voci: readonly VoceAnnoAnnualita[]): string | undefined {
  const conta = (campo: 'richiesto' | 'ammesso' | 'pagato') => voci.reduce((s, v) => s + (v[campo]?.senzaValore ?? 0), 0);
  const parti = (['richiesto', 'ammesso', 'pagato'] as const).flatMap((c) => (conta(c) > 0 ? [`${c} ${formatNumber(conta(c))}`] : []));
  return parti.length > 0 ? `Somme delle domande con l'importo: senza importo ${parti.join(', ')}` : undefined;
}

/**
 * Domande per anno di raccolta e annualita' (revisioni della riunione del 18/12/2026, F3; perAnnoAnnualita di TX-0057, D-05
 * Rev. 4 del backend): barre impilate e la vista Tabella di partenza; il clic, o "Filtra", aggiunge anno e numero di
 * annualita' (oppure annualita=ALTRE o NON_CLASSIFICATE per le voci senza numero).
 */
function CardAnnoAnnualita({ sinottico, onFiltra }: { sinottico: SinotticoElenco; onFiltra: (v: VoceAnnoAnnualita) => void }) {
  const voci = useMemo(() => sinottico.perAnnoAnnualita ?? [], [sinottico.perAnnoAnnualita]);
  const dati = useMemo(() => graficoAnnoAnnualita(voci), [voci]);
  const onClic = (p: ClicGrafico) => {
    const codice = filtroDalClic(p);
    const voce = codice ? voceDelCodice(voci, codice) : undefined;
    if (voce) onFiltra(voce);
  };
  return (
    <CardGrafico
      titolo="Domande per anno di raccolta e annualità"
      sottotitolo={
        'Per ogni anno di raccolta, le domande di ogni annualità: presentate, pagate e importi. Le domande NO SIGC non hanno annualità (conta solo l\'anno). ' +
        'Clic su un segmento, o "Filtra" nella vista Tabella: aggiunge anno e annualità.'
      }
      dati={dati}
      fonte="Fonte: TX-0057 (perAnnoAnnualita). Pagate: domande pagate per intero o in parte, come nel sinottico (le domande senza importi non contano)."
      nota={notaSenzaImporto(voci)}
      vistaIniziale="tabella"
      onClic={onClic}
      tabella={<TabellaAnnoAnnualita voci={voci} onFiltra={onFiltra} />}
    />
  );
}

export function SinotticoDomande({
  sinottico,
  vista,
  inAggiornamento,
  onFiltra,
  onFiltraAnnualita,
  statoSenzaClic = false,
}: {
  sinottico: SinotticoElenco;
  vista: Vista;
  inAggiornamento: boolean;
  onFiltra: (r: Ripartizione, valore: string) => void;
  /** Clic su una voce della card per anno e annualita': aggiunge i suoi filtri (F3). */
  onFiltraAnnualita?: (v: VoceAnnoAnnualita) => void;
  /** Il grafico per stato senza clic (chiavi dei report procedurali attive: review v2 X-04). */
  statoSenzaClic?: boolean;
}) {
  return (
    <section className="ui-sinottico ui-risultati" aria-labelledby="t-sinottico" aria-busy={inAggiornamento}>
      <h2 id="t-sinottico">Panoramica domande</h2>
      <AvvisoAggiornamento attivo={inAggiornamento} testo="Aggiornamento della panoramica: restano visibili i numeri precedenti finché arrivano i nuovi." />
      {/* mai il numero precedente detto "con questi filtri" mentre arriva il nuovo (review v2 V-04) */}
      <p className="visually-hidden">{testoConteggio(sinottico.domande ?? 0, unitaElenco('domande'), { inAggiornamento })}</p>
      <Griglia colonne={4}>
        {vista.indicatori.map((id) => (
          <Fragment key={id}>{INDICATORI[id](sinottico, vista)}</Fragment>
        ))}
      </Griglia>
      {vista.grafici.length > 0 && (
        <Griglia colonne={2}>
          {vista.grafici.map((r) => (
            <GraficoRipartizione key={r} r={r} sinottico={sinottico} onFiltra={onFiltra} senzaClic={statoSenzaClic && r === 'perStato'} />
          ))}
        </Griglia>
      )}
      {(vista.card ?? []).includes('perAnnoAnnualita') && <CardAnnoAnnualita sinottico={sinottico} onFiltra={(v) => onFiltraAnnualita?.(v)} />}
      <p className="ui-fonte">{FONTE}</p>
    </section>
  );
}
