/**
 * MathLab Gemini AI Copilot Sidecar Module
 * Inspired by NotebookLM / Google Drive AI Sidecar
 */

import { addLog } from './hud_logger.js';
import { solveClientSide } from './client_solver.js';
import { toggleFavorite } from './favorites.js';

let onStateUpdateCallback = null;
let onModeSwitchCallback = null;
let chatHistory = [];

const btnToggleAI = document.getElementById('btnToggleAI');
const aiSidecar = document.getElementById('aiSidecar');
const btnCloseAI = document.getElementById('btnCloseAI');
const aiChatThread = document.getElementById('aiChatThread');
const aiInput = document.getElementById('aiInput');
const btnSendAI = document.getElementById('btnSendAI');
const btnConfigKey = document.getElementById('btnConfigKey');
const apiKeyModal = document.getElementById('apiKeyModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const btnSaveKey = document.getElementById('btnSaveKey');
const btnCloseKeyModal = document.getElementById('btnCloseKeyModal');
const aiStatusBadge = document.getElementById('aiStatusBadge');

export function initAICopilot(onStateUpdate, onModeSwitch) {
  onStateUpdateCallback = onStateUpdate;
  onModeSwitchCallback = onModeSwitch;

  // Restore stored API Key
  const storedKey = localStorage.getItem('symstudio_gemini_key') || localStorage.getItem('mathlab_gemini_key');
  if (storedKey && apiKeyInput) {
    apiKeyInput.value = storedKey;
  }
  checkKeyStatus();

  // Event Listeners
  if (btnToggleAI) btnToggleAI.addEventListener('click', toggleAISidecar);
  if (btnCloseAI) btnCloseAI.addEventListener('click', () => aiSidecar.classList.remove('open'));

  if (btnConfigKey) {
    btnConfigKey.addEventListener('click', () => {
      if (apiKeyModal) apiKeyModal.classList.add('open');
    });
  }
  if (btnCloseKeyModal) {
    btnCloseKeyModal.addEventListener('click', () => {
      if (apiKeyModal) apiKeyModal.classList.remove('open');
    });
  }
  if (btnSaveKey) {
    btnSaveKey.addEventListener('click', () => {
      const k = apiKeyInput.value.trim();
      if (k) {
        localStorage.setItem('symstudio_gemini_key', k);
        localStorage.setItem('mathlab_gemini_key', k);
      } else {
        localStorage.removeItem('symstudio_gemini_key');
        localStorage.removeItem('mathlab_gemini_key');
      }
      checkKeyStatus();
      if (apiKeyModal) apiKeyModal.classList.remove('open');
      addLog('INFO', 'AI_CONFIG', 'API Key updated in browser localStorage');
    });
  }

  if (btnSendAI) {
    btnSendAI.addEventListener('click', () => sendAIMessage());
  }
  if (aiInput) {
    aiInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendAIMessage();
      }
    });
  }

  // Quick prompt chips
  document.querySelectorAll('.ai-quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const prompt = chip.getAttribute('data-prompt');
      if (prompt && aiInput) {
        aiInput.value = prompt;
        sendAIMessage();
      }
    });
  });
}

function checkKeyStatus() {
  const hasKey = Boolean(localStorage.getItem('symstudio_gemini_key') || localStorage.getItem('mathlab_gemini_key'));
  if (aiStatusBadge) {
    if (hasKey) {
      aiStatusBadge.innerText = 'Static Local + Key';
      aiStatusBadge.className = 'ai-badge active';
    } else {
      aiStatusBadge.innerText = 'Local Numerical Planner';
      aiStatusBadge.className = 'ai-badge local';
    }
  }
}

export function toggleAISidecar() {
  if (!aiSidecar) return;
  aiSidecar.classList.toggle('open');
  if (aiSidecar.classList.contains('open') && aiInput) {
    aiInput.focus();
  }
}

export async function sendAIMessage(explicitText) {
  const text = explicitText || (aiInput ? aiInput.value.trim() : '');
  if (!text) return;

  if (aiInput) aiInput.value = '';
  appendUserMessage(text);
  chatHistory.push({ role: 'user', content: text });

  // Loading state
  const loadingBubble = appendLoadingBubble();
  if (btnSendAI) {
    btnSendAI.disabled = true;
    btnSendAI.innerText = '...';
  }

  const activeExprEl = document.getElementById('exprInput');
  const currentExpr = (activeExprEl && activeExprEl.value.trim()) || 'x^2 + 4000/x';
  addLog('INFO', 'AI_COPILOT', `Local planner prompt: "${text.slice(0, 35)}..."`);

  try {
    await new Promise(r => setTimeout(r, 80));
    loadingBubble.remove();

    const lower = text.toLowerCase();
    const actions = [];
    let reply = '';

    if (/收藏|bookmark|star/.test(lower)) {
      await toggleFavorite(currentExpr, 'add');
      actions.push({ tool: 'bookmark_function', result: currentExpr });
      reply = `已将 \`${currentExpr}\` 收藏到浏览器本地书签。\nSaved \`${currentExpr}\` to browser bookmarks.`;
    } else if (/阻尼|damped|exp\(-0\.2/.test(lower)) {
      const fn = 'exp(-0.2*x)*sin(2*x)';
      const st = solveClientSide(fn);
      if (onStateUpdateCallback) onStateUpdateCallback(st);
      if (onModeSwitchCallback) onModeSwitchCallback('superposition');
      actions.push({ tool: 'plot_function', result: fn });
      reply = `已切换至阻尼振荡 \`${fn}\`（包含指数包络与正弦振荡）。`;
    } else if (/分解|decompose|4000/.test(lower)) {
      const fn = 'x^2 + 4000/x';
      const st = solveClientSide(fn);
      if (onStateUpdateCallback) onStateUpdateCallback(st);
      if (onModeSwitchCallback) onModeSwitchCallback('superposition');
      actions.push({ tool: 'decompose_superposition', result: `${st.components.length} terms` });
      reply = `已拆解 \`${fn}\` 为 **${st.components.length}** 个独立叠加分量：${st.components.map(c => '`' + c.str + '`').join(' + ')}。`;
    } else if (/泰勒|taylor/.test(lower)) {
      const st = solveClientSide(currentExpr);
      const fns = st.js_code.map(code => new Function('x', `try{return(${code});}catch(e){return NaN;}`));
      const x0 = Number.isFinite(fns[0](0)) ? 0 : 1;
      const fact = [1, 1, 2, 6, 24];
      const terms = [];
      for (let k = 0; k <= 4; k++) {
        const v = fns[k](x0) / fact[k];
        if (Number.isFinite(v) && Math.abs(v) > 1e-6) {
          const base = x0 === 0 ? 'x' : `(x-${x0})`;
          terms.push(k === 0 ? v.toFixed(3) : `${v >= 0 ? '+' : ''}${v.toFixed(3)}·${base}${k > 1 ? '^' + k : ''}`);
        }
      }
      actions.push({ tool: 'taylor_series_numeric', result: `center x₀=${x0}, O(4)` });
      reply = `在 $x_0 = ${x0}$ 处的 4 阶数值泰勒展开近似：\n\`${terms.join(' ') || '无法在 x₀ 处求值'}\`\n\n> [!NOTE] 纯静态页面模式使用前端数值差分近似。`;
    } else if (/驻点|极值|拐点|critical|extrema/.test(lower)) {
      const st = solveClientSide(currentExpr);
      const f0 = new Function('x', `try{return(${st.js_code[0]});}catch(e){return NaN;}`);
      const f1 = new Function('x', `try{return(${st.js_code[1]});}catch(e){return NaN;}`);
      const f2 = new Function('x', `try{return(${st.js_code[2]});}catch(e){return NaN;}`);
      const roots1 = [], roots2 = [];
      for (let x = -15; x < 15; x += 0.25) {
        const a = f1(x), b = f1(x + 0.25);
        if (Number.isFinite(a) && Number.isFinite(b) && a * b <= 0 && Math.abs(a - b) < 1e4) {
          roots1.push(`x≈${(x + 0.125).toFixed(2)} (y≈${(f0(x + 0.125) || 0).toFixed(2)})`);
        }
        const c = f2(x), d = f2(x + 0.25);
        if (Number.isFinite(c) && Number.isFinite(d) && c * d <= 0 && Math.abs(c - d) < 1e4) {
          roots2.push(`x≈${(x + 0.125).toFixed(2)}`);
        }
      }
      actions.push({ tool: 'scan_critical_points', result: `[-15, 15]` });
      reply = `区间 $[-15, 15]$ 数值扫描结果（\`${currentExpr}\`）：\n- **驻点 / 极值候选 ($f'=0$)**: ${roots1.slice(0, 6).join(', ') || '未检出'}\n- **拐点候选 ($f''=0$)**: ${roots2.slice(0, 6).join(', ') || '未检出'}`;
    } else if (/渐近线|asymptote/.test(lower)) {
      const st = solveClientSide(currentExpr);
      const f0 = new Function('x', `try{return(${st.js_code[0]});}catch(e){return NaN;}`);
      const poles = [];
      for (let x = -12; x <= 12; x += 0.1) {
        const v = f0(x);
        if (!Number.isFinite(v) || Math.abs(v) > 1e5) poles.push(x.toFixed(1));
      }
      actions.push({ tool: 'scan_asymptotes', result: `${poles.length} singular samples` });
      reply = `数值奇点/铅直渐近线探测（\`${currentExpr}\`）：${poles.length ? `在 $x \\approx ${poles.slice(0, 6).join(', ')}$ 附近存在发散或间断。` : '在 $[-12, 12]$ 内未检出明显发散奇点。'}`;
    } else {
      try {
        const st = solveClientSide(text);
        if (onStateUpdateCallback) onStateUpdateCallback(st);
        actions.push({ tool: 'plot_function', result: text });
        reply = `已绘制 \`${text}\`（${st.parity}，${st.components.length} 个分量）。`;
      } catch {
        reply = `静态模式已内置**泰勒展开、驻点/拐点扫描、渐近线探测、分量拆解与书签收藏**。\n请直接输入数学表达式（如 \`sin(x) + 0.5*cos(3*x)\`）或点击上方快捷指令芯片。`;
      }
    }

    appendAIMessage(reply, actions);
    chatHistory.push({ role: 'model', content: reply });
  } catch (err) {
    if (loadingBubble) loadingBubble.remove();
    appendAIMessage(`⚠️ **本地解析异常**: ${err.message}`, []);
    addLog('ERROR', 'AI_COPILOT', err.message);
  } finally {
    if (btnSendAI) {
      btnSendAI.disabled = false;
      btnSendAI.innerText = 'Send';
    }
  }
}

function appendUserMessage(text) {
  if (!aiChatThread) return;
  const msgDiv = document.createElement('div');
  msgDiv.className = 'ai-msg user';
  msgDiv.innerHTML = `<div class="ai-msg-bubble">${escapeHtml(text)}</div>`;
  aiChatThread.appendChild(msgDiv);
  aiChatThread.scrollTop = aiChatThread.scrollHeight;
}

function appendAIMessage(markdownText, actions) {
  if (!aiChatThread) return;
  const msgDiv = document.createElement('div');
  msgDiv.className = 'ai-msg model';

  let actionsHtml = '';
  if (actions && actions.length > 0) {
    actionsHtml = actions.map(a => `
      <div class="ai-tool-pill">
        <span class="pill-tag">⚡ ACTION</span>
        <span class="pill-name">${escapeHtml(a.tool)}</span>
        <span class="pill-res">${escapeHtml(a.result)}</span>
      </div>
    `).join('');
  }

  const formatted = renderSimpleMarkdown(markdownText);
  msgDiv.innerHTML = `
    <div class="ai-msg-bubble">
      ${actionsHtml}
      <div class="ai-text-content">${formatted}</div>
    </div>
  `;
  aiChatThread.appendChild(msgDiv);
  aiChatThread.scrollTop = aiChatThread.scrollHeight;
}

function appendLoadingBubble() {
  const msgDiv = document.createElement('div');
  msgDiv.className = 'ai-msg model loading';
  msgDiv.innerHTML = `
    <div class="ai-msg-bubble">
      <span class="ai-dot-pulse"></span> 思考与调度中...
    </div>
  `;
  aiChatThread.appendChild(msgDiv);
  aiChatThread.scrollTop = aiChatThread.scrollHeight;
  return msgDiv;
}

function renderSimpleMarkdown(s) {
  let html = escapeHtml(s);
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
  // Inline code / math
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\$([^$]+)\$/g, '<code class="math-tex">$1</code>');
  // Alert blocks
  html = html.replace(/&gt;\s*\[!(TIP|NOTE|WARNING|CAUTION)\]\s*(.*?)(?=\n|$)/g, '<div class="alert-box alert-$1"><b>$1:</b> $2</div>');
  // Line breaks
  html = html.replace(/\n\n/g, '<p style="margin:6px 0;"></p>').replace(/\n/g, '<br>');
  return html;
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
