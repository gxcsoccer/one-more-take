/** Install before navigation. CanvasTexture uses detached canvases, so a
 * scan of the visible page alone will miss text painted on a prop. */
export function watchWords() {
  const check = value => {
    const key = value?.match(/\b[a-zA-Z][\w-]*(?:\.[a-zA-Z][\w-]*)+\b/);
    if (key) console.error('Raw translation key on the set: ' + key[0]);
  };
  const attrs = ['aria-label', 'title', 'alt', 'placeholder'];
  function inspect(node) {
    if (node.nodeType === Node.TEXT_NODE) return check(node.data);
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style,link')) return;
    for (const a of attrs) check(node.getAttribute(a));
    node.childNodes.forEach(inspect);
  }
  new MutationObserver(changes => {
    for (const m of changes) {
      if (m.target.parentElement?.closest('style,script')) continue;
      if (m.type === 'attributes') check(m.target.getAttribute(m.attributeName));
      else if (m.type === 'characterData') inspect(m.target);
      else if (!m.target.matches?.('script,style')) m.addedNodes.forEach(inspect);
    }
  }).observe(document, { subtree: true, childList: true, characterData: true, attributeFilter: attrs });

  const labels = new Map();
  window.hasPaintedLabel = word => [...labels.values()].includes(word);
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    if (!C) continue;
    for (const op of ['fillText', 'strokeText', 'clearRect', 'fillRect']) {
      const draw = C.prototype[op];
      C.prototype[op] = function (...args) {
        if (op.endsWith('Text')) {
          check(String(args[0]));
          labels.set(this, args[0]);
        } else if (args[0] === 0 && args[1] === 0 && args[2] >= this.canvas.width && args[3] >= this.canvas.height) {
          labels.delete(this);
        }
        return draw.apply(this, args);
      };
    }
  }
}
