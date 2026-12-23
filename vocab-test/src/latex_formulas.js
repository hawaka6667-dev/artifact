/**
 * Native MathML formula previewer & LaTeX usage bank.
 * Renders real mathematical equations completely offline with MathML Core (<math>)
 * so every LaTeX card shows a live rendered formula, copyable TeX snippet, and concrete usage role.
 */

const SYMBOL_MAP = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
  sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ', chi: 'χ',
  psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ',
  Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  infty: '∞', partial: '∂', nabla: '∇', hbar: 'ℏ', ell: 'ℓ',
  pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', circ: '∘', diamond: '⋄', star: '⋆',
  bullet: '•', otimes: '⊗', oplus: '⊕', ominus: '⊖', oslash: '⊘', uplus: '⊎', sqcup: '⊔', sqcap: '⊓', bowtie: '⋈',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  nleq: '≰', ngeq: '≱', approx: '≈', napprox: '≉',
  prec: '≺', succ: '≻', preceq: '⪯', succeq: '⪰',
  equiv: '≡', nequiv: '≢', cong: '≅', ncong: '≇', simeq: '≃', asymp: '≍', sim: '∼', nsim: '≁', propto: '∝', ll: '≪', gg: '≫',
  forall: '∀', exists: '∃', nexists: '∄', neg: '¬', land: '∧', lor: '∨',
  implies: '⟹', iff: '⟺', nRightarrow: '⇏', nLeftrightarrow: '⇎', models: '⊨', vdash: '⊢', coloneqq: '≔',
  in: '∈', notin: '∉', subset: '⊂', nsubset: '⊄', subseteq: '⊆', nsubseteq: '⊈', subsetneq: '⊊', supset: '⊃', supseteq: '⊇',
  cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
  to: '→', rightarrow: '→', nrightarrow: '↛', leftarrow: '←', gets: '←', Leftarrow: '⇐', Rightarrow: '⇒',
  mapsto: '↦', leftrightarrow: '↔', nleftrightarrow: '↮', hookrightarrow: '↪', hookleftarrow: '↩',
  triangle: '△', angle: '∠', measuredangle: '∡', bmod: 'mod', ast: '∗', star: '⋆', top: '⊤', dagger: '†', odot: '⊙', aleph: 'ℵ', Re: 'Re', Im: 'Im',
  langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉',
  lVert: '‖', rVert: '‖', Vert: '‖', lvert: '|', rvert: '|', '|': '‖', perp: '⊥', parallel: '∥', nparallel: '∦',
  therefore: '∴', because: '∵', mid: '∣', nmid: '∤',
  cdots: '⋯', vdots: '⋮', ddots: '⋱', dots: '…', ldots: '…',
  sum: '∑', prod: '∏', int: '∫', iint: '∬', iiint: '∭', oint: '∮', oiint: '∯',
  bigcup: '⋃', bigcap: '⋂', prime: '′', '{': '{', '}': '}',
};

const OPEN_FENCE_CMDS = new Set(['lvert', 'lVert', 'langle', 'lfloor', 'lceil', '{']);
const CLOSE_FENCE_CMDS = new Set(['rvert', 'rVert', 'rangle', 'rfloor', 'rceil', '}']);
const FENCE_SYMS = new Set(['|', '‖', '(', ')', '[', ']', '{', '}', '⟨', '⟩', '⌊', '⌋', '⌈', '⌉']);
const UNDEROVER_OPS = new Set(['sum', 'prod', 'lim', 'limsup', 'liminf', 'sup', 'inf', 'max', 'min', 'argmax', 'argmin', 'bigcup', 'bigcap']);
const SUBSUP_OPS = new Set(['int', 'iint', 'iiint', 'oint', 'oiint']);
const ACCENT_MAP = {
  hat: '^', widehat: '^', bar: '¯', tilde: '~',
  vec: '→', dot: '·', ddot: '··', mathring: '˚',
  acute: '´', grave: '`', breve: '˘', check: 'ˇ',
};
const BB_MAP = {
  '0': '𝟘', '1': '𝟙',
  A: '𝔸', B: '𝔹', C: 'ℂ', D: '𝔻', E: '𝔼', F: '𝔽', G: '𝔾', H: 'ℍ', I: '𝕀',
  J: '𝕁', K: '𝕂', L: '𝕃', M: '𝕄', N: 'ℕ', O: '𝕆', P: 'ℙ', Q: 'ℚ', R: 'ℝ',
  S: '𝕊', T: '𝕋', U: '𝕌', V: '𝕍', W: '𝕎', X: '𝕏', Y: '𝕐', Z: 'ℤ',
};
const CAL_MAP = {
  A: '𝒜', B: 'ℬ', C: '𝒞', D: '𝒟', E: 'ℰ', F: 'ℱ', G: '𝒢', H: 'ℋ', I: 'ℐ',
  J: '𝒥', K: '𝒦', L: 'ℒ', M: 'ℳ', N: '𝒩', O: '𝒪', P: '𝒫', Q: '𝒬', R: 'ℛ',
  S: '𝒮', T: '𝒯', U: '𝒰', V: '𝒱', W: '𝒲', X: '𝒳', Y: '𝒴', Z: '𝒵',
};
const FRAK_MAP = {
  A: '𝔄', B: '𝔅', C: 'ℭ', D: '𝔇', E: '𝔈', F: '𝔉', G: '𝔊', H: 'ℌ', I: 'ℑ',
  J: '𝔍', K: '𝔎', L: '𝔏', M: '𝔐', N: '𝔑', O: '𝔒', P: '𝔓', Q: '𝔔', R: 'ℜ',
  S: '𝔖', T: '𝔗', U: '𝔘', V: '𝔙', W: '𝔚', X: '𝔛', Y: '𝔜', Z: 'ℨ',
  a: '𝔞', b: '𝔟', c: '𝔠', d: '𝔡', e: '𝔢', f: '𝔣', g: '𝔤', h: '𝔥', i: '𝔦',
  j: '𝔧', k: '𝔨', l: '𝔩', m: '𝔪', n: '𝔫', o: '𝔬', p: '𝔭', q: '𝔮', r: '𝔯',
  s: '𝔰', t: '𝔱', u: '𝔲', v: '𝔳', w: '𝔴', x: '𝔵', y: '𝔶', z: '𝔷',
};

function escXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readBraced(src, i) {
  while (i < src.length && /\s/.test(src[i])) i += 1;
  if (src[i] === '{') {
    let depth = 0;
    const start = i + 1;
    while (i < src.length) {
      if (src[i] === '\\') {
        i += 2;
        continue;
      }
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') {
        depth -= 1;
        if (depth === 0) return [src.slice(start, i), i + 1];
      }
      i += 1;
    }
    return [src.slice(start), src.length];
  }
  if (src[i] === '\\') {
    const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
    if (m) return [m[0], i + m[0].length];
  }
  return [src[i] || '', i + 1];
}

function readBracketed(src, i) {
  while (i < src.length && /\s/.test(src[i])) i += 1;
  if (src[i] !== '[') return [null, i];
  let end = i + 1;
  while (end < src.length && src[end] !== ']') end += 1;
  return [src.slice(i + 1, end), end + 1];
}

function makeFenceMo(sym, role = null, stretchy = false) {
  const s = stretchy ? 'true' : 'false';
  const tightZero = sym === '(' || sym === ')' || sym === '[' || sym === ']' || sym === '{' || sym === '}';
  const pad = tightZero ? '0em' : '0.04em';
  if (role === 'prefix') {
    return `<mo stretchy="${s}" form="prefix" lspace="0em" rspace="${pad}">${escXml(sym)}</mo>`;
  }
  if (role === 'postfix') {
    return `<mo stretchy="${s}" form="postfix" lspace="${pad}" rspace="0em">${escXml(sym)}</mo>`;
  }
  return `<mo stretchy="${s}">${escXml(sym)}</mo>`;
}

function parseMathNodes(src, stopAtRight = false) {
  const nodes = [];
  let i = 0;
  let barOpen = false;
  let normOpen = false;

  const parseDelimToken = (stretchy = true, role = null) => {
    while (i < src.length && /\s/.test(src[i])) i += 1;
    if (i >= src.length) return '';
    if (src[i] === '.') {
      i += 1;
      return '';
    }
    if (src[i] === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
      if (m) {
        i += m[0].length;
        const sym = SYMBOL_MAP[m[1]] || m[1];
        return makeFenceMo(sym, role, stretchy);
      }
    }
    const ch = src[i];
    i += 1;
    return makeFenceMo(ch, role, stretchy);
  };

  const parseNextAtom = () => {
    while (i < src.length && /\s/.test(src[i])) i += 1;
    if (i >= src.length) return '';
    if (src[i] === '{') {
      const [grp, next] = readBraced(src, i);
      i = next;
      return `<mrow>${parseMathNodes(grp)}</mrow>`;
    }
    if (src[i] === '\\') {
      return parseCommand();
    }
    const ch = src[i];
    i += 1;
    if (/\d/.test(ch)) {
      let num = ch;
      while (i < src.length && /[\d.]/.test(src[i])) {
        num += src[i];
        i += 1;
      }
      return `<mn>${escXml(num)}</mn>`;
    }
    if (/[A-Za-z]/.test(ch)) return `<mi>${escXml(ch)}</mi>`;
    if (ch === '(' || ch === '[') return makeFenceMo(ch, 'prefix', false);
    if (ch === ')' || ch === ']') return makeFenceMo(ch, 'postfix', false);
    if (ch === '|') {
      const role = barOpen ? 'postfix' : 'prefix';
      barOpen = !barOpen;
      return makeFenceMo('|', role, false);
    }
    return `<mo>${escXml(ch)}</mo>`;
  };

  const attachScripts = (baseHtml, cmdName = '') => {
    let sub = null;
    let sup = null;
    while (i < src.length) {
      let j = i;
      while (j < src.length && /\s/.test(src[j])) j += 1;
      if (src[j] === '_' && sub === null) {
        const [arg, next] = readBraced(src, j + 1);
        i = next;
        sub = `<mrow>${parseMathNodes(arg)}</mrow>`;
      } else if (src[j] === '^' && sup === null) {
        const [arg, next] = readBraced(src, j + 1);
        i = next;
        sup = `<mrow>${parseMathNodes(arg)}</mrow>`;
      } else {
        break;
      }
    }
    if (!sub && !sup) return baseHtml;
    const useUnderOver = UNDEROVER_OPS.has(cmdName);
    if (sub && sup) {
      return useUnderOver ? `<munderover>${baseHtml}${sub}${sup}</munderover>` : `<msubsup>${baseHtml}${sub}${sup}</msubsup>`;
    }
    if (sub) {
      return useUnderOver ? `<munder>${baseHtml}${sub}</munder>` : `<msub>${baseHtml}${sub}</msub>`;
    }
    return useUnderOver ? `<mover>${baseHtml}${sup}</mover>` : `<msup>${baseHtml}${sup}</msup>`;
  };

  const parseCommand = () => {
    const rest = src.slice(i);
    if (rest.startsWith('\\ ')) { i += 2; return '<mspace width="0.3333em"/>'; }
    if (rest.startsWith('\\,')) { i += 2; return '<mspace width="0.1667em"/>'; }
    if (rest.startsWith('\\:')) { i += 2; return '<mspace width="0.2222em"/>'; }
    if (rest.startsWith('\\;')) { i += 2; return '<mspace width="0.2778em"/>'; }
    if (rest.startsWith('\\!')) { i += 2; return '<mspace width="-0.1667em"/>'; }
    if (rest.startsWith('\\\\')) { i += 2; return '<mspace width="0.3em"/>'; }

    const m = /^\\([A-Za-z]+|.)/.exec(rest);
    if (!m) { i += 1; return ''; }
    const cmd = m[1];
    i += m[0].length;

    if (cmd === 'not') {
      const nextAtom = parseNextAtom();
      return nextAtom
        ? `<menclose notation="updiagonalstrike">${nextAtom}</menclose>`
        : '<mo>¬</mo>';
    }
    if (cmd === 'quad') return '<mspace width="1em"/>';
    if (cmd === 'qquad') return '<mspace width="2em"/>';
    if (cmd === 'left') {
      const openDelim = parseDelimToken(true, 'prefix');
      const inner = parseMathNodes(src.slice(i), true);
      i += inner.consumed;
      return attachScripts(`<mrow>${openDelim}${inner.html}${inner.closeDelim}</mrow>`);
    }
    if (cmd === 'right') {
      return parseDelimToken(true, 'postfix');
    }
    if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
      const [num, n1] = readBraced(src, i);
      const [den, n2] = readBraced(src, n1);
      i = n2;
      return attachScripts(`<mfrac><mrow>${parseMathNodes(num)}</mrow><mrow>${parseMathNodes(den)}</mrow></mfrac>`);
    }
    if (cmd === 'binom') {
      const [top, n1] = readBraced(src, i);
      const [bot, n2] = readBraced(src, n1);
      i = n2;
      return attachScripts(`<mrow><mo stretchy="true">(</mo><mfrac linethickness="0"><mrow>${parseMathNodes(top)}</mrow><mrow>${parseMathNodes(bot)}</mrow></mfrac><mo stretchy="true">)</mo></mrow>`);
    }
    if (cmd === 'sqrt') {
      const [idxArg, n0] = readBracketed(src, i);
      const [rad, n1] = readBraced(src, n0);
      i = n1;
      const body = idxArg
        ? `<mroot><mrow>${parseMathNodes(rad)}</mrow><mrow>${parseMathNodes(idxArg)}</mrow></mroot>`
        : `<msqrt><mrow>${parseMathNodes(rad)}</mrow></msqrt>`;
      return attachScripts(body);
    }
    if (cmd === 'overline') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return attachScripts(`<mrow class="vt-math-overline">${parseMathNodes(arg)}</mrow>`);
    }
    if (ACCENT_MAP[cmd]) {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      const glyph = ACCENT_MAP[cmd];
      const accentMo =
        cmd === 'dot' || cmd === 'ddot'
          ? `<mo lspace="0" rspace="0" class="vt-math-dot">${escXml(glyph)}</mo>`
          : cmd === 'widehat'
          ? `<mo stretchy="true">${escXml(glyph)}</mo>`
          : `<mo>${escXml(glyph)}</mo>`;
      return attachScripts(`<mover accent="true"><mrow>${parseMathNodes(arg)}</mrow>${accentMo}</mover>`);
    }
    if (cmd === 'mathbb') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      const mapped = arg.trim().split('').map((ch) => BB_MAP[ch] || ch).join('');
      return attachScripts(`<mi mathvariant="normal">${escXml(mapped)}</mi>`);
    }
    if (cmd === 'mathcal') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      const mapped = arg.trim().split('').map((ch) => CAL_MAP[ch] || ch).join('');
      return attachScripts(`<mi mathvariant="script">${escXml(mapped)}</mi>`);
    }
    if (cmd === 'mathfrak') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      const mapped = arg.trim().split('').map((ch) => FRAK_MAP[ch] || ch).join('');
      return attachScripts(`<mi mathvariant="normal">${escXml(mapped)}</mi>`);
    }
    if (cmd === 'mathbf') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return attachScripts(`<mi mathvariant="bold">${escXml(arg)}</mi>`);
    }
    if (cmd === 'operatorname') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return attachScripts(`<mo lspace="0" rspace="0.14em">${escXml(arg.trim())}</mo>`);
    }
    if (cmd === 'mathrm' || cmd === 'text' || cmd === 'textbf') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      const trimmed = arg.trim();
      if (!trimmed) return arg.length ? '<mspace width="0.28em"/>' : '';
      const lead = /^\s/.test(arg) ? '<mspace width="0.26em"/>' : '';
      const trail = /\s$/.test(arg) ? '<mspace width="0.26em"/>' : '';
      const textAttrs = cmd === 'textbf' ? ' mathvariant="bold"' : '';
      return attachScripts(`${lead}<mtext${textAttrs}>${escXml(trimmed)}</mtext>${trail}`);
    }
    if (cmd === 'arg') {
      return attachScripts('<mo lspace="0" rspace="0.16em">arg</mo>', 'arg');
    }
    if (cmd === 'pmod') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return `<mspace width="0.5em"/><mo stretchy="false" form="prefix" lspace="0em" rspace="0em">(</mo><mo lspace="0em" rspace="0.28em">mod</mo><mrow>${parseMathNodes(arg)}</mrow><mo stretchy="false" form="postfix" lspace="0em" rspace="0em">)</mo>`;
    }
    if (['lim', 'limsup', 'liminf', 'sup', 'inf', 'max', 'min', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'exp', 'log', 'ln', 'det', 'gcd', 'ker', 'dim', 'rank', 'tr', 'sgn', 'Pr', 'Var', 'Cov', 'arg min', 'argmin', 'argmax'].includes(cmd)) {
      const isOp = UNDEROVER_OPS.has(cmd);
      const disp = cmd === 'limsup' ? 'lim sup' : cmd === 'liminf' ? 'lim inf' : cmd;
      return attachScripts(`<mo lspace="0" rspace="0.16em">${escXml(disp)}</mo>`, isOp ? cmd : '');
    }
    if (cmd === 'begin') {
      const [env, n1] = readBraced(src, i);
      let columnSpec = null;
      if (env === 'array') [columnSpec, i] = readBraced(src, n1);
      else i = n1;
      const endTag = `\\end{${env}}`;
      const endIdx = src.indexOf(endTag, i);
      const body = endIdx >= 0 ? src.slice(i, endIdx) : src.slice(i);
      i = endIdx >= 0 ? endIdx + endTag.length : src.length;
      const boundaryLines = new Set();
      const rowCells = [];
      for (let row of body.trim().split(/\\\\/)) {
        const hasLineBefore = /^\s*\\hline/.test(row);
        const hasLineAfter = /\\hline\s*$/.test(row);
        row = row.replace(/\\hline/g, '').trim();
        if (hasLineBefore) boundaryLines.add(rowCells.length);
        if (!row) continue;
        rowCells.push(row);
        if (hasLineAfter) boundaryLines.add(rowCells.length);
      }
      const rows = rowCells
        .map((r) => `<mtr>${r.split('&').map((c) => `<mtd>${parseMathNodes(c.trim())}</mtd>`).join('')}</mtr>`)
        .join('');
      let tableAttrs = '';
      const outerRules = [];
      if (columnSpec) {
        const alignMap = { l: 'left', c: 'center', r: 'right' };
        const alignments = [...columnSpec.matchAll(/[clr]/g)].map((m) => alignMap[m[0]]);
        const lines = Array(Math.max(0, alignments.length - 1)).fill('none');
        let columns = 0;
        if (/^\s*\|/.test(columnSpec)) outerRules.push('left');
        if (/\|\s*$/.test(columnSpec)) outerRules.push('right');
        for (const token of columnSpec) {
          if (token === '|') {
            const boundary = columns - 1;
            if (boundary >= 0 && boundary < lines.length) lines[boundary] = 'solid';
          } else if (/[clr]/.test(token)) {
            columns += 1;
          }
        }
        const rowLines = Array(Math.max(0, rowCells.length - 1)).fill('none');
        for (let boundary = 1; boundary < rowCells.length; boundary += 1) {
          if (boundaryLines.has(boundary)) rowLines[boundary - 1] = 'solid';
        }
        if (boundaryLines.has(0)) outerRules.push('top');
        if (boundaryLines.has(rowCells.length)) outerRules.push('bottom');
        tableAttrs = ` columnalign="${alignments.join(' ')}"${lines.length ? ` columnlines="${lines.join(' ')}"` : ''}${rowLines.length ? ` rowlines="${rowLines.join(' ')}"` : ''}`;
      }
      const mtable = `<mtable${tableAttrs}>${rows}</mtable>`;
      const tbl = outerRules.length ? `<menclose notation="${outerRules.join(' ')}">${mtable}</menclose>` : mtable;
      const fences = {
        pmatrix: ['(', ')'],
        bmatrix: ['[', ']'],
        Bmatrix: ['{', '}'],
        vmatrix: ['|', '|'],
        Vmatrix: ['‖', '‖'],
      };
      if (fences[env]) {
        const [left, right] = fences[env];
        return `<mrow>${makeFenceMo(left, 'prefix', true)}${tbl}${makeFenceMo(right, 'postfix', true)}</mrow>`;
      }
      if (env === 'smallmatrix') return `<mstyle scriptlevel="1">${tbl.replace('<mtable', '<mtable rowspacing="0.12em" columnspacing="0.3em"')}</mstyle>`;
      if (env === 'cases') return `<mrow>${makeFenceMo('{', 'prefix', true)}${tbl}</mrow>`;
      if (env === 'aligned') return tbl.replace('<mtable', '<mtable columnspacing="0.22em"');
      return tbl;
    }

    if (SYMBOL_MAP[cmd]) {
      const sym = SYMBOL_MAP[cmd];
      let tag;
      if (/^[α-ωΑ-Ωℏℓ]$/.test(sym)) {
        tag = `<mi>${escXml(sym)}</mi>`;
      } else if (cmd === '|') {
        const role = normOpen ? 'postfix' : 'prefix';
        normOpen = !normOpen;
        tag = makeFenceMo('‖', role, false);
      } else if (OPEN_FENCE_CMDS.has(cmd)) {
        tag = makeFenceMo(sym, 'prefix', false);
      } else if (CLOSE_FENCE_CMDS.has(cmd)) {
        if (cmd === 'rangle') barOpen = false;
        tag = makeFenceMo(sym, 'postfix', false);
      } else if (cmd === 'mid') {
        tag = `<mo lspace="0.24em" rspace="0.24em">${escXml(sym)}</mo>`;
      } else if (cmd === 'bmod') {
        tag = `<mo lspace="0.22em" rspace="0.22em">${escXml(sym)}</mo>`;
      } else if (FENCE_SYMS.has(sym)) {
        tag = `<mo stretchy="false">${escXml(sym)}</mo>`;
      } else {
        tag = `<mo>${escXml(sym)}</mo>`;
      }
      const opKey = UNDEROVER_OPS.has(cmd) || SUBSUP_OPS.has(cmd) ? cmd : '';
      return attachScripts(tag, opKey);
    }

    return attachScripts(`<mi>${escXml(cmd)}</mi>`);
  };

  while (i < src.length) {
    if (/\s/.test(src[i])) {
      i += 1;
      continue;
    }
    if (stopAtRight && /^\\right(?![A-Za-z])/.test(src.slice(i))) {
      i += 6;
      const closeDelim = parseDelimToken(true, 'postfix');
      return { html: nodes.join(''), consumed: i, closeDelim };
    }
    if (src[i] === '{') {
      const [grp, next] = readBraced(src, i);
      i = next;
      nodes.push(attachScripts(`<mrow>${parseMathNodes(grp)}</mrow>`));
      continue;
    }
    if (src[i] === '\\') {
      nodes.push(parseCommand());
      continue;
    }
    if (src[i] === '_' || src[i] === '^') {
      const last = nodes.pop() || '<mrow></mrow>';
      nodes.push(attachScripts(last));
      continue;
    }
    nodes.push(attachScripts(parseNextAtom()));
  }

  if (stopAtRight) return { html: nodes.join(''), consumed: i, closeDelim: '' };
  return nodes.join('');
}

export function texToMathML(tex, { display = true } = {}) {
  const inner = parseMathNodes(String(tex || '').trim());
  const mode = display ? 'block' : 'inline';
  const cls = display ? 'vt-math' : 'vt-math vt-hero-math';
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${mode}" class="${cls}">${inner}</math>`;
}

export const LATEX_FORMULAS = {
  alpha: [
    { tex: '\\theta_{t+1} = \\theta_t - \\alpha \\nabla_\\theta \\mathcal{L}(\\theta_t)', en: 'Learning rate scaling parameter updates', zh: '学习率（控制梯度下降每步步长）' },
    { tex: 'p < \\alpha = 0.05', en: 'Significance level in hypothesis testing', zh: '统计检验显著性水平（第 I 类错误阈值）' },
    { tex: '\\alpha \\approx \\frac{1}{137}', en: 'Fine-structure constant in physics', zh: '物理精细结构常数' },
  ],
  beta: [
    { tex: 'y = \\beta_0 + \\beta_1 x + \\varepsilon', en: 'Regression weight coefficient', zh: '线性回归系数 / 权重' },
    { tex: 'P_i = \\frac{e^{\\beta E_i}}{\\sum_j e^{\\beta E_j}}', en: 'Inverse temperature (1 / kT) in Boltzmann weights', zh: '热力学/softmax 逆温度参数' },
    { tex: '\\theta \\sim \\mathrm{Beta}(\\alpha, \\beta)', en: 'Shape parameter of the Beta distribution', zh: 'Beta 概率分布形状参数' },
  ],
  gamma: [
    { tex: 'G_t = \\sum_{k=0}^{\\infty} \\gamma^k R_{t+k+1}', en: 'Discount factor in reinforcement learning return', zh: '强化学习未来奖励折扣因子' },
    { tex: '\\Gamma(n) = (n-1)! = \\int_0^{\\infty} t^{n-1} e^{-t}\\,dt', en: 'Gamma function extending factorials', zh: '伽马函数（将阶乘推广到实数/复数）' },
    { tex: '\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}', en: 'Relativistic Lorentz factor', zh: '狭义相对论洛伦兹因子' },
  ],
  delta: [
    { tex: '\\Delta f(x) = f(x + \\delta) - f(x)', en: 'Small change / finite difference', zh: '无穷小增量（δ）与宏观差值（Δ）' },
    { tex: '\\delta_{ij} = \\begin{cases} 1 & i = j \\\\ 0 & i \\neq j \\end{cases}', en: 'Kronecker delta identity indicator', zh: '克罗内克函数（相等取 1，不等取 0）' },
    { tex: '\\Delta u = \\nabla^2 u = 0', en: 'Laplacian differential operator (Laplace equation)', zh: '拉普拉斯算子（二阶散度梯度）' },
  ],
  epsilon: [
    { tex: '\\forall \\epsilon > 0,\\ \\exists \\delta > 0', en: 'Arbitrarily small tolerance in limits', zh: '数学分析极限中的任意小正数' },
    { tex: 'a = \\arg\\max_a Q(s, a) \\text{ w.p. } 1 - \\epsilon', en: 'Exploration rate in epsilon-greedy policy', zh: '强化学习 ε-greedy 探索概率' },
  ],
  varepsilon: [
    { tex: 'y_i = f(x_i) + \\varepsilon_i,\\ \\varepsilon_i \\sim \\mathcal{N}(0, \\sigma^2)', en: 'Random noise / residual term in regression', zh: '随机误差项 / 观测噪声' },
    { tex: '|x_n - L| < \\varepsilon', en: 'Script epsilon tolerance bound', zh: '实分析常用的花体 ε 误差界' },
  ],
  zeta: [
    { tex: '\\zeta(s) = \\sum_{n=1}^{\\infty} \\frac{1}{n^s}', en: 'Riemann zeta function over primes/integers', zh: '黎曼 Zeta 函数（解析数论核心）' },
    { tex: '\\ddot{x} + 2\\zeta\\omega_0\\dot{x} + \\omega_0^2 x = 0', en: 'Damping ratio in a harmonic oscillator', zh: '阻尼振子系统中的阻尼比' },
  ],
  eta: [
    { tex: 'w \\leftarrow w - \\eta \\frac{\\partial L}{\\partial w}', en: 'Gradient descent step size (learning rate)', zh: '机器学习梯度下降步长 / 学习率' },
    { tex: '\\eta = \\frac{W_{\\text{out}}}{Q_{\\text{in}}} \\le 1 - \\frac{T_C}{T_H}', en: 'Thermodynamic efficiency vs Carnot bound', zh: '热机/能量转换效率（低于卡诺上限）' },
  ],
  theta: [
    { tex: '\\cos^2\\theta + \\sin^2\\theta = 1', en: 'Angle variable in trigonometry', zh: '平面几何 / 三角函数中的角度' },
    { tex: '\\hat{\\theta} = \\arg\\max_{\\theta} \\log P(D \\mid \\theta)', en: 'Model parameter vector & Big-Theta tight bound Θ(n)', zh: '模型参数向量 θ（大写 Θ 表算法渐近紧界）' },
  ],
  vartheta: [
    { tex: 'x = r \\sin\\vartheta \\cos\\phi', en: 'Polar angle distinguished from potential temperature', zh: '球坐标极角变体（避免与位温 θ 混淆）' },
    { tex: '\\vartheta(z; \\tau) = \\sum_{n=-\\infty}^{\\infty} e^{\\pi i n^2 \\tau + 2\\pi i n z}', en: 'Jacobi theta function', zh: '雅可比 Theta 函数' },
  ],
  iota: [
    { tex: '\\iota : A \\hookrightarrow X,\\ \\iota(a) = a', en: 'Natural inclusion map in topology/algebra', zh: '集合或流形中的自然包含映射' },
    { tex: '|\\iota| < 10^{-12}', en: 'Tiny residual or index notation', zh: '极微小的量 / 指标下标符号' },
  ],
  kappa: [
    { tex: '\\kappa = \\frac{|\\ddot{\\gamma}(s)|}{1}', en: 'Geometric curvature along a curve', zh: '平面或空间曲线的曲率' },
    { tex: '\\kappa(A) = \\|A\\|\\,\\|A^{-1}\\| = \\frac{\\sigma_{\\max}}{\\sigma_{\\min}}', en: 'Condition number measuring numerical stability', zh: '矩阵条件数（衡量数值求逆病态程度）' },
  ],
  lambda: [
    { tex: 'A v = \\lambda v,\\quad A = Q \\Lambda Q^{-1}', en: 'Eigenvalue λ and diagonal eigenvalue matrix Λ', zh: '矩阵特征值 λ（大写 Λ 表特征值对角阵）' },
    { tex: 'P(X = k) = \\frac{\\lambda^k e^{-\\lambda}}{k!}', en: 'Rate parameter of a Poisson process', zh: '泊松分布发生率参数' },
    { tex: '\\mathcal{L} + \\lambda \\|w\\|^2', en: 'Regularization penalty weight in ML loss', zh: '正则化惩罚权重系数' },
  ],
  mu: [
    { tex: '\\mu = \\mathbb{E}[X] = \\frac{1}{n}\\sum_{i=1}^n x_i', en: 'Population mean / expected value', zh: '总体均值 / 数学期望' },
    { tex: 'f_k \\le \\mu N', en: 'Coefficient of friction or chemical potential', zh: '摩擦系数（物理）或化学势' },
  ],
  nu: [
    { tex: 'E = h\\nu', en: 'Photon frequency in Planck-Einstein relation', zh: '普朗克公式中的电磁波频率 ν' },
    { tex: '\\nu = n - p,\\quad t \\sim t_{\\nu}', en: 'Degrees of freedom in Student t-distribution', zh: '统计学自由度（t 分布参数）' },
  ],
  xi: [
    { tex: 'X(\\omega) = \\xi,\\quad \\xi_t \\sim \\mathcal{N}(0, I)', en: 'Random variable realization / stochastic noise', zh: '随机变量取值 / 随机过程扰动项' },
    { tex: '\\xi = \\left(\\frac{1}{r}\\right) \\implies \\text{correlation length}', en: 'Damping or physical correlation length ξ', zh: '物理关联长度或热力学反应进度' },
  ],
  pi: [
    { tex: 'e^{i\\pi} + 1 = 0', en: 'Circle ratio π ≈ 3.14159 in Euler identity', zh: '圆周率 π（欧拉恒等式）' },
    { tex: '\\pi(a \\mid s),\\quad \\Pi_{\\mathcal{C}}(x)', en: 'Policy distribution π (and projection operator Π)', zh: '强化学习策略 π（大写 Π 表连乘/投影）' },
  ],
  rho: [
    { tex: '\\rho = \\frac{m}{V},\\quad \\rho(X, Y) = \\frac{\\mathrm{Cov}(X, Y)}{\\sigma_X \\sigma_Y}', en: 'Mass density or Pearson correlation coefficient', zh: '物质密度或皮尔逊相关系数' },
    { tex: '\\rho(A) = \\max_i |\\lambda_i|', en: 'Spectral radius of matrix A', zh: '矩阵谱半径（最大特征值模）' },
  ],
  sigma: [
    { tex: '\\sigma(z) = \\frac{1}{1 + e^{-z}}', en: 'Logistic sigmoid activation function', zh: '神经网络 Sigmoid 激活函数' },
    { tex: 'X \\sim \\mathcal{N}(\\mu, \\Sigma),\\quad \\sum_{i=1}^n x_i', en: 'Std dev σ, covariance matrix Σ, summation ∑', zh: '标准差 σ；大写 Σ 表协方差矩阵或求和' },
  ],
  tau: [
    { tex: '\\tau = \\frac{V(t)}{\\text{time}} \\implies x(t) = x_0 e^{-t/\\tau}', en: 'Time constant in exponential decay', zh: '指数衰减特征时间常数 τ' },
    { tex: '\\tau = r \\times F,\\quad \\bar{\\theta} \\leftarrow \\tau\\theta + (1-\\tau)\\bar{\\theta}', en: 'Mechanical torque or soft target network Polyak rate', zh: '力学力矩或目标网络软更新系数' },
  ],
  upsilon: [
    { tex: '\\Upsilon(1S) \\to \\mu^+ \\mu^-', en: 'Upsilon meson particle in high-energy physics', zh: '粒子物理中的 Υ 介子家族' },
    { tex: '\\upsilon(t) = \\Upsilon_0 \\sin(\\omega t)', en: 'Generic state or velocity symbol distinguished from v', zh: '与拉丁字母 v 区分的物理量符号' },
  ],
  phi: [
    { tex: '\\Phi(z) = \\int_{-\\infty}^z \\frac{1}{\\sqrt{2\\pi}} e^{-t^2/2}\\,dt', en: 'Gaussian CDF Φ(z) & golden ratio φ', zh: '标准正态累积分布 Φ（小写 ϕ/φ 常表相位角/黄金比）' },
    { tex: '\\Phi_B = \\iint \\vec{B} \\cdot d\\vec{A}', en: 'Magnetic flux through surface A', zh: '穿过曲面的磁通量' },
  ],
  varphi: [
    { tex: '\\varphi = \\frac{1 + \\sqrt{5}}{2} \\approx 1.618', en: 'Golden ratio or azimuthal angle in spherical coords', zh: '黄金分割比 φ ≈ 1.618 或球坐标方位角' },
    { tex: '\\varphi(t) = \\mathbb{E}[e^{itX}]', en: 'Characteristic function or Euler totient φ(n)', zh: '特征函数或欧拉互质计数函数' },
  ],
  chi: [
    { tex: '\\chi^2 = \\sum \\frac{(O_i - E_i)^2}{E_i}', en: 'Chi-squared goodness-of-fit test statistic', zh: '统计学卡方检验（χ² 统计量）' },
    { tex: '\\mathbf{1}_A(x) = \\chi_A(x)', en: 'Indicator characteristic function of set A', zh: '集合 A 的示性特征函数' },
  ],
  psi: [
    { tex: 'i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi', en: 'Quantum wavefunction Ψ in Schrödinger equation', zh: '量子力学薛定谔方程中的波函数' },
    { tex: '\\psi(x) = \\frac{d}{dx} \\ln \\Gamma(x)', en: 'Digamma function in variational inference', zh: 'Digamma 双伽马函数（贝叶斯推断常用）' },
  ],
  omega: [
    { tex: '\\omega = 2\\pi f,\\quad f(n) = \\Omega(g(n))', en: 'Angular frequency ω & Big-Omega lower bound Ω', zh: '角速度 ω；大写 Ω 表算法下界 / 电阻欧姆 / 样本空间' },
    { tex: '\\Omega = \\{H, T\\},\\quad \\mathbb{P}(\\Omega) = 1', en: 'Complete probability sample space Ω', zh: '概率论中的全样本空间 Ω' },
  ],
  infinity: [
    { tex: '\\lim_{n \\to \\infty} \\left(1 + \\frac{1}{n}\\right)^n = e', en: 'Limit tending toward positive infinity', zh: '趋近正无穷时的自然常数 e 极限' },
    { tex: '\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}', en: 'Gaussian integral over the infinite real line', zh: '实数轴正负无穷域上的高斯积分' },
  ],
  summation: [
    { tex: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', en: 'Discrete finite series sum', zh: '离散数列前 n 项求和公式' },
    { tex: '\\mathcal{L}(\\theta) = \\frac{1}{N}\\sum_{i=1}^N \\ell(f_\\theta(x_i), y_i)', en: 'Empirical loss averaged over batch samples', zh: '机器学习批次经验损失累加平均' },
  ],
  'product operator': [
    { tex: 'n! = \\prod_{k=1}^{n} k', en: 'Iterated multiplication forming factorial n!', zh: '整数连续相乘表示阶乘' },
    { tex: 'P(D \\mid \\theta) = \\prod_{i=1}^N P(x_i \\mid \\theta)', en: 'Joint likelihood over i.i.d. observations', zh: '独立同分布样本的联合似然乘积' },
  ],
  integral: [
    { tex: '\\int_a^b f(x)\\,dx = F(b) - F(a)', en: 'Definite integral & Fundamental Theorem of Calculus', zh: '定积分（微积分基本定理）' },
    { tex: '\\mathbb{E}[g(X)] = \\int_{-\\infty}^{\\infty} g(x)p(x)\\,dx', en: 'Continuous expectation over probability density', zh: '连续概率密度的期望积分' },
  ],
  'derivative fraction': [
    { tex: '\\frac{dy}{dx}=y\\prime(x)', en: 'Leibniz derivative notation', zh: '莱布尼茨导数分式记号' },
    { tex: '\\frac{df}{dx}', en: 'Derivative with respect to x', zh: '函数 f 对 x 的导数' },
  ],
  'higher derivative': [
    { tex: '\\frac{d^2y}{dx^2}=y^{\\prime\\prime}(x)', en: 'Second-derivative notation', zh: '二阶导数记号' },
    { tex: '\\frac{d^n f}{dx^n}', en: 'Nth-derivative notation', zh: 'n 阶导数记号' },
  ],
  differential: [
    { tex: 'dy=f\\prime(x)\\,dx', en: 'Differential of a function', zh: '函数的微分' },
    { tex: '\\mathrm{d}x', en: 'Differential with upright d', zh: '使用正体 d 的微分记号' },
  ],
  'evaluation bar': [
    { tex: '\\left.F(x)\\right|_a^b=F(b)-F(a)', en: 'Evaluate and subtract the endpoint values', zh: '先代入上下端点再相减' },
    { tex: '\\left.x^2\\right|_0^3=9', en: 'Simple endpoint evaluation', zh: '端点代入的简单示例' },
  ],
  'differential operator D': [
    { tex: 'D_x f=f\\prime', en: 'Differential operator acting on f', zh: '微分算子 D_x 作用于函数 f' },
    { tex: '(D^2+2D+1)y=0', en: 'ODE written with a differential operator', zh: '用微分算子书写常微分方程' },
  ],
  'triple integral': [
    { tex: '\\iiint_V f(x,y,z)\\,dV', en: 'Triple integral over a volume', zh: '空间区域 V 上的三重积分' },
    { tex: '\\int_{a}^{b}\\int_{c}^{d}\\int_{p}^{q}f\\,dx\\,dy\\,dz', en: 'Iterated form of a triple integral', zh: '三重积分的迭代积分形式' },
  ],
  'closed surface integral': [
    { tex: '\\oiint_S \\mathbf{F}\\cdot\\mathrm{d}\\mathbf{S}', en: 'Flux through a closed surface', zh: '闭曲面的通量积分' },
    { tex: '\\oiint_S \\mathbf{E}\\cdot\\mathrm{d}\\mathbf{S}=\\frac{Q}{\\varepsilon_0}', en: 'Closed-surface flux in Gauss law', zh: '高斯定律的闭曲面积分' },
  ],
  'divergence operator': [
    { tex: '\\nabla\\cdot\\mathbf{F}=\\frac{\\partial F_x}{\\partial x}+\\frac{\\partial F_y}{\\partial y}+\\frac{\\partial F_z}{\\partial z}', en: 'Divergence in Cartesian coordinates', zh: '笛卡尔坐标系中的散度' },
    { tex: '\\operatorname{div}\\mathbf{F}', en: 'Alternative upright divergence operator', zh: '正体 div 散度算子写法' },
  ],
  'curl operator': [
    { tex: '\\nabla\\times\\mathbf{F}', en: 'Curl of a vector field', zh: '向量场的旋度' },
    { tex: '\\operatorname{curl}\\mathbf{F}', en: 'Alternative upright curl operator', zh: '正体 curl 旋度算子写法' },
  ],
  'second time derivative': [
    { tex: '\\ddot{x}(t)\\,=\\,\\frac{d^2x}{dt^2}', en: 'Newton notation for acceleration', zh: '牛顿双点记号表示加速度' },
    { tex: 'm\\,\\ddot{x}\\,=\\,F(x,t)', en: 'Second time derivative in dynamics', zh: '动力学方程中的二阶时间导数' },
  ],
  'Jacobian determinant': [
    { tex: '\\frac{\\partial(x,y)}{\\partial(u,v)}=\\begin{vmatrix}x_u&x_v\\\\y_u&y_v\\end{vmatrix}', en: 'Two-variable Jacobian determinant', zh: '二维变量代换的雅可比行列式' },
    { tex: 'dx\\,dy=\\left|\\frac{\\partial(x,y)}{\\partial(u,v)}\\right|du\\,dv', en: 'Jacobian in a change of variables', zh: '换元积分中的雅可比因子' },
  ],
  'double integral': [
    { tex: '\\iint_D f(x, y)\\,dx\\,dy', en: 'Volume or area accumulation over 2D region D', zh: '二维平面区域 D 上的二重积分' },
    { tex: 'P((X,Y) \\in A) = \\iint_A p(x,y)\\,dx\\,dy', en: 'Joint probability over two continuous variables', zh: '联合连续分布的二维概率积分' },
  ],
  'contour integral': [
    { tex: '\\oint_C \\frac{1}{z}\\,dz = 2\\pi i', en: 'Closed-loop complex contour integral', zh: '复变函数沿闭合路径的围道积分' },
    { tex: '\\oint_{\\partial S} \\vec{B} \\cdot d\\vec{l} = \\mu_0 I_{\\text{enc}}', en: 'Ampère circuital law around closed boundary loop', zh: '物理学闭合回路环流积分（安培环路定律）' },
  ],
  'partial derivative': [
    { tex: '\\frac{\\partial L}{\\partial w_j} = \\sum_i \\frac{\\partial L}{\\partial z_i}\\frac{\\partial z_i}{\\partial w_j}', en: 'Rate of change holding other variables fixed', zh: '固定其余变量对单个自变量求偏导数' },
    { tex: '\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2}', en: 'Heat partial differential equation (PDE)', zh: '热传导偏微分方程' },
  ],
  nabla: [
    { tex: '\\nabla f = \\left(\\frac{\\partial f}{\\partial x_1}, \\dots, \\frac{\\partial f}{\\partial x_n}\\right)', en: 'Gradient vector pointing toward steepest ascent', zh: '梯度算子（指向函数值增长最快方向）' },
    { tex: '\\theta \\leftarrow \\theta - \\eta \\nabla_\\theta J(\\theta)', en: 'Gradient update rule for optimization', zh: '梯度下降参数更新方向' },
  ],
  'plus-minus': [
    { tex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', en: 'Both positive and negative roots in quadratic formula', zh: '一元二次方程正负双解' },
    { tex: '\\hat{\\mu} = 98.6 \\pm 1.2', en: 'Confidence margin or symmetric measurement error', zh: '估计均值 ± 置信区间误差棒' },
  ],
  'minus-plus': [
    { tex: '\\cos(\\alpha \\pm \\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta', en: 'Opposite sign paired with ∓ against ±', zh: '与 ± 成对出现时表示相反的正负号' },
    { tex: 'E_{\\pm} = E_0 \\pm \\Delta_1 \\mp \\Delta_2', en: 'Anti-correlated sign choice in equations', zh: '方程中与前置 ± 反相搭配的符号' },
  ],
  'Cartesian product': [
    { tex: 'A \\times B = \\{(a, b) \\mid a \\in A,\\ b \\in B\\}', en: 'Ordered pair set product (or cross product u × v)', zh: '集合笛卡尔积（有序对集合）或向量叉乘' },
    { tex: '\\mathbb{R}^2 = \\mathbb{R} \\times \\mathbb{R}', en: '2D Euclidean plane from real lines', zh: '实数轴直积构成二维实平面' },
  ],
  'diamond operator': [
    { tex: 'x \\diamond y', en: 'A generic binary operation between x and y', zh: '表示 x 与 y 之间的抽象二元运算' },
    { tex: 'A \\diamond B = B \\diamond A', en: 'Diamond notation for an abstract commutative operation', zh: '用菱形符号表示可交换的抽象运算' },
  ],
  division: [
    { tex: 'a \\div b = \\frac{a}{b}', en: 'Arithmetic division between scalar values', zh: '两个标量之间的除法运算' },
    { tex: '\\frac{1}{n}\\sum_{i=1}^{n}x_i', en: 'Division used to compute an arithmetic mean', zh: '求和后除以样本数得到算术平均值' },
  ],
  'star operator': [
    { tex: 'G = (V,E),\\quad v \\star w', en: 'Generic star operation between two objects', zh: '表示由上下文定义的星号二元运算' },
    { tex: 'a \\star b = b \\star a', en: 'Abstract commutative star operation', zh: '抽象代数中的可交换星号运算' },
  ],
  'bullet operator': [
    { tex: 'P = (p_1,\\ldots,p_n),\\quad p_i \\bullet p_j', en: 'Bullet notation for a context-defined product', zh: '实心圆点形式的抽象乘法或二元运算' },
    { tex: 'A \\bullet B', en: 'A bullet product defined for compatible operands', zh: '适用于自定义对象的圆点积' },
  ],
  'circled minus': [
    { tex: 'A \\ominus B', en: 'Symmetric difference, difference operator, or direct subtraction defined in context', zh: '按上下文表示对称差、环形减法或直减运算' },
    { tex: 'x \\ominus y = x + (-y)', en: 'Circled subtraction as a structured binary operation', zh: '将减法编码为带结构语义的环形算子' },
  ],
  'circled slash': [
    { tex: 'A \\oslash B', en: 'Context-defined circled division or quotient operation', zh: '上下文定义的环形除法或商运算' },
    { tex: 'x \\oslash 0', en: 'Undefined quotient that requires an explicit domain guard', zh: '需要明确定义域限制的环形除法表达式' },
  ],
  'disjoint union': [
    { tex: 'A \\uplus B', en: 'Tagged union keeping source-set provenance', zh: '保留来源标记的不相交并集' },
    { tex: '|A \\uplus B| = |A| + |B|', en: 'Cardinality of a disjoint union', zh: '不相交并集的基数等于两集合基数之和' },
  ],
  'square union': [
    { tex: 'U \\sqcup V', en: 'Abstract least-upper-bound or square-union operation', zh: '抽象格中的上确界或方框并运算' },
    { tex: 'a \\sqcup b = b \\sqcup a', en: 'Commutative join operation in a lattice', zh: '格论中可交换的并（join）运算' },
  ],
  'square intersection': [
    { tex: 'U \\sqcap V', en: 'Abstract greatest-lower-bound or square-intersection operation', zh: '抽象格中的下确界或方框交运算' },
    { tex: 'a \\sqcap b \\sqcap c', en: 'Associative meet operation across three elements', zh: '三个元素的结合型交（meet）运算' },
  ],
  'natural join': [
    { tex: 'R \\bowtie S', en: 'Natural relational join on shared attributes', zh: '关系数据库按共有属性连接的自然连接' },
    { tex: 'Employees \\bowtie Departments', en: 'Combine rows whose matching keys agree', zh: '将连接键一致的员工表与部门表记录合并' },
  ],
  'asymptotically similar': [
    { tex: 'f(n) \\simeq g(n)', en: 'Close or asymptotically matching quantities', zh: '两量近似相等或渐近相合' },
    { tex: 'e^x \\simeq 1+x', en: 'First-order approximation of the exponential', zh: '指数函数的一阶近似' },
  ],
  'asymptotically proportional': [
    { tex: 'f(x) \\asymp g(x)', en: 'Asymptotic equivalence up to bounded positive constants', zh: '两函数渐近等阶（仅差有界正常数倍）' },
    { tex: 'x \\asymp 2x', en: 'Same order of magnitude under constant factors', zh: '忽略正常数倍后数量级相同' },
  ],
  'precedes relation': [
    { tex: 'a \\prec b', en: 'A strictly precedes B under a partial order', zh: '在偏序关系中 a 严格先于 b' },
    { tex: 'x \\prec y \\implies x \\preceq y', en: 'Strict precedence implies non-strict precedence', zh: '严格先序关系蕴涵非严格先序关系' },
  ],
  'succeeds relation': [
    { tex: 'b \\succ a', en: 'B strictly succeeds A under a partial order', zh: '在偏序关系中 b 严格后于 a' },
    { tex: 'x \\succ y \\iff y \\prec x', en: 'Successor relation as the inverse of precedence', zh: '严格后继关系是严格先序关系的逆关系' },
  ],
  'precedes or equals': [
    { tex: 'a \\preceq b', en: 'A precedes B or equals B under a partial order', zh: '偏序关系中 a 先于或等于 b' },
    { tex: 'x \\preceq y \\land y \\preceq z \\implies x \\preceq z', en: 'Transitivity of a non-strict precedence relation', zh: '非严格先序关系具有传递性' },
  ],
  'succeeds or equals': [
    { tex: 'b \\succeq a', en: 'B succeeds A or equals A under a partial order', zh: '偏序关系中 b 后于或等于 a' },
    { tex: 'x \\succeq y \\iff y \\preceq x', en: 'Non-strict successor relation as reverse precedence', zh: '非严格后继关系是先序关系的逆向形式' },
  ],
  'cases environment': [
    { tex: 'f(x)=\\begin{cases} x^2 & x\\geq 0 \\\\ -x & x<0 \\end{cases}', en: 'Piecewise function with conditions aligned to the right', zh: '带条件说明的分段函数，结果与条件分列对齐' },
    { tex: '\\begin{cases} x+y=5 \\\\ x-y=1 \\end{cases}', en: 'Compact simultaneous equation system grouped by a left brace', zh: '用左侧大括号归组的联立方程组' },
  ],
  'aligned environment': [
    { tex: '\\begin{aligned} f(x)&=x^2+2x \\\\ &= (x+1)^2-1 \\end{aligned}', en: 'Multi-line derivation aligned at chosen ampersands', zh: '按 & 指定位置对齐的多行推导' },
    { tex: '\\begin{aligned} a+b&=c \\\\ 2a-b&=d \\end{aligned}', en: 'Aligned equations without an automatic brace', zh: '不自动加括号的多行方程对齐' },
  ],
  'invisible right delimiter': [
    { tex: '\\left\\{\\begin{array}{rcl} x+y&=&5 \\\\ x-y&=&1 \\end{array}\\right.', en: 'Visible scalable left brace with an invisible closing delimiter', zh: '只保留左侧可伸缩大括号，右侧使用隐形定界符' },
    { tex: 'S=\\left\\{\\begin{aligned} x&=1 \\\\ y&=2 \\end{aligned}\\right.', en: 'Custom equation block controlled by left and right delimiters', zh: '用 left/right 精确控制方程块的定界符' },
  ],
  'thin space': [
    { tex: 'x\\,dx', en: 'Thin punctuation-scale separation before a differential', zh: '在微分符号前加入细空格' },
    { tex: '1\\,000\\,000', en: 'Thin visual grouping between long digits', zh: '长数字分组时使用细空格' },
  ],
  'medium space': [
    { tex: 'A\\:B', en: 'Medium-width manual separator in a math expression', zh: '表达式之间的中等宽度空格' },
    { tex: 'x\\: \\text{and}\\: y', en: 'Medium spacing around a short text connector', zh: '短文本连接词前后的中等间距' },
  ],
  'thick space': [
    { tex: 'a\\;b', en: 'Thick manual spacing for visibly separated terms', zh: '项与项之间的较大手工间距' },
    { tex: 'x \\text{and}\\; y', en: 'Clear separation before a following term', zh: '文本说明与后续变量之间的宽间距' },
  ],
  quad: [
    { tex: 'x^2 \\quad y^2', en: 'A one-em quad separating parallel terms', zh: '用一个 em 宽度隔开两个并列项' },
    { tex: 'A \\implies B \\quad (A \\in \\mathbb{R})', en: 'Quad spacing before a condition note', zh: '条件附注前使用一个 quad' },
  ],
  qquad: [
    { tex: 'x^2 \\qquad y^2', en: 'A two-em double quad for strongly separated groups', zh: '用两个 em 宽度隔开公式组' },
    { tex: 'f(0)=0 \\qquad f(1)=1', en: 'Double-quad alignment across independent constraints', zh: '两个约束条件之间使用双 quad' },
  ],
  'negative thin space': [
    { tex: 'x\\!+y', en: 'Negative thin space to tighten an intentionally close pair', zh: '负细空格，用于人为收紧间距' },
    { tex: '\\!\\!x', en: 'Repeated negative spacing for manual typographic correction', zh: '连续负细空格用于精细排版修正' },
  ],
  'math text': [
    { tex: 'x=2\\text{ if }y=3', en: 'Normal words inside a mathematical expression', zh: '公式中插入保持普通文字排版的词句' },
    { tex: '\\mathbf{v}\\text{ is a vector}', en: 'A mixed prose and symbol sentence in math mode', zh: '数学模式中混排说明文字与符号' },
  ],
  'bold math text': [
    { tex: '\\textbf{Note:}\\quad x>0', en: 'Bold inline label inside a math expression', zh: '公式内使用加粗文字标签' },
    { tex: '\\textbf{Goal } f(x)=0', en: 'Bold lead-in followed by a formula', zh: '加粗提示语后接数学表达式' },
  ],
  'dot product': [
    { tex: 'u \\cdot v = \\sum_{i=1}^n u_i v_i = \\|u\\|\\,\\|v\\|\\cos\\theta', en: 'Inner dot product measuring vector alignment', zh: '向量点积（内积，度量方向相似度）' },
    { tex: '3 \\cdot 4 = 12', en: 'Compact scalar multiplication centered dot', zh: '紧凑标量乘法居中点号' },
  ],
  'function composition': [
    { tex: '(g \\circ f)(x) = g(f(x))', en: 'Apply function f first, then feed into g', zh: '函数复合：先执行 f 再传入 g' },
    { tex: 'F = f_L \\circ \\dots \\circ f_2 \\circ f_1', en: 'Deep neural network as composed layers', zh: '多层神经网络等价于逐层函数复合' },
  ],
  'tensor product': [
    { tex: 'u \\otimes v = u v^T \\in \\mathbb{R}^{m \\times n}', en: 'Outer / Kronecker / tensor product', zh: '张量积 / 向量外积 / 克罗内克积' },
    { tex: '|\\psi\\rangle = |0\\rangle \\otimes |1\\rangle', en: 'Composite quantum state space combination', zh: '量子力学多粒子复合态直积' },
  ],
  'direct sum': [
    { tex: 'V = U \\oplus W', en: 'Vector space direct sum (or XOR in logic)', zh: '线性空间直和分解（逻辑运算中表异或 XOR）' },
    { tex: 'x \\oplus y = (x + y) \\bmod 2', en: 'Bitwise exclusive-OR (XOR)', zh: '二进制按位异或' },
  ],
  'less than or equal': [
    { tex: 'x \\le y,\\quad \\|A x\\| \\le \\|A\\|\\,\\|x\\|', en: 'Upper inequality bound (inclusive)', zh: '小于等于不等式上界' },
    { tex: 'g_i(x) \\le 0', en: 'Inequality constraint in convex optimization', zh: '凸优化问题中的不等式约束' },
  ],
  'greater than or equal': [
    { tex: 'P(X \\ge a) \\le \\frac{\\mathbb{E}[X]}{a}', en: 'Lower inequality bound (e.g., Markov inequality)', zh: '大于等于下界条件（马尔可夫不等式）' },
    { tex: 'x^2 \\ge 0\\quad \\forall x \\in \\mathbb{R}', en: 'Non-negativity guarantee', zh: '实数平方非负保证' },
  ],
  'not equal': [
    { tex: 'a \\neq 0 \\implies a^{-1} \\text{ exists}', en: 'Non-zero / inequality condition guard', zh: '不等于判定（如除数非零条件）' },
    { tex: 'i \\neq j \\implies \\langle e_i, e_j \\rangle = 0', en: 'Distinct basis indices condition', zh: '互异指标正交条件' },
  ],
  'approximately equal': [
    { tex: '\\pi \\approx 3.14159,\\quad e^x \\approx 1 + x', en: 'Numerical or small-angle approximation', zh: '数值近似或一阶泰勒近似' },
    { tex: 'q(z \\mid x) \\approx p(z \\mid x)', en: 'Variational posterior approximation', zh: '变分推断中对真实后验分布的近似' },
  ],
  'identical equivalence': [
    { tex: 'a \\equiv b \\pmod m', en: 'Modular arithmetic congruence', zh: '数论同余等价（模 m 同余）' },
    { tex: '\\sigma(x) \\equiv \\frac{1}{1 + e^{-x}}', en: 'Identically equal / definitional identity', zh: '恒等于或定义为符号' },
  ],
  congruent: [
    { tex: '\\triangle ABC \\cong \\triangle DEF', en: 'Geometric shape congruence / algebraic isomorphism', zh: '几何全等或代数同构关系' },
    { tex: 'G / \\ker(\\phi) \\cong \\mathrm{im}(\\phi)', en: 'First Isomorphism Theorem', zh: '群同构基本定理' },
  ],
  'distributed as': [
    { tex: 'X_i \\sim \\mathcal{N}(\\mu, \\sigma^2)', en: 'Random variable sampled from distribution', zh: '随机变量服从某概率分布' },
    { tex: 'f(n) \\sim g(n) \\iff \\lim_{n\\to\\infty}\\frac{f(n)}{g(n)} = 1', en: 'Asymptotic equivalence as n → ∞', zh: '渐近等价（极限比值为 1）' },
  ],
  'proportional to': [
    { tex: 'F \\propto \\frac{m_1 m_2}{r^2}', en: 'Proportional scaling dropping constant factor', zh: '正比关系（省略常系数）' },
    { tex: 'p(\\theta \\mid D) \\propto p(D \\mid \\theta)p(\\theta)', en: 'Bayesian posterior proportional to likelihood × prior', zh: '贝叶斯后验正比于似然乘先验' },
  ],
  'much less than': [
    { tex: '|x| \\ll 1 \\implies \\ln(1+x) \\approx x', en: 'Negligibly small magnitude ordering', zh: '远小于数量级近似' },
    { tex: 'v \\ll c', en: 'Non-relativistic slow-speed regime', zh: '速度远小于光速的非相对论近似' },
  ],
  'much greater than': [
    { tex: 'N \\gg d', en: 'Sample count far exceeding feature dimensions', zh: '样本数量远大于特征维度' },
    { tex: 'r \\gg R_s', en: 'Far-field asymptotic limit', zh: '远场渐近尺度条件' },
  ],
  'universal quantifier': [
    { tex: '\\forall x \\in S,\\ P(x)', en: 'Universal claim holding for every element x', zh: '全称量词：对集合 S 内任意元素均成立' },
    { tex: '\\forall \\epsilon > 0\\ \\exists N\\ \\forall n \\ge N: |x_n - L| < \\epsilon', en: 'Formal ε-N sequence limit quantifier', zh: '数列极限严格 ε-N 逻辑表述' },
  ],
  'existential quantifier': [
    { tex: '\\exists c \\in (a, b): f^{\\prime}(c) = \\frac{f(b)-f(a)}{b-a}', en: 'At least one witness exists (Mean Value Theorem)', zh: '存在量词：至少存在一个满足条件的元素' },
    { tex: '\\exists! x \\in X:\\ P(x)', en: 'Existence & uniqueness quantifier', zh: '存在唯一元素满足性质' },
  ],
  'non-existence quantifier': [
    { tex: '\\nexists x \\in \\mathbb{Q}:\\ x^2 = 2', en: 'No rational solution exists (irrationality of √2)', zh: '不存在量词：√2 无有理数解' },
    { tex: '\\nexists w:\\ X w = y \\text{ when } y \\notin \\mathrm{col}(X)', en: 'System has no exact solution', zh: '方程组无精确解声明' },
  ],
  'logical negation': [
    { tex: '\\neg (P \\land Q) \\equiv (\\neg P) \\lor (\\neg Q)', en: 'Logical NOT flipping truth value (De Morgan)', zh: '逻辑非（德摩根律取反）' },
    { tex: 'P \\lor \\neg P', en: 'Law of excluded middle', zh: '排中律：命题或其否定必有一真' },
  ],
  'logical conjunction': [
    { tex: 'P \\land Q', en: 'Logical AND — true only if both hold', zh: '逻辑与（∧）：二者同时为真才为真' },
    { tex: '(x > 0) \\land (x < 1)', en: 'Compound range condition', zh: '多条件同时满足约束' },
  ],
  'logical disjunction': [
    { tex: 'P \\lor Q', en: 'Logical OR — true if at least one holds', zh: '逻辑或（∨）：至少一个为真即为真' },
    { tex: 'ab = 0 \\implies (a = 0) \\lor (b = 0)', en: 'Zero-product disjunction', zh: '零积性质（至少一因子为零）' },
  ],
  'logical implication': [
    { tex: 'A \\subseteq B \\land B \\subseteq C \\implies A \\subseteq C', en: 'Logical deduction ("if ... then ...")', zh: '逻辑蕴含推导（由前提推出结论）' },
    { tex: 'f \\text{ differentiable} \\implies f \\text{ continuous}', en: 'Implication arrow between theorems', zh: '可微必连续的充分条件推导' },
  ],
  'if and only if': [
    { tex: 'A \\text{ invertible} \\iff \\det(A) \\neq 0', en: 'Logical equivalence ("necessary and sufficient")', zh: '当且仅当（充要条件双向等价）' },
    { tex: 'P \\iff Q', en: 'Bidirectional logical equivalence', zh: '等价命题双向互推' },
  ],
  'element membership': [
    { tex: 'x \\in \\mathbb{R}^d,\\quad w \\in \\mathcal{W}', en: 'Element x belongs to set or space', zh: '元素归属关系：x 属于该集合/空间' },
    { tex: '\\forall i \\in \\{1, \\dots, n\\}', en: 'Index iterating inside finite set', zh: '索引下标遍历有限集合' },
  ],
  'non-membership': [
    { tex: '0 \\notin \\mathbb{N}^+,\\quad \\sqrt{2} \\notin \\mathbb{Q}', en: 'Element strictly excluded from set', zh: '不属于关系：元素被排除在集合之外' },
    { tex: 'v \\notin S', en: 'Vertex outside visited set in graph search', zh: '图搜索中节点尚未加入已访问集合' },
  ],
  'proper subset': [
    { tex: '\\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R}', en: 'Strict subset with extra elements in superset', zh: '真子集关系（严格更小）' },
    { tex: 'A \\subset B \\land A \\neq B', en: 'Strict containment', zh: '严格包含于（不相等的子集）' },
  ],
  'subset or equal': [
    { tex: 'A \\subseteq B \\iff \\forall x (x \\in A \\implies x \\in B)', en: 'Subset allowing possible equality', zh: '子集关系（包含于，允许两集合相等）' },
    { tex: 'U \\subseteq \\mathbb{R}^n', en: 'Subspace contained in ambient space', zh: '子空间包含于全空间' },
  ],
  'set union': [
    { tex: 'A \\cup B = \\{x \\mid x \\in A \\lor x \\in B\\}', en: 'All elements present in either A or B', zh: '集合并集：属于 A 或属于 B 的所有元素' },
    { tex: '\\bigcup_{i=1}^n S_i', en: 'Indexed union across collection of sets', zh: '多个集合的索引大并集' },
  ],
  'set intersection': [
    { tex: 'A \\cap B = \\{x \\mid x \\in A \\land x \\in B\\}', en: 'Common overlap present in both A and B', zh: '集合交集：同时属于 A 与 B 的公共元素' },
    { tex: 'A \\cap B = \\emptyset', en: 'Disjoint sets with empty intersection', zh: '两集合互不相交（交集为空）' },
  ],
  'set difference': [
    { tex: 'A \\setminus B = \\{x \\in A \\mid x \\notin B\\}', en: 'Elements in A after removing elements of B', zh: '集合差集：从 A 中剔除 B 的元素' },
    { tex: '\\mathbb{R} \\setminus \\{0\\}', en: 'Non-zero real numbers domain', zh: '剔除零点后的非零实数域' },
  ],
  'empty set': [
    { tex: 'A \\cap A^c = \\emptyset,\\quad |\\emptyset| = 0', en: 'Unique set containing zero elements', zh: '空集（不含任何元素，基数为 0）' },
    { tex: '\\emptyset \\subseteq S\\quad \\forall S', en: 'Empty set as universal subset', zh: '空集是任何集合的子集' },
  ],
  'maps into': [
    { tex: 'f : \\mathbb{R}^n \\to \\mathbb{R}^m', en: 'Function domain → codomain arrow', zh: '映射箭头：从定义域射向到达域' },
    { tex: 'n \\to \\infty', en: 'Variable approaching limit target', zh: '极限变化趋向符号' },
  ],
  'maps to element': [
    { tex: 'f : x \\mapsto x^2 + 1', en: 'Element-level transformation formula', zh: '具体元素变换规则（x 映至 x² + 1）' },
    { tex: '(x, y) \\mapsto (x + y, x - y)', en: 'Coordinate mapping rule', zh: '坐标对的具体映射规则' },
  ],
  'bidirectional arrow': [
    { tex: 'A \\leftrightarrow B,\\quad u \\leftrightarrow v', en: 'One-to-one correspondence or mutual exchange', zh: '双向对应 / 一一关联或逻辑双箭头' },
    { tex: '\\text{State}_t \\leftrightarrow \\text{Obs}_t', en: 'Symmetric bijection pairing', zh: '双向对称联系' },
  ],
  'inner product brackets': [
    { tex: '\\langle u, v \\rangle = u^T v = \\int f(x)g(x)\\,dx', en: 'Hilbert space inner product or bra-ket ⟨ψ|φ⟩', zh: '广义内积符号或量子 Dirac 括号记号' },
    { tex: '\\langle X \\rangle = \\mathbb{E}[X]', en: 'Physics ensemble average bracket', zh: '物理学系综平均值记号' },
  ],
  'floor function': [
    { tex: '\\lfloor 3.9 \\rfloor = 3,\\quad \\lfloor -1.2 \\rfloor = -2', en: 'Greatest integer ≤ x (round down)', zh: '向下取整函数（不超过 x 的最大整数）' },
    { tex: '\\text{mid} = \\lfloor (L + R)/2 \\rfloor', en: 'Integer midpoint in binary search', zh: '二分查找整数中点索引计算' },
  ],
  'ceiling function': [
    { tex: '\\lceil 3.1 \\rceil = 4,\\quad \\lceil \\log_2 N \\rceil', en: 'Smallest integer ≥ x (round up)', zh: '向上取整函数（不小于 x 的最小整数）' },
    { tex: '\\text{batches} = \\lceil N / B \\rceil', en: 'Minimum batches needed for N samples', zh: '计算至少需要多少个批次装下全部样本' },
  ],
  'vector norm': [
    { tex: '\\|x\\|_2 = \\sqrt{\\sum_{i=1}^n x_i^2}', en: 'Euclidean vector length / L2 norm', zh: '向量欧氏范数（长度）' },
    { tex: '\\|x\\|_1 = \\sum_{i=1}^n |x_i|', en: 'Manhattan / L1 sparsity norm', zh: 'L1 稀疏惩罚范数' },
  ],
  'orthogonal perpendicular': [
    { tex: 'u \\perp v \\iff \\langle u, v \\rangle = 0', en: 'Perpendicular geometry / zero inner product', zh: '空间垂直或线性代数内积正交' },
    { tex: 'V = W \\oplus W^{\\perp}', en: 'Orthogonal complement subspace', zh: '子空间的正交补空间' },
  ],
  'parallel relation': [
    { tex: 'L_1 \\parallel L_2,\\quad u \\parallel v', en: 'Collinear parallel lines or vectors', zh: '直线平行或向量共线' },
    { tex: 'D_{\\mathrm{KL}}(P \\parallel Q) = \\sum P(x)\\ln\\frac{P(x)}{Q(x)}', en: 'Divergence separator between distributions P ∥ Q', zh: 'KL 散度中分隔两个分布的双竖线' },
  ],
  'therefore symbol': [
    { tex: 'a = b,\\ b = c \\implies \\therefore a = c', en: 'Concise proof conclusion ("therefore")', zh: '证明推论结束处的“所以 / 因此”' },
    { tex: 'x^2 = 9 \\quad \\therefore x = \\pm 3', en: 'Concluding result marker', zh: '直接引出结论符号' },
  ],
  'because symbol': [
    { tex: 'S \\text{ finite},\\ \\because S \\subset \\{1,\\dots,10\\}', en: 'Inline justification step ("because")', zh: '行内逻辑理由说明符号“因为”' },
    { tex: '\\Delta H < 0 \\quad \\because \\text{exothermic}', en: 'Causal proof annotation', zh: '因果论证原因引出号' },
  ],
  'conditional bar': [
    { tex: 'P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}', en: 'Given / conditioned on B in probability', zh: '条件概率中的“给定 B 条件下”竖线' },
    { tex: '\\{x \\in \\mathbb{R} \\mid x > 0\\}', en: 'Set-builder "such that" separator', zh: '集合构造描述中的“满足 / 使得”分隔符' },
  ],
  'centered ellipsis': [
    { tex: 'x_1 + x_2 + \\cdots + x_n', en: 'Horizontal continuation between binary operators', zh: '置于运算符水平中线的省略号' },
    { tex: '1 \\cdot 2 \\cdots n = n!', en: 'Multiplied chain ellipsis', zh: '连乘链条居中省略号' },
  ],
  'vertical ellipsis': [
    { tex: '\\begin{bmatrix} a_1 \\\\ a_2 \\\\ \\vdots \\\\ a_m \\end{bmatrix}', en: 'Column vector vertical continuation', zh: '列向量或矩阵纵向元素省略号' },
    { tex: '\\begin{pmatrix} x_1 \\\\ \\vdots \\\\ x_n \\end{pmatrix}', en: 'Vertical stack inside vector/tuple rows', zh: '元组或列向量的纵向展开省略' },
  ],
  'diagonal ellipsis': [
    { tex: '\\begin{bmatrix} \\lambda_1 & 0 & \\cdots \\\\ 0 & \\ddots & 0 \\\\ \\vdots & 0 & \\lambda_n \\end{bmatrix}', en: 'Diagonal entries across a matrix', zh: '矩阵对角线方向斜向省略号' },
    { tex: '\\mathrm{diag}(d_1, \\dots, d_n) = \\ddots', en: 'Main diagonal ellipsis pattern', zh: '主对角矩阵元素连续展开' },
  ],
  'real number set': [
    { tex: 'x \\in \\mathbb{R}^d,\\quad f : \\mathbb{R} \\to \\mathbb{R}', en: 'd-dimensional real vector space', zh: 'd 维实数向量空间（黑板粗体 R）' },
    { tex: '\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R} \\subset \\mathbb{C}', en: 'Hierarchy of standard number sets', zh: '数域包含层级（黑板粗体表示经典数集）' },
  ],
  'expected value': [
    { tex: '\\mathbb{E}[X] = \\sum_x x\\,P(X = x)', en: 'Expectation operator averaging random outcomes', zh: '期望算子（对随机变量按概率加权平均）' },
    { tex: '\\mathbb{E}_{x \\sim p}[\\log q(x)]', en: 'Expectation subscripted by sampling distribution', zh: '指定采样分布下标的数学期望' },
  ],
  'probability measure': [
    { tex: '\\mathbb{P}(A \\cup B) = \\mathbb{P}(A) + \\mathbb{P}(B) - \\mathbb{P}(A \\cap B)', en: 'Probability measure of events A and B', zh: '事件概率测度 P' },
    { tex: '\\mathbb{P}(|X - \\mu| \\ge t) \\le \\frac{\\sigma^2}{t^2}', en: 'Chebyshev concentration bound', zh: '概率浓度不等式' },
  ],
  'big O notation': [
    { tex: 'T(n) = \\mathcal{O}(n \\log n)', en: 'Asymptotic upper bound complexity growth', zh: '算法时间复杂度上界 O(n log n)' },
    { tex: 'f(h) = f(0) + f^{\\prime}(0)h + \\mathcal{O}(h^2)', en: 'Taylor remainder truncation order', zh: '泰勒展开高阶无穷小截断余项' },
  ],
  'loss functional': [
    { tex: '\\mathcal{L}(\\theta) = -\\sum_i y_i \\log \\hat{y}_i(\\theta)', en: 'Training objective / Lagrangian functional', zh: '机器学习损失函数 / 物理学拉格朗日泛函' },
    { tex: '\\mathcal{L}(x, \\lambda) = f(x) + \\lambda^T g(x)', en: 'Constrained optimization Lagrangian', zh: '带拉格朗日乘子的泛函目标' },
  ],
  'normal distribution': [
    { tex: 'X \\sim \\mathcal{N}(\\mu, \\sigma^2)', en: 'Gaussian distribution parameterized by mean and variance', zh: '均值为 μ、方差为 σ² 的高斯正态分布' },
    { tex: '\\mathcal{N}(0, I)', en: 'Standard isotropic multivariate Gaussian', zh: '标准多元各向同性正态分布' },
  ],
  'reduced Planck constant': [
    { tex: '\\Delta x\\,\\Delta p \\ge \\frac{\\hbar}{2},\\quad \\hbar = \\frac{h}{2\\pi}', en: 'Heisenberg uncertainty limit & reduced Planck constant', zh: '海森堡测不准原理（约化普朗克常数 ħ = h/2π）' },
    { tex: 'E = \\hbar \\omega', en: 'Quantum photon energy via angular frequency', zh: '光子能量量子化公式 E = ħω' },
  ],
  'script letter ell': [
    { tex: '\\ell_2 \\text{ loss}:\\ \\ell(\\hat{y}, y) = \\frac{1}{2}(\\hat{y} - y)^2', en: 'Scalar log-likelihood or L1/L2 norm index ℓ', zh: '花体 ℓ（避免与数字 1 或竖线 l 混淆，表范数或对数似然）' },
    { tex: '\\lambda = \\frac{\\ell}{L},\\quad L_p \\to \\ell_p', en: 'Length parameter or sequence space ℓ_p', zh: '长度变量或序列空间记号 ℓ' },
  ],
  'display fraction': [
    { tex: '\\frac{a + b}{c - d} = \\frac{1}{n}\\sum_{i=1}^n x_i', en: 'Stacked fraction bar dividing numerator by denominator', zh: '标准上下排版的分式命令 \\frac{分子}{分母}' },
    { tex: '\\frac{df}{dx} = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}', en: 'Differential ratio layout', zh: '导数商分式排版' },
  ],
  'square root': [
    { tex: '\\sigma = \\sqrt{\\mathrm{Var}(X)} = \\sqrt{\\frac{1}{n}\\sum (x_i - \\mu)^2}', en: 'Principal square root radical √', zh: '二次方根与 n 次根号 \\sqrt[n]{...}' },
    { tex: '\\sqrt[n]{a^n} = a', en: 'n-th root optional bracket argument', zh: '带方括号次数的 n 次开方' },
  ],
  'binomial coefficient': [
    { tex: '\\binom{n}{k} = \\frac{n!}{k!(n-k)!}', en: 'Combinations "n choose k" without repeats', zh: '组合数记号“n 选 k”' },
    { tex: '(a + b)^n = \\sum_{k=0}^n \\binom{n}{k} a^{n-k} b^k', en: 'Binomial theorem expansion', zh: '二项式展开系数' },
  ],
  'limit operator': [
    { tex: '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1', en: 'Upright limit operator with subscript boundary', zh: '正体极限算子（正下方带趋向下标）' },
    { tex: 'e = \\lim_{n\\to\\infty}\\left(1 + \\frac{1}{n}\\right)^n', en: 'Sequence limit converging to Euler e', zh: '无穷序列收敛极限' },
  ],
  supremum: [
    { tex: '\\sup_{x \\in S} f(x),\\quad \\sup \\{1 - 1/n\\} = 1', en: 'Least upper bound even when max does not exist', zh: '上确界（最小上界，开区间最大值为空时依然存在）' },
    { tex: '\\|A\\| = \\sup_{\\|x\\|=1} \\|A x\\|', en: 'Operator norm via supremum on unit sphere', zh: '单位球面上的算子范数上确界定义' },
  ],
  infimum: [
    { tex: '\\inf_{x \\in S} f(x),\\quad \\inf (0, 1) = 0', en: 'Greatest lower bound of a subset', zh: '下确界（最大下界，如 (0, 1) 的 inf 为 0）' },
    { tex: 'd(x, A) = \\inf_{a \\in A} \\|x - a\\|', en: 'Minimum distance from point to open set', zh: '点到集合边界的最短距离下确界' },
  ],
  'argument of minimum': [
    { tex: '\\hat{\\theta} = \\arg\\min_{\\theta} \\mathcal{L}(\\theta)', en: 'Parameter θ minimizing objective (not the min value)', zh: '使目标函数取最小值时的自变量取值（非函数最小值本身）' },
    { tex: 'x^* = \\arg\\min_{x \\in \\mathcal{C}} \\|x - z\\|_2', en: 'Euclidean projection returning optimal point x*', zh: '最优投影点坐标选择算子' },
  ],
  'estimator hat': [
    { tex: '\\hat{y} = W x + b,\\quad \\hat{\\theta}_{\\mathrm{MLE}}', en: 'Estimated value or predicted model output (also unit vector î)', zh: '预测值 / 统计估计量上标尖帽（线性代数中亦表单位向量）' },
    { tex: '\\widehat{f}(\\xi) = \\int f(x)e^{-2\\pi i x\\xi}\\,dx', en: 'Wide hat marking Fourier transform', zh: '宽尖帽表傅里叶变换函数' },
  ],
  'sample mean bar': [
    { tex: '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^n x_i', en: 'Empirical sample mean bar (also complex conjugate z̄)', zh: '样本平均数顶横杠（在复数中亦表共轭复数）' },
    { tex: '\\overline{A \\cup B} = \\overline{A} \\cap \\overline{B}', en: 'Wide overline complement in logic/sets', zh: '宽横杠表示逻辑取反或集合补集' },
  ],
  'tilde perturbation': [
    { tex: '\\tilde{x} = x + \\eta,\\quad \\tilde{\\mathcal{O}}(n)', en: 'Transformed, noisy, or log-ignoring order ~', zh: '波浪号：经扰动/标准化处理后的近似变量或忽略对数项 Õ' },
    { tex: 'A \\tilde{=} B', en: 'Tilde accent marker', zh: '变量变换记号' },
  ],
  'time derivative dot': [
    { tex: '\\dot{x} = \\frac{dx}{dt},\\quad \\ddot{x} = \\frac{d^2 x}{dt^2}', en: 'Newton time-derivative overdot velocity/acceleration', zh: '牛顿时间导数点号（一阶点表速度，两点表加速度）' },
    { tex: '\\dot{\\theta} = \\omega', en: 'Angular velocity time derivative', zh: '角度对时间求导即角速度' },
  ],
  'vector arrow': [
    { tex: '\\vec{F} = m \\vec{a},\\quad \\vec{v} = (v_x, v_y, v_z)', en: 'Spatial directed quantity with top arrow', zh: '物理空间矢量顶部箭头（有大小和方向）' },
    { tex: '\\vec{\\nabla} \\cdot \\vec{E} = \\frac{\\rho}{\\varepsilon_0}', en: 'Vector electric field in Gauss law', zh: '麦克斯韦方程组矢量电场' },
  ],
  logarithm: [
    { tex: '\\log_b(x y) = \\log_b x + \\log_b y', en: 'Turning multiplication into addition (Napier 1614)', zh: '对数核心性质：乘积化为加法（纳皮尔 1614）' },
    { tex: '\\ln(e^x) = x,\\quad H(p, q) = -\\sum_i p_i \\log q_i', en: 'Natural log & cross-entropy ML loss', zh: '自然对数与交叉熵信息论损失' },
  ],
  'signum function': [
    { tex: '\\operatorname{sgn}(x) = \\begin{cases} -1 & x < 0 \\\\ 0 & x = 0 \\\\ 1 & x > 0 \\end{cases}', en: 'Piecewise sign function returning -1, 0, or +1', zh: '分段定义的符号函数：按正负零返回 1、-1 或 0' },
    { tex: '\\frac{d}{dx}|x| = \\operatorname{sgn}(x)\\quad (x \\neq 0),\\quad x = |x|\\operatorname{sgn}(x)', en: 'Derivative of absolute value & polar decomposition of reals', zh: '绝对值函数的导数（非零处）与实数极分解' },
  ],
  'absolute value': [
    { tex: '\\lvert x \\rvert = \\sqrt{x^2},\\quad \\lvert x + y \\rvert \\le \\lvert x \\rvert + \\lvert y \\rvert', en: 'Non-negative magnitude and triangle inequality', zh: '非负绝对值大小与三角不等式' },
    { tex: '\\lvert z \\rvert = \\sqrt{a^2 + b^2}\\quad (z = a + bi \\in \\mathbb{C})', en: 'Complex modulus measuring distance from origin', zh: '复数模长：复平面上到原点的欧氏距离' },
  ],
  'natural numbers': [
    { tex: '\\mathbb{N} = \\{0, 1, 2, 3, \\dots\\}\\text{ or }\\{1, 2, 3, \\dots\\}', en: 'Countable discrete counting set N (specify zero convention)', zh: '自然数集 ℕ（注意不同教材对 0 是否计入的约定差异）' },
    { tex: '\\forall n \\in \\mathbb{N},\\quad \\sum_{k=1}^n k = \\frac{n(n+1)}{2}', en: 'Induction domain over natural indices', zh: '数学归纳法与离散求和的下标整数域' },
  ],
  'integer set': [
    { tex: '\\mathbb{Z} = \\{\\dots, -2, -1, 0, 1, 2, \\dots\\}', en: 'Ring of integers Z closed under subtraction (German Zahlen)', zh: '整数环 ℤ（源自德语 Zahlen“数”，对加减与乘法封闭）' },
    { tex: 'a \\equiv b \\pmod{n} \\iff n \\mid (a - b),\\quad a, b \\in \\mathbb{Z}', en: 'Modular arithmetic congruence on the integers', zh: '整数集上的同余等价关系' },
  ],
  'rational numbers': [
    { tex: '\\mathbb{Q} = \\left\\{\\frac{p}{q} \\mid p \\in \\mathbb{Z},\\, q \\in \\mathbb{Z} \\setminus \\{0\\}\\right\\}', en: 'Ordered field of fractions Q (from Italian quoziente)', zh: '有理数域 ℚ（源自意大利语 quoziente“商”，可表示为两整数之比）' },
    { tex: '\\sqrt{2} \\notin \\mathbb{Q},\\quad \\overline{\\mathbb{Q}} = \\mathbb{R}', en: 'Irrational gap motivating Dedekind completion to R', zh: '无理数 √2 ∉ ℚ 揭示有理数的不完备性' },
  ],
  'complex numbers': [
    { tex: '\\mathbb{C} = \\{a + bi \\mid a, b \\in \\mathbb{R},\\, i^2 = -1\\}', en: 'Algebraically closed field C extending reals', zh: '复数域 ℂ（代数封闭域，满足代数学基本定理）' },
    { tex: 'e^{i\\theta} = \\cos\\theta + i\\sin\\theta,\\quad z \\in \\mathbb{C}', en: 'Euler polar identity on the complex plane', zh: '复平面上的欧拉极坐标恒等式' },
  ],
  'indicator function': [
    { tex: '\\mathbb{1}_A(x) = \\begin{cases} 1 & x \\in A \\\\ 0 & x \\notin A \\end{cases}', en: 'Binary characteristic indicator turning membership into 0/1', zh: '示性函数（指示函数）：属于集合 A 取 1，否则取 0' },
    { tex: '\\mathbb{E}[\\mathbb{1}_A(X)] = \\mathbb{P}(X \\in A)', en: 'Bridge relating expectation and event probability', zh: '连接数学期望与事件概率的核心恒等式' },
  ],
  'real part': [
    { tex: '\\operatorname{Re}(a + bi) = a,\\quad \\operatorname{Re}(z) = \\frac{z + \\bar{z}}{2}', en: 'Horizontal real component extracted from a complex number', zh: '复数实部算子 Re(z) = (z + z̄) / 2' },
    { tex: '\\operatorname{Re}(s) > 1 \\implies \\sum_{n=1}^{\\infty} \\frac{1}{n^s} < \\infty', en: 'Half-plane convergence condition for Riemann zeta', zh: '黎曼 Zeta 函数绝对收敛的半平面条件' },
  ],
  'imaginary part': [
    { tex: '\\operatorname{Im}(a + bi) = b,\\quad \\operatorname{Im}(z) = \\frac{z - \\bar{z}}{2i}', en: 'Real-valued imaginary coordinate (note: Im(a+bi) = b, not bi)', zh: '复数虚部算子 Im(z)（返回实系数 b 而非 bi）' },
    { tex: '\\operatorname{Im}(z) = 0 \\iff z \\in \\mathbb{R}', en: 'Zero imaginary part characterizes real numbers', zh: '虚部为零等价于复数退化为实数' },
  ],
  'exponential function': [
    { tex: '\\exp(x) = e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}', en: 'Upright exponential operator (preferred for long exponents)', zh: '正体指数函数算子（指数较长时比 e^{...} 更易排版）' },
    { tex: '\\operatorname{softmax}(z)_i = \\frac{\\exp(z_i)}{\\sum_j \\exp(z_j)}', en: 'Boltzmann / softmax normalization in deep learning', zh: '深度学习 Softmax 概率归一化公式' },
  ],
  'modulo operator': [
    { tex: '17 \\bmod 5 = 2,\\quad a \\equiv b \\pmod{m}', en: 'Binary remainder operator (mod) vs parenthesized congruence', zh: '取模余数算子：二元运算 \\bmod 与同余括号 \\pmod' },
    { tex: 'h(k) = k \\bmod M', en: 'Modular hash table bucket indexing', zh: '哈希表分桶取模运算' },
  ],
  'argument of maximum': [
    { tex: '\\hat{y} = \\arg\\max_{c \\in \\mathcal{C}} P(y = c \\mid x)', en: 'Input label c maximizing posterior probability', zh: '最大化目标函数或后验概率的自变量取值' },
    { tex: 'x^* = \\arg\\max_{x \\in \\mathcal{X}} f(x)', en: 'Maximizing argument set or point (contrast with max)', zh: '返回取到最大值时的自变量位置而非最大函数值' },
  ],
  'limit superior': [
    { tex: '\\limsup_{n \\to \\infty} x_n = \\lim_{n \\to \\infty} \\left(\\sup_{k \\ge n} x_k\\right)', en: 'Largest subsequential limit point as n grows arbitrarily large', zh: '上极限：序列尾端上确界的极限，总在扩展实轴上存在' },
    { tex: '\\limsup_{n \\to \\infty} |a_n|^{1/n} = \\frac{1}{R}', en: 'Cauchy-Hadamard radius of convergence test', zh: '柯西-阿达马幂级数收敛半径判别公式' },
  ],
  'limit inferior': [
    { tex: '\\liminf_{n \\to \\infty} x_n = \\lim_{n \\to \\infty} \\left(\\inf_{k \\ge n} x_k\\right)', en: 'Smallest subsequential limit point of a sequence', zh: '下极限：序列尾端下确界的极限（所有子列极限的下界）' },
    { tex: '\\int \\liminf_{n \\to \\infty} f_n \\, d\\mu \\le \\liminf_{n \\to \\infty} \\int f_n \\, d\\mu', en: 'Fatou lemma in measure theory', zh: '测度论中著名的法图引理' },
  ],
  'variance operator': [
    { tex: '\\operatorname{Var}(X) = \\mathbb{E}[(X - \\mathbb{E}[X])^2] = \\mathbb{E}[X^2] - (\\mathbb{E}[X])^2', en: 'Second central moment measuring squared spread', zh: '方差算子：随机变量偏离期望的平方平均分散程度' },
    { tex: '\\operatorname{Var}(aX + b) = a^2 \\operatorname{Var}(X)', en: 'Quadratic scaling and shift invariance', zh: '方差的平方缩放与平移不变性' },
  ],
  'covariance operator': [
    { tex: '\\operatorname{Cov}(X, Y) = \\mathbb{E}[(X - \\mu_X)(Y - \\mu_Y)]', en: 'Joint linear variability between two random variables', zh: '协方差算子：衡量两个随机变量协同变化的线性程度' },
    { tex: '\\operatorname{Var}(X + Y) = \\operatorname{Var}(X) + \\operatorname{Var}(Y) + 2\\operatorname{Cov}(X, Y)', en: 'Sum variance decomposition with cross-covariance', zh: '随机变量和的方差分解公式' },
  ],
  determinant: [
    { tex: '\\det(A) = \\prod_{i=1}^n \\lambda_i,\\quad \\det(AB) = \\det(A)\\det(B)', en: 'Oriented volume scaling factor and invertibility test', zh: '行列式：线性变换的有向体积缩放因子及可逆性判据' },
    { tex: '\\det \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc', en: '2x2 matrix determinant formula', zh: '二阶方阵行列式计算公式' },
  ],
  'matrix trace': [
    { tex: '\\operatorname{tr}(A) = \\sum_{i=1}^n A_{ii} = \\sum_{i=1}^n \\lambda_i', en: 'Sum of main diagonal entries (equals eigenvalue sum)', zh: '矩阵的迹：主对角线元素之和（亦等于全体特征值之和）' },
    { tex: '\\operatorname{tr}(ABC) = \\operatorname{tr}(CAB)', en: 'Cyclic invariance used heavily in matrix calculus', zh: '矩阵迹的循环置换不变性' },
  ],
  'matrix rank': [
    { tex: '\\operatorname{rank}(A) = \\dim(\\operatorname{Im}(A)),\\quad \\operatorname{rank}(A) + \\dim(\\ker A) = n', en: 'Number of linearly independent columns (Rank-Nullity theorem)', zh: '矩阵的秩：列空间维数（满足秩-零度定理）' },
    { tex: '\\operatorname{rank}(AB) \\le \\min(\\operatorname{rank}(A), \\operatorname{rank}(B))', en: 'Submultiplicative rank bound for low-rank layers', zh: '矩阵乘积的秩不等式与低秩近似基础' },
  ],
  'kernel nullspace': [
    { tex: '\\ker(T) = \\{v \\in V \\mid T(v) = 0\\}', en: 'Subspace of vectors mapped to zero (trivial iff injective)', zh: '核空间 / 零空间：被线性映射映为零向量的全部输入子空间' },
    { tex: '\\ker(A) = \\{0\\} \\iff \\operatorname{rank}(A) = n', en: 'Injectivity criterion via trivial nullspace', zh: '核空间仅含零向量等价于映射单射（列满秩）' },
  ],
  'vector space dimension': [
    { tex: '\\dim(U + V) = \\dim(U) + \\dim(V) - \\dim(U \\cap V)', en: 'Grassmann dimension identity for subspaces', zh: '向量空间维数的格拉斯曼公式' },
    { tex: '\\dim(\\mathbb{R}^n) = n,\\quad \\dim(\\mathbb{C}^n) = 2n\\text{ over }\\mathbb{R}', en: 'Basis size dependence on underlying scalar field', zh: '基向量的个数依赖于标量域的选取' },
  ],
  'matrix transpose': [
    { tex: '(A^{\\top})_{ij} = A_{ji},\\quad (AB)^{\\top} = B^{\\top} A^{\\top}', en: 'Swapping rows and columns via upright \\top superscript', zh: '矩阵转置上标（推荐用正体 \\top 而非字母 T）' },
    { tex: 'x^{\\top} y = \\sum_{i=1}^n x_i y_i', en: 'Row-column inner product notation in optimization', zh: '凸优化与统计中最常用的内积转置写法' },
  ],
  'Hermitian conjugate': [
    { tex: 'A^{\\dagger} = \\overline{A^{\\top}},\\quad U^{\\dagger} U = I', en: 'Conjugate transpose defining Hermitian & unitary operators', zh: '埃尔米特共轭转置（用于厄米算符与酉矩阵定义）' },
    { tex: '\\langle u \\mid A v \\rangle = \\langle A^{\\dagger} u \\mid v \\rangle', en: 'Adjoint operator property in quantum Hilbert space', zh: '希尔伯特空间中伴随算子的对偶性质' },
  ],
  'Hadamard product': [
    { tex: '(A \\odot B)_{ij} = A_{ij} B_{ij}', en: 'Elementwise Schur/Hadamard product of matching tensors', zh: '哈达玛积：同维矩阵或张量的逐元素相乘' },
    { tex: 'c_t = f_t \\odot c_{t-1} + i_t \\odot \\tilde{c}_t', en: 'LSTM gating mechanism via elementwise masking', zh: 'LSTM 门控网络中的逐元素调制' },
  ],
  'indexed union': [
    { tex: '\\bigcup_{i=1}^n A_i = \\{x \\mid \\exists i,\\, x \\in A_i\\}', en: 'Big union operator aggregating an indexed family of sets', zh: '大并集算子：对一族带下标的集合求总并集' },
    { tex: 'P\\left(\\bigcup_{i=1}^{\\infty} E_i\\right) \\le \\sum_{i=1}^{\\infty} P(E_i)', en: 'Countable subadditivity (Boole union bound)', zh: '概率可数次可加性（布尔并界不等式）' },
  ],
  'indexed intersection': [
    { tex: '\\bigcap_{i=1}^{\\infty} A_i = \\{x \\mid \\forall i,\\, x \\in A_i\\}', en: 'Big intersection capturing elements shared by every set', zh: '大交集算子：同时属于所有下标集合的公共元素' },
    { tex: '\\overline{\\bigcup_i A_i} = \\bigcap_i \\overline{A_i}', en: 'Infinite De Morgan duality across indexed families', zh: '无穷集合族上的德摩根对偶律' },
  ],
  'superset or equal': [
    { tex: 'A \\supseteq B \\iff \\forall x \\in B,\\, x \\in A', en: 'Set A contains all elements of B (superset relation)', zh: '超集关系：集合 A 包含集合 B 的所有元素' },
    { tex: '\\mathbb{C} \\supseteq \\mathbb{R} \\supseteq \\mathbb{Q} \\supseteq \\mathbb{Z} \\supseteq \\mathbb{N}', en: 'Descending chain of standard number extensions', zh: '经典数系的包含降链' },
  ],
  'aleph-null': [
    { tex: '|\\mathbb{N}| = |\\mathbb{Z}| = |\\mathbb{Q}| = \\aleph_0 < \\mathfrak{c} = |\\mathbb{R}|', en: 'Smallest transfinite cardinal marking countable infinity', zh: '阿列夫零：可数无穷集的基数（严格小于连续统基数）' },
    { tex: '2^{\\aleph_0} = |\\mathbb{R}|', en: 'Cantor power-set cardinality jump to the continuum', zh: '康托定理给出的连续统基数跃迁' },
  ],
  'Laplacian operator': [
    { tex: '\\Delta f = \\nabla^2 f = \\sum_{i=1}^n \\frac{\\partial^2 f}{\\partial x_i^2}', en: 'Divergence of the gradient measuring local curvature/diffusion', zh: '拉普拉斯算子（梯度的散度）：度量标量场的曲率与扩散通量' },
    { tex: '\\frac{\\partial u}{\\partial t} = \\alpha \\nabla^2 u,\\quad \\Delta u = 0', en: 'Heat diffusion equation & harmonic functions', zh: '热传导扩散方程与调和函数方程' },
  ],
  'defined as': [
    { tex: 'f(x) \\coloneqq x^2 + 1,\\quad \\mathcal{H} \\coloneqq \\mathrm{span}\\{e_i\\}', en: 'Asymmetric definition equality (colon on the defined side)', zh: '定义等于号（冒号朝向被定义的新符号，来自 mathtools 宏包）' },
    { tex: '\\sigma^2 \\coloneqq \\operatorname{Var}(X)', en: 'Distinguishing notation introduction from algebraic assertion', zh: '用于区分“新记号定义”与“待证明的代数等式”' },
  ],
  'semantic entailment': [
    { tex: '\\Gamma \\models \\varphi,\\quad \\mathcal{M} \\models \\psi', en: 'Double turnstile: structure M satisfies formula (semantic truth)', zh: '语义满足 / 语义蕴涵（双竖拐角：某模型使公式在语义上为真）' },
    { tex: '\\Gamma \\vdash \\varphi \\implies \\Gamma \\models \\varphi', en: 'Soundness theorem connecting syntax and semantics', zh: '连接语法推演与语义真值的可靠性定理' },
  ],
  'syntactic provability': [
    { tex: '\\Gamma \\vdash \\varphi,\\quad \\Gamma \\vdash x : \\tau', en: 'Single turnstile: formal derivation or type-system judgment', zh: '语法可证 / 类型推导判断（单竖拐角：从前提可形式推导出结论）' },
    { tex: '\\vdash \\varphi \\iff \\text{theorem from empty axioms}', en: 'Formal theorem derived purely from inference rules', zh: '无额外前提下的逻辑重言式与形式定理' },
  ],
  subscript: [
    { tex: 'x_{i},\\quad A_{ij},\\quad \\sum_{k=1}^{n} x_{k}', en: 'Lower corner script indexing sequence entries or matrix elements', zh: '下角标（_）：用于标记数列元素下标、矩阵行列坐标与求和下限' },
    { tex: 'x_{t+1} = x_{t} - \\eta g_{t}', en: 'Multi-character subscripts require braces _{t+1}', zh: '多字符下角标需加花括号 _{t+1}，否则 TeX 仅下沉首字符' },
  ],
  superscript: [
    { tex: 'x^{n},\\quad (A + B)^{2},\\quad x^{(k)}', en: 'Upper corner script for powers, iterations, and inverse markers', zh: '上角标（^）：表示幂次、迭代步数或求逆等上标标注' },
    { tex: 'A^{-1} A = I,\\quad e^{i\\pi} + 1 = 0', en: 'Group multi-token exponents inside braces ^{-1}', zh: '多字符上角标必须用花括号 ^{-1} 包裹' },
  ],
  'mixed tensor indices': [
    { tex: 'T^{i}_{j},\\quad \\Gamma^{k}_{ij},\\quad \\int_{a}^{b} f(x)\\,dx', en: 'Simultaneous upper and lower corner scripts on a single symbol', zh: '上下混合角标：在同一符号右侧同时挂载上标与下标（如张量逆变/协变指标）' },
    { tex: 'g_{\\mu\\nu} T^{\\mu\\nu}', en: 'Einstein summation pairing covariant and contravariant tensor slots', zh: '爱因斯坦求和约定中配对的上下角标' },
  ],
  'prescript index': [
    { tex: '{}_{n}C_{k} = \\binom{n}{k},\\quad {}^{14}_{6}\\mathrm{C}', en: 'Left-side corner script for combinations and atomic isotopes', zh: '左角标 / 前置角标（{}_{n}）：用于左下标组合数或核素质量数与原子序数' },
    { tex: '{}_{2}F_{1}(a, b; c; z)', en: 'Generalized hypergeometric function pre-indices', zh: '超几何函数经典前置上下角标写法' },
  ],
  'prime derivative': [
    { tex: 'f^{\\prime}(x) = \\frac{df}{dx},\\quad f^{\\prime\\prime}(x)', en: 'Raised prime accent for derivatives and transformed coordinates', zh: '撇号上角标（\\prime）：表示导数或变换后的新坐标 x′' },
    { tex: '(x^{\\prime}, y^{\\prime}) = R(\\theta)(x, y)', en: 'Primed reference frame coordinates after rotation', zh: '坐标系旋转变换后的撇号新坐标' },
  ],
  'degree symbol': [
    { tex: '\\theta = 90^{\\circ},\\quad 360^{\\circ} = 2\\pi\\text{ rad}', en: 'Raised circle superscript denoting angular degrees', zh: '度符号上角标（^{\\circ}）：角度制与摄氏温标 °C 的标准 LaTeX 写法' },
    { tex: 'T = 25^{\\circ}\\mathrm{C},\\quad \\sin(30^{\\circ}) = \\frac{1}{2}', en: 'Temperature and trigonometric degree notation', zh: '温度与三角函数角度上角标写法' },
  ],
  radian: [
    { tex: '180^{\\circ}=\\pi\\,\\mathrm{rad}', en: 'Straight angle expressed in radians', zh: '平角的弧度表示：180° 等于 π rad' },
    { tex: '1\\,\\mathrm{rad}=\\frac{180}{\\pi}^{\\circ}', en: 'Conversion from one radian to degrees', zh: '1 弧度约等于 57.2958 度' },
  ],
  'angle symbol': [
    { tex: '\\angle ABC', en: 'Angle with vertex B and rays BA and BC', zh: '顶点为 B 的几何角 ABC' },
    { tex: '\\angle A+\\angle B+\\angle C=180^{\\circ}', en: 'Interior-angle sum of a triangle', zh: '三角形三个内角之和为 180°' },
  ],
  'measured angle': [
    { tex: '\\measuredangle ABC=60^{\\circ}', en: 'Measured geometric angle with a numeric value', zh: '角 ABC 的度量值为 60°' },
    { tex: 'm\\measuredangle AOB=\\frac{\\pi}{3}\\ \\mathrm{rad}', en: 'Directed arc measure expressed in radians', zh: '圆心角 AOB 的弧度角度量' },
  ],
  'control space': [
    { tex: 'x\\ y', en: 'Explicit interword space in TeX math mode', zh: 'TeX 数学模式中的显式单词间空格' },
    { tex: 'A\\ B', en: 'Control-space separation between two named symbols', zh: '两个命名符号之间的控制空格分隔' },
  ],
  'Legendre symbol': [
    { tex: '\\left(\\frac{q}{p}\\right)', en: 'Quadratic-residue character of q modulo odd prime p', zh: 'q 模奇素数 p 的二次剩余特征' },
    { tex: '\\left(\\frac{p}{q}\\right)\\left(\\frac{q}{p}\\right)=(-1)^{\\frac{p-1}{2}\\frac{q-1}{2}}', en: 'Quadratic reciprocity for distinct odd primes', zh: '互异奇素数的二次互反律' },
  ],
  'Jacobi symbol': [
    { tex: '\\left(\\frac{a}{n}\\right)=\\prod_i\\left(\\frac{a}{p_i}\\right)^{e_i}', en: 'Jacobi symbol factored over the prime decomposition of odd n', zh: '奇数 n 的 Jacobi 符号按素因子分解' },
    { tex: '\\left(\\frac{a}{n}\\right)=1 \\nRightarrow a\\ \\text{is a quadratic residue modulo }n', en: 'A Jacobi value of one does not imply solvability modulo composite n', zh: '合数模下 Jacobi 符号为 1 未必代表二次同余可解' },
  ],
  'Kronecker symbol': [
    { tex: '\\left(\\frac{a}{b}\\right)', en: 'Kronecker symbol extending quadratic characters to a general integer denominator', zh: '将二次特征推广到一般整数分母的 Kronecker 符号' },
    { tex: '\\left(\\frac{D}{n}\\right)', en: 'Kronecker character associated with an integer discriminant D', zh: '整数判别式 D 对应的 Kronecker 字符' },
  ],
  'parenthesized modulo': [
    { tex: 'a\\equiv b\\pmod{m}', en: 'Congruence with a parenthesized modulus annotation', zh: '带括号模数说明的同余式' },
    { tex: 'x^p\\equiv x\\pmod p', en: 'Fermat congruence modulo a prime', zh: '费马小定理对应的素数模同余式' },
  ],
  'ring accent': [
    { tex: '\\mathring{A}', en: 'A ring accent placed above A, often denoting an interior or material parameter', zh: 'A 上方的圆圈重音，常表示集合内部或特定物理量' },
    { tex: '\\mathring{B}', en: 'Interior of a set B in topology', zh: '拓扑中集合 B 的内部' },
  ],
  'acute accent': [
    { tex: '\\acute{x}', en: 'A rising accent above a variable', zh: '变量上方的尖音符' },
    { tex: '\\acute{e}', en: 'An accented symbol used in labels or transliteration', zh: '标签或转写中带尖音符的字符' },
  ],
  'grave accent': [
    { tex: '\\grave{x}', en: 'A falling accent above a variable', zh: '变量上方的重音符' },
    { tex: '\\grave{e}', en: 'An accented symbol distinguished from its acute form', zh: '与尖音符区分的重音字符' },
  ],
  'breve accent': [
    { tex: '\\breve{x}', en: 'A short rounded accent above x', zh: 'x 上方的短促圆弧符' },
    { tex: '\\breve{a}', en: 'A breve used for a marked phonetic or mathematical variable', zh: '用于语音或数学标记的短音符' },
  ],
  'check accent': [
    { tex: '\\check{x}', en: 'A caron or check accent above x', zh: 'x 上方的倒折形重音符' },
    { tex: '\\check{f}', en: 'A checked transform or specially named variant', zh: '带倒折符的变换或特定变量形式' },
  ],
  'integer radical': [
    { tex: '\\operatorname{rad}(n)=\\prod_{p\\mid n}p', en: 'The radical of n is the product of its distinct prime divisors', zh: 'n 的 radical 是其所有不同素因子的乘积' },
    { tex: 'n=2^3\\cdot3^2\\implies\\operatorname{rad}(n)=2\\cdot3=6', en: 'Radical removes repeated exponents from a prime factorization', zh: 'radical 去掉素因子分解中的重复幂次，只保留不同素因子各一次' },
    { tex: '\\operatorname{rad}(mn)=\\operatorname{rad}(m)\\operatorname{rad}(n)', en: 'Multiplicativity of the radical when m and n are coprime', zh: 'm 与 n 互素时 radical 具有乘法性' },
  ],
  'greatest common divisor': [
    { tex: '\\gcd(a,b)', en: 'Greatest positive integer dividing both a and b', zh: '同时整除 a 与 b 的最大正整数' },
    { tex: '\\gcd(a,b)\\lcm(a,b)=|ab|', en: 'Product identity for gcd and lcm of two integers', zh: '两个整数最大公因数与最小公倍数的乘积恒等式' },
  ],
  'least common multiple': [
    { tex: '\\operatorname{lcm}(a,b)', en: 'Smallest positive integer divisible by both a and b', zh: '同时被 a 与 b 整除的最小正整数' },
    { tex: '\\operatorname{lcm}(2^a3^b,2^c3^d)=2^{\\max(a,c)}3^{\\max(b,d)}', en: 'Least common multiple from prime-exponent maxima', zh: '最小公倍数取各素因子指数的较大值' },
  ],
  'adjugate matrix': [
    { tex: '\\operatorname{adj}(A)', en: 'Adjugate matrix formed by transposing the cofactor matrix', zh: '余子式矩阵转置得到的伴随矩阵' },
    { tex: 'A\\operatorname{adj}(A)=\\det(A)I', en: 'Adjugate identity for a square matrix', zh: '方阵与其伴随矩阵乘积等于行列式乘单位阵' },
    { tex: 'A^{-1}=\\frac{1}{\\det(A)}\\operatorname{adj}(A)', en: 'Inverse matrix formula using the adjugate', zh: '利用伴随矩阵表示可逆矩阵的逆' },
  ],
  'matrix permanent': [
    { tex: '\\operatorname{perm}(A)=\\sum_{\\sigma\\in S_n}\\prod_{i=1}^{n}a_{i,\\sigma(i)}', en: 'Permanent of a square matrix, summing products over all permutations without signs', zh: '方阵永久式，对所有排列求乘积之和且不带符号' },
    { tex: '\\det(A)=\\sum_{\\sigma\\in S_n}\\operatorname{sgn}(\\sigma)\\prod_{i=1}^{n}a_{i,\\sigma(i)}', en: 'Determinant contrast: each permutation term carries its sign', zh: '行列式对照：每个排列项额外乘上置换符号' },
    { tex: '\\operatorname{perm}\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}=ad+bc', en: 'Permanent of a two-by-two matrix', zh: '二阶矩阵永久式计算公式' },
  ],
  'chord function': [
    { tex: '\\operatorname{crd}(\\alpha)=120\\sin(\\alpha/2)', en: 'Ptolemaic chord function for a circle normalized to radius 60', zh: '托勒密弦表：半径取 60 时 crd(α)=120 sin(α/2)' },
    { tex: '\\operatorname{crd}(\\alpha)=2R\\sin(\\alpha/2)', en: 'General chord length from a radius R and central angle alpha', zh: '半径 R、圆心角 α 所对应的一般弦长公式' },
    { tex: '\\operatorname{crd}(\\alpha)^2=2R^2(1-\\cos\\alpha)', en: 'Equivalent squared chord identity from the cosine rule', zh: '由余弦定理得到的弦长平方恒等式' },
  ],
  'sine function': [
    { tex: '\\sin^2 x+\\cos^2 x=1', en: 'Unit-circle Pythagorean identity', zh: '单位圆毕达哥拉斯恒等式' },
    { tex: '\\sin(a+b)=\\sin a\\cos b+\\cos a\\sin b', en: 'Sine angle-addition formula', zh: '正弦和角公式' },
  ],
  'cosine function': [
    { tex: '\\cos^2 x+\\sin^2 x=1', en: 'Unit-circle Pythagorean identity', zh: '单位圆毕达哥拉斯恒等式' },
    { tex: '\\cos(a-b)=\\cos a\\cos b+\\sin a\\sin b', en: 'Cosine angle-difference formula', zh: '余弦差角公式' },
  ],
  'tangent function': [
    { tex: '\\tan x=\\frac{\\sin x}{\\cos x}', en: 'Tangent as sine divided by cosine', zh: '正切等于正弦与余弦之比' },
    { tex: '1+\\tan^2 x=\\sec^2 x', en: 'Tangent-secant Pythagorean identity', zh: '正切与正割的平方恒等式' },
  ],
  'cotangent function': [
    { tex: '\\cot x=\\frac{\\cos x}{\\sin x}=\\frac{1}{\\tan x}', en: 'Cotangent reciprocal and ratio definitions', zh: '余切的倒数与比值定义' },
    { tex: '1+\\cot^2 x=\\csc^2 x', en: 'Cotangent-cosecant Pythagorean identity', zh: '余切与余割的平方恒等式' },
  ],
  'secant function': [
    { tex: '\\sec x=\\frac{1}{\\cos x}', en: 'Secant as reciprocal cosine', zh: '正割是余弦的倒数' },
    { tex: '\\sec^2 x-\\tan^2 x=1', en: 'Secant-tangent Pythagorean identity', zh: '正割与正切的平方恒等式' },
  ],
  'cosecant function': [
    { tex: '\\csc x=\\frac{1}{\\sin x}', en: 'Cosecant as reciprocal sine', zh: '余割是正弦的倒数' },
    { tex: '\\csc^2 x-\\cot^2 x=1', en: 'Cosecant-cotangent Pythagorean identity', zh: '余割与余切的平方恒等式' },
  ],
  'inverse sine': [
    { tex: '\\arcsin(\\sin x)=x\\quad (-\\pi/2\\le x\\le\\pi/2)', en: 'Principal inverse-sine branch', zh: '反正弦的主值区间恒等式' },
    { tex: '\\frac{d}{dx}\\arcsin x=\\frac{1}{\\sqrt{1-x^2}}', en: 'Derivative of inverse sine', zh: '反正弦导数公式' },
  ],
  'inverse cosine': [
    { tex: '\\arccos(\\cos x)=x\\quad (0\\le x\\le\\pi)', en: 'Principal inverse-cosine branch', zh: '反余弦的主值区间恒等式' },
    { tex: '\\frac{d}{dx}\\arccos x=-\\frac{1}{\\sqrt{1-x^2}}', en: 'Derivative of inverse cosine', zh: '反余弦导数公式' },
  ],
  'inverse tangent': [
    { tex: '\\arctan(\\tan x)=x\\quad (-\\pi/2<x<\\pi/2)', en: 'Principal inverse-tangent branch', zh: '反正切的主值区间恒等式' },
    { tex: '\\frac{d}{dx}\\arctan x=\\frac{1}{1+x^2}', en: 'Derivative of inverse tangent', zh: '反正切导数公式' },
  ],
  'hyperbolic sine': [
    { tex: '\\sinh x=\\frac{e^x-e^{-x}}{2}', en: 'Exponential definition of hyperbolic sine', zh: '双曲正弦的指数定义' },
    { tex: '\\cosh^2 x-\\sinh^2 x=1', en: 'Hyperbolic Pythagorean identity', zh: '双曲平方恒等式' },
  ],
  'hyperbolic cosine': [
    { tex: '\\cosh x=\\frac{e^x+e^{-x}}{2}', en: 'Exponential definition of hyperbolic cosine', zh: '双曲余弦的指数定义' },
    { tex: '\\cosh 2x=\\cosh^2 x+\\sinh^2 x', en: 'Hyperbolic double-angle identity', zh: '双曲余弦倍角公式' },
  ],
  'hyperbolic tangent': [
    { tex: '\\tanh x=\\frac{\\sinh x}{\\cosh x}', en: 'Hyperbolic tangent as a hyperbolic ratio', zh: '双曲正切是双曲正弦与双曲余弦之比' },
    { tex: '\\tanh x=\\frac{e^{2x}-1}{e^{2x}+1}', en: 'Bounded exponential sigmoid form', zh: '双曲正切的有界指数形式' },
  ],
  'versed sine': [
    { tex: '\\operatorname{versin}x=1-\\cos x', en: 'Versed-sine definition', zh: '正矢函数定义' },
    { tex: '\\operatorname{versin}x=2\\sin^2(x/2)=2\\operatorname{hav}x', en: 'Versed sine in half-angle and haversine form', zh: '正矢与半角、半正矢的关系' },
  ],
  'coversed sine': [
    { tex: '\\operatorname{coversin}x=1-\\sin x', en: 'Coversed-sine definition', zh: '余矢函数定义' },
    { tex: '\\operatorname{coversin}x=\\operatorname{versin}(\\pi/2-x)', en: 'Coversed sine as shifted versed sine', zh: '余矢是正矢的余角变形' },
  ],
  'haversine function': [
    { tex: '\\operatorname{hav}x=\\frac{1-\\cos x}{2}=\\sin^2(x/2)', en: 'Haversine half-versine definition', zh: '半正矢定义与半角形式' },
    { tex: '\\operatorname{hav}d=\\operatorname{hav}(\\phi_2-\\phi_1)+\\cos\\phi_1\\cos\\phi_2\\operatorname{hav}(\\Delta\\lambda)', en: 'Haversine formula for spherical distance', zh: '球面距离的半正矢公式' },
  ],
  'hacoversine function': [
    { tex: '\\operatorname{hacoversin}x=\\frac{1-\\sin x}{2}', en: 'Hacoversine half-coversed-sine definition', zh: '半余矢定义' },
    { tex: '\\operatorname{hacoversin}x=\\operatorname{hav}(\\pi/2-x)', en: 'Hacoversine as complementary haversine', zh: '半余矢是半正矢的余角变形' },
  ],
  'exsecant function': [
    { tex: '\\operatorname{exsec}x=\\sec x-1', en: 'External-secant definition', zh: '外正割定义' },
    { tex: '\\operatorname{exsec}x=\\frac{\\operatorname{versin}x}{\\cos x}', en: 'Exsecant expressed through versed sine', zh: '外正割与正矢的关系' },
  ],
  'excosecant function': [
    { tex: '\\operatorname{excsc}x=\\csc x-1', en: 'External-cosecant definition', zh: '外余割定义' },
    { tex: '\\operatorname{excsc}x=\\frac{\\operatorname{coversin}x}{\\sin x}', en: 'Excosecant expressed through coversed sine', zh: '外余割与余矢的关系' },
  ],
  'vercosine function': [
    { tex: '\\operatorname{vercos}x=1+\\cos x', en: 'Vercosine definition', zh: '正余矢定义' },
    { tex: '\\operatorname{vercos}x=2\\cos^2(x/2)', en: 'Vercosine half-angle form', zh: '正余矢的半角形式' },
  ],
  'covercosine function': [
    { tex: '\\operatorname{covercos}x=1+\\sin x', en: 'Covercosine definition', zh: '余正矢定义' },
    { tex: '\\operatorname{covercos}x=2\\sin^2(\\pi/4+x/2)', en: 'Covercosine half-angle-shift form', zh: '余正矢的半角平移形式' },
  ],
  'plain matrix': [
    { tex: 'A = \\begin{matrix} a_{11} & a_{12} \\\\ a_{21} & a_{22} \\end{matrix}', en: 'Matrix body without enclosing delimiters', zh: '无括号矩阵环境：只排版矩阵元素，不自动添加定界符' },
    { tex: '\\left(\\begin{matrix} 1 & 0 \\\\ 0 & 1 \\end{matrix}\\right)', en: 'Plain matrix nested inside custom delimiters', zh: '配合 \\left...\\right 为普通矩阵添加任意定界符' },
  ],
  'parenthesized matrix': [
    { tex: 'A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}', en: 'Canonical parenthesized matrix environment', zh: '圆括号矩阵环境 pmatrix，常用于一般矩阵' },
    { tex: 'P = \\begin{pmatrix} p_{11} & p_{12} \\\\ p_{21} & p_{22} \\end{pmatrix}', en: 'Matrix-valued probability or linear-map notation', zh: '用圆括号表示概率矩阵或线性变换矩阵' },
  ],
  'bracketed matrix': [
    { tex: 'A = \\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}', en: 'Square-bracket matrix environment', zh: '方括号矩阵环境 bmatrix，最常见的矩阵括号写法' },
    { tex: 'I_n = \\begin{bmatrix} 1 & \\cdots & 0 \\\\ \\vdots & \\ddots & \\vdots \\\\ 0 & \\cdots & 1 \\end{bmatrix}', en: 'Square-bracket identity matrix', zh: '用方括号表示带省略号的单位矩阵' },
  ],
  'brace matrix': [
    { tex: 'A = \\begin{Bmatrix} a & b \\\\ c & d \\end{Bmatrix}', en: 'Automatic braces from the Bmatrix environment', zh: 'Bmatrix 环境自动添加花括号定界符' },
    { tex: '\\left\\{\\begin{matrix} x_1 & x_2 \\\\ y_1 & y_2 \\end{matrix}\\right\\}', en: 'Brace-delimited matrix or indexed family', zh: '用 matrix 加 \\left\\{...\\right\\} 自定义花括号矩阵' },
  ],
  'determinant matrix': [
    { tex: '\\det A = \\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix} = ad-bc', en: 'Single vertical bars for a determinant', zh: 'vmatrix 单竖线矩阵环境，用于书写行列式' },
    { tex: '|A| = \\begin{vmatrix} \\lambda_1 & 0 \\\\ 0 & \\lambda_2 \\end{vmatrix}', en: 'Diagonal matrix determinant', zh: '对角矩阵的行列式写法' },
  ],
  'double-bar matrix': [
    { tex: 'A = \\begin{Vmatrix} 1 & 0 \\\\ 0 & 1 \\end{Vmatrix}', en: 'Double-vertical-bar matrix environment', zh: 'Vmatrix 环境自动添加双竖线矩阵定界符' },
    { tex: '\\lVert A \\rVert_F = \\sqrt{\\sum_{ij} |a_{ij}|^2}', en: 'Frobenius norm written explicitly rather than inferred from Vmatrix', zh: 'Frobenius 范数应显式写出 \\lVert A\\rVert_F，不能只靠 Vmatrix 表达语义' },
  ],
  'small matrix': [
    { tex: '\\sigma = \\left(\\begin{smallmatrix}0&1\\\\1&0\\end{smallmatrix}\\right)', en: 'Compact matrix for inline formulas', zh: 'smallmatrix 小矩阵环境，适合放在行内公式中' },
    { tex: 'M = \\begin{smallmatrix} a&b\\\\c&d \\end{smallmatrix}', en: 'Reduced-spacing matrix body without automatic fences', zh: '小间距矩阵元素，不自动添加括号' },
  ],
  'augmented matrix': [
    { tex: '\\left[\\begin{array}{cc|c} 1&2&3 \\\\ 2&4&7 \\end{array}\\right]', en: 'Augmented coefficient matrix separated from constants', zh: '增广矩阵：array 的竖线将系数矩阵与常数列分隔' },
    { tex: '\\left[\\begin{array}{rr|r} 2&1&5 \\\\ 1&-1&1 \\end{array}\\right] \\to \\left[\\begin{array}{rr|r} 1&0&2 \\\\ 0&1&1 \\end{array}\\right]', en: 'Gaussian elimination shown with aligned augmented matrices', zh: '用 array 排列高斯消元过程中的增广矩阵' },
  ],
};

export function getFormulasForCard(card) {
  const w = String(card?.word || '').trim();
  if (LATEX_FORMULAS[w]) return LATEX_FORMULAS[w];
  const cmd = card?.latexCmd || w;
  return [
    {
      tex: `${cmd} \\quad (x \\in \\mathbb{R})`,
      en: card?.en || w,
      zh: card?.zh || '',
    },
  ];
}
