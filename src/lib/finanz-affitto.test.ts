import { describe, it, expect } from 'vitest';
import { calcolaAffittoVsAcquisto } from './finanz-engine';

// Valori predefiniti del simulatore
const base = { valoreImmobile: 250_000, anticipoAcquisto: 50_000, tassoMutuo: 0.035, durataMutuo: 25, affittoMensile: 1200,
  crescitaAffitto: 0.02, crescitaValore: 0.02, costiAcquisto: 0.08, speseCondominiali: 150, imu: 0, manutenzioneAnnua: 2500,
  rendimentoAlternativo: 0.05, orizzonteAnni: 20 };

describe('calcolaAffittoVsAcquisto', () => {
  it("primo anno : l'acquisto costa più dell'affitto, il mutuo residuo è un debito", () => {
    const a1 = calcolaAffittoVsAcquisto(base).evoluzione[0];
    // speso : 50.000 + 20.000 costi + rate + spese ; posseduto : 255.000 - ~195.000 di debito
    expect(a1.costoAcquisto).toBeGreaterThan(0);
    expect(a1.costoAcquisto).toBeGreaterThan(a1.costoAffitto);
  });
  it('mutuo estinto : nessun debito residuo, costo = spese totali - valore', () => {
    const r = calcolaAffittoVsAcquisto({ ...base, durataMutuo: 10, orizzonteAnni: 12 });
    const r11 = r.evoluzione[10], r12 = r.evoluzione[11];
    // dopo l'estinzione il costo cresce solo di spese e manutenzione, meno la rivalutazione
    const atteso = r11.costoAcquisto + 150 * 12 + 2500 - (r12.valoreImmobile - r11.valoreImmobile);
    expect(r12.costoAcquisto).toBeCloseTo(atteso, 2);
    expect(r.breakevenAnni).not.toBe(1);
  });
});
