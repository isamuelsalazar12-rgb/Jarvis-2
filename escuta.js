/* ===== JARVIS - escuta.js: reconhecimento de voz e palavra de ativação ===== */
let timerComando = null;
let timerReinicio = null;
let errosSeguidos = 0;
let wl = null;             // trava de tela

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
// Reconhece variações de "Jarvis" que o Google costuma escrever
const WAKE = /\bd?j[aá]r[vb](?:[ií]s|[ií]z|es)\b/i;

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

/* ---------- Reconhecimento ---------- */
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
  try { rec.start(); } catch (e) { /* já estava escutando */ }
}

function agendarReinicio() {
  clearTimeout(timerReinicio);
  timerReinicio = setTimeout(() => {
    if (modo === 'wake' && !falando && !rodando && !document.hidden) iniciar();
  }, 400);
}

function parar() {
  modo = 'off';
  aguardandoComando = false;
  clearTimeout(timerReinicio);
  clearTimeout(timerComando);
  try { if (rec) rec.abort(); } catch (e) {}
  liberarTela();
  atualizarBotoes();
  atualizarStatus();
}

function tratarErro(cod) {
  if (cod === 'aborted') return;
  if (cod === 'no-speech') {
    if (modo === 'unico') escrever('sys', 'Não ouvi nada. Toque e tente de novo.');
    return;
  }
  if (cod === 'not-allowed' || cod === 'service-not-allowed') {
    escrever('sys', 'Microfone bloqueado. Toque no ícone ao lado do endereço do site → Permissões → Microfone → Permitir. Depois recarregue a página.');
    parar();
    return;
  }
  if (cod === 'audio-capture') {
    escrever('sys', 'Não consegui acessar o microfone (pode estar em uso por outro app).');
    parar();
    return;
  }
  if (cod === 'network') escrever('sys', 'Sem conexão com o serviço de voz. O reconhecimento precisa de internet.');
  else escrever('sys', 'Erro de reconhecimento: ' + cod);
  errosSeguidos++;
  if (errosSeguidos >= 4) {
    escrever('sys', 'Muitos erros seguidos. Escuta desligada.');
    parar();
  }
}

function aguardar() {
  aguardandoComando = true;
  clearTimeout(timerComando);
  timerComando = setTimeout(() => { aguardandoComando = false; atualizarStatus(); }, 12000);
  atualizarStatus();
}

function tratarFala(t) {
  errosSeguidos = 0;
  $('ouvi').textContent = 'Ouvi: "' + t + '"';

  if (modo === 'unico') { processar(t); return; }

  const m = t.match(WAKE);
  if (m) {
    const cmd = t.slice(m.index + m[0].length).replace(/^[\s,.!?;:-]+/, '').trim();
    if (cmd) {
      aguardandoComando = false;
      clearTimeout(timerComando);
      processar(cmd);
    } else {
      aguardar();
      const r = 'Pois não?';
      escrever('jarvis', r);
      falar(r);
    }
    return;
  }
  if (aguardandoComando) {
    aguardandoComando = false;
    clearTimeout(timerComando);
    processar(t);
  }
}

/* ---------- Comandos (por enquanto só repete) ---------- */
function processar(cmd) {
  escrever('voce', cmd);
  escrever('jarvis', 'Entendi: "' + cmd + '". Ainda não sei executar comandos. Isso chega na Etapa 4.');
  falar('Entendi. Ainda não sei executar comandos.');
}

/* ---------- Botões ---------- */
$('form').onsubmit = e => {
  e.preventDefault();
  const t = $('texto').value.trim();
  if (!t) return;
  processar(t);
  $('texto').value = '';
};

$('btnFalar').onclick = () => {
  pararFala();
  const comecar = () => {
    errosSeguidos = 0;
    modo = 'unico';
    atualizarBotoes();
    iniciar();
  };
  if (modo === 'wake') {
    parar();
    escrever('sys', 'Escuta por palavra desligada para receber um comando.');
    setTimeout(comecar, 500);
  } else {
    comecar();
  }
};

$('btnEscuta').onclick = () => {
  if (modo === 'wake') {
    parar();
    escrever('sys', 'Escuta desligada.');
    return;
  }
  pararFala();
  errosSeguidos = 0;
  modo = 'wake';
  atualizarBotoes();
  travarTela();
  iniciar();
  escrever('sys', 'Escuta ligada. Diga "Jarvis" e depois o comando. Mantenha a tela ligada.');
};

/* ---------- Início ---------- */
atualizarBotoes();
if (!SR) {
  $('btnFalar').disabled = true;
  $('btnEscuta').disabled = true;
  escrever('sys', 'Este navegador não tem reconhecimento de voz. Use o Chrome.');
} else {
  escrever('sys', 'Etapa 3: voz e escuta. Comandos ainda NÃO estão implementados (Etapa 4).');
}
// FIM
