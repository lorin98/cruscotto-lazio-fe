// TabellaStatiInterventi — la tabella "Domande di sostegno (di pagamento) per intervento e stato" (flusso stati approvato,
// RF027, RF028): TabellaInterattiva del kit (cerca, ordina, colonne, paginazione) con l'intervento come intestazione di
// riga (codice e descrizione di TX-0024), il totale e il di cui non rilasciate, una colonna per voce di SR-01 con
// l'intestazione breve e la descrizione completa nel nome accessibile; la voce senza fonte e una distribuzione assente sono
// "non disponibile", mai 0 ne' "-". Note del 09/12/2026 (P2): niente colonna "Altri stati" (gli stati SIAN fuori dal catalogo
// di SR-01, sui dati sempre vuota): se ce ne sono, una riga sotto la tabella li dice; restano nel totale, nel grafico e nei
// file. Il piede e' il totale del backend (mai sommato nel browser). Riga apribile (clic o Invio) verso l'anteprima; CSV e
// XLSX dell'intero report negli strumenti.
import type { ReactNode } from 'react';
import { descrizioneIntervento } from '../../../entities/filtri';
import { maiuscolaIniziale } from '../../../shared/lib';
import { PulsantiScarica, Sezione, TabellaInterattiva } from '../../../shared/ui';
import type { ColonnaTabella, RigaPiede, Scaricamento } from '../../../shared/ui';
import type { Distribuzione, RigaStati, ValoriFiltri, VoceStato } from '../lib/dto';
import { NOTA_FILE } from '../lib/formato';
import { domandeAltroStato, notaAltriStati, titoloBreve, voceDi } from '../lib/stati';
import { NumeroONonDisponibile } from './comuni';

type Riga = RigaStati & { codiceIntervento: string };

const numero = (n: number | null | undefined) => <NumeroONonDisponibile n={n} />;

/** La colonna di una voce di SR-01: le domande dell'intervento nella voce (null = senza fonte). */
function colonnaVoce(v: VoceStato): ColonnaTabella<Riga> {
  const domande = (r: Riga) => voceDi(r.stati, v.stato)?.domande ?? null;
  const breve = titoloBreve(v);
  const esteso = maiuscolaIniziale(v.descrizione);
  return { chiave: `voce:${v.stato}`, titolo: breve, nomeEsteso: esteso === breve ? undefined : esteso, valore: domande, resa: (r) => numero(domande(r)), numerica: true };
}

/**
 * La colonna dell'altro stato scelto dal grafico: senza colonne "Altri stati" (P2) il filtro su un altro stato mostrerebbe
 * gli interventi senza il loro numero (review X5 del 10/12/2026); c'e' solo col filtro.
 */
function colonnaAltro(codice: string): ColonnaTabella<Riga> {
  const domande = (r: Riga) => domandeAltroStato(r.stati, codice);
  return { chiave: `altro:${codice}`, titolo: codice, nomeEsteso: `Altro stato: ${codice} (codice SIAN fuori catalogo)`, valore: domande, resa: (r) => numero(domande(r)), numerica: true };
}

/** Le colonne: intervento, totale, di cui non rilasciate, le voci del totale (note del 09/12/2026: niente altri stati), l'altro stato scelto. */
function colonne(totale: Distribuzione | undefined, valori: ValoriFiltri | undefined, altroScelto: string | undefined): ColonnaTabella<Riga>[] {
  return [
    { chiave: 'intervento', titolo: 'Intervento', valore: (r) => r.codiceIntervento, resa: (r) => [r.codiceIntervento, descrizioneIntervento(valori?.interventi, r.codiceIntervento)].filter(Boolean).join(' - '), fissa: true },
    { chiave: 'totale', titolo: 'Totale', valore: (r) => r.stati?.totale ?? null, resa: (r) => numero(r.stati?.totale), numerica: true },
    { chiave: 'nonRilasciate', titolo: 'Di cui non rilasciate', valore: (r) => r.stati?.domandeNonRilasciate ?? null, resa: (r) => numero(r.stati?.domandeNonRilasciate), numerica: true },
    ...(totale?.voci ?? []).map(colonnaVoce),
    ...(altroScelto ? [colonnaAltro(altroScelto)] : []),
  ];
}

/** Il piede: il totale del backend, con la voce senza fonte "non disponibile". */
function piede(totale: Distribuzione | undefined, altroScelto: string | undefined): RigaPiede[] {
  if (!totale) return [];
  const voci = Object.fromEntries(totale.voci.map((v) => [`voce:${v.stato}`, numero(v.domande)]));
  const altro = altroScelto ? { [`altro:${altroScelto}`]: numero(domandeAltroStato(totale, altroScelto)) } : {};
  return [{ intervento: 'Totale (dal backend, tutti gli interventi dei filtri)', totale: numero(totale.totale), nonRilasciate: numero(totale.domandeNonRilasciate), ...voci, ...altro }];
}

interface PropsTabella {
  titolo: string;
  righe: readonly Riga[];
  totale: Distribuzione | undefined;
  valori: ValoriFiltri | undefined;
  scaricamenti: readonly Scaricamento[];
  onRiga: (codice: string) => void;
  /** Sopra la tabella: il filtro della voce scelta dal grafico. */
  sopra?: ReactNode;
  /** Il codice dell'altro stato scelto dal grafico: la sua colonna, finche' c'e' il filtro. */
  altroScelto?: string;
}

export function TabellaStatiInterventi({ titolo, righe, totale, valori, scaricamenti, onRiga, sopra, altroScelto }: PropsTabella) {
  const nota = notaAltriStati(totale);
  return (
    <Sezione titolo={titolo}>
      {sopra}
      <TabellaInterattiva
        caption={`${titolo}: l'intervento è l'intestazione di riga, le voci di SR-01 le colonne (scegli quali con Colonne)`}
        righe={righe}
        colonne={colonne(totale, valori, altroScelto)}
        chiaveRiga={(r) => r.codiceIntervento}
        testoRicerca={(r) => `${r.codiceIntervento} ${descrizioneIntervento(valori?.interventi, r.codiceIntervento) ?? ''}`}
        segnapostoRicerca="Cerca per codice o descrizione dell'intervento"
        notaRicerca={NOTA_FILE}
        etichettaRiga={(r) => `Apri l'anteprima dell'intervento ${r.codiceIntervento}`}
        onRiga={(r) => onRiga(r.codiceIntervento)}
        righePiede={piede(totale, altroScelto)}
        strumenti={<PulsantiScarica oggetto={`la tabella ${titolo}`} scaricamenti={scaricamenti} />}
      />
      {nota && <p className="small mt-2 mb-0">{nota}</p>}
    </Sezione>
  );
}
