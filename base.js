/* ===== JARVIS - base.js: estado, tela, relógio, voz ===== */
const $ = id => document.getElementById(id);
const reator = $('reator'), statusEl = $('status'), logEl = $('log');

/* ---------- Estado compartilhado ---------- */
let vozes = [];
let rec = null;            // objeto de reconhecimento de voz
let rodando = false;       // o microfone está escutando agora?
let modo = 'off';          // 'off' | 'unico' | 'wake'
let aguardandoComando = false;
let falando = false;
let idFala = 0;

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

reator.onclick = () => {
  const msg = saudacao() + '. Sistemas online. Eu sou o Jarvis, estou à disposição.';
  escrever('jarvis', msg);
  falar(msg);
};
// FIM
