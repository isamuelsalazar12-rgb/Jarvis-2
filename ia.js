/* ===== JARVIS - ia.js: conversa com IA (Etapa 5) ===== */
const MODELO_PADRAO = 'gemini-3.5-flash-lite';
let conversa = [];          // histórico desta sessão
let iaOcupada = false;
let interceptando = false;
let caiuNoFallback = false;

function chaveIA() { return ler('gemini_key', ''); }
function modeloIA() { return ler('gemini_modelo', '') || MODELO_PADRAO; }

function instrucaoSistema() {
  const agora = new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' });
  return 'Você é o JARVIS, um assistente pessoal que fala português do Brasil, inspirado no assistente do Homem de Ferro. ' +
    'Seja educado, direto e levemente elegante. Suas respostas serão FALADAS em voz alta: use de 1 a 3 frases curtas, ' +
    'sem markdown, sem listas, sem emojis. Se não souber algo, diga que não sabe e não invente fatos. ' +
    'Você não pode executar ações no celular ou no computador por conta própria, então nunca finja que executou algo. ' +
    'Data e hora atuais do usuário: ' + agora + '.';
}

/* ---------- Chamada ao Gemini ---------- */
async function chamarGemini(mensagens) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(modeloIA()) + ':generateContent';
  const corpo = {
    systemInstruction: { parts: [{ text: instrucaoSistema() }] },
    contents: mensagens.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  };
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), 25000);
  let resp;
  try {
    resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chaveIA() },
      body: JSON.stringify(corpo),
      signal: ctl.signal
    });
  } catch (e) {
    clearTimeout(tm);
    throw new Error(e.name === 'AbortError' ? 'TEMPO' : 'REDE');
  }
  clearTimeout(tm);

  let dados = null;
  try { dados = await resp.json(); } catch (e) {}
  if (!resp.ok) {
    const info = dados && dados.error ? dados.error : {};
    const err = new Error(info.message || ('HTTP ' + resp.status));
    err.http = resp.status;
    err.status = info.status || '';
    throw err;
  }
  const cand = dados.candidates && dados.candidates[0];
  const partes = cand && cand.content && cand.content.parts ? cand.content.parts : [];
  const texto = partes.map(p => p.text || '').join('').trim();
  if (!texto) {
    const err = new Error('VAZIO');
    err.motivo = (cand && cand.finishReason) || (dados.promptFeedback && dados.promptFeedback.blockReason) || '';
    throw err;
  }
  return texto;
}

function explicarErro(e) {
  if (e.message === 'REDE') return 'Não consegui falar com a IA. Verifique a internet.';
  if (e.message === 'TEMPO') return 'A IA demorou demais para responder. Tente de novo.';
  if (e.message === 'VAZIO') return 'A IA não devolveu resposta' + (e.motivo ? ' (' + e.motivo + ')' : '') + '. Tente reformular a pergunta.';
  if (e.http === 400 && /API key/i.test(e.message)) return 'A chave da IA é inválida. Confira em Configurar IA.';
  if (e.http === 400 && e.status === 'FAILED_PRECONDITION') return 'O plano gratuito da IA não está disponível na sua região ou projeto. Seria preciso ativar o faturamento no Google AI Studio.';
  if (e.http === 403) return 'A chave não tem permissão para usar a IA. Gere uma nova chave no Google AI Studio.';
  if (e.http === 404) return 'O modelo ' + modeloIA() + ' não está disponível. Troque o nome do modelo em Configurar IA.';
  if (e.http === 429) return 'O limite gratuito de uso da IA foi atingido. Aguarde um pouco e tente de novo.';
  return 'Ocorreu um erro com a IA.';
}

function limparParaFala(t) {
  return t.replace(/[*#`_>]/g, '').replace(/\s+/g, ' ').trim();
}

async function perguntarIA(pergunta) {
  if (!chaveIA()) {
    responderOriginal('Para conversar, eu preciso da chave da IA. Toque em Configurar IA e cole a sua chave.');
    return;
  }
  if (iaOcupada) {
    escrever('sys', 'Aguarde, ainda estou pensando na pergunta anterior.');
    return;
  }
  iaOcupada = true;
  escrever('sys', 'Pensando...');
  try {
    const msgs = conversa.concat([{ role: 'user', text: pergunta }]);
    const resposta = limparParaFala(await chamarGemini(msgs));
    conversa.push({ role: 'user', text: pergunta }, { role: 'model', text: resposta });
    if (conversa.length > 12) conversa = conversa.slice(-12);
    responderOriginal(resposta);
  } catch (e) {
    escrever('sys', 'Detalhe técnico: ' + String(e.message).slice(0, 200));
    responderOriginal(explicarErro(e));
  } finally {
    iaOcupada = false;
  }
}

/* ---------- Ligação com os comandos locais ---------- */
/* Quando nenhum comando local entende a frase, ela vai para a IA. */
const responderOriginal = responder;
responder = function (texto) {
  if (interceptando && String(texto).indexOf('Ainda não sei fazer isso') === 0) {
    caiuNoFallback = true;
    return;
  }
  responderOriginal(String(texto).replace(
    'Em breve vou conversar com inteligência artificial.',
    'Também converso sobre qualquer assunto usando inteligência artificial.'));
};

function processar(cmd) {
  // remove a palavra "Jarvis" caso ela venha junto do comando
  const limpo = cmd.replace(WAKE, '').replace(/^[\s,.!?;:-]+/, '').trim();
  if (!limpo) { responderOriginal('Pois não?'); return; }
  escrever('voce', limpo);
  caiuNoFallback = false;
  interceptando = true;
  try {
    interpretar(limpo, normalizar(limpo));
  } catch (e) {
    escrever('sys', 'Erro: ' + e.message);
    responderOriginal('Tive um problema ao executar esse comando.');
  } finally {
    interceptando = false;
  }
  if (caiuNoFallback) perguntarIA(limpo);
}

/* ---------- Painel de configuração da IA ---------- */
function criarPainelIA() {
  const btn = document.createElement('button');
  btn.textContent = '🧠 Configurar IA';
  document.querySelector('.botoes').appendChild(btn);

  const painel = document.createElement('div');
  painel.style.cssText = 'display:none;position:fixed;inset:0;z-index:10;overflow:auto;background:#020b14f5;padding:16px;';
  const campo = 'width:100%;background:#00121f;border:1px solid #00e5ff;color:#fff;border-radius:10px;padding:12px;font-size:16px;';
  painel.innerHTML =
    '<div style="max-width:520px;margin:0 auto;display:grid;gap:12px;color:#00e5ff">' +
    '<h2 style="margin:0;letter-spacing:3px;font-size:18px">🧠 INTELIGÊNCIA ARTIFICIAL</h2>' +
    '<div style="font-size:13px;line-height:1.6;color:#9ff6ff">' +
    '1. Abra <b>aistudio.google.com</b> e entre com sua conta Google.<br>' +
    '2. Toque em <b>Get API key</b> e crie uma chave.<br>' +
    '3. Copie a chave e cole abaixo.<br><br>' +
    'A chave fica salva <b>somente neste celular</b>, nunca no GitHub.<br>' +
    'Atenção: no plano gratuito o Google pode usar o que você enviar para melhorar os produtos dele. Não envie dados sensíveis.</div>' +
    '<label style="display:grid;gap:4px;font-size:13px">Chave da API' +
    '<input type="password" id="iaChave" autocomplete="off" style="' + campo + '"></label>' +
    '<label style="display:grid;gap:4px;font-size:13px">Modelo' +
    '<input type="text" id="iaModelo" autocomplete="off" style="' + campo + '"></label>' +
    '<button id="iaSalvar">Salvar</button>' +
    '<button id="iaTestar">Testar IA</button>' +
    '<button id="iaApagar">Apagar chave deste celular</button>' +
    '<button id="iaFechar">Fechar</button>' +
    '<div id="iaMsg" style="font-size:14px;line-height:1.5;color:#00ff9d;min-height:40px"></div>' +
    '</div>';
  document.body.appendChild(painel);

  const msg = t => { $('iaMsg').textContent = t; };
  const salvar = () => {
    guardar('gemini_key', $('iaChave').value.trim());
    guardar('gemini_modelo', $('iaModelo').value.trim() || MODELO_PADRAO);
  };

  btn.onclick = () => {
    $('iaChave').value = chaveIA();
    $('iaModelo').value = modeloIA();
    msg('');
    painel.style.display = 'block';
  };
  $('iaFechar').onclick = () => { painel.style.display = 'none'; };
  $('iaSalvar').onclick = () => {
    salvar();
    const k = chaveIA();
    msg(k && k.indexOf('AIza') !== 0
      ? 'Salvo, mas essa chave não parece ser do Google (costuma começar com AIza). Confira.'
      : 'Salvo neste celular.');
  };
  $('iaApagar').onclick = () => {
    guardar('gemini_key', '');
    $('iaChave').value = '';
    msg('Chave apagada deste celular.');
  };
  $('iaTestar').onclick = async () => {
    salvar();
    if (!chaveIA()) { msg('Cole a chave primeiro.'); return; }
    msg('Testando...');
    try {
      const r = await chamarGemini([{ role: 'user', text: 'Responda apenas com a frase: IA conectada.' }]);
      msg('✔ Funcionou! Resposta: ' + limparParaFala(r));
    } catch (e) {
      msg('✘ ' + explicarErro(e) + ' [detalhe: ' + String(e.message).slice(0, 150) + ']');
    }
  };
}
criarPainelIA();

escrever('sys', 'Etapa 5: IA. ' + (chaveIA()
  ? 'Chave salva neste celular.'
  : 'Toque em "Configurar IA" para colar sua chave.'));
// FIM
