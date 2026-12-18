/* ===== JARVIS - comandos.js: comandos locais (Etapa 4) ===== */
/* Este arquivo substitui a função processar() do escuta.js */

const SITES = {
  'youtube': ['YouTube', 'https://www.youtube.com/'],
  'google maps': ['Google Maps', 'https://maps.google.com/'],
  'maps': ['Google Maps', 'https://maps.google.com/'],
  'mapas': ['Google Maps', 'https://maps.google.com/'],
  'google': ['Google', 'https://www.google.com/'],
  'whatsapp': ['WhatsApp', 'https://wa.me/'],
  'instagram': ['Instagram', 'https://www.instagram.com/'],
  'facebook': ['Facebook', 'https://www.facebook.com/'],
  'gmail': ['Gmail', 'https://mail.google.com/'],
  'email': ['Gmail', 'https://mail.google.com/'],
  'spotify': ['Spotify', 'https://open.spotify.com/'],
  'netflix': ['Netflix', 'https://www.netflix.com/'],
  'github': ['GitHub', 'https://github.com/'],
  'telegram': ['Telegram', 'https://t.me/'],
  'tiktok': ['TikTok', 'https://www.tiktok.com/'],
  'twitter': ['X', 'https://x.com/'],
  'drive': ['Google Drive', 'https://drive.google.com/'],
  'claude': ['Claude', 'https://claude.ai/'],
  'gemini': ['Gemini', 'https://gemini.google.com/']
};

const CLIMA_TEXTO = {
  0: 'céu limpo', 1: 'céu quase limpo', 2: 'parcialmente nublado', 3: 'nublado',
  45: 'neblina', 48: 'neblina', 51: 'garoa fraca', 53: 'garoa', 55: 'garoa forte',
  56: 'garoa congelante', 57: 'garoa congelante', 61: 'chuva fraca', 63: 'chuva moderada',
  65: 'chuva forte', 66: 'chuva congelante', 67: 'chuva congelante', 71: 'neve fraca',
  73: 'neve', 75: 'neve forte', 77: 'grãos de neve', 80: 'pancadas de chuva fracas',
  81: 'pancadas de chuva', 82: 'pancadas de chuva fortes', 85: 'pancadas de neve',
  86: 'pancadas de neve fortes', 95: 'tempestade', 96: 'tempestade com granizo',
  99: 'tempestade com granizo forte'
};

/* ---------- Utilidades ---------- */
function normalizar(t) {
  return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function responder(texto) {
  escrever('jarvis', texto);
  falar(texto);
}

function escreverLink(rotulo, url) {
  const d = document.createElement('div');
  d.className = 'msg';
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.textContent = rotulo;
  a.style.cssText = 'display:inline-block;margin:4px 0;padding:8px 12px;border:1px solid #00e5ff;border-radius:8px;color:#00e5ff;text-decoration:none;background:#00e5ff22';
  d.appendChild(a);
  logEl.appendChild(d);
  logEl.scrollTop = logEl.scrollHeight;
}

function abrirUrl(url, nome) {
  let w = null;
  try { w = window.open(url, '_blank'); } catch (e) {}
  if (w) responder('Abrindo ' + nome + '.');
  else responder('Abrindo ' + nome + '. O Chrome bloqueou a abertura automática, toque no botão abaixo.');
  escreverLink('▶ Abrir ' + nome, url);
}

async function pegarJson(url) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(tm);
  }
}

/* ---------- Hora e data ---------- */
function textoHora() {
  const d = new Date();
  const h = d.getHours(), m = d.getMinutes();
  let base;
  if (h === 0) base = 'É meia-noite';
  else if (h === 12) base = 'É meio-dia';
  else if (h === 1) base = 'É uma hora';
  else base = 'São ' + h + ' horas';
  const min = m === 0 ? ' em ponto' : ' e ' + m + (m === 1 ? ' minuto' : ' minutos');
  return base + min + '.';
}

function textoData() {
  return 'Hoje é ' + new Date().toLocaleDateString('pt-BR',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.';
}

/* ---------- Clima (Open-Meteo, gratuito) ---------- */
function posicao() {
  return new Promise((ok, erro) => {
    if (!navigator.geolocation) return erro(new Error('sem geolocalização'));
    navigator.geolocation.getCurrentPosition(p => ok(p.coords), e => erro(e),
      { timeout: 10000, maximumAge: 600000 });
  });
}

async function geocodificar(cidade) {
  const g = await pegarJson('https://geocoding-api.open-meteo.com/v1/search?name=' +
    encodeURIComponent(cidade) + '&count=1&language=pt&format=json');
  if (!g.results || !g.results.length) return null;
  const r = g.results[0];
  return { lat: r.latitude, lon: r.longitude, nome: r.name };
}

async function comandoClima(t) {
  const amanha = /\bamanha\b/.test(t);
  let cidade = '';
  const m = t.match(/\bem ([a-z ]+?)(?: hoje| agora| amanha)?$/);
  if (m) cidade = m[1].trim();

  let lat, lon, nome;
  if (cidade) {
    escrever('sys', 'Procurando "' + cidade + '"...');
    const local = await geocodificar(cidade);
    if (!local) { responder('Não encontrei a cidade ' + cidade + '.'); return; }
    ({ lat, lon, nome } = local);
    guardar('cidade', cidade);
  } else {
    try {
      const c = await posicao();
      lat = c.latitude; lon = c.longitude; nome = 'sua localização';
    } catch (e) {
      const salva = ler('cidade', '');
      if (salva) {
        const local = await geocodificar(salva);
        if (local) ({ lat, lon, nome } = local);
      }
      if (lat === undefined) {
        responder('Não consegui sua localização. Diga, por exemplo: previsão do tempo em Manaus.');
        return;
      }
    }
  }

  escrever('sys', 'Consultando a previsão...');
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,apparent_temperature,weather_code' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&timezone=auto&forecast_days=2';
  const d = await pegarJson(url);
  const i = amanha ? 1 : 0;
  const desc = CLIMA_TEXTO[d.daily.weather_code[i]] || 'tempo variável';
  const max = Math.round(d.daily.temperature_2m_max[i]);
  const min = Math.round(d.daily.temperature_2m_min[i]);
  const chuva = d.daily.precipitation_probability_max[i];
  const local = nome === 'sua localização' ? 'na sua localização' : 'em ' + nome;

  let texto;
  if (amanha) {
    texto = 'Amanhã ' + local + ': ' + desc + ', máxima de ' + max + ' graus e mínima de ' + min +
      '. Chance de chuva: ' + chuva + ' por cento.';
  } else {
    const agora = Math.round(d.current.temperature_2m);
    const sens = Math.round(d.current.apparent_temperature);
    const descAgora = CLIMA_TEXTO[d.current.weather_code] || desc;
    texto = 'Agora ' + local + ' faz ' + agora + ' graus, sensação de ' + sens + ', com ' + descAgora +
      '. Hoje a máxima é de ' + max + ' e a mínima de ' + min + '. Chance de chuva: ' + chuva + ' por cento.';
  }
  responder(texto);
}

/* ---------- Interpretador de comandos ---------- */
function interpretar(cmd, t) {
  let m;

  if (/\b(ajuda|o que voce sabe|o que voce faz|comandos)\b/.test(t)) {
    responder('Eu sei dizer as horas e a data, informar a previsão do tempo, abrir sites como YouTube e WhatsApp, pesquisar no Google e repetir frases. Em breve vou conversar com inteligência artificial.');
    return;
  }
  if (/\bhoras?\b/.test(t)) { responder(textoHora()); return; }
  if (/\b(que dia|data de hoje|qual e a data|qual a data|dia da semana|em que dia)\b/.test(t)) {
    responder(textoData()); return;
  }
  if (/(previsao|clima|temperatura|como esta o tempo|vai chover|esta chovendo|esta calor|esta frio)/.test(t)) {
    comandoClima(t).catch(e => {
      escrever('sys', 'Erro no clima: ' + e.message);
      responder('Não consegui consultar a previsão agora. Verifique a internet.');
    });
    return;
  }
  if ((m = t.match(/^(?:abrir|abra|abre|iniciar|inicie|acessar|acesse|ir para|va para|abri)\s+(.+)$/))) {
    const alvo = m[1].replace(/^(o |a |os |as )/, '').replace(/^(app |aplicativo |site )/, '').replace(/^(do |da |de )/, '');
    const chave = Object.keys(SITES).find(k => alvo.includes(k));
    if (chave) abrirUrl(SITES[chave][1], SITES[chave][0]);
    else responder('Ainda não sei abrir ' + alvo + '. Eu conheço: YouTube, Google, WhatsApp, Instagram, Maps, Gmail, Spotify e outros.');
    return;
  }
  if ((m = t.match(/^(?:pesquisar|pesquise|pesquisa|procurar|procure|busque|buscar|google)\s+(?:sobre |por )?(.+)$/))) {
    abrirUrl('https://www.google.com/search?q=' + encodeURIComponent(m[1]), 'a pesquisa por ' + m[1]);
    return;
  }
  if ((m = t.match(/^(?:tocar|toque|toca|colocar|coloque|assistir|assista)\s+(.+?)(?: no youtube)?$/))) {
    abrirUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1]), 'o YouTube com ' + m[1]);
    return;
  }
  if ((m = cmd.match(/^(?:diga|fale|repita)\s+(.+)$/i))) {
    const frase = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    responder(frase + '.');
    return;
  }
  if (/\b(quem e voce|seu nome|como voce se chama|voce e quem)\b/.test(t)) {
    responder('Eu sou o Jarvis, o seu assistente pessoal. Estou sendo construído passo a passo.');
    return;
  }
  if (/\b(obrigado|obrigada|valeu)\b/.test(t)) { responder('Por nada. Estou à disposição.'); return; }
  if (/^(ola|oi|e ai|ei|eae|opa)\b/.test(t)) { responder(saudacao() + '. Em que posso ajudar?'); return; }
  if (/^(bom dia|boa tarde|boa noite|tudo bem|como vai)/.test(t)) {
    responder('Olá. Estou funcionando perfeitamente. Em que posso ajudar?');
    return;
  }

  responder('Ainda não sei fazer isso. Diga "ajuda" para saber o que eu consigo fazer.');
}

function processar(cmd) {
  escrever('voce', cmd);
  try {
    interpretar(cmd, normalizar(cmd));
  } catch (e) {
    escrever('sys', 'Erro: ' + e.message);
    responder('Tive um problema ao executar esse comando.');
  }
}
// FIM
