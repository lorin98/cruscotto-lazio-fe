// features/procedurale — public API (barrel): le pagine, la Home e il menu compongono solo da qui. Panoramica, stati delle
// domande di sostegno e di pagamento, domande ammesse, riepilogo per intervento
// (TX-0024..TX-0029; le sottofasi TX-0031 e TX-0032 sono uscite con le note del 09/12/2026) e il dettaglio procedurale dell'intervento che li compone, coi valori dei filtri della slice stessa;
// dal riallineamento degli ambiti del 29/10/2026 le determine di una domanda (TX-0020, dal fisico), mentre le Unit Amount
// (TX-0030) sono del fisico.
export { Panoramica } from './ui/Panoramica';
export { StatiPagamento, StatiSostegno } from './ui/StatiDomande';
export { DomandeAmmesse } from './ui/DomandeAmmesse';
export { Riepilogo } from './ui/Riepilogo';
export { DettaglioIntervento } from './ui/DettaglioIntervento';
export { DetermineDellaDomanda } from './ui/DetermineDellaDomanda';
export { pagineVisibili, ricercaConservata } from './lib/pagine';
export { AnteprimaProcedurale } from './ui/AnteprimaProcedurale';
