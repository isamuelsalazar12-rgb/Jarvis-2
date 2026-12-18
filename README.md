<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#020b14">
<title>JARVIS</title>
<style>
:root{--c:#00e5ff;--bg:#020b14;--dim:#00e5ff55;--ok:#00ff9d;}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;background:var(--bg);color:var(--c);font-family:"Segoe UI",Roboto,Arial,sans-serif;overflow:hidden}
body{height:100dvh;display:flex;flex-direction:column;padding:14px;background:radial-gradient(circle at 50% 30%,#06263a 0%,#020b14 65%)}
.grid{position:fixed;inset:0;pointer-events:none;background-image:linear-gradient(#00e5ff10 1px,transparent 1px),linear-gradient(90deg,#00e5ff10 1px,transparent 1px);background-size:32px 32px}
header{display:flex;justify-content:space-between;align-items:flex-start;z-index:1}
h1{margin:0;font-size:20px;letter-spacing:6px;text-shadow:0 0 12px var(--c)}
.relogio{text-align:right;font-size:12px;opacity:.85}
.relogio b{display:block;font-size:20px;letter-spacing:2px}
.reator{position:relative;width:min(44vw,190px);aspect-ratio:1;margin:8px auto 4px;cursor:pointer;z-index:1;flex-shrink:0}
.anel{position:absolute;border-radius:50%;border:2px solid var(--c);transition:border-color .3s}
.a1{inset:0;border-style:dashed;opacity:.5;animation:gira 18s linear infinite}
.a2{inset:12%;border-width:3px;border-color:var(--c) transparent var(--c) transparent;box-shadow:0 0 14px var(--dim);animation:gira 7s linear infinite reverse}
.a3{inset:26%;border-style:dotted;animation:gira 10s linear infinite}
.nucleo{position:absolute;inset:38%;border-radius:50%;background:radial-gradient(circle,#fff 0%,var(--c) 40%,#0077aa 100%);box-shadow:0 0 30px var(--c),0 0 70px var(--dim);animation:pulsa 3s ease-in-out infinite}
.falando .nucleo{animation-duration:.5s}
.falando .a2{animation-duration:1.5s}
.ouvindo .nucleo{background:radial-gradient(circle,#fff 0%,var(--ok) 40%,#00aa66 100%);box-shadow:0 0 30px var(--ok),0 0 70px #00ff9d55;animation-duration:1.4s}
.ouvindo .a2{border-color:var(--ok) transparent var(--ok) transparent}
@keyframes gira{to{transform:rotate(360deg)}}
@keyframes pulsa{50%{transform:scale(1.2)}}
#status{text-align:center;font-size:13px;letter-spacing:3px;margin:4px 0 2px;z-index:1}
#ouvi{text-align:center;font-size:12px;color:#7aa;min-height:16px;margin-bottom:6px;z-index:1;word-break:break-word}
#log{flex:1;min-height:0;overflow-y:auto;border:1px solid var(--dim);border-radius:12px;padding:10px;background:#00121f99;z-index:1;font-size:14px}
.msg{margin:6px 0;line-height:1.4}
.msg.voce{color:#9ff6ff}
.msg.jarvis{color:var(--ok)}
.msg.sys{color:#7aa;font-size:12px}
form{display:flex;gap:8px;margin-top:10px;z-index:1}
input[type=text]{flex:1;min-width:0;background:#00121f;border:1px solid var(--c);color:#fff;border-radius:10px;padding:12px;font-size:16px}
button{background:#00e5ff22;color:var(--c);border:1px solid var(--c);border-radius:10px;padding:12px 14px;font-size:15px}
button:disabled{opacity:.35}
button.ativo{background:#00ff9d33;color:var(--ok);border-color:var(--ok)}
.botoes{display:grid;gap:8px;margin-top:8px;z-index:1}
details{margin-top:8px;z-index:1;font-size:14px}
summary{cursor:pointer;padding:6px 0}
.cfg{display:grid;gap:10px;padding:10px;border:1px solid var(--dim);border-radius:10px;background:#00121f99}
.cfg label{display:grid;gap:4px;font-size:13px}
select{background:#00121f;color:var(--c);border:1px solid var(--c);border-radius:8px;padding:10px;font-size:15px}
input[type=range]{width:100%}
</style>
</head>
<body>
<div class="grid"></div>

<header>
  <h1>J.A.R.V.I.S</h1>
  <div class="relogio"><b id="hora">--:--:--</b><span id="data"></span></div>
</header>

<div class="reator" id="reator" title="Toque para a saudação">
  <div class="anel a1"></div><div class="anel a2"></div><div class="anel a3"></div>
  <div class="nucleo"></div>
</div>
<div id="status">TOQUE NO NÚCLEO PARA ATIVAR</div>
<div id="ouvi"></div>

<div id="log"></div>

<form id="form">
  <input type="text" id="texto" placeholder="Digite um comando..." autocomplete="off">
  <button type="submit">Enviar</button>
</form>

<div class="botoes">
  <button id="btnFalar">🎤 Falar um comando</button>
  <button id="btnEscuta">👂 Ligar escuta por palavra "JARVIS"</button>
</div>

<details>
  <summary>⚙ Configurações de voz</summary>
  <div class="cfg">
    <label>Voz
      <select id="voz"></select>
    </label>
    <label>Tom (menor = mais grave): <span id="tomv"></span>
      <input type="range" id="tom" min="0.1" max="2" step="0.05" value="0.7">
    </label>
    <label>Velocidade: <span id="velv"></span>
      <input type="range" id="vel" min="0.5" max="1.5" step="0.05" value="0.95">
    </label>
    <button type="button" id="testar">Testar voz</button>
  </div>
</details>

<script>
const $ = id => document.getElementById(id);
const reator = $('reator'), statusEl = $('status'), logEl = $('log');

/* ---------- Estado ---------- */
let vozes = [];
let rec = null;            // objeto de reconhecimento de voz
let rodando = false;       // o microfone está escutando agora?
let modo = 'off';          // 'off' | 'unico' | 'wake'
let aguardandoComando = false;
let timerComando = null;
let timerReinicio = null;
let falando = false;
let idFala = 0;
let errosSeguidos = 0;
let wl = null;             // trava de tela

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
// Reconhece variações de "Jarvis" que o Google costuma escrever
const WAKE = /\bd?j[aá]r[vb](?:[ií]s|[ií]z|es)\b/i;

/* ---------- Armazenamento simples ---------- */
function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function ler(k, padrao) {
  try { const v = localStorage.getItem(k); return v === null ? padrao : v; }
  catch (e) { return padrao; }
}

/* ---------- Tela ---------- */
function escrever(quem, texto) {
  const d = document.createElement('div');
  d.className = 'msg ' + quem;
  const prefixo = quem === 'jarvis' ? 'JARVIS ▸ ' : quem === 'voce' ? 'VOCÊ ▸ ' : '';
  d.textContent = prefixo + texto;
  logEl.appendChild(d);
  logEl.scrollTop = logEl.scrollHeight;
}

function atualizarStatus() {
  let t = 'SISTEMAS ONLINE';
  if (falando) t = 'FALANDO...';
  else if (rodando) t = (modo === 'unico' || aguardandoComando) ? 'ESCUTANDO COMANDO...' : 'AGUARDANDO "JARVIS"...';
  else if (modo === 'wake') t = 'AGUARDANDO "JARVIS"...';
  statusEl.textContent = t;
  reator.classList.toggle('ouvindo', rodando && !falando);
}

function atualizarBotoes() {
  $('btnEscuta').textContent = modo === 'wake'
    ? '👂 Escuta LIGADA (toque para desligar)'
    : '👂 Ligar escuta por palavra "JARVIS"';
  $('btnEscuta').classList.toggle('ativo', modo === 'wake');
  $('btnFalar').disabled = (modo === 'unico');
}

/* ---------- Relógio ---------- */
function atualizarRelogio() {
  const agora = new Date();
  $('hora').textContent = agora.toLocaleTimeString('pt-BR');
  $('data').textContent = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}
setInterval(atualizarRelogio, 1000);
atualizarRelogio();

/* ---------- Voz (falar) ---------- */
function carregarVozes() {
  vozes = speechSynthesis.getVoices().filter(v =>
    v.lang.toLowerCase().replace('_', '-').startsWith('pt'));
  const sel = $('voz');
  const salva = ler('voz', '');
  sel.innerHTML = '';
  vozes.forEach(v => {
    const o = document.createElement('option');
    o.value = v.name;
    o.textContent = v.name + ' (' + v.lang + ')';
    sel.appendChild(o);
  });
  if (vozes.length === 0) return;
  const brasil = vozes.find(v => v.lang.toLowerCase().replace('_', '-') === 'pt-br');
  if (salva && vozes.some(v => v.name === salva)) sel.value = salva;
  else if (brasil) sel.value = brasil.name;
}
speechSynthesis.onvoiceschanged = carregarVozes;
carregarVozes();

function pararFala() {
  speechSynthesis.cancel();
  idFala++;
  falando = false;
  reator.classList.remove('falando');
}

function falar(texto) {
  speechSynthesis.cancel();
  const meuId = ++idFala;
  falando = true;
  // Enquanto fala, o microfone é pausado para o JARVIS não ouvir a si mesmo
  if (rodando && rec) { try { rec.abort(); } catch (e) {} }

  const u = new SpeechSynthesisUtterance(texto);
  const v = vozes.find(x => x.name === $('voz').value);
  if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
  else { u.lang = 'pt-BR'; }
  u.pitch = parseFloat($('tom').value);
  u.rate = parseFloat($('vel').value);

  let terminou = false;
  const fim = () => {
    if (terminou || meuId !== idFala) return;
    terminou = true;
    falando = false;
    reator.classList.remove('falando');
    atualizarStatus();
    if (modo === 'wake') agendarReinicio();
  };
  u.onstart = () => { reator.classList.add('falando'); atualizarStatus(); };
  u.onend = fim;
  u.onerror = fim;
  speechSynthesis.speak(u);
  setTimeout(fim, 3000 + texto.length * 150); // segurança, caso o fim não seja avisado
  atualizarStatus();
}

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

/* ---------- Configurações de voz ---------- */
function iniciarConfig() {
  $('tom').value = ler('tom', '0.7');
  $('vel').value = ler('vel', '0.95');
  const atualizar = () => {
    $('tomv').textContent = $('tom').value;
    $('velv').textContent = $('vel').value;
  };
  atualizar();
  $('tom').oninput = () => { guardar('tom', $('tom').value); atualizar(); };
  $('vel').oninput = () => { guardar('vel', $('vel').value); atualizar(); };
  $('voz').onchange = () => guardar('voz', $('voz').value);
  $('testar').onclick = () => falar('Teste de voz. Eu sou o Jarvis.');
}
iniciarConfig();

/* ---------- Trava de tela (mantém a tela ligada) ---------- */
async function travarTela() {
  try {
    if ('wakeLock' in navigator) {
      wl = await navigator.wakeLock.request('screen');
      wl.addEventListener('release', () => { wl = null; });
    }
  } catch (e) {}
}
function liberarTela() {
  try { if (wl) { wl.release(); wl = null; } } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && modo === 'wake') { travarTela(); agendarReinicio(); }
});

/* ---------- Reconhecimento de voz (ouvir) ---------- */
function criarRec() {
  const r = new SR();
  r.lang = 'pt-BR';
  r.continuous = false;
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.onstart = () => { rodando = true; atualizarStatus(); };
  r.onresult = e => {
    const t = e.results[e.results.length - 1][0].transcript.trim();
    if (t) tratarFala(t);
  };
  r.onerror = e => tratarErro(e.error);
  r.onend = () => {
    rodando = false;
    if (modo === 'unico') modo = 'off';
    atualizarBotoes();
    atualizarStatus();
    if (modo === 'wake') agendarReinicio();
  };
  return r;
}

function iniciar() {
  if (!SR) return;
  if (!rec) rec = criarRec();
  try { rec.start(); } catch (e) { /
