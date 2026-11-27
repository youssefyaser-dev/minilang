import { run } from './src/interp.js';
import { LangError } from './src/lexer.js';
import { EXAMPLES } from './examples.js';

const $ = (id) => document.getElementById(id);
const src = $('src'), out = $('out');
$('ex').innerHTML = EXAMPLES.map((e, i) => `<option value="${i}">${e.name}</option>`).join('');
function gutter() { const n = src.value.split('\n').length; $('gutter').textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); $('count').textContent = n + ' lines'; }
function go() {
  const t0 = performance.now(); out.className = '';
  try { const r = run(src.value); out.textContent = r.output.join('\n') || '(no output)'; $('stat').textContent = `${r.steps} steps, ${(performance.now() - t0).toFixed(1)} ms`; }
  catch (e) { out.className = 'err'; out.textContent = e instanceof LangError ? 'Error: ' + e.message : 'Error: ' + (e.name === 'RangeError' ? 'call stack too deep' : e.message); $('stat').textContent = ''; }
}
$('ex').onchange = () => { src.value = EXAMPLES[$('ex').value].code; gutter(); go(); };
src.oninput = gutter; src.onscroll = () => { $('gutter').style.transform = `translateY(${-src.scrollTop}px)`; };
src.onkeydown = (e) => { if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); } if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') go(); };
$('run').onclick = go;
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; };
if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
$('ex').onchange(); window.__ready = true;
