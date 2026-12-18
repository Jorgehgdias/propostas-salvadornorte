/**
 * Propostas de Crédito · Região Salvador Norte — Banco de dados (Google Apps Script)
 *
 * Como usar (resumo — o passo a passo completo está no README):
 *  1. Abra a planilha no Google Drive → Extensões → Apps Script.
 *  2. Apague o conteúdo e cole este arquivo inteiro.
 *  3. Selecione a função "setup" e clique em Executar (autorize o acesso).
 *  4. Implantar → Nova implantação → App da Web → Executar como: Eu · Quem pode acessar: Qualquer pessoa.
 *  5. Copie a URL que termina em /exec e cole no ⚙ da ferramenta.
 *     A senha digitada no ⚙ na PRIMEIRA conexão vira a senha desta planilha.
 *     Esqueceu a senha? Rode a função "apagarSenha" aqui no editor e conecte de novo com uma nova.
 */

const SENHA_FIXA = '';                // opcional: deixe vazio para usar a senha definida na 1ª conexão
const SPREADSHEET_ID = '';            // ID da planilha (trecho da URL entre /d/ e /edit). Recomendado preencher.
const ABA = 'Propostas';
const ABA_LOG = 'Historico';

// [chave usada pela ferramenta, título da coluna na planilha]
const CAMPOS = [
  ['id', 'ID'],
  ['razao_social', 'Razão Social'],
  ['cnpj', 'CNPJ'],
  ['valor', 'Valor'],
  ['tipo', 'Tipo'],
  ['garantias', 'Garantias'],
  ['ag', 'Nº AG'],
  ['po', 'Nº PO'],
  ['gerente', 'Gerente'],
  ['status', 'Status'],
  ['documentos', 'Documentos em pasta'],
  ['docs_qtd', 'Qtd docs'],
  ['plano_comercial', 'Plano Comercial'],
  ['motivo', 'Motivo Devolução/Negativa'],
  ['criado_em', 'Inserido em'],
  ['atualizado_em', 'Modificado em'],
  ['status_desde', 'No status desde'],
  ['historico', 'Histórico (JSON)']
];
const FORMATOS = {
  valor: '"R$" #,##0.00',
  cnpj: '@', ag: '@', po: '@',
  criado_em: 'dd/mm/yyyy hh:mm', atualizado_em: 'dd/mm/yyyy hh:mm', status_desde: 'dd/mm/yyyy hh:mm'
};
const LOG_CAB = ['Data', 'ID', 'Razão Social', 'Tipo', 'Valor', 'De', 'Para', 'Gerente'];

/* ---------------- Entrada da API ---------------- */

function doGet() {
  return saida_({ ok: true, data: 'API de propostas ativa. A ferramenta usa POST.' });
}

function doPost(e) {
  let body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return saida_({ ok: false, error: 'JSON inválido' }); }

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return saida_({ ok: false, error: 'Planilha ocupada, tente de novo em instantes' });
  }
  try {
    const props = PropertiesService.getScriptProperties();
    let senha = SENHA_FIXA || props.getProperty('SENHA') || '';
    const enviada = String(body.token || '');
    if (!senha) {                                    // primeira conexão: registra a senha (só pelo Testar/Salvar do ⚙)
      if (body.action !== 'ping') return saida_({ ok: false, error: 'Nenhuma senha definida ainda. Abra o ⚙ e crie a senha.' });
      if (enviada.length < 6) return saida_({ ok: false, error: 'Defina uma senha com pelo menos 6 caracteres' });
      props.setProperty('SENHA', enviada);
      senha = enviada;
    }
    if (enviada !== senha) return saida_({ ok: false, error: 'Senha inválida' });
    switch (body.action) {
      case 'ping':   return saida_({ ok: true, data: { planilha: planilha_().getName() } });
      case 'list':   return saida_({ ok: true, data: listar_() });
      case 'upsert': return saida_({ ok: true, data: gravar_(body.card, body.change) });
      case 'delete': return saida_({ ok: true, data: excluir_(body.id) });
      default:       return saida_({ ok: false, error: 'Ação desconhecida: ' + body.action });
    }
  } catch (err) {
    return saida_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Configuração inicial ---------------- */

/** Apaga a senha registrada. A próxima conexão pelo ⚙ define uma nova. */
function apagarSenha() {
  PropertiesService.getScriptProperties().deleteProperty('SENHA');
  Logger.log('Senha apagada. Conecte pelo ⚙ da ferramenta com a nova senha.');
}

/** Execute uma vez pelo editor: cria as abas, cabeçalhos e formatos. */
function setup() {
  const abas = prepara_();
  formataColunas_(abas.sh);
  Logger.log('Pronto! Abas "' + ABA + '" e "' + ABA_LOG + '" configuradas na planilha "' + planilha_().getName() + '".');
}

function planilha_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function prepara_() {
  const ss = planilha_();
  let sh = ss.getSheetByName(ABA);
  if (!sh) sh = ss.insertSheet(ABA, 0);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, CAMPOS.length).setValues([CAMPOS.map(c => c[1])])
      .setFontWeight('bold').setBackground('#C8102E').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    formataColunas_(sh);
  }
  let lg = ss.getSheetByName(ABA_LOG);
  if (!lg) {
    lg = ss.insertSheet(ABA_LOG);
    lg.getRange(1, 1, 1, LOG_CAB.length).setValues([LOG_CAB])
      .setFontWeight('bold').setBackground('#7A0A1C').setFontColor('#FFFFFF');
    lg.setFrozenRows(1);
    lg.getRange('A2:A').setNumberFormat('dd/mm/yyyy hh:mm');
    lg.getRange('E2:E').setNumberFormat('"R$" #,##0.00');
  }
  return { sh: sh, lg: lg };
}

function formataColunas_(sh) {
  const idx = mapa_(sh), linhas = Math.max(1, sh.getMaxRows() - 1);
  Object.keys(FORMATOS).forEach(k => { if (idx[k]) sh.getRange(2, idx[k], linhas, 1).setNumberFormat(FORMATOS[k]); });
}

// Lê o cabeçalho e devolve { chave: nº da coluna }. Aceita o título ou a chave.
// Você pode reordenar colunas ou incluir colunas novas sem quebrar a ferramenta.
function mapa_(sh) {
  const n = Math.max(1, sh.getLastColumn());
  const cab = sh.getRange(1, 1, 1, n).getValues()[0];
  const m = {};
  cab.forEach((h, i) => {
    const t = String(h).trim();
    const f = CAMPOS.find(c => c[1] === t || c[0] === t);
    if (f) m[f[0]] = i + 1;
  });
  if (!m.id) throw new Error('Coluna "ID" não encontrada na aba ' + ABA);
  return m;
}

/* ---------------- Operações ---------------- */

function listar_() {
  const sh = prepara_().sh, idx = mapa_(sh), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const vals = sh.getRange(2, 1, n, sh.getLastColumn()).getValues();
  const out = [];
  vals.forEach((r, i) => {
    let id = r[idx.id - 1];
    const razao = idx.razao_social ? r[idx.razao_social - 1] : '';
    if (id === '' && razao === '') return;                     // linha vazia
    if (id === '') {                                           // linha digitada à mão na planilha
      id = 'P' + Utilities.getUuid().slice(0, 10).toUpperCase();
      sh.getRange(i + 2, idx.id).setValue(id);
    }
    const o = {};
    CAMPOS.forEach(([k]) => {
      if (!idx[k]) return;
      let v = r[idx[k] - 1];
      if (v instanceof Date) v = v.toISOString();
      o[k] = v;
    });
    o.id = String(id);
    try { o.historico = JSON.parse(o.historico || '[]'); } catch (e) { o.historico = []; }
    out.push(o);
  });
  return out;
}

function gravar_(card, change) {
  if (!card || !card.id) throw new Error('Proposta sem ID');
  const abas = prepara_(), sh = abas.sh, idx = mapa_(sh), ult = sh.getLastColumn();
  const ids = sh.getLastRow() > 1 ? sh.getRange(2, idx.id, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  const pos = ids.indexOf(String(card.id));
  const linha = pos >= 0 ? pos + 2 : sh.getLastRow() + 1;
  const rg = sh.getRange(linha, 1, 1, ult);
  const atual = pos >= 0 ? rg.getValues()[0] : new Array(ult).fill('');   // preserva colunas extras
  if (pos < 0) Object.keys(FORMATOS).forEach(k => { if (idx[k]) sh.getRange(linha, idx[k]).setNumberFormat(FORMATOS[k]); });
  CAMPOS.forEach(([k]) => { if (idx[k]) atual[idx[k] - 1] = valorCelula_(k, card); });
  rg.setValues([atual]);

  if (change && change.para) {
    abas.lg.appendRow([new Date(), card.id, texto_(card.razao_social), card.tipo || '', Number(card.valor) || 0,
      change.de || '(nova)', change.para, texto_(card.gerente)]);
  }
  return true;
}

function excluir_(id) {
  const abas = prepara_(), sh = abas.sh, idx = mapa_(sh), n = sh.getLastRow() - 1;
  if (n < 1) return false;
  const vals = sh.getRange(2, 1, n, sh.getLastColumn()).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][idx.id - 1]) === String(id)) {
      const r = vals[i], g = k => (idx[k] ? r[idx[k] - 1] : '');
      abas.lg.appendRow([new Date(), id, g('razao_social'), g('tipo'), Number(g('valor')) || 0, g('status'), '(excluída)', g('gerente')]);
      sh.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

/* ---------------- Auxiliares ---------------- */

function valorCelula_(k, c) {
  switch (k) {
    case 'valor': return Number(c.valor) || 0;
    case 'garantias':
    case 'documentos': return texto_((c[k] || []).join('; '));
    case 'docs_qtd': return (c.documentos || []).length;
    case 'criado_em':
    case 'atualizado_em':
    case 'status_desde': return c[k] ? new Date(c[k]) : '';
    case 'historico': return JSON.stringify(c.historico || []);
    default: return texto_(c[k]);
  }
}

// Evita que um texto começando com = + - @ vire fórmula na planilha
function texto_(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function saida_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
