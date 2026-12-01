// Seven-segment LED digits, drawn as SVG so the Add On needs no font download.
//
// Seg.set(el, text, minDigits) shows `text` (digits, '-', ' ', ':', '.', '/') in `el`. Unlit
// segments stay faintly visible, like a real LED display. The cells are built once and only
// their segments are switched on and off afterwards, so updating every frame stays cheap.

const Seg = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const SEGMENTS = {
    a: '12,10 17,5 43,5 48,10 43,15 17,15',
    b: '50,12 55,17 55,43 50,48 45,43 45,17',
    c: '50,52 55,57 55,83 50,88 45,83 45,57',
    d: '12,90 17,85 43,85 48,90 43,95 17,95',
    e: '10,52 15,57 15,83 10,88 5,83 5,57',
    f: '10,12 15,17 15,43 10,48 5,43 5,17',
    g: '12,50 17,45 43,45 48,50 43,55 17,55',
  };
  const LIT = {
    0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg',
    5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
    '-': 'g', ' ': '',
  };
  const isDigit = (ch) => ch in LIT;

  function svg(width) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', `0 0 ${width} 100`);
    return s;
  }

  function digitCell() {
    const s = svg(68);
    s.classList.add('seg-digit');
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'translate(10 0) skewX(-6)');
    const parts = {};
    for (const [name, points] of Object.entries(SEGMENTS)) {
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', points);
      g.appendChild(p);
      parts[name] = p;
    }
    s.appendChild(g);
    return { el: s, parts, shown: null };
  }

  function separatorCell(ch) {
    const s = svg(ch === '/' ? 34 : 20);
    s.classList.add('seg-sep');
    const dot = (cx, cy) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', 5);
      c.classList.add('on');
      s.appendChild(c);
    };
    if (ch === ':') { dot(11, 32); dot(7, 70); }
    else if (ch === '.') dot(7, 90);
    else if (ch === '/') {
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', '24,8 32,8 10,92 2,92');
      p.classList.add('on');
      s.appendChild(p);
    }
    return { el: s };
  }

  function set(el, text, minDigits = 0) {
    let chars = [...String(text)];
    const digits = chars.filter(isDigit).length;
    if (digits < minDigits) chars = [...' '.repeat(minDigits - digits), ...chars];
    const shape = chars.map((ch) => (isDigit(ch) ? 'd' : ch)).join('');
    if (el._shape !== shape) {
      el.replaceChildren();
      el._cells = chars.map((ch) => (isDigit(ch) ? digitCell() : separatorCell(ch)));
      for (const cell of el._cells) el.appendChild(cell.el);
      el._shape = shape;
    }
    chars.forEach((ch, i) => {
      const cell = el._cells[i];
      if (!cell.parts || cell.shown === ch) return;
      const lit = LIT[ch];
      for (const [name, p] of Object.entries(cell.parts)) p.classList.toggle('on', lit.includes(name));
      cell.shown = ch;
    });
  }

  return { set };
})();

globalThis.Seg = Seg;
