import { describe, it, expect } from 'vitest';
import { inserisciDopoTitolo } from './inserisci-dopo-titolo';

const B = '<p id="r">R</p>';
describe('inserisciDopoTitolo', () => {
  it("dopo l'intestazione che contiene il titolo", () => {
    const h = '<div class="mx-auto max-w-7xl"><header class="mb-10"><h1>T</h1><p>S</p></header><section>X</section></div>';
    expect(inserisciDopoTitolo(h, B)).toBe('<div class="mx-auto max-w-7xl"><header class="mb-10"><h1>T</h1><p>S</p></header>' + B + '<section>X</section></div>');
  });
  it('titolo figlio diretto del contenitore : dopo il sottotitolo', () => {
    const h = '<div class="max-w-7xl"><h1>T</h1> <p>S</p><h2>A</h2></div>';
    expect(inserisciDopoTitolo(h, B)).toBe('<div class="max-w-7xl"><h1>T</h1> <p>S</p>' + B + '<h2>A</h2></div>');
  });
  it('bandeau scuro annidato : dopo la sezione intera', () => {
    const h = '<div class="max-w-7xl"><section class="dark"><div><h1>T</h1></div><img src="x"></section><table></table></div>';
    expect(inserisciDopoTitolo(h, B)).toBe('<div class="max-w-7xl"><section class="dark"><div><h1>T</h1></div><img src="x"></section>' + B + '<table></table></div>');
  });
  it('senza titolo : null', () => { expect(inserisciDopoTitolo('<div>x</div>', B)).toBeNull(); });
});
