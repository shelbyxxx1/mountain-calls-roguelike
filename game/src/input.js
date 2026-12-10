const MOVES = {
  ArrowUp: [0, -1], w: [0, -1], k: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], j: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], h: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], l: [1, 0],
};

export function bindKeyboard(callbacks) {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key;
    if (key === 'H' || key === '?' || key === 'Escape') {
      event.preventDefault(); callbacks.help(key === 'Escape'); return;
    }
    if (key.toLowerCase() === 'r') { event.preventDefault(); callbacks.restart(false); return; }
    if (key.toLowerCase() === 'n') { event.preventDefault(); callbacks.restart(true); return; }
    const movement = MOVES[key] ?? MOVES[key.toLowerCase()];
    const choices = { '1': 'strike', '2': 'brace', '3': 'throw', '4': 'climb', '.': 'wait', ' ': 'wait', g: 'pickup' };
    if (movement) { event.preventDefault(); callbacks.act({ type: 'move', dx: movement[0], dy: movement[1] }); }
    else if (choices[key]) { event.preventDefault(); callbacks.act({ type: choices[key] }); }
  });
}
