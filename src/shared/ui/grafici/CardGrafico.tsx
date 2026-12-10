// CardGrafico — card di un grafico (ADR 0027): titolo, interruttore Grafico / Tabella (la tabella equivalente e' il
// canale accessibile, WCAG 1.1.1 e 1.4.1), download, valori omessi dichiarati, nota sulla fonte. Se il grafico non e'
// disegnabile (opzioni null) dice perche' e mostra subito la tabella con cio' che c'e'. Download (09/10/2026): PNG del
// grafico come si vede, nella vista Grafico (usePngDelGrafico), poi i file dei dati che passa il chiamante (CSV e XLSX dal
// backend); il PNG prende il nome dei file dei dati, con l'estensione png (review v3 H-06). Una card puo' non avere il PNG
// (un'anteprima, es. il mini grafico del drawer dell'output regionale) e dire nei nomi dei pulsanti dei file dei dati di
// cosa sono quando non sono il solo grafico (l'export completo del report, l'output dell'intervento: WCAG 2.4.6), mentre
// il PNG resta "il grafico <titolo>" e il gruppo dei pulsanti dice i due contenuti (review V1 dell'istituzionale v1
// iter2): estensioni dell'istituzionale, facoltative. Il nome del PNG puo' dire di piu' del titolo (le schede del
// dettaglio procedurale: "di SRD01", review V8 del procedurale), facoltativo. Dentro <NonPertinente> (filtro SIGC opposto,
// revisioni del 31/10/2026, F3) la card dice il motivo sotto il titolo, non ha interruttore ne' Scarica ne' clic, il grafico
// e' in grigio e inerte e la tabella equivalente (quella dei dati, senza azioni) resta per gli strumenti assistivi.
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { nomeFile } from '../../lib/nome-file';
import { senzaIstruzioni } from '../../lib/sigc';
import type { DatiGrafico } from '../../lib/grafici';
import { Interruttore } from '../card/Interruttore';
import { CorpoNonPertinente, useNonPertinenza } from '../card/NonPertinente';
import { TestaCard } from '../card/Sezione';
import { Icona } from '../icona';
import { PulsantiScarica } from '../scarica/PulsantiScarica';
import type { Scaricamento } from '../scarica/PulsantiScarica';
import { TabellaDati } from '../tabella/TabelleSemplici';
import { Grafico } from './Grafico';
import type { AltezzaGrafico, ClicGrafico } from './Grafico';
import type { IstanzaGrafico } from './echarts';
import { usePngDelGrafico } from './usePngDelGrafico';

/** Vista della card: il grafico o la tabella equivalente. */
export type VistaGrafico = 'grafico' | 'tabella';
type Vista = VistaGrafico;

/** Convalida di una vista salvata fuori dal componente (es. nello state della history, che e' `unknown`). */
export const eVistaGrafico = (v: unknown): v is VistaGrafico => v === 'grafico' || v === 'tabella';

const VISTE = [
  { valore: 'grafico', etichetta: 'Grafico' },
  { valore: 'tabella', etichetta: 'Tabella' },
] as const;

/**
 * Interruttore Grafico | Tabella, sempre in quest'ordine: quello di ogni card e quello di una pagina con le due viste (es.
 * il riepilogo), un solo componente (review delta 21/10 X3-b e passata 2 H2), sull'interruttore del kit. `etichetta`: il
 * nome del gruppo per i lettori di schermo; `className`: classi in piu' (es. il margine).
 */
export function InterruttoreVista({ etichetta, vista, onVista, className }: { etichetta: string; vista: Vista; onVista: (v: Vista) => void; className?: string }) {
  // nel corpo non pertinente niente interruttore, come nelle card grafico (review V2-03)
  const np = useNonPertinenza();
  if (np) return null;
  return <Interruttore etichetta={etichetta} opzioni={VISTE} scelta={vista} onScelta={onVista} className={className} />;
}

function VociOmesse({ omessi }: { omessi: readonly string[] }) {
  if (omessi.length === 0) return null;
  return (
    <details className="ui-omessi">
      <summary>{omessi.length === 1 ? '1 voce non nel grafico' : `${omessi.length} voci non nel grafico`}</summary>
      <ul>
        {omessi.map((o, n) => (
          <li key={`${n}-${o}`}>{o}</li>
        ))}
      </ul>
    </details>
  );
}

/** Il nome del PNG: quello del primo file dei dati con l'estensione png, altrimenti dal titolo. */
function nomePng(titolo: string, scaricamenti: readonly Scaricamento[]): string {
  const dati = scaricamenti.find((s) => s.file)?.file;
  return dati ? dati.replace(/\.[^.]+$/, '.png') : nomeFile(titolo, 'png');
}

/**
 * Il gruppo dei pulsanti e i suoi file. Senza `oggettoDati` tutto e' il grafico ("il grafico <titolo>", o `oggettoPng`).
 * Con `oggettoDati` il PNG resta il grafico, i file dei dati hanno il loro oggetto e il gruppo dice i due contenuti
 * (review X3 e V1 dell'istituzionale).
 */
function pulsantiDellaCard(titolo: string, png: readonly Scaricamento[], dati: readonly Scaricamento[], oggetti: { png?: string; dati?: string }): { oggetto: string; scaricamenti: Scaricamento[] } {
  const grafico = oggetti.png ?? `il grafico ${titolo}`;
  const oggettoDati = oggetti.dati;
  if (oggettoDati === undefined) return { oggetto: grafico, scaricamenti: [...png, ...dati] };
  return { oggetto: `${grafico} e ${oggettoDati}`, scaricamenti: [...png.map((s) => ({ ...s, oggetto: grafico })), ...dati.map((s) => ({ ...s, oggetto: oggettoDati }))] };
}

/** Il grafico (vista Grafico) o il motivo dell'assenza, e la tabella equivalente quando serve. */
function CorpoCard({
  dati,
  vista,
  altezza,
  onClic,
  onIstanza,
  tabella,
}: {
  dati: DatiGrafico;
  vista: Vista;
  altezza: AltezzaGrafico;
  onClic?: (p: ClicGrafico) => void;
  onIstanza: (c: IstanzaGrafico | null) => void;
  tabella?: ReactNode;
}) {
  const opzioni = dati.opzioni;
  return (
    <>
      {opzioni ? (
        <div hidden={vista !== 'grafico'}>
          <Grafico opzioni={opzioni} altezza={altezza} onClic={onClic} onIstanza={onIstanza} />
        </div>
      ) : (
        <p className="ui-grafico-assente">
          <Icona nome="it-info-circle" />
          <span>{`Grafico non disponibile: ${dati.motivoAssenza ?? 'dati insufficienti'}.`}</span>
        </p>
      )}
      {(!opzioni || vista === 'tabella') && (tabella ?? <TabellaDati tabella={dati.tabella} />)}
    </>
  );
}

interface PropsCardGrafico {
  titolo: string;
  sottotitolo?: string;
  /** Le istruzioni d'uso dopo il sottotitolo ("Clic su una barra: ..."): la card non pertinente non le mostra (M-04). */
  istruzione?: string;
  dati: DatiGrafico;
  fonte: string;
  altezza?: AltezzaGrafico;
  onClic?: (p: ClicGrafico) => void;
  strumenti?: ReactNode;
  /** File dei dati del grafico (CSV, XLSX), dopo il PNG. */
  scaricamenti?: readonly Scaricamento[];
  livello?: 2 | 3;
  /**
   * Tabella equivalente al posto di quella generata da `dati.tabella`, con gli stessi valori: serve quando le celle portano
   * le azioni del clic sul grafico (es. i link all'elenco operativo), cosi' la vista Tabella e' anche il percorso da tastiera.
   */
  tabella?: ReactNode;
  /** Base del nome del PNG quando la card non ha file dei dati (es. il grafico di una scheda: con il suo identificativo). */
  nomeFile?: string;
  /** Vista da cui ripartire (es. tornando indietro alla pagina: la vista Tabella e' il percorso da tastiera del clic). */
  vistaIniziale?: Vista;
  /** Notifica della vista scelta dall'utente (es. per conservarla nello state della history). */
  onVista?: (vista: Vista) => void;
  /**
   * Completa "Scarica …" nei nomi dei pulsanti dei file dei dati (CSV, XLSX) quando non sono il solo grafico, es. "i dati
   * della verifica SMP non SIGC" (default: come il PNG, "il grafico <titolo>"); il gruppo dei pulsanti diventa "Scarica il
   * grafico <titolo> e <oggettoDati>".
   */
  oggettoDati?: string;
  /**
   * Completa "Scarica …" nel nome del pulsante del PNG quando il titolo non basta a dire di cosa e' il grafico, es. "il
   * grafico Domande di sostegno per stato di SRD01" in una scheda del dettaglio (default: "il grafico <titolo>").
   */
  oggettoPng?: string;
  /** Nessun PNG: la card e' un'anteprima senza scaricamento (es. il mini grafico di un drawer). */
  senzaPng?: boolean;
  /**
   * Una riga di testo sotto il grafico, solo nella vista Grafico di un grafico disegnato, e nell'intestazione del PNG (es. le
   * domande senza stato area programmazione che non sono una barra: note del 09/12/2026, P1; review step9 del 10/12/2026).
   */
  nota?: string;
}

/** La vista della card: quella da cui ripartire (o il grafico), poi la scelta dell'utente, notificata a chi la vuole. */
function useVista(iniziale: Vista | undefined, onVista: ((v: Vista) => void) | undefined): [Vista, (v: Vista) => void] {
  const [vista, setVista] = useState<Vista>(iniziale ?? 'grafico');
  return [
    vista,
    (v) => {
      setVista(v);
      onVista?.(v);
    },
  ];
}

export function CardGrafico(props: PropsCardGrafico) {
  const np = useNonPertinenza();
  return np ? <CardNonPertinente {...props} /> : <CardNormale {...props} />;
}

function CardNormale(props: PropsCardGrafico) {
  const { titolo, dati, fonte, altezza = 'normale', onClic, strumenti, scaricamenti = [], livello = 2, tabella, nomeFile: base, oggettoDati, oggettoPng, senzaPng } = props;
  const sottotitolo = [props.sottotitolo, props.istruzione].filter(Boolean).join('. ') || undefined;
  const id = useId();
  const [vista, setVista] = useVista(props.vistaIniziale, props.onVista);
  const disegnabile = dati.opzioni !== null;
  // il PNG solo nella vista Grafico: nella vista Tabella il grafico e' nascosto e non ha dimensioni
  const { onIstanza, png } = usePngDelGrafico({ titolo, fonte: fonteDelPng(fonte, props.nota), file: nomePng(base ?? titolo, scaricamenti), attivo: disegnabile && vista === 'grafico' && !senzaPng });
  const strumentiCard = (
    <>
      {strumenti}
      {disegnabile && <InterruttoreVista etichetta={`Vista di ${titolo}`} vista={vista} onVista={setVista} />}
      <PulsantiScarica {...pulsantiDellaCard(titolo, png, scaricamenti, { png: oggettoPng, dati: oggettoDati })} />
    </>
  );
  return (
    // data-card-grafico: la card con grafico o con il motivo dell'assenza (i test la distinguono da una Sezione omonima)
    <section className="ui-card ui-dissolvenza" aria-labelledby={id} data-card-grafico={disegnabile ? 'grafico' : 'assente'}>
      <TestaCard id={id} titolo={titolo} sottotitolo={sottotitolo} livello={livello} strumenti={strumentiCard} />
      <CorpoCard dati={dati} vista={vista} altezza={altezza} onClic={onClic} onIstanza={onIstanza} tabella={tabella} />
      <NotaDelGrafico testo={props.nota} disegnabile={disegnabile} vista={vista} />
      <VociOmesse omessi={dati.omessi} />
      <Fonte testo={fonte} />
    </section>
  );
}

/** La nota parla del grafico: solo nella vista Grafico di un grafico disegnato (review V6 del 10/12/2026). */
function NotaDelGrafico({ testo, disegnabile, vista }: { testo: string | undefined; disegnabile: boolean; vista: Vista }) {
  return testo && disegnabile && vista === 'grafico' ? <p className="small mt-2 mb-0">{testo}</p> : null;
}

/** La fonte nell'intestazione del PNG, con la nota sotto il grafico se c'e' (review X3 del 10/12/2026). */
function fonteDelPng(fonte: string, nota: string | undefined): string {
  return nota ? `${fonte} ${nota}` : fonte;
}

function Fonte({ testo }: { testo: string }) {
  return (
    <p className="ui-fonte">
      <Icona nome="it-info-circle" />
      {testo}
    </p>
  );
}

/** Nessuna istanza da tenere: la card non pertinente non scarica il PNG. */
const nessunaIstanza = () => undefined;

/**
 * La card col filtro SIGC opposto: motivo, grafico in grigio e non attivabile, voci omesse, e la tabella dei dati per gli
 * strumenti assistivi (nascosta alla vista, fuori dalla tabulazione: dentro il corpo non pertinente, review J-02).
 */
function CardNonPertinente({ titolo, sottotitolo, dati, fonte, altezza = 'normale', livello = 2 }: PropsCardGrafico) {
  const id = useId();
  return (
    <section className="ui-card ui-dissolvenza" aria-labelledby={id} data-card-grafico="non-pertinente">
      {/* il sottotitolo senza le istruzioni d'uso: il clic e lo zoom non valgono nel corpo non pertinente (H-08, A-06) */}
      <TestaCard id={id} titolo={titolo} sottotitolo={senzaIstruzioni(sottotitolo)} livello={livello} />
      <CorpoNonPertinente>
        {dati.opzioni ? (
          <Grafico opzioni={dati.opzioni} altezza={altezza} onIstanza={nessunaIstanza} />
        ) : (
          <p className="ui-grafico-assente">{`Grafico non disponibile: ${dati.motivoAssenza ?? 'dati insufficienti'}.`}</p>
        )}
        <div className="visually-hidden">
          <TabellaDati tabella={dati.tabella} />
        </div>
      </CorpoNonPertinente>
      {/* le voci omesse fuori dal corpo: si aprono come nelle card normali, sono lettura del dato (review X-04) */}
      <VociOmesse omessi={dati.omessi} />
      <Fonte testo={fonte} />
    </section>
  );
}
