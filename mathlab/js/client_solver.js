/**
 * MathLab Client-Side Symbolic/Numerical Engine
 * Self-contained browser execution for static /artifact/mathlab/ hosting.
 */

function toJsExpr(expr) {
  let s = String(expr || '').trim();
  // Normalize common LaTeX & math notations
  s = s.replace(/\\left|\\right/g, '');
  s = s.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '(($1)/($2))');
  s = s.replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)');
  s = s.replace(/\\(?:sin|cos|tan|cot|sec|csc|exp|ln|log|sqrt|abs|sinh|cosh|tanh)/g, (m) => m.slice(1));
  s = s.replace(/\^/g, '**');
  // Implicit multiplication like 2x or 3(x+1) or )(
  s = s.replace(/(\d)(?=[a-zA-Z(])/g, '$1*');
  s = s.replace(/\)(?=[a-zA-Z0-9(])/g, ')*');

  return s
    .replace(/\bcot\s*\(/g, '(1/Math.tan(')
    .replace(/\bsec\s*\(/g, '(1/Math.cos(')
    .replace(/\bcsc\s*\(/g, '(1/Math.sin(')
    .replace(/\bln\b/g, 'Math.log')
    .replace(/\b(sin|cos|tan|exp|log|sqrt|abs|sinh|cosh|tanh|asin|acos|atan)\b/g, 'Math.$1')
    .replace(/\bpi\b/gi, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');
}

function balanceParens(code) {
  let depth = 0;
  for (const ch of code) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
  }
  return depth > 0 ? code + ')'.repeat(depth) : code;
}

function buildSelfContainedDerivExpr(jsExpr, order) {
  if (order === 0) return jsExpr;
  // Use progressively wider steps for higher orders to avoid float64 cancellation
  const fnBody = `const _f=(x)=>{try{return(${jsExpr});}catch(e){return NaN;}};`;
  if (order === 1) {
    return `((x)=>{${fnBody}const h=1e-4;return(_f(x+h)-_f(x-h))/(2*h);})(x)`;
  }
  if (order === 2) {
    return `((x)=>{${fnBody}const h=1e-3;return(_f(x+h)-2*_f(x)+_f(x-h))/(h*h);})(x)`;
  }
  if (order === 3) {
    return `((x)=>{${fnBody}const h=5e-3;return(_f(x+2*h)-2*_f(x+h)+2*_f(x-h)-_f(x-2*h))/(2*h*h*h);})(x)`;
  }
  if (order === 4) {
    return `((x)=>{${fnBody}const h=2e-2;return(_f(x+2*h)-4*_f(x+h)+6*_f(x)-4*_f(x-h)+_f(x-2*h))/(h*h*h*h);})(x)`;
  }
  return `((x)=>{${fnBody}const h=4e-2;const d4=(v)=>(_f(v+2*h)-4*_f(v+h)+6*_f(v)-4*_f(v-h)+_f(v-2*h))/(h*h*h*h);return(d4(x+h)-d4(x-h))/(2*h);})(x)`;
}

function splitTopLevelTerms(s) {
  const terms = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(' || ch === '{' || ch === '[') depth++;
    else if (ch === ')' || ch === '}' || ch === ']') depth = Math.max(0, depth - 1);
    else if ((ch === '+' || ch === '-') && depth === 0 && i > 0) {
      const prev = s.slice(0, i).trimEnd();
      // Do not split scientific notation like 1e-3 or unary after operator
      if (!/[*\/^eE(+\-]$/.test(prev)) {
        terms.push(s.slice(start, i).trim());
        start = i;
      }
    }
  }
  const tail = s.slice(start).trim();
  if (tail) terms.push(tail);
  return terms.filter(Boolean);
}

export function solveClientSide(rawFormula) {
  let s = String(rawFormula || '').trim();
  s = s.replace(/^[a-zA-Z]\(([a-zA-Z0-9_]+)\)\s*[-=:~→]\s*/, '');
  s = s.replace(/^(?:[yY]|Formula|formula)\s*[-=:~→]\s*/, '');
  s = s.replace(/^\$\s*|\s*\$$/g, '');

  const jsExpr = balanceParens(toJsExpr(s));

  let f0;
  try {
    f0 = new Function('x', `try { return (${jsExpr}); } catch(e) { return NaN; }`);
    f0(1.0);
  } catch (e) {
    throw new Error(`Client syntax error: ${e.message}`);
  }

  let parity = '非奇非偶 (Neither)';
  try {
    const testPoints = [0.5, 1.2, 2.5, 4.0];
    let isEven = true;
    let isOdd = true;
    let validCount = 0;
    for (const xp of testPoints) {
      const pos = f0(xp);
      const neg = f0(-xp);
      if (!Number.isFinite(pos) || !Number.isFinite(neg)) continue;
      validCount++;
      if (Math.abs(pos - neg) > 1e-3 * (1 + Math.abs(pos))) isEven = false;
      if (Math.abs(pos + neg) > 1e-3 * (1 + Math.abs(pos))) isOdd = false;
    }
    if (validCount >= 2) {
      if (isEven) parity = '偶函数 (Even Function)';
      else if (isOdd) parity = '奇函数 (Odd Function)';
    }
  } catch (e) {}

  const rawTerms = splitTopLevelTerms(s);
  const components = rawTerms.map((term) => {
    const tJs = balanceParens(toJsExpr(term.replace(/^\+\s*/, '')));
    return {
      str: term.replace(/^\+\s*/, ''),
      js: tJs
    };
  });

  // Estimate clean viewport zoom from sample magnitudes (avoids pole spikes)
  const sampleYs = [];
  for (let x = -12; x <= 12; x += 0.5) {
    if (Math.abs(x) < 0.25) continue;
    const y = f0(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e6) sampleYs.push(Math.abs(y));
  }
  sampleYs.sort((a, b) => a - b);
  const refY = sampleYs.length ? sampleYs[Math.floor(sampleYs.length * 0.65)] : 4;
  const zoomY = refY > 20 ? Math.max(0.18, Math.min(45, 160 / refY)) : 35.0;
  const zoomX = refY > 200 ? 22.0 : 45.0;

  return {
    fn: rawFormula,
    var: 'x',
    parity,
    formulas: [
      s,
      `d/dx (${s})`,
      `d²/dx² (${s})`,
      `d³/dx³ (${s})`,
      `d⁴/dx⁴ (${s})`,
      `d⁵/dx⁵ (${s})`
    ],
    js_code: [0, 1, 2, 3, 4, 5].map((ord) => buildSelfContainedDerivExpr(jsExpr, ord)),
    components,
    comp_type: components.length > 1 ? 'additive_superposition' : 'single',
    suggested_view: { xCenter: 0.0, yCenter: 0.0, zoomX, zoomY },
    zooms: [0, 1, 2, 3, 4, 5].map(() => ({ zx: zoomX, zy: zoomY }))
  };
}
