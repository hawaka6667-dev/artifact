/**
 * Native MathML formula previewer & 102-symbol LaTeX usage bank.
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
  pm: '±', mp: '∓', times: '×', cdot: '·', circ: '∘', otimes: '⊗', oplus: '⊕',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈',
  equiv: '≡', cong: '≅', sim: '∼', propto: '∝', ll: '≪', gg: '≫',
  forall: '∀', exists: '∃', nexists: '∄', neg: '¬', land: '∧', lor: '∨',
  implies: '⟹', iff: '⟺', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆',
  cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
  to: '→', rightarrow: '→', leftarrow: '←', gets: '←', Leftarrow: '⇐', Rightarrow: '⇒', mapsto: '↦', leftrightarrow: '↔', hookrightarrow: '↪', hookleftarrow: '↩',
  triangle: '△', bmod: 'mod',
  langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉',
  lVert: '‖', rVert: '‖', Vert: '‖', '|': '‖', perp: '⊥', parallel: '∥',
  therefore: '∴', because: '∵', mid: '∣',
  cdots: '⋯', vdots: '⋮', ddots: '⋱', dots: '…', ldots: '…',
  sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮',
  bigcup: '⋃', bigcap: '⋂', prime: '′', '{': '{', '}': '}',
};

const FENCE_SYMS = new Set(['|', '‖', '(', ')', '[', ']', '{', '}', '⟨', '⟩', '⌊', '⌋', '⌈', '⌉']);
const UNDEROVER_OPS = new Set(['sum', 'prod', 'lim', 'sup', 'inf', 'max', 'min', 'argmax', 'argmin', 'bigcup', 'bigcap']);
const SUBSUP_OPS = new Set(['int', 'iint', 'oint']);
const ACCENT_MAP = {
  hat: '^', widehat: '^', bar: '¯', tilde: '~',
  vec: '→', dot: '·', ddot: '··',
};
const BB_MAP = {
  A: '𝔸', B: '𝔹', C: 'ℂ', D: '𝔻', E: '𝔼', F: '𝔽', G: '𝔾', H: 'ℍ', I: '𝕀',
  J: '𝕁', K: '𝕂', L: '𝕃', M: '𝕄', N: 'ℕ', O: '𝕆', P: 'ℙ', Q: 'ℚ', R: 'ℝ',
  S: '𝕊', T: '𝕋', U: '𝕌', V: '𝕍', W: '𝕎', X: '𝕏', Y: '𝕐', Z: 'ℤ',
};
const CAL_MAP = {
  A: '𝒜', B: 'ℬ', C: '𝒞', D: '𝒟', E: 'ℰ', F: 'ℱ', G: '𝒢', H: 'ℋ', I: 'ℐ',
  J: '𝒥', K: '𝒦', L: 'ℒ', M: 'ℳ', N: '𝒩', O: '𝒪', P: '𝒫', Q: '𝒬', R: 'ℛ',
  S: '𝒮', T: '𝒯', U: '𝒰', V: '𝒱', W: '𝒲', X: '𝒳', Y: '𝒴', Z: '𝒵',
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

function parseMathNodes(src, stopAtRight = false) {
  const nodes = [];
  let i = 0;

  const parseDelimToken = (stretchy = true) => {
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
        return `<mo stretchy="${stretchy ? 'true' : 'false'}">${escXml(sym)}</mo>`;
      }
    }
    const ch = src[i];
    i += 1;
    return `<mo stretchy="${stretchy ? 'true' : 'false'}">${escXml(ch)}</mo>`;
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
    if ('()[]|'.includes(ch)) return `<mo stretchy="false">${escXml(ch)}</mo>`;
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
    if (rest.startsWith('\\,')) { i += 2; return '<mspace width="0.16em"/>'; }
    if (rest.startsWith('\\;') || rest.startsWith('\\:')) { i += 2; return '<mspace width="0.24em"/>'; }
    if (rest.startsWith('\\!')) { i += 2; return ''; }
    if (rest.startsWith('\\\\')) { i += 2; return '<mspace width="0.3em"/>'; }

    const m = /^\\([A-Za-z]+|.)/.exec(rest);
    if (!m) { i += 1; return ''; }
    const cmd = m[1];
    i += m[0].length;

    if (cmd === 'quad') return '<mspace width="0.9em"/>';
    if (cmd === 'qquad') return '<mspace width="1.6em"/>';
    if (cmd === 'left') {
      const openDelim = parseDelimToken(true);
      const inner = parseMathNodes(src.slice(i), true);
      i += inner.consumed;
      return attachScripts(`<mrow>${openDelim}${inner.html}${inner.closeDelim}</mrow>`);
    }
    if (cmd === 'right') {
      return parseDelimToken(true);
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
    if (cmd === 'mathbf') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return attachScripts(`<mi mathvariant="bold">${escXml(arg)}</mi>`);
    }
    if (cmd === 'mathrm' || cmd === 'text' || cmd === 'operatorname') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return attachScripts(`<mtext>${escXml(arg)}</mtext>`);
    }
    if (cmd === 'arg') {
      return attachScripts('<mo lspace="0" rspace="0.16em">arg</mo>', 'arg');
    }
    if (cmd === 'pmod') {
      const [arg, n1] = readBraced(src, i);
      i = n1;
      return `<mo stretchy="false">(</mo><mo lspace="0" rspace="0.2em">mod</mo><mrow>${parseMathNodes(arg)}</mrow><mo stretchy="false">)</mo>`;
    }
    if (['lim', 'sup', 'inf', 'max', 'min', 'sin', 'cos', 'exp', 'log', 'ln', 'det', 'ker', 'Pr', 'Var', 'Cov', 'arg min', 'argmin', 'argmax'].includes(cmd)) {
      const isOp = UNDEROVER_OPS.has(cmd);
      return attachScripts(`<mo lspace="0" rspace="0.16em">${escXml(cmd)}</mo>`, isOp ? cmd : '');
    }
    if (cmd === 'begin') {
      const [env, n1] = readBraced(src, i);
      i = n1;
      const endTag = `\\end{${env}}`;
      const endIdx = src.indexOf(endTag, i);
      const body = endIdx >= 0 ? src.slice(i, endIdx) : src.slice(i);
      i = endIdx >= 0 ? endIdx + endTag.length : src.length;
      const rows = body
        .trim()
        .split(/\\\\/)
        .map((r) => r.trim())
        .filter(Boolean)
        .map((r) => `<mtr>${r.split('&').map((c) => `<mtd>${parseMathNodes(c.trim())}</mtd>`).join('')}</mtr>`)
        .join('');
      const tbl = `<mtable>${rows}</mtable>`;
      if (env === 'bmatrix') return `<mrow><mo stretchy="true">[</mo>${tbl}<mo stretchy="true">]</mo></mrow>`;
      if (env === 'pmatrix') return `<mrow><mo stretchy="true">(</mo>${tbl}<mo stretchy="true">)</mo></mrow>`;
      if (env === 'cases') return `<mrow><mo stretchy="true">{</mo>${tbl}</mrow>`;
      return tbl;
    }

    if (SYMBOL_MAP[cmd]) {
      const sym = SYMBOL_MAP[cmd];
      let tag;
      if (/^[α-ωΑ-Ωℏℓ]$/.test(sym)) {
        tag = `<mi>${escXml(sym)}</mi>`;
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
      const closeDelim = parseDelimToken(true);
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
