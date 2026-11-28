// Pone un blocco HTML subito dopo l'intestazione che contiene il primo <h1> della pagina
// (il figlio del contenitore di pagina che racchiude il titolo, o il titolo e il suo sottotitolo).
// Se non trova un <h1>, restituisce null e il chiamante mantiene il comportamento precedente.
const VUOTI = new Set(['area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr']);

export function inserisciDopoTitolo(html: string, blocco: string): string | null {
  const h1 = html.search(/<h1[\s>]/i);
  if (h1 < 0) return null;
  // pila dei tag aperti prima del titolo
  const pila: { tag: string; pos: number; cls: string }[] = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && m.index < h1) {
    const tag = m[2].toLowerCase();
    if (VUOTI.has(tag) || m[4]) continue;
    if (m[1]) { const i = pila.map((p) => p.tag).lastIndexOf(tag); if (i >= 0) pila.length = i; }
    else pila.push({ tag, pos: m.index, cls: (m[3].match(/class="([^"]*)"/) || [])[1] || '' });
  }
  // il contenitore di pagina è il più interno con max-w-7xl ; il blocco da superare è il suo figlio
  const c = pila.map((p) => /max-w-7xl/.test(p.cls)).lastIndexOf(true);
  const figlio = c >= 0 ? pila[c + 1] : pila[pila.length - 1];
  let fine: number;
  if (!figlio) {
    // titolo figlio diretto del contenitore : dopo il titolo e l'eventuale sottotitolo <p> che lo segue
    fine = html.indexOf('</h1>', h1) + 5;
    const dopo = html.slice(fine).match(/^\s*<p[\s>][\s\S]*?<\/p>/);
    if (dopo) fine += dopo[0].length;
  } else {
    re.lastIndex = figlio.pos; let prof = 0;
    fine = -1;
    while ((m = re.exec(html))) {
      if (m[2].toLowerCase() !== figlio.tag || m[4]) continue;
      prof += m[1] ? -1 : 1;
      if (prof === 0) { fine = m.index + m[0].length; break; }
    }
    if (fine < 0) return null;
  }
  return html.slice(0, fine) + blocco + html.slice(fine);
}
