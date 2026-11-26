/* ===================================================================
   Música no Papel
   Etiquetas para fitas VHS e encartes de letras para vinil.
   Tudo roda no navegador; nada é enviado para lugar nenhum.
   =================================================================== */
'use strict';

const VERSAO = '2.0';

/* ---------------- utilidades ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const ap = (el, ...kids) => el.append(...kids.flat(9).filter(x => x != null && x !== false));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const MM = 96 / 25.4; // px CSS por mm
const mm = v => (Math.round(v * 100) / 100) + 'mm';
const num = (v, d) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
const fmtMM = v => String(Math.round(v * 10) / 10).replace('.', ',');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
const store = {
  get(k, d) { try { const v = localStorage.getItem('mnp:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mnp:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};
let toastT;
function toast(msg, ms = 3400) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
}
function fmtTC(s) {
  s = Math.max(0, Math.floor((+s || 0) + 1e-6));
  return `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function parseTC(t) {
  const m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(t || '').trim());
  if (!m) return null;
  return m[3] == null ? +m[1] * 60 + +m[2] : +m[1] * 3600 + +m[2] * 60 + +m[3];
}
function durCurta(s) {
  if (!s) return '';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0');
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function dataParcial(p) {
  if (!p) return '';
  const [y, m, d] = String(p).split('-');
  return d ? `${d}/${m}/${y}` : m ? `${MESES[+m - 1]}/${y}` : y;
}
function dataBR(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; }
function esperarFontes() {
  const f = ['12px "Archivo"', 'bold 12px "Courier Prime"', '12px "Courier Prime"', '500 12px "Oswald"', '700 12px "Oswald"', '12px "Permanent Marker"', '12px "EB Garamond"', 'italic 12px "EB Garamond"', '600 12px "EB Garamond"'];
  return Promise.all(f.map(x => document.fonts.load(x).catch(() => null))).then(() => document.fonts.ready);
}

/* ---------------- código de barras (Code 128, conjunto B) ---------------- */
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ');
const C128_STOP = '2331112';
function code128(texto) {
  const s = [...String(texto)].filter(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126).join('');
  const vals = [104, ...[...s].map(c => c.charCodeAt(0) - 32)];
  let soma = 104;
  for (let i = 1; i < vals.length; i++) soma += vals[i] * i;
  vals.push(soma % 103);
  const larguras = vals.map(v => C128[v]).join('') + C128_STOP;
  return { larguras, modulos: [...larguras].reduce((a, c) => a + +c, 0), texto: s };
}
// devolve um <svg> com a altura em mm e a largura certa para o módulo escolhido
function svgBarras(texto, alturaMM, moduloMM = 0.25) {
  const c = code128(texto);
  const quiet = 10;
  const total = c.modulos + quiet * 2;
  let x = quiet, path = '';
  [...c.larguras].forEach((w, i) => { w = +w; if (i % 2 === 0) path += `M${x} 0h${w}v10h${-w}z`; x += w; });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'bc');
  svg.setAttribute('viewBox', `0 0 ${total} 10`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-label', 'Código de barras ' + c.texto);
  svg.style.width = mm(total * moduloMM);
  svg.style.height = mm(alturaMM);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', path); p.setAttribute('fill', '#000');
  svg.append(p);
  return svg;
}

/* ===================================================================
   ETIQUETAS VHS: dados
   =================================================================== */
const TIPOS = [['caseira', 'Gravação caseira'], ['tv', 'Gravado da TV'], ['comercial', 'Fita comercial'], ['mista', 'Mista'], ['outro', 'Outro']];
const TIPO_CURTO = { caseira: 'Caseira', tv: 'TV', comercial: 'Comercial', mista: 'Mista', outro: '' };
const FORMATOS = ['VHS', 'S-VHS', 'VHS-C', 'S-VHS-C', 'Betamax', 'Video8', 'Hi8', 'MiniDV'];
const SISTEMAS = ['', 'NTSC', 'PAL-M', 'PAL-N', 'PAL', 'SECAM'];
const VELOCIDADES = ['', 'SP', 'LP', 'EP/SLP'];
const TEMAS = [
  ['arquivo', 'Arquivo', 'Sóbrio e igual em toda a coleção'],
  ['anos90', 'Anos 90', 'Papel creme com faixas coloridas'],
  ['caneta', 'Caneta', 'Pautada, título escrito à mão'],
  ['tv', 'TV', 'Fundo preto com REC (gasta tinta)'],
];
const CORES = ['#1d1d1b', '#c8372d', '#1f5fa8', '#2f7d4f', '#d98a1c', '#6b3fa0', '#0f7c86'];
const TIPOS_ETQ = [
  ['face', 'Face', 'Etiqueta da face (em cima da fita)'],
  ['lombada', 'Lombada', 'Etiqueta da lombada (a frente que fica à mostra na estante)'],
  ['tombo', 'Tombo', 'Etiqueta de tombo (pequena, para não cobrir a etiqueta original)'],
  ['cartao', 'Cartão', 'Cartão de conteúdo (vai dentro da caixa)'],
];
// medidas de etiquetas prontas (largura × altura em mm)
const PRESETS = [
  { id: 'avery-us', nome: 'Avery 5199 (padrão americano, o mais comum)', face: [77.8, 46.0], lombada: [147.6, 17.4] },
  { id: 'avery-eu', nome: 'Avery L7671 / L7674 (padrão europeu)', face: [76.2, 46.4], lombada: [145.0, 17.0] },
];
const CFG_PADRAO = {
  medidas: { face: [77.8, 46.0], lombada: [147.6, 17.4], tombo: [46, 14], cartao: [95, 180] },
  preset: 'avery-us',
  corte: 'contorno', // contorno | marcas | nada
  sangria: 1.5,
  margem: 8,
  espaco: 4,
  regua: true,
  acervo: '',
  tema: 'arquivo',
  cor: '#1d1d1b',
  avisoImpressao: true,
};
let CFG = Object.assign({}, CFG_PADRAO, store.get('cfg', {}));
CFG.medidas = Object.assign({}, CFG_PADRAO.medidas, (store.get('cfg', {}) || {}).medidas || {});

function fitaEmBranco(extra) {
  return Object.assign({
    id: uid(), codigo: '', titulo: '', subtitulo: '', data: '', tipo: 'caseira',
    formato: 'VHS', sistema: '', velocidade: '', duracao: '',
    conteudo: '', nota: '', rodape: '',
    tema: CFG.tema, cor: CFG.cor,
    barras: { face: true, lombada: false, cartao: true },
    tempos: true,
    copias: { face: 1, lombada: 1, tombo: 0, cartao: 0 },
    imprimir: true, origem: '', atualizada: new Date().toISOString(),
  }, extra || {});
}
function normalizarFita(f) {
  const b = fitaEmBranco();
  const s = (v, max = 400) => (v == null ? '' : String(v)).slice(0, max);
  const n = (v, d) => clamp(Math.round(num(v, d)), 0, 20);
  return {
    id: s(f.id, 60) || b.id,
    codigo: s(f.codigo, 40).trim(), titulo: s(f.titulo, 300), subtitulo: s(f.subtitulo, 300), data: s(f.data, 80),
    tipo: TIPOS.some(t => t[0] === f.tipo) ? f.tipo : 'caseira',
    formato: s(f.formato, 20) || 'VHS', sistema: s(f.sistema, 20), velocidade: s(f.velocidade, 20), duracao: s(f.duracao, 20),
    conteudo: s(f.conteudo, 20000), nota: s(f.nota, 60), rodape: s(f.rodape, 1500),
    tema: TEMAS.some(t => t[0] === f.tema) ? f.tema : b.tema,
    cor: /^#[0-9a-f]{6}$/i.test(f.cor || '') ? f.cor : b.cor,
    barras: Object.assign({}, b.barras, f.barras || {}),
    tempos: f.tempos !== false,
    copias: { face: n((f.copias || {}).face, 1), lombada: n((f.copias || {}).lombada, 1), tombo: n((f.copias || {}).tombo, 0), cartao: n((f.copias || {}).cartao, 0) },
    imprimir: f.imprimir !== false, origem: s(f.origem, 200), atualizada: s(f.atualizada, 40) || b.atualizada,
  };
}

let FITAS = (store.get('fitas', []) || []).map(normalizarFita);
let ATUAL = store.get('atual', null);
if (!FITAS.some(f => f.id === ATUAL)) ATUAL = FITAS[0] ? FITAS[0].id : null;
let PREVIA = store.get('previa', 'fita');
const salvarFitas = debounce(() => {
  if (!store.set('fitas', FITAS)) toast('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado).');
  store.set('atual', ATUAL);
}, 250);
const atual = () => FITAS.find(f => f.id === ATUAL) || null;

/* ---------------- importar ---------------- */
// linha do conteúdo: "0:12:34 Título | detalhe que só vai para o cartão"
function linhaTrecho(inicio, titulo, detalhe) {
  return `${fmtTC(inicio)} ${titulo}${detalhe ? ' | ' + detalhe : ''}`;
}
function tituloTrecho(t) {
  if (t.tipo === 'clipe' && (t.artista || t.musica)) return [t.artista, t.musica].filter(Boolean).join(' – ') + (t.ano ? ` (${t.ano})` : '');
  if (t.titulo) return t.titulo;
  if (t.programa) return t.programa;
  return t.tipoNome || 'Sem título';
}
function detalheTrecho(t) {
  return [
    t.tipo === 'clipe' && t.titulo && t.titulo !== t.musica ? t.titulo : '',
    t.pessoas, [t.canal, t.tipo !== 'clipe' && t.titulo ? t.programa : ''].filter(Boolean).join(' · '),
    dataParcial(t.data), t.local,
  ].filter(Boolean).join(' · ');
}
function deFicha(d, origem) {
  const g = d.gravacao || {};
  const dig = d.digitalizacao || {};
  const arq = (d.arquivos || []).find(a => a.papel === 'matriz') || (d.arquivos || [])[0] || {};
  const rod = [];
  const digi = [dig.data ? 'Digitalizada em ' + dataBR(dig.data) : (dig.status ? 'Digitalização: ' + String(dig.status).toLowerCase() : ''), dig.videocassete, dig.responsavel ? 'por ' + dig.responsavel : ''].filter(Boolean).join(' · ');
  if (digi) rod.push(digi);
  if (arq.nome) rod.push('Arquivo: ' + arq.nome);
  if (arq.sha256) rod.push('SHA-256: ' + arq.sha256);
  if (d.acessoNome) rod.push('Acesso: ' + d.acessoNome + (d.acessoNota ? ' — ' + d.acessoNota : ''));
  const trechos = (d.trechos || []).slice().sort((a, b) => (+a.inicio || 0) - (+b.inicio || 0));
  return {
    codigo: d.codigo || '', titulo: d.titulo || '', data: g.texto || dataParcial(g.de) || '',
    tipo: TIPOS.some(t => t[0] === d.tipo) ? d.tipo : 'caseira',
    formato: d.formato || 'VHS', sistema: d.sistema || '', velocidade: d.velocidade || '',
    duracao: d.duracao ? fmtTC(d.duracao) : '',
    conteudo: trechos.map(t => linhaTrecho(+t.inicio || 0, tituloTrecho(t), detalheTrecho(t))).join('\n'),
    nota: d.acesso === 'privado' ? 'Privado' : '',
    rodape: rod.join('\n'),
    origem,
  };
}
function deAnalise(d, origem) {
  const a = d.arquivo || {};
  // os pontos sugeridos viram linhas só com o tempo: é só digitar o que tem em cada um
  const fortes = (d.marcas || []).filter(m => m.tipo !== 'cena');
  const marcas = (fortes.length > 1 ? fortes : (d.marcas || []).slice(0, 20)).map(m => fmtTC(m.t) + ' ');
  const rod = [];
  if (a.criado) rod.push('Digitalizada em ' + dataBR(a.criado) + (d.captura && d.captura.equipamento ? ' · ' + d.captura.equipamento : ''));
  if (a.nome) rod.push('Arquivo: ' + a.nome);
  if (a.sha256) rod.push('SHA-256: ' + a.sha256);
  return {
    codigo: d.codigo || '', titulo: d.titulo || '', duracao: a.duracao ? fmtTC(a.duracao) : '',
    sistema: /\b(480|486)\b/.test(a.video || '') ? '' : (/\b576\b/.test(a.video || '') ? 'PAL' : ''),
    conteudo: marcas.join('\n'), rodape: rod.join('\n'), origem, _analise: true,
  };
}
// fita do backup do Acervo (formato interno do app)
function deAcervo(t, origem) {
  const seg = (t.segments || []).map(x => ({
    inicio: x.start, tipo: x.kind, titulo: x.title, artista: x.artist, musica: x.song, ano: x.year,
    pessoas: x.people, canal: x.channel, programa: x.program, data: x.date, local: x.place,
  }));
  const PM = { caseira: 1, tv: 1, comercial: 1, mista: 1 };
  const rec = t.recDate ? (t.recApprox ? 'c. ' : '') + dataParcial(t.recDate) + (t.recDateEnd && t.recDateEnd !== t.recDate ? ' a ' + dataParcial(t.recDateEnd) : '') : '';
  const f = (t.files || [])[0] || {};
  const acc = { privado: 'Privado', familia: 'Família', publico: 'Público' }[t.access];
  return deFicha({
    codigo: t.code, titulo: t.title, tipo: PM[t.kind] ? t.kind : 'outro', formato: t.format, sistema: t.system, velocidade: t.speed, duracao: t.duration,
    gravacao: { texto: rec }, trechos: seg.map(x => Object.assign(x, { tipoNome: '' })),
    digitalizacao: { data: t.date, videocassete: t.equipment, responsavel: t.operator },
    arquivos: f.name ? [{ nome: f.name, papel: 'matriz', sha256: f.sha256 }] : [],
    acesso: t.access, acessoNome: acc, acessoNota: t.accessNote,
  }, origem);
}
function lerArquivo(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsText(file, 'utf-8'); });
}
async function importarArquivos(files) {
  const novas = [];
  const erros = [];
  for (const file of files) {
    let d;
    try { d = JSON.parse(String(await lerArquivo(file)).replace(/^﻿/, '')); } catch (e) { erros.push(`${file.name}: não é um arquivo .json`); continue; }
    const origem = file.name;
    if (d && d.app === 'acervo-vhs-ficha') novas.push(deFicha(d, origem));
    else if (d && d.app === 'acervo-vhs-pacote' && d.ficha) novas.push(deFicha(d.ficha, origem));
    else if (d && d.app === 'acervo-vhs-analise') novas.push(deAnalise(d, origem));
    else if (d && Array.isArray(d.tapes)) {
      if (!d.tapes.length) erros.push(`${file.name}: o backup não tem fitas`);
      d.tapes.forEach(t => novas.push(deAcervo(t, origem)));
    } else erros.push(`${file.name}: não é uma ficha do Acervo nem uma análise do Catalogar_VHS.bat`);
  }
  if (!novas.length) { toast(erros[0] || 'Nada para importar.', 5000); return; }
  const repetidas = novas.filter(n => n.codigo && FITAS.some(f => f.codigo.toUpperCase() === n.codigo.toUpperCase()));
  let substituir = true;
  if (repetidas.length) {
    substituir = await confirmar('Fitas que já estão aqui',
      `${repetidas.length === 1 ? 'A fita ' + repetidas[0].codigo + ' já está' : repetidas.length + ' fitas já estão'} na lista. Atualizar os dados (título, data, conteúdo…) com o que veio agora? O tema, as cores e as cópias continuam como você deixou.`,
      'Atualizar', 'Manter como está');
  }
  let ult = null, n = 0;
  for (const d of novas) {
    const soVazios = d._analise; delete d._analise;
    const ex = d.codigo ? FITAS.find(f => f.codigo.toUpperCase() === d.codigo.toUpperCase()) : null;
    if (ex) {
      if (!substituir) continue;
      // análise do .bat não apaga o que já foi digitado
      // a análise do .bat só preenche o que ainda está vazio (não apaga o que já foi digitado)
      for (const [k, v] of Object.entries(d)) if (v !== '' && !(soVazios && String(ex[k] || '').trim() && k !== 'origem')) ex[k] = v;
      ex.atualizada = new Date().toISOString();
      ult = ex.id; n++;
    } else {
      const f = normalizarFita(fitaEmBranco(d));
      if (!f.codigo) f.codigo = proximoCodigo();
      FITAS.push(f); ult = f.id; n++;
    }
  }
  if (ult) ATUAL = ult;
  salvarFitas(); renderTudo();
  toast((n === 1 ? '1 fita importada' : n + ' fitas importadas') + (erros.length ? ` (${erros.length} arquivo(s) ignorado(s))` : '') + '.');
}
function proximoCodigo() {
  let max = 0;
  for (const f of FITAS) { const m = /(\d+)\s*$/.exec(f.codigo || ''); if (m) max = Math.max(max, +m[1]); }
  return 'VHS-' + String(max + 1).padStart(4, '0');
}

/* ---------------- dados prontos para desenhar ---------------- */
function linhasConteudo(f) {
  return f.conteudo.split('\n').map(l => {
    const m = /^\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—]?\s*(.*)$/.exec(l);
    let tc = '', resto = l.trim();
    if (m) { tc = fmtTC(parseTC(m[1])); resto = m[2].trim(); }
    const [texto, ...det] = resto.split(/\s+\|\s+|\s+\|$|^\|\s*/);
    return { tc, texto: (texto || '').trim(), det: det.join(' · ').trim() };
  }).filter(x => x.texto);
}
function tecnico(f) {
  return [f.formato, f.sistema, f.velocidade, f.duracao ? durCurta(parseTC(f.duracao)) || f.duracao : ''].filter(Boolean).join(' · ');
}
function meta(f) { return [TIPO_CURTO[f.tipo], f.data].filter(Boolean).join(' · '); }

/* ===================================================================
   ETIQUETAS VHS: desenho (em mm)
   =================================================================== */
// .lbl = caixa com sangria; .in = o tamanho do corte
function caixa(tipo, f, w, hgt, b) {
  const el = h('div', { class: `lbl ${tipo} t-${f.tema}`, 'data-tipo': tipo, 'data-fita': f.id });
  el.style.setProperty('--ac', f.cor);
  el.style.width = mm(w + 2 * b); el.style.height = mm(hgt + 2 * b); el.style.padding = mm(b);
  const inn = h('div', { class: 'in' });
  el.append(inn);
  if (f.tema === 'tv') inn.append(h('span', { class: 'rec' }, 'REC'));
  return [el, inn];
}
function textoTitulo(f) { return f.titulo.trim() || 'Sem título'; }
function itemConteudo(x, f, det) {
  return h('li', null, f.tempos && x.tc ? h('span', { class: 'tc' }, x.tc) : null, x.texto, det && x.det ? h('span', { class: 'det' }, x.det) : null);
}
function etqFace(f, w, hgt, b) {
  const [el, inn] = caixa('face', f, w, hgt, b);
  const itens = linhasConteudo(f);
  ap(inn,
    h('div', { class: 'topo' }, h('span', { class: 'code' }, f.codigo || 'VHS-????'), h('span', { class: 'meta', 'data-fit': 'linha', 'data-min': '4.6' }, meta(f))),
    h('div', { class: 'titulo', 'data-fit': 'caixa', 'data-max': '13', 'data-min': '7' }, textoTitulo(f), f.subtitulo.trim() ? h('span', { class: 'sub' }, f.subtitulo) : null),
    h('ol', { class: 'conteudo', 'data-fit': 'lista', 'data-max': '6.8', 'data-min': '5.2' }, itens.map(x => itemConteudo(x, f))),
    h('div', { class: 'pe' },
      h('div', { class: 'info' }, f.nota ? h('span', { class: 'nota' }, f.nota) : null, h('span', { class: 'tec' }, tecnico(f)), CFG.acervo ? h('span', { class: 'acervo' }, CFG.acervo) : null),
      f.barras.face && f.codigo ? svgBarras(f.codigo, 5, 0.25) : null),
  );
  return el;
}
function etqLombada(f, w, hgt, b) {
  const [el, inn] = caixa('lombada', f, w, hgt, b);
  const sub = f.subtitulo.trim() || (CFG.acervo ? CFG.acervo : '');
  ap(inn,
    h('div', { class: 'code' }, f.codigo || 'VHS-????'),
    h('div', { class: 'meio' },
      h('div', { class: 'titulo', 'data-fit': 'linha', 'data-max': String(clamp(hgt * 0.85, 8, 16)), 'data-min': '6.5' }, textoTitulo(f)),
      sub ? h('div', { class: 'sub' }, sub) : null),
    h('div', { class: 'lado' },
      f.data ? h('div', { class: 'data' }, f.data) : null,
      h('div', { class: 'meta' }, [TIPO_CURTO[f.tipo], f.velocidade].filter(Boolean).join(' · ')),
      f.nota ? h('div', { class: 'nota' }, f.nota) : null),
    f.barras.lombada && f.codigo ? svgBarras(f.codigo, Math.min(9, hgt - 5), 0.25) : null,
  );
  return el;
}
function etqTombo(f, w, hgt, b) {
  const [el, inn] = caixa('tombo', f, w, hgt, b);
  ap(inn,
    h('div', { class: 'acervo' }, CFG.acervo || 'Nº de tombo'),
    h('div', { class: 'code', 'data-fit': 'linha', 'data-max': '10', 'data-min': '6' }, f.codigo || 'VHS-????'),
    f.codigo ? svgBarras(f.codigo, Math.max(3, Math.min(5.2, hgt - 8.2)), Math.min(0.25, (w - 3) / (code128(f.codigo).modulos + 20))) : null,
  );
  return el;
}
function etqCartao(f, w, hgt, b) {
  const [el, inn] = caixa('cartao', f, w, hgt, b);
  const itens = linhasConteudo(f);
  ap(inn,
    h('div', { class: 'cab' },
      h('div', { class: 'l1' }, h('span', { class: 'code' }, f.codigo || 'VHS-????'), h('span', { class: 'meta' }, meta(f))),
      h('div', { class: 'titulo', 'data-fit': 'caixa-livre', 'data-max': '17', 'data-min': '10' }, textoTitulo(f), f.subtitulo.trim() ? h('span', { class: 'sub' }, f.subtitulo) : null),
      h('div', { class: 'tec' }, tecnico(f))),
    h('div', { class: 'rot' }, itens.length ? 'Conteúdo' + (f.tempos && itens.some(x => x.tc) ? ' (tempos do arquivo digitalizado)' : '') : ''),
    h('ol', { class: 'conteudo', 'data-fit': 'lista', 'data-max': '8.6', 'data-min': '6.2', 'data-mais': 'a lista completa está na ficha do acervo' }, itens.map(x => itemConteudo(x, f, true))),
    h('div', { class: 'pe' },
      f.nota ? h('div', { class: 'nota' }, f.nota) : null,
      h('div', { class: 'linha' },
        h('div', null, f.rodape.trim() ? f.rodape.trim().replace(/SHA-256: ([0-9a-f]{16})[0-9a-f]{48}/i, 'SHA-256: $1…') : '', CFG.acervo ? h('div', { class: 'acervo' }, CFG.acervo) : null),
        f.barras.cartao && f.codigo ? svgBarras(f.codigo, 6, 0.25) : null)),
  );
  return el;
}
const DESENHO = { face: etqFace, lombada: etqLombada, tombo: etqTombo, cartao: etqCartao };
function etiqueta(tipo, f, b = 0) {
  const [w, hgt] = CFG.medidas[tipo];
  return DESENHO[tipo](f, w, hgt, b);
}

// ajusta o texto para caber (as medidas não mudam com a escala da prévia)
function ajustar(raiz) {
  for (const el of $$('[data-fit]', raiz)) {
    const modo = el.dataset.fit;
    const max = num(el.dataset.max, null);
    const min = num(el.dataset.min, 5);
    let pt = max != null ? max : parseFloat(getComputedStyle(el).fontSize) * 0.75;
    el.style.fontSize = pt + 'pt';
    // fontes como Oswald e Permanent Marker passam um pouco da altura da linha: isso não é estourar
    const folga = () => modo === 'lista' ? 0.5 : 0.5 * parseFloat(getComputedStyle(el).lineHeight);
    const estoura = () => modo === 'linha' ? el.scrollWidth > el.clientWidth + 0.5
      : modo === 'caixa-livre' ? el.scrollHeight > 3 * parseFloat(getComputedStyle(el).lineHeight) + folga()
      : el.scrollHeight > el.clientHeight + folga();
    let guarda = 60;
    while (estoura() && pt > min && guarda--) { pt = Math.max(min, pt - 0.25); el.style.fontSize = pt + 'pt'; }
    if (modo === 'lista' && estoura()) {
      // ainda não coube: tira as últimas linhas e avisa quantas faltam
      const lis = $$('li', el);
      let tirados = 0;
      const mais = h('li', { class: 'mais' });
      el.append(mais);
      while (estoura() && lis.length - tirados > 1) {
        lis[lis.length - 1 - tirados].remove(); tirados++;
        mais.textContent = `+ ${tirados} ${tirados === 1 ? 'trecho' : 'trechos'}` + (el.dataset.mais ? ` (${el.dataset.mais})` : ' (veja o cartão de conteúdo)');
      }
      if (!tirados) mais.remove();
    }
  }
}

/* ---------------- encaixe na folha A4 ---------------- */
const A4 = [210, 297];
function itensParaImprimir() {
  const it = [];
  for (const f of FITAS) {
    if (!f.imprimir) continue;
    for (const [tipo] of TIPOS_ETQ) for (let i = 0; i < f.copias[tipo]; i++) it.push({ f, tipo, w: CFG.medidas[tipo][0], h: CFG.medidas[tipo][1] });
  }
  return it;
}
// prateleiras: as etiquetas mais altas primeiro; cada uma vai na primeira prateleira em que cabe
function montarFolhas(itens) {
  const b = CFG.corte === 'marcas' ? CFG.sangria : 0;
  const gap = CFG.corte === 'marcas' ? Math.max(CFG.espaco, 2 * b + 7) : CFG.espaco;
  const M = CFG.margem;
  const larg = A4[0] - 2 * M;
  const alt = A4[1] - 2 * M - (CFG.regua ? 10 : 0);
  const ordem = itens.map((x, i) => Object.assign({ i, W: x.w + 2 * b, H: x.h + 2 * b }, x))
    .sort((a, c) => c.H - a.H || a.i - c.i);
  const folhas = [];
  const grandes = [];
  for (const x of ordem) {
    if (x.W > larg + 0.01 || x.H > alt + 0.01) { grandes.push(x); continue; }
    let ok = false;
    for (const fo of folhas) {
      for (const pr of fo.prat) {
        if (x.H <= pr.h + 0.01 && pr.usado + (pr.itens.length ? gap : 0) + x.W <= larg + 0.01) {
          x.x = M + pr.usado + (pr.itens.length ? gap : 0); x.y = pr.y;
          pr.usado = x.x - M + x.W; pr.itens.push(x); ok = true; break;
        }
      }
      if (ok) break;
      const y = fo.prat.length ? fo.topo + gap : M;
      if (y - M + x.H <= alt + 0.01) {
        x.x = M; x.y = y;
        fo.prat.push({ y, h: x.H, usado: x.W, itens: [x] });
        fo.topo = y + x.H; ok = true; break;
      }
    }
    if (!ok) {
      x.x = M; x.y = M;
      folhas.push({ prat: [{ y: M, h: x.H, usado: x.W, itens: [x] }], topo: M + x.H });
    }
  }
  return { folhas: folhas.map(fo => fo.prat.flatMap(p => p.itens)), b, grandes };
}
function svgEl(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
function desenharFolha(itens, b, n, total) {
  const sh = h('div', { class: 'sheet' });
  const marcas = svgEl('svg', { class: 'marcas', viewBox: `0 0 ${A4[0]} ${A4[1]}`, preserveAspectRatio: 'none' });
  for (const x of itens) {
    const el = etiqueta(x.tipo, x.f, b);
    el.style.left = mm(x.x); el.style.top = mm(x.y);
    sh.append(el);
    const tx = x.x + b, ty = x.y + b, tw = x.w, th = x.h;
    if (CFG.corte === 'contorno') {
      marcas.append(svgEl('rect', { x: tx, y: ty, width: tw, height: th, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 0.15, 'stroke-dasharray': '1.2 0.8' }));
    } else if (CFG.corte === 'marcas') {
      const o = b + 0.6, L = 3;
      const seg = (x1, y1, x2, y2) => marcas.append(svgEl('line', { x1, y1, x2, y2, stroke: '#000', 'stroke-width': 0.15 }));
      for (const [cx, sx] of [[tx, -1], [tx + tw, 1]]) for (const [cy, sy] of [[ty, -1], [ty + th, 1]]) {
        seg(cx + sx * o, cy, cx + sx * (o + L), cy);
        seg(cx, cy + sy * o, cx, cy + sy * (o + L));
      }
    }
  }
  const M = CFG.margem;
  const yb = A4[1] - M - 3;
  if (CFG.regua) {
    marcas.append(svgEl('line', { x1: M, y1: yb, x2: M + 50, y2: yb, stroke: '#000', 'stroke-width': 0.25 }));
    for (let i = 0; i <= 50; i += 5) marcas.append(svgEl('line', { x1: M + i, y1: yb, x2: M + i, y2: yb - (i % 10 === 0 ? 2.2 : 1.2), stroke: '#000', 'stroke-width': 0.2 }));
    const t = svgEl('text', { x: M + 53, y: yb, 'font-size': 2.5, 'font-family': 'Archivo, sans-serif', fill: '#444' });
    t.textContent = 'Esta régua deve medir 5 cm. Se não medir, imprima em tamanho real (escala 100%).';
    marcas.append(t);
  }
  const r = svgEl('text', { x: A4[0] - M, y: yb, 'font-size': 2.3, 'font-family': 'Archivo, sans-serif', fill: '#888', 'text-anchor': 'end' });
  r.textContent = `Música no Papel · folha ${n} de ${total}`;
  marcas.append(r);
  sh.append(marcas);
  return sh;
}
function embrulhar(sheet, larguraPx, rot) {
  const [W, H] = sheet.classList.contains('land') ? [297, 210] : A4;
  const s = larguraPx / (W * MM);
  sheet.style.transform = `scale(${s})`;
  return h('div', { class: 'sheet-wrap', style: { width: W * MM * s + 'px', height: H * MM * s + 'px' } }, sheet, rot ? h('span', { class: 'sheet-n' }, rot) : null);
}

/* ===================================================================
   ETIQUETAS VHS: tela
   =================================================================== */
function renderLista() {
  const ul = $('#lista');
  ul.replaceChildren();
  $('#fitas-conta').textContent = FITAS.length ? FITAS.length + (FITAS.length === 1 ? ' fita' : ' fitas') : '';
  $('#selbar').hidden = FITAS.length < 2;
  if (!FITAS.length) { ul.append(h('li', { class: 'vazio' }, 'Nenhuma fita ainda.')); return; }
  const ord = FITAS.slice().sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));
  for (const f of ord) {
    ul.append(h('li', { class: f.id === ATUAL ? 'on' : '' },
      h('input', { type: 'checkbox', checked: f.imprimir, title: 'Imprimir esta fita', 'aria-label': 'Imprimir ' + f.codigo, onchange: e => { f.imprimir = e.target.checked; salvarFitas(); renderFolhas(); } }),
      h('button', { type: 'button', class: 'pick', onclick: () => { ATUAL = f.id; salvarFitas(); renderTudo(); } }, h('b', null, f.codigo || 'sem número'), h('span', null, f.titulo || 'Sem título')),
      h('button', { type: 'button', class: 'x', title: 'Tirar da lista', 'aria-label': 'Tirar ' + f.codigo + ' da lista', onclick: () => removerFita(f) }, '×')));
  }
}
function removerFita(f) {
  const i = FITAS.indexOf(f);
  FITAS.splice(i, 1);
  if (ATUAL === f.id) ATUAL = FITAS[Math.min(i, FITAS.length - 1)] ? FITAS[Math.min(i, FITAS.length - 1)].id : null;
  salvarFitas(); renderTudo();
  toast(`${f.codigo || 'Fita'} saiu da lista (o Acervo não é alterado).`);
}

function campo(label, input, dica) {
  return h('label', { class: 'fld' }, h('span', null, label), input, dica ? h('small', null, dica) : null);
}
function inp(f, key, attrs) {
  return h('input', Object.assign({ value: f[key], autocomplete: 'off', oninput: e => mudou(f, key, e.target.value) }, attrs || {}));
}
function sel(f, key, opcoes) {
  const s = h('select', { onchange: e => mudou(f, key, e.target.value) }, opcoes.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o || '—']; return h('option', { value: v, selected: f[key] === v }, t); }));
  if (!opcoes.some(o => (Array.isArray(o) ? o[0] : o) === f[key]) && f[key]) s.prepend(h('option', { value: f[key], selected: true }, f[key]));
  return s;
}
const repintar = debounce(() => { renderPrevia(); renderFolhas(); }, 160);
function mudou(f, key, v) {
  f[key] = v; f.atualizada = new Date().toISOString();
  salvarFitas();
  if (key === 'codigo' || key === 'titulo') renderLista();
  repintar();
}
function renderEditor() {
  const ed = $('#editor');
  const f = atual();
  ed.replaceChildren();
  if (!f) {
    ed.append(h('div', { class: 'vazio-editor' },
      h('h2', null, 'Como funciona'),
      h('ol', null,
        h('li', null, 'No PC, o ', h('b', null, 'Catalogar_VHS.bat'), ' analisa a captura e gera o ', h('code', null, '.vhs.json'), '.'),
        h('li', null, 'No ', h('b', null, 'Acervo'), ', você documenta a fita e usa ', h('i', null, 'Exportar ficha para o .bat'), ' (', h('code', null, 'VHS-0007.acervo.json'), ').'),
        h('li', null, 'Importe aqui a ficha (ou direto a análise, ou o backup do Acervo inteiro), ajuste o texto e escolha o visual.'),
        h('li', null, 'Imprima em papel adesivo A4, ', h('b', null, 'em tamanho real'), ', recorte na linha e cole.')),
      h('p', null, 'Sem o Acervo? Use ', h('i', null, '+ Fita em branco'), ' e digite tudo aqui.')));
    return;
  }
  const conteudo = h('textarea', { id: 'e-conteudo', spellcheck: 'false', oninput: e => mudou(f, 'conteudo', e.target.value) });
  conteudo.value = f.conteudo;
  const rodape = h('textarea', { rows: 4, oninput: e => mudou(f, 'rodape', e.target.value), style: { minHeight: '84px', fontSize: '12.5px' } });
  rodape.value = f.rodape;
  const chk = (label, get, set) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: get(), onchange: e => { set(e.target.checked); salvarFitas(); repintar(); } }), h('span', null, label));
  const copia = tipo => campo(TIPOS_ETQ.find(t => t[0] === tipo)[1], h('input', { type: 'number', min: 0, max: 20, value: f.copias[tipo], inputmode: 'numeric', oninput: e => { f.copias[tipo] = clamp(Math.round(num(e.target.value, 0)), 0, 20); salvarFitas(); renderFolhas(); } }));

  ed.append(
    f.origem ? h('p', { class: 'origem' }, 'Veio de ', h('code', null, f.origem)) : null,
    h('h3', null, 'Identificação'),
    h('div', { class: 'grid2' },
      campo('Número de tombo', inp(f, 'codigo', { id: 'e-codigo', placeholder: 'VHS-0007', style: { fontFamily: 'var(--mono)' } })),
      campo('Data da gravação', inp(f, 'data', { id: 'e-data', placeholder: 'jun/1994, c. 1994…' }))),
    campo('Título', inp(f, 'titulo', { id: 'e-titulo', placeholder: 'Aniversário da Ana' })),
    campo('Subtítulo (opcional)', inp(f, 'subtitulo', { id: 'e-sub', placeholder: 'e clipes gravados da MTV' })),
    h('div', { class: 'grid2' },
      campo('Tipo de gravação', sel(f, 'tipo', TIPOS)),
      campo('Aviso em destaque', inp(f, 'nota', { id: 'e-nota', placeholder: 'NÃO REGRAVAR', maxlength: 40 }))),
    h('div', { class: 'grid2' },
      campo('Formato', sel(f, 'formato', FORMATOS)),
      campo('Sistema', sel(f, 'sistema', SISTEMAS))),
    h('div', { class: 'grid2' },
      campo('Velocidade', sel(f, 'velocidade', VELOCIDADES)),
      campo('Duração', inp(f, 'duracao', { placeholder: '2:00:00', inputmode: 'numeric' }))),
    h('h3', null, 'Conteúdo'),
    campo('Um trecho por linha', conteudo, 'Ex.: 0:12:34 Parabéns para você. Depois de “ | ” vai um detalhe que só aparece no cartão: 0:12:34 Parabéns | Ana, vó Lúcia'),
    h('div', { class: 'opts' },
      chk('Mostrar os tempos', () => f.tempos, v => { f.tempos = v; })),
    h('h3', null, 'Visual'),
    h('div', { class: 'temas' }, TEMAS.map(([id, nome, desc]) => h('button', {
      type: 'button', class: 'tema', 'aria-pressed': String(f.tema === id), title: desc,
      onclick: () => { f.tema = id; CFG.tema = id; salvarCfg(); salvarFitas(); renderEditor(); repintar(); },
    }, miniTema(id, f.cor), nome))),
    h('div', { class: 'fld', style: { marginTop: '12px' } }, h('span', null, 'Cor de destaque'),
      h('div', { class: 'cores' },
        CORES.map(c => h('button', { type: 'button', class: 'cor', style: { background: c }, 'aria-pressed': String(f.cor.toLowerCase() === c), 'aria-label': 'Cor ' + c, onclick: () => trocarCor(f, c) })),
        h('input', { type: 'color', value: f.cor, 'aria-label': 'Outra cor', oninput: e => trocarCor(f, e.target.value, true) }))),
    h('div', { class: 'opts', style: { marginTop: '8px' } },
      chk('Código de barras na face', () => f.barras.face, v => { f.barras.face = v; }),
      chk('Código de barras na lombada', () => f.barras.lombada, v => { f.barras.lombada = v; }),
      chk('Código de barras no cartão', () => f.barras.cartao, v => { f.barras.cartao = v; })),
    h('h3', null, 'Cópias para imprimir'),
    h('div', { class: 'copias' }, copia('face'), copia('lombada'), copia('tombo'), copia('cartao')),
    h('p', { class: 'muted small', style: { margin: '8px 0 0' } }, 'Tombo: etiqueta pequena com o número, para quando a fita já tem a etiqueta original escrita à mão. Cartão: o índice completo, para guardar dentro da caixa.'),
    h('h3', null, 'Rodapé do cartão'),
    campo('Digitalização, arquivo, acesso', rodape),
  );
}
function trocarCor(f, c, livre) {
  f.cor = c; CFG.cor = c; salvarCfg(); salvarFitas();
  if (!livre) renderEditor();
  else $$('.cor').forEach(b => b.setAttribute('aria-pressed', 'false'));
  repintar();
}
function miniTema(id, cor) {
  const f = fitaEmBranco({ tema: id, cor, codigo: 'VHS', titulo: '' });
  const d = h('div', { class: `mini lbl face t-${id}`, style: { '--ac': cor } });
  d.style.setProperty('--ac', cor);
  const st = {
    arquivo: `linear-gradient(90deg, ${cor} 0 26%, transparent 26%) 4px 5px / 100% 7px no-repeat, linear-gradient(#222,#222) 4px 17px / 70% 6px no-repeat, linear-gradient(#bbb,#bbb) 4px 27px / 50% 3px no-repeat, #fff`,
    anos90: `repeating-linear-gradient(115deg, ${cor} 0 6px, #e7b23c 6px 10px, #2c6fb3 10px 13px, transparent 13px 17px) right 0 top 0 / 40px 14px no-repeat, linear-gradient(#1e1a14,#1e1a14) 4px 18px / 70% 7px no-repeat, #f4ecd9`,
    caneta: `linear-gradient(${cor},${cor}) 4px 12px / 60% 6px no-repeat, repeating-linear-gradient(180deg, transparent 0 7px, rgba(70,110,190,.35) 7px 8px), #fffef8`,
    tv: `radial-gradient(circle, #e3342f 3px, transparent 3.5px) right 6px bottom 4px / 8px 8px no-repeat, linear-gradient(#eee,#eee) 4px 14px / 66% 6px no-repeat, #141414`,
  }[id];
  d.style.background = st;
  return d;
}

// prévia da fita selecionada
function renderPrevia() {
  const pv = $('#previa');
  const f = atual();
  $$('[data-pv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pv === PREVIA)));
  pv.replaceChildren();
  if (!f) { pv.append(h('p', { class: 'muted' }, 'A prévia aparece aqui.')); return; }
  const largura = Math.max(260, pv.clientWidth || 600);
  const fig = (titulo, medida, node, wmm, hmm, maxS = 2.6) => {
    const s = Math.min(maxS, largura / (wmm * MM));
    node.style.transform = `scale(${s})`;
    return h('figure', null, h('div', { class: 'scaled', style: { width: wmm * MM * s + 'px', height: hmm * MM * s + 'px' } }, node), h('figcaption', null, h('b', null, titulo), ' · ', medida));
  };
  const med = t => `${fmtMM(CFG.medidas[t][0])} × ${fmtMM(CFG.medidas[t][1])} mm`;
  if (PREVIA === 'fita') {
    const [fw, fh] = CFG.medidas.face;
    const [lw, lh] = CFG.medidas.lombada;
    const cas = h('div', { class: 'cassete' }, h('div', { class: 'porta' }), h('div', { class: 'janela e' }), h('div', { class: 'janela d' }));
    const face = etiqueta('face', f, 0);
    const fx = (187 - fw) / 2, fy = clamp(103 - fh - 14, 12, 60);
    cas.append(h('div', { class: 'rebaixo', style: { left: mm(fx - 0.8), top: mm(fy - 0.8), width: mm(fw + 1.6), height: mm(fh + 1.6) } }));
    face.style.left = mm(fx); face.style.top = mm(fy);
    cas.append(face);
    const lomb = h('div', { class: 'lombada-fita' }, h('div', { class: 'lingueta', title: 'Lingueta de proteção contra gravação' }));
    const lx = Math.min(187 - lw - 3, 24), ly = (25 - lh) / 2;
    const lb = etiqueta('lombada', f, 0);
    lb.style.left = mm(lx); lb.style.top = mm(ly);
    lomb.append(h('div', { class: 'rebaixo', style: { left: mm(lx - 0.6), top: mm(ly - 0.6), width: mm(lw + 1.2), height: mm(lh + 1.2), position: 'absolute', background: '#141414' } }), lb);
    pv.append(
      fig('Face', med('face') + ' · ilustração aproximada da fita (187 × 103 mm)', cas, 187, 103, 1.6),
      fig('Lombada', med('lombada') + ' · a parte que fica à mostra na estante', lomb, 187, 25, 1.6),
    );
    if (f.copias.cartao || f.copias.tombo) {
      const extras = h('div', { class: 'row', style: { gap: '22px', alignItems: 'flex-start' } });
      if (f.copias.tombo) extras.append(fig('Tombo', med('tombo'), etiqueta('tombo', f, 0), ...CFG.medidas.tombo, 2.2));
      if (f.copias.cartao) extras.append(fig('Cartão', med('cartao'), etiqueta('cartao', f, 0), ...CFG.medidas.cartao, 0.95));
      pv.append(extras);
    }
  } else {
    pv.append(
      fig('Face', med('face'), etiqueta('face', f, 0), ...CFG.medidas.face, 2.4),
      fig('Lombada', med('lombada'), etiqueta('lombada', f, 0), ...CFG.medidas.lombada, 2.4),
      h('div', { class: 'row', style: { gap: '22px', alignItems: 'flex-start' } },
        fig('Tombo', med('tombo'), etiqueta('tombo', f, 0), ...CFG.medidas.tombo, 2.4),
        fig('Cartão de conteúdo', med('cartao'), etiqueta('cartao', f, 0), ...CFG.medidas.cartao, 1.05)),
    );
  }
  pv.append(h('div', { class: 'dica' }, h('b', null, 'Antes de colar: '), 'não arranque nem cubra a etiqueta original escrita à mão (ela é parte do documento; fotografe ou escaneie antes). Se a face já estiver ocupada, use a etiqueta de tombo num canto livre. A etiqueta tem que ficar bem colada e dentro do rebaixo: ponta solta pode enroscar dentro do videocassete. Não cubra a janela nem a lingueta; quebrar a lingueta impede gravar por cima sem querer.'));
  ajustar(pv);
}

let folhasCache = null;
function renderFolhas() {
  const box = $('#folhas');
  const itens = itensParaImprimir();
  const { folhas, b, grandes } = montarFolhas(itens);
  box.replaceChildren();
  folhasCache = folhas.length;
  $('#folhas-conta').textContent = folhas.length ? `(${folhas.length})` : '';
  const qt = {};
  for (const x of itens) qt[x.tipo] = (qt[x.tipo] || 0) + 1;
  const nFitas = FITAS.filter(f => f.imprimir).length;
  const resumo = TIPOS_ETQ.filter(t => qt[t[0]]).map(t => `${qt[t[0]]} ${t[1].toLowerCase()}`).join(' · ');
  $('#folhas-resumo').textContent = itens.length
    ? `${nFitas} ${nFitas === 1 ? 'fita' : 'fitas'}: ${resumo}. Corte: ${{ contorno: 'linha pontilhada', marcas: 'marcas de corte com sangria de ' + fmtMM(CFG.sangria) + ' mm', nada: 'sem marcas' }[CFG.corte]}.`
    : 'Marque as fitas na lista e escolha as cópias.';
  $('#imprimir-vhs').disabled = !folhas.length;
  if (grandes.length) toast(`${grandes.length} etiqueta(s) maiores que a área da folha ficaram de fora. Confira as medidas.`, 5000);
  if (!folhas.length) { box.append(h('p', { class: 'nada' }, 'Nada para imprimir ainda.')); return; }
  const larg = Math.min(380, Math.max(240, (box.clientWidth - 44) / 3));
  folhas.forEach((it, i) => box.append(embrulhar(desenharFolha(it, b, i + 1, folhas.length), larg, `Folha ${i + 1}`)));
  ajustar(box);
}
function renderTudo() { renderLista(); renderEditor(); renderPrevia(); renderFolhas(); }

/* ---------------- medidas e corte ---------------- */
function salvarCfg() { store.set('cfg', CFG); }
function dlgMedidas() {
  const d = $('#dlg');
  const inputs = {};
  const linha = (tipo, nome) => {
    const [w, hgt] = CFG.medidas[tipo];
    inputs[tipo] = [h('input', { inputmode: 'decimal', value: fmtMM(w), 'aria-label': nome + ' largura' }), h('input', { inputmode: 'decimal', value: fmtMM(hgt), 'aria-label': nome + ' altura' })];
    return [h('span', null, nome), ...inputs[tipo]];
  };
  const presets = h('div', { class: 'preset' }, PRESETS.map(p => h('button', {
    type: 'button', 'aria-pressed': String(CFG.preset === p.id), onclick: e => {
      inputs.face[0].value = fmtMM(p.face[0]); inputs.face[1].value = fmtMM(p.face[1]);
      inputs.lombada[0].value = fmtMM(p.lombada[0]); inputs.lombada[1].value = fmtMM(p.lombada[1]);
      $$('button', presets).forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    },
  }, `${p.nome}: face ${fmtMM(p.face[0])} × ${fmtMM(p.face[1])}, lombada ${fmtMM(p.lombada[0])} × ${fmtMM(p.lombada[1])} mm`)));
  const corte = h('select', null, [['contorno', 'Linha pontilhada em volta (tesoura)'], ['marcas', 'Marcas de corte com sangria (estilete e régua)'], ['nada', 'Nenhuma (papel de etiqueta já recortado)']].map(([v, t]) => h('option', { value: v, selected: CFG.corte === v }, t)));
  const sangria = h('input', { inputmode: 'decimal', value: fmtMM(CFG.sangria) });
  const margem = h('input', { inputmode: 'decimal', value: fmtMM(CFG.margem) });
  const espaco = h('input', { inputmode: 'decimal', value: fmtMM(CFG.espaco) });
  const regua = h('input', { type: 'checkbox', checked: CFG.regua });
  const acervo = h('input', { value: CFG.acervo, placeholder: 'Acervo Miguel Lins', maxlength: 60 });
  d.replaceChildren(h('form', { method: 'dialog', class: 'dlg-in' },
    h('h2', null, 'Medidas e corte'),
    h('p', null, 'As medidas de etiqueta variam um pouco de fita para fita. O melhor é medir o rebaixo (a área afundada) de uma fita sua com uma régua e deixar a etiqueta ', h('b', null, '1 mm menor'), ' que ele.'),
    presets,
    h('div', { class: 'medidas' }, h('span'), h('span', { class: 'h' }, 'largura (mm)'), h('span', { class: 'h' }, 'altura (mm)'),
      ...linha('face', 'Face'), ...linha('lombada', 'Lombada'), ...linha('tombo', 'Tombo'), ...linha('cartao', 'Cartão de conteúdo')),
    campo('Como recortar', corte),
    h('div', { class: 'grid3' }, campo('Sangria (mm)', sangria, 'só com marcas de corte'), campo('Margem da folha (mm)', margem), campo('Espaço entre etiquetas (mm)', espaco)),
    h('label', { class: 'chk' }, regua, h('span', null, 'Régua de 5 cm em cada folha, para conferir a escala')),
    campo('Nome do acervo (opcional, sai pequeno nas etiquetas)', acervo),
    h('div', { class: 'acoes' },
      h('button', { type: 'button', class: 'ghost', onclick: () => d.close() }, 'Cancelar'),
      h('button', {
        type: 'button', class: 'primary', onclick: () => {
          for (const t of Object.keys(inputs)) {
            const w = clamp(num(inputs[t][0].value, CFG.medidas[t][0]), 5, 190), hh = clamp(num(inputs[t][1].value, CFG.medidas[t][1]), 5, 270);
            CFG.medidas[t] = [w, hh];
          }
          const p = PRESETS.find(p => p.face[0] === CFG.medidas.face[0] && p.face[1] === CFG.medidas.face[1] && p.lombada[0] === CFG.medidas.lombada[0] && p.lombada[1] === CFG.medidas.lombada[1]);
          CFG.preset = p ? p.id : 'custom';
          CFG.corte = corte.value;
          CFG.sangria = clamp(num(sangria.value, 1.5), 0, 5);
          CFG.margem = clamp(num(margem.value, 8), 3, 30);
          CFG.espaco = clamp(num(espaco.value, 4), 0, 20);
          CFG.regua = regua.checked;
          CFG.acervo = acervo.value.trim();
          salvarCfg(); d.close(); renderPrevia(); renderFolhas();
          toast('Medidas salvas.');
        },
      }, 'Salvar'))));
  d.showModal();
}

/* ---------------- impressão ---------------- */
function confirmar(titulo, texto, sim, nao) {
  return new Promise(res => {
    const d = $('#dlg');
    d.replaceChildren(h('form', { method: 'dialog', class: 'dlg-in' }, h('h2', null, titulo), h('p', null, texto),
      h('div', { class: 'acoes' }, h('button', { value: 'nao', class: 'ghost' }, nao), h('button', { value: 'sim', class: 'primary' }, sim))));
    d.returnValue = '';
    d.addEventListener('close', () => res(d.returnValue === 'sim'), { once: true });
    d.showModal();
  });
}
function navegador() {
  const u = navigator.userAgent;
  return /Firefox\//.test(u) ? 'firefox' : /Edg\//.test(u) ? 'edge' : /Chrome\//.test(u) ? 'chrome' : /Safari\//.test(u) ? 'safari' : 'outro';
}
function avisoImpressao(orient, depois) {
  const d = $('#dlg');
  const nav = navegador();
  const passos = {
    firefox: ['Destino: sua impressora (ou “Salvar como PDF”).', `Orientação: ${orient}.`, 'Em “Mais configurações”: Tamanho do papel A4, Escala “100%” (não “Ajustar à largura da página”), Margens “Nenhuma”.', 'Desmarque “Imprimir cabeçalhos e rodapés”.'],
    chrome: ['Destino: sua impressora (ou “Salvar como PDF”).', 'Em “Mais definições”: Tamanho do papel A4, Escala “Padrão” (100%), Margens “Nenhuma”.', 'Desmarque “Cabeçalhos e rodapés” e marque “Gráficos de plano de fundo”.'],
  };
  const lista = passos[nav === 'edge' ? 'chrome' : nav] || ['Papel A4, escala 100% (tamanho real), sem margens, sem cabeçalho e rodapé, imprimindo as cores de fundo.'];
  d.replaceChildren(h('form', { method: 'dialog', class: 'dlg-in' },
    h('h2', null, 'Para sair nas medidas certas'),
    h('p', null, 'Na janela de impressão que vai abrir:'),
    h('ol', null, lista.map(x => h('li', null, x))),
    h('p', { class: 'aviso' }, h('b', null, 'Confira com uma régua'), ' a barra de 5 cm no pé da folha antes de recortar. ', 'Na impressora, escolha papel “fosco” ou “etiqueta” se tiver a opção. Papel adesivo A4 comum serve; deixe a tinta secar uns minutos.'),
    h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'nao-mostrar' }), h('span', null, 'Não mostrar de novo')),
    h('div', { class: 'acoes' }, h('button', { value: 'nao', class: 'ghost' }, 'Cancelar'), h('button', { value: 'sim', class: 'primary' }, 'Abrir a impressão'))));
  d.returnValue = '';
  d.addEventListener('close', () => {
    if ($('#nao-mostrar', d) && $('#nao-mostrar', d).checked) { CFG.avisoImpressao = false; salvarCfg(); }
    if (d.returnValue === 'sim') setTimeout(depois, 80);
  }, { once: true });
  d.showModal();
}
function imprimir(orient) {
  $('#page-size').textContent = `@page { size: A4 ${orient === 'horizontal' ? 'landscape' : 'portrait'}; margin: 0; }`;
  const vai = () => esperarFontes().then(() => window.print());
  if (CFG.avisoImpressao) avisoImpressao(orient, vai); else vai();
}

/* ---------------- exemplo ---------------- */
const EXEMPLO_FICHA = {
  app: 'acervo-vhs-ficha', versao: 1, codigo: 'VHS-0042', titulo: 'Festa junina da escola', tipo: 'mista', formato: 'VHS', sistema: 'PAL-M', velocidade: 'EP/SLP', duracao: 21540,
  gravacao: { texto: 'jun/1996' }, acesso: 'familia', acessoNome: 'Família',
  digitalizacao: { status: 'Concluído', data: '2026-11-20', videocassete: 'Samsung SV-300W' },
  arquivos: [{ nome: 'VHS-0042 Festa junina.mkv', papel: 'matriz', sha256: '9f2c1e7a55b04d1f8a3e6c2b7d9e0f1a2b3c4d5e6f708192a3b4c5d6e7f80912' }],
  trechos: [
    { inicio: 0, tipo: 'caseira', titulo: 'Quadrilha da 3ª série', pessoas: 'Turma da tia Rosa', local: 'Pátio da escola' },
    { inicio: 1312, tipo: 'caseira', titulo: 'Barraca de pescaria', pessoas: 'Pai, Bruno' },
    { inicio: 2405, tipo: 'caseira', titulo: 'Casamento caipira' },
    { inicio: 3620, tipo: 'tv', titulo: 'Jornal local (cobertura do São João)', canal: 'TV local' },
    { inicio: 4890, tipo: 'clipe', artista: 'Banda Exemplo', musica: 'Forró do Arquivo', ano: '1996', canal: 'TV local' },
    { inicio: 5102, tipo: 'tv', titulo: 'Comerciais da época', canal: 'TV local' },
    { inicio: 5466, tipo: 'caseira', titulo: 'Fogueira em casa', pessoas: 'Família toda', data: '1996-06-23' },
    { inicio: 7210, tipo: 'tv', titulo: 'Desenho da manhã (gravado por cima)', canal: 'TV aberta' },
  ],
};
function carregarExemplo() {
  const d = deFicha(EXEMPLO_FICHA, 'exemplo');
  const ex = FITAS.find(f => f.codigo === d.codigo);
  if (ex) { ATUAL = ex.id; } else {
    const f = normalizarFita(fitaEmBranco(Object.assign(d, { nota: 'Não regravar', copias: { face: 1, lombada: 1, tombo: 1, cartao: 1 } })));
    FITAS.push(f); ATUAL = f.id;
  }
  salvarFitas(); renderTudo();
}

/* ===================================================================
   ENCARTE DE VINIL
   =================================================================== */
const RE_LADO = /^(?:LADO|SIDE)\s+([A-H]|[1-8]|UM|DOIS|TR[ÊE]S|QUATRO|ONE|TWO|THREE|FOUR)\s*[:\-–—]?$/i;
const RE_CRED = /^(composi[çc][ãa]o|composta por|letra(?: e m[uú]sica)?|m[uú]sica e letra|m[uú]sica|autor(?:es|a)?|written by|words and music|lyrics by|music by)\s*[:\-–]/i;
const LADO_LETRA = { UM: 'A', DOIS: 'B', 'TRÊS': 'C', TRES: 'C', QUATRO: 'D', ONE: 'A', TWO: 'B', THREE: 'C', FOUR: 'D' };
function ehCaixaAlta(s) {
  const letras = s.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  return letras.length >= 2 && letras === letras.toLocaleUpperCase('pt-BR') && letras !== letras.toLocaleLowerCase('pt-BR');
}
function lerLetras(texto) {
  const lados = [];
  let lado = null, musica = null, estrofe = null, branco = true;
  const novoLado = nome => { lado = { nome, musicas: [] }; lados.push(lado); musica = null; estrofe = null; };
  const novaMusica = nome => { if (!lado) novoLado(''); musica = { nome, cred: [], estrofes: [] }; lado.musicas.push(musica); estrofe = null; };
  for (const bruta of String(texto || '').replace(/\r/g, '').split('\n')) {
    const l = bruta.trim();
    if (!l) { branco = true; estrofe = null; continue; }
    if (/^EX:?$/i.test(l) && !lados.length) { branco = true; continue; }
    const mLado = RE_LADO.exec(l);
    if (mLado) { novoLado((/^SIDE/i.test(l) ? 'Side ' : 'Lado ') + mLado[1].toLocaleUpperCase('pt-BR')); branco = true; continue; }
    const forcado = /^#\s*(.+)$/.exec(l);
    if (forcado || (ehCaixaAlta(l) && l.length <= 80 && (branco || !estrofe))) {
      novaMusica((forcado ? forcado[1] : l).replace(/^\d+\s*[.)-]\s*/, '').trim());
      branco = false; continue;
    }
    if (!musica) novaMusica('');
    if (RE_CRED.test(l) && !estrofe) { musica.cred.push(l); branco = false; continue; }
    if (!estrofe || branco) { estrofe = []; musica.estrofes.push(estrofe); }
    estrofe.push(bruta.replace(/\s+$/, '').replace(/^\s+/, ''));
    branco = false;
  }
  return lados.filter(x => x.musicas.length);
}
function numeroMusica(lp, li, mi, seq) {
  const modo = lp.num;
  if (!modo) return '';
  if (modo === 'seq') return seq + '.';
  const lado = lp.lados[li].nome;
  const m = /(?:Lado|Side)\s+(\S+)$/i.exec(lado);
  if (!m) return seq + '.';
  const letra = /^[1-8]$/.test(m[1]) ? 'ABCDEFGH'[+m[1] - 1] : (LADO_LETRA[m[1].toUpperCase()] || m[1].toUpperCase());
  return letra + (mi + 1);
}
const LP_PADRAO = { artista: '', album: '', ano: '', texto: '', fonte: 'serif', colunas: '3', tamanho: 'auto', num: 'lado', papel: 'branco', porLado: true };
let LP = Object.assign({}, LP_PADRAO, store.get('lp', {}));
function blocosMusica(m, numero) {
  const bl = [];
  const cab = [];
  if (m.nome) cab.push(h('div', { class: 'nome' }, numero ? h('span', { class: 'n' }, numero) : null, m.nome));
  for (const c of m.cred) cab.push(h('div', { class: 'cred' }, c));
  const ests = m.estrofes.map(e => h('div', { class: 'estrofe' }, e.join('\n')));
  // título e primeira estrofe juntos, para o título nunca ficar sozinho no pé da coluna
  const primeiro = h('div', { class: 'estrofe-1' }, cab, ests.shift() || null);
  bl.push(primeiro, ...ests);
  const fim = bl[bl.length - 1];
  fim.style.marginBottom = '1.1em';
  return bl;
}
function paginaEncarte(titulo, sub, n, total) {
  const pg = h('div', { class: `sheet land enc f-${LP.fonte}${LP.papel === 'creme' ? ' creme' : ''}` });
  const disco = [LP.album.trim() ? h('b', null, LP.album.trim()) : null, LP.artista.trim() ? (LP.album.trim() ? ' · ' : '') + LP.artista.trim() : null, LP.ano.trim() ? ` · ${LP.ano.trim()}` : null];
  const area = h('div', { class: 'area', style: { columnCount: LP.colunas } });
  pg.append(
    h('div', { class: 'cab' }, h('div', { class: 'lado' }, titulo || 'Letras', sub ? h('small', null, sub) : null), h('div', { class: 'disco' }, disco)),
    area,
    h('div', { class: 'rod' }, h('span', null, [LP.artista.trim(), LP.album.trim()].filter(Boolean).join(' — ')), h('span', null, total > 1 ? `${n}/${total}` : '')));
  return [pg, area];
}
function estoura(area) { return area.scrollWidth > area.clientWidth + 1 || area.scrollHeight > area.clientHeight + 1; }
function renderEncarte() {
  const box = $('#lp-folhas');
  const lados = lerLetras(LP.texto);
  LP.lados = lados;
  const nMus = lados.reduce((a, l) => a + l.musicas.length, 0);
  $('#lp-resumo').textContent = !LP.texto.trim() ? '' : !nMus ? 'Nenhuma música reconhecida ainda.'
    : lados.map(l => `${l.nome || 'Sem lado'}: ${l.musicas.length} ${l.musicas.length === 1 ? 'música' : 'músicas'} (${l.musicas.map(m => m.nome || 'sem título').join(', ')})`).join(' · ');
  box.replaceChildren();
  $('#imprimir-lp').disabled = !nMus;
  if (!nMus) { box.append(h('p', { class: 'nada' }, 'Cole as letras ao lado para ver a prévia.')); $('#lp-conta').textContent = ''; return; }
  // monta os grupos: um por lado (ou tudo junto)
  let seq = 0;
  const grupos = [];
  lados.forEach((l, li) => {
    const blocos = [];
    if (!LP.porLado && l.nome && lados.length > 1) blocos.push(h('div', { class: 'nome', style: { fontSize: '1.3em', color: 'inherit', margin: '0 0 .4em' } }, l.nome));
    l.musicas.forEach((m, mi) => { seq++; blocos.push(...blocosMusica(m, numeroMusica(LP, li, mi, seq))); });
    if (LP.porLado || !grupos.length) grupos.push({ titulo: LP.porLado ? (l.nome || 'Letras') : 'Letras', blocos });
    else grupos[0].blocos.push(...blocos);
  });
  // área de teste fora da tela, em tamanho real
  const teste = h('div', { style: { position: 'absolute', left: '-10000px', top: '0' } });
  document.body.append(teste);
  const paginas = [];
  for (const g of grupos) {
    let pt = LP.tamanho === 'auto' ? 13 : +LP.tamanho;
    const [pg, area] = paginaEncarte(g.titulo, '', 1, 1);
    teste.replaceChildren(pg);
    area.append(...g.blocos);
    if (LP.tamanho === 'auto') {
      const min = LP.porLado ? 6.5 : 8.5;
      area.style.fontSize = pt + 'pt';
      while (estoura(area) && pt > min) { pt = Math.round((pt - 0.25) * 100) / 100; area.style.fontSize = pt + 'pt'; }
    }
    // o que não coube vai para a página seguinte
    let pend = g.blocos.slice();
    let k = 0;
    while (pend.length && k < 40) {
      const [p2, a2] = paginaEncarte(g.titulo, k ? '(continuação)' : '', 0, 0);
      a2.style.fontSize = pt + 'pt';
      teste.replaceChildren(p2);
      let usados = 0;
      for (const bl of pend) {
        a2.append(bl);
        if (estoura(a2) && usados) { bl.remove(); break; }
        usados++;
      }
      pend = pend.slice(usados);
      paginas.push({ titulo: g.titulo, cont: k > 0, pt, blocos: [...a2.children] });
      k++;
    }
  }
  teste.remove();
  const larg = Math.min(560, Math.max(300, (box.clientWidth - 22) / (paginas.length > 1 && box.clientWidth > 1000 ? 2 : 1)));
  paginas.forEach((p, i) => {
    const [pg, area] = paginaEncarte(p.titulo, p.cont ? '(continuação)' : '', i + 1, paginas.length);
    area.style.fontSize = p.pt + 'pt';
    area.append(...p.blocos);
    box.append(embrulhar(pg, larg, `Folha ${i + 1} · letra ${String(p.pt).replace('.', ',')} pt`));
  });
  $('#lp-conta').textContent = `(${paginas.length} ${paginas.length === 1 ? 'folha' : 'folhas'})`;
}
const repintarLP = debounce(() => { store.set('lp', Object.assign({}, LP, { lados: undefined })); renderEncarte(); }, 250);
const LP_EXEMPLO = `LADO A
1. ESTRADA DE TERRA
Composição: Banda Exemplo
Saí de casa antes do sol
com a poeira dobrando a esquina
o rádio pegava uma estação só
e a estação só tocava saudade

Estrada de terra, me leva de volta
pro tempo em que a fita rodava
estrada de terra, me deixa na porta
de quem ainda me espera acordada

LUZ DE TUBO
A televisão esquentava devagar
e a gente esperava a imagem chegar
um chiado, um rosto, uma canção
e o mundo inteiro cabia na sala

LADO B
FITA GASTA
Quem gravou por cima do nosso verão?
sobrou um pedaço, um riso, uma mão
mas eu lembro do resto, eu lembro do resto
a memória rebobina sem botão

(rebobina, rebobina)

ÚLTIMA FAIXA
E quando a agulha chegar no fim
deixa o chiado tocar mais um pouco
é nesse silêncio que mora o disco
é nesse silêncio que mora a gente`;
function initEncarte() {
  const liga = (id, key, ev = 'input', get = el => el.value) => {
    const el = $('#' + id);
    if (el.type === 'checkbox') el.checked = !!LP[key]; else el.value = LP[key];
    el.addEventListener(ev, () => { LP[key] = el.type === 'checkbox' ? el.checked : get(el); repintarLP(); });
  };
  liga('lp-artista', 'artista'); liga('lp-album', 'album'); liga('lp-ano', 'ano'); liga('lp-texto', 'texto');
  liga('lp-fonte', 'fonte', 'change'); liga('lp-colunas', 'colunas', 'change'); liga('lp-tamanho', 'tamanho', 'change');
  liga('lp-num', 'num', 'change'); liga('lp-papel', 'papel', 'change'); liga('lp-porlado', 'porLado', 'change');
  $('#lp-exemplo').onclick = () => {
    LP.texto = LP_EXEMPLO; LP.artista = 'Banda Exemplo'; LP.album = 'Disco de Teste'; LP.ano = '1987';
    $('#lp-texto').value = LP.texto; $('#lp-artista').value = LP.artista; $('#lp-album').value = LP.album; $('#lp-ano').value = LP.ano;
    repintarLP();
  };
  $('#lp-limpar').onclick = async () => {
    if (LP.texto.trim() && !(await confirmar('Limpar o encarte?', 'As letras e os dados do disco saem desta tela.', 'Limpar', 'Cancelar'))) return;
    Object.assign(LP, { texto: '', artista: '', album: '', ano: '' });
    ['lp-texto', 'lp-artista', 'lp-album', 'lp-ano'].forEach(id => { $('#' + id).value = ''; });
    repintarLP();
  };
  $('#imprimir-lp').onclick = () => imprimir('horizontal');
}

/* ===================================================================
   ajuda, abas, início
   =================================================================== */
function ajuda() {
  const d = $('#dlg');
  d.replaceChildren(h('form', { method: 'dialog', class: 'dlg-in' },
    h('h2', null, 'Como usar'),
    h('p', null, h('b', null, 'Etiquetas VHS'), ' — feitas para trabalhar com o Acervo e o Catalogar_VHS.bat, mas também dá para digitar tudo à mão.'),
    h('ol', null,
      h('li', null, 'Importe a ficha que o Acervo exporta (', h('code', null, 'VHS-0007.acervo.json'), '), a análise do .bat (', h('code', null, 'VHS-0007.vhs.json'), ': vêm os tempos dos pontos onde a gravação muda, é só escrever o que tem em cada um), o ', h('code', null, '.json'), ' da pasta do pacote ou um backup inteiro do Acervo.'),
      h('li', null, 'Revise o texto. O que você mudar aqui fica só nas etiquetas; a ficha do Acervo continua igual.'),
      h('li', null, 'Escolha o visual e quantas cópias de cada etiqueta. Marque na lista quais fitas vão para a impressão: elas são encaixadas juntas para gastar menos papel.'),
      h('li', null, 'Em ', h('b', null, 'Medidas e corte'), ', confira o tamanho com uma fita sua.'),
      h('li', null, 'Imprima em papel adesivo A4 em tamanho real e confira a régua de 5 cm antes de recortar.')),
    h('p', null, h('b', null, 'Encarte de vinil'), ' — cole as letras com os lados (LADO A) e os títulos em caixa alta. A letra diminui sozinha para caber uma folha por lado; o que não couber continua na folha seguinte.'),
    h('p', { class: 'muted small' }, 'Tudo fica salvo só neste navegador. Música no Papel ' + VERSAO + '.'),
    h('div', { class: 'acoes' }, h('button', { class: 'primary' }, 'Entendi'))));
  d.showModal();
}
function trocarAba(aba) {
  document.body.dataset.tab = aba;
  $('#tab-vhs').setAttribute('aria-selected', String(aba === 'vhs'));
  $('#tab-lp').setAttribute('aria-selected', String(aba === 'lp'));
  $('#pane-vhs').hidden = aba !== 'vhs';
  $('#pane-lp').hidden = aba !== 'lp';
  $('#page-size').textContent = `@page { size: A4 ${aba === 'lp' ? 'landscape' : 'portrait'}; margin: 0; }`;
  store.set('aba', aba);
  if (aba === 'lp') renderEncarte(); else { renderPrevia(); renderFolhas(); }
}
function init() {
  const drop = $('#drop');
  const input = $('#importar');
  input.addEventListener('change', () => { if (input.files.length) importarArquivos([...input.files]); input.value = ''; });
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); });
  for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) importarArquivos([...e.dataTransfer.files]); });
  // soltar em qualquer lugar da aba também funciona
  document.addEventListener('dragover', e => { if (document.body.dataset.tab === 'vhs') e.preventDefault(); });
  document.addEventListener('drop', e => { if (document.body.dataset.tab === 'vhs' && !drop.contains(e.target)) { e.preventDefault(); if (e.dataTransfer.files.length) importarArquivos([...e.dataTransfer.files]); } });
  $('#nova-fita').onclick = () => { const f = normalizarFita(fitaEmBranco({ codigo: proximoCodigo() })); FITAS.push(f); ATUAL = f.id; salvarFitas(); renderTudo(); $('#e-titulo') && $('#e-titulo').focus(); };
  $('#exemplo').onclick = carregarExemplo;
  $('#sel-todas').onclick = () => { FITAS.forEach(f => { f.imprimir = true; }); salvarFitas(); renderLista(); renderFolhas(); };
  $('#sel-nenhuma').onclick = () => { FITAS.forEach(f => { f.imprimir = false; }); salvarFitas(); renderLista(); renderFolhas(); };
  $$('[data-pv]').forEach(b => { b.onclick = () => { PREVIA = b.dataset.pv; store.set('previa', PREVIA); renderPrevia(); }; });
  $('#btn-medidas').onclick = dlgMedidas;
  $('#imprimir-vhs').onclick = () => imprimir('vertical');
  $('#btn-ajuda').onclick = ajuda;
  $('#tab-vhs').onclick = () => trocarAba('vhs');
  $('#tab-lp').onclick = () => trocarAba('lp');
  $('.tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const outra = document.body.dataset.tab === 'vhs' ? 'lp' : 'vhs';
    trocarAba(outra); $('#tab-' + outra).focus();
  });
  window.addEventListener('afterprint', () => { $('#page-size').textContent = `@page { size: A4 ${document.body.dataset.tab === 'lp' ? 'landscape' : 'portrait'}; margin: 0; }`; });
  window.addEventListener('resize', debounce(() => { if (document.body.dataset.tab === 'lp') renderEncarte(); else { renderPrevia(); renderFolhas(); } }, 200));
  initEncarte();
  renderLista(); renderEditor();
  esperarFontes().then(() => trocarAba(store.get('aba', 'vhs') === 'lp' ? 'lp' : 'vhs'));
}
init();
