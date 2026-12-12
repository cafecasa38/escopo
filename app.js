import { db } from './db.js';
import { GRUPOS, TOOLS, byId, doGrupo, ROTEIROS } from './ferramentas.js';
import { resultado, esc, ic, colLabel } from './render.js';
import { createSync } from './sync.js';
import { firebaseConfig } from './firebase-config.js';

/* =========================================================================
   Utilidades
   ========================================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const quando = (ts) => {
  const d = new Date(ts), hoje = new Date();
  if (d.toDateString() === hoje.toDateString()) return `hoje, ${hhmm(ts)}`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
};
const clone = (o) => JSON.parse(JSON.stringify(o ?? {}));
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* =========================================================================
   Estado
   ========================================================================= */
const S = { casos: [], tombstones: [] };
let sync = null;
let syncState = { status: 'off' };
async function load() {
  S.casos = (await db.all('casos')) || [];
  S.tombstones = (await db.all('tombstones')) || [];
  // Exclusões com mais de 90 dias já não importam para nenhum aparelho.
  const velho = Date.now() - 90 * 86400000;
  for (const t of S.tombstones.filter((x) => x.u < velho)) await db.del('tombstones', t.id);
  S.tombstones = S.tombstones.filter((x) => x.u >= velho);
}
const tombKey = (id) => `casos~${id}`;
async function dropTombstone(id) {
  const k = tombKey(id);
  if (!S.tombstones.some((t) => t.id === k)) return;
  S.tombstones = S.tombstones.filter((t) => t.id !== k);
  await db.del('tombstones', k);
}
// remoto = true quando a mudança veio da nuvem: mantém a hora original e não reenvia.
async function saveCaso(c, remoto = false) {
  if (!remoto) c.updatedAt = Date.now();
  const i = S.casos.findIndex((x) => x.id === c.id);
  if (i >= 0) S.casos[i] = c; else S.casos.push(c);
  try { await db.put('casos', c); await dropTombstone(c.id); } catch (e) { console.error(e); toast('Erro ao gravar. Faça um backup em Dados.'); }
  if (!remoto) sync?.track('casos', c.id);
}
async function removeCaso(id, remoto = false) {
  S.casos = S.casos.filter((x) => x.id !== id);
  try {
    await db.del('casos', id);
    if (remoto) await dropTombstone(id);
    else {
      const t = { id: tombKey(id), i: id, u: Date.now() };
      S.tombstones = S.tombstones.filter((x) => x.id !== t.id).concat(t);
      await db.put('tombstones', t);
    }
  } catch (e) { console.error(e); toast('Erro ao apagar.'); }
  if (!remoto) sync?.track('casos', id);
}

/* ---------- Ponte com a sincronização ---------- */
const entryOf = (c) => ({ s: 'casos', i: c.id, u: c.updatedAt || c.createdAt || 0, d: false, v: c });
const syncHooks = {
  localEntries: () => [...S.casos.map(entryOf), ...S.tombstones.map((t) => ({ s: 'casos', i: t.i, u: t.u, d: true, v: null }))],
  localEntry: (s, i) => {
    if (s !== 'casos') return null;
    const c = S.casos.find((x) => x.id === i);
    if (c) return entryOf(c);
    const t = S.tombstones.find((x) => x.id === tombKey(i));
    return t ? { s, i, u: t.u, d: true, v: null } : null;
  },
  apply: async (entries) => {
    let mexeuNoAberto = false;
    for (const e of entries) {
      if (e.s !== 'casos') continue;
      if (ED && ED.caso.id === e.i) mexeuNoAberto = true;
      if (e.d) await removeCaso(e.i, true);
      else await saveCaso({ ...e.v, id: e.i, updatedAt: e.u }, true);
    }
    // O caso aberto no editor não é redesenhado (para não atrapalhar a digitação).
    if (!ED) render();
    else if (mexeuNoAberto) toast('Este caso foi alterado em outro aparelho. Reabra para ver a versão nova.');
  },
  clearTombstone: (s, i) => { dropTombstone(i); },
  onChange: (st) => {
    syncState = st;
    pintarSync();
    if (current === 'dados' && !$('#main form[data-form="sync-login"] input:focus')) render();
  },
};

const SYNC_LABEL = {
  loading: ['Conectando…', 'busy'], signedOut: ['Sincronização desligada: entrar', 'idle'], syncing: ['Sincronizando…', 'busy'],
  ok: ['Sincronizado', 'ok'], offline: ['Sem internet · salvo neste aparelho', 'idle'], error: ['Erro de sincronização', 'err'],
  unavailable: ['Sincronização indisponível', 'err'],
};
function pintarSync() {
  const el = $('#sync-badge');
  if (!el) return;
  const lbl = SYNC_LABEL[syncState.status];
  el.hidden = !lbl;
  if (lbl) { el.dataset.kind = lbl[1]; el.innerHTML = `<i aria-hidden="true"></i>${esc(lbl[0])}`; }
  const nota = $('.side-note');
  if (nota) nota.hidden = !!lbl;
}
const casosDe = (toolId) => S.casos.filter((c) => c.tool === toolId).sort((a, b) => b.updatedAt - a.updatedAt);
const projetos = () => [...new Set(S.casos.map((c) => (c.projeto || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

function novoCaso(t, base) {
  const dados = base ? clone(base) : clone(t.form.modelo || {});
  return { id: uid(), tool: t.id, titulo: '', projeto: '', dados, createdAt: Date.now(), updatedAt: Date.now() };
}

/* =========================================================================
   Peças comuns
   ========================================================================= */
const grupoDe = (t) => GRUPOS.find((g) => g.n === t.grupo);
const fonte = (t) => (t.extra ? '<span class="pill extra">Extra, fora do guia</span>' : `<span class="pill">Guia, p. ${t.pag}</span>`);
const toolLink = (t, cls = '') => `<a class="${cls}" href="#/f/${t.id}">${esc(t.nome)}</a>`;

function emptyState(titulo, texto, acao = '') {
  return `<div class="empty"><h3>${esc(titulo)}</h3><p>${texto}</p>${acao}</div>`;
}

/* =========================================================================
   Início
   ========================================================================= */
function viewInicio() {
  const recentes = [...S.casos].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  return `
  <header class="view-head home-head">
    <h1>Escolha a ferramenta certa para o problema que está na sua mesa.</h1>
    <p class="sub">${TOOLS.length} ferramentas de gestão em seis etapas, do diagnóstico à medição. Cada uma tem guia, exemplo de gestão militar e pública e espaço para registrar o seu caso.</p>
    <label class="finder">${ic('search', 20)}<span class="sr">Buscar ferramenta</span>
      <input type="search" id="busca" autocomplete="off" placeholder="Descreva a situação: fila, prazo, prioridade, risco, retrabalho…">
    </label>
    <div id="busca-res" class="busca-res" hidden></div>
  </header>

  <div class="home-grid">
    <section class="sumario" aria-labelledby="sum-h">
      <h2 id="sum-h">Sumário</h2>
      <div class="sum-cols">
        ${GRUPOS.map((g) => `
          <div class="sum-g">
            <h3><span class="gn">${g.n}</span><a href="#/g/${g.n}">${esc(g.nome)}</a></h3>
            <ul>${doGrupo(g.n).map((t) => `<li><a href="#/f/${t.id}"><span>${esc(t.nome)}</span><em>${t.extra ? 'extra' : t.pag}</em></a></li>`).join('')}</ul>
          </div>`).join('')}
      </div>
    </section>

    <aside class="home-side">
      <section>
        <h2>Roteiros prontos</h2>
        <p class="muted small">Sequências que costumam funcionar juntas.</p>
        <ol class="roteiros">${ROTEIROS.map((r) => `<li><strong>${esc(r.nome)}</strong><span class="rot">${r.ids.map((id) => toolLink(byId[id])).join(`<span class="sep" aria-hidden="true">${ic('arrow', 14)}</span>`)}</span></li>`).join('')}</ol>
      </section>
      <section>
        <div class="card-head"><h2>Continuar</h2>${S.casos.length ? '<a class="link" href="#/casos">Todos os casos</a>' : ''}</div>
        ${recentes.length ? `<ul class="recentes">${recentes.map((c) => `<li><a href="#/f/${c.tool}/casos/${c.id}"><strong>${esc(c.titulo || 'Sem título')}</strong><span>${esc(byId[c.tool]?.nome || '')} · ${quando(c.updatedAt)}</span></a></li>`).join('')}</ul>`
    : '<p class="muted small">Seus casos aparecem aqui. Abra uma ferramenta e use a aba "Meus casos" para começar, ou parta de um exemplo.</p>'}
      </section>
    </aside>
  </div>`;
}

function buscar(q) {
  const box = $('#busca-res');
  const termos = semAcento(q).split(/\s+/).filter((x) => x.length > 1);
  if (!termos.length) { box.hidden = true; box.innerHTML = ''; return; }
  const pontua = (t) => {
    const nome = semAcento(t.nome), corpo = semAcento([t.resumo, t.oque, ...(t.quando || []), grupoDe(t).nome].join(' '));
    const hits = termos.filter((w) => nome.includes(w) || corpo.includes(w)).length;
    return hits * 10 + termos.reduce((a, w) => a + (nome.includes(w) ? 5 : 0) + (corpo.includes(w) ? 1 : 0), 0);
  };
  const res = TOOLS.map((t) => ({ t, p: pontua(t) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p).slice(0, 6);
  box.hidden = false;
  box.innerHTML = res.length
    ? `<ul>${res.map(({ t }) => `<li><a href="#/f/${t.id}"><strong>${esc(t.nome)}</strong><span>${esc(t.resumo)}</span><em>${esc(grupoDe(t).curto)}</em></a></li>`).join('')}</ul>`
    : '<p class="muted small">Nenhuma ferramenta encontrada. Tente outra palavra, como "causa", "prazo" ou "prioridade".</p>';
}

/* =========================================================================
   Ferramenta: abas do grupo + Guia / Exemplo / Meus casos
   ========================================================================= */
function toolTabs(t) {
  const g = grupoDe(t);
  return `<nav class="tool-tabs" aria-label="Ferramentas de ${esc(g.nome)}">
    <span class="tt-g"><span class="gn">${g.n}</span>${esc(g.nome)}</span>
    <div class="tt-list">${doGrupo(g.n).map((x) => `<a href="#/f/${x.id}" class="${x.id === t.id ? 'on' : ''}${x.extra ? ' ex' : ''}"${x.id === t.id ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')}</div>
  </nav>`;
}

function viewTool(t, sub, casoId) {
  const n = casosDe(t.id).length;
  const subs = [['guia', 'Guia'], ['exemplo', 'Exemplo'], ['casos', `Meus casos${n ? ` <b>${n}</b>` : ''}`]];
  let corpo;
  if (sub === 'exemplo') corpo = viewExemplo(t);
  else if (sub === 'casos') corpo = casoId ? viewEditor(t, casoId) : viewListaCasos(t);
  else corpo = viewGuia(t);
  return `${toolTabs(t)}
  <header class="view-head tool-head">
    <div class="th-top"><h1>${esc(t.nome)}</h1>${fonte(t)}</div>
    <p class="sub">${esc(t.resumo)}</p>
  </header>
  <nav class="tabs" aria-label="Seções da ferramenta">${subs.map(([k, l]) => `<a href="#/f/${t.id}/${k}" class="${sub === k ? 'on' : ''}"${sub === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  ${corpo}`;
}

function viewGuia(t) {
  return `<div class="guia">
    <article class="guia-main">
      <section><h2>O que é</h2><p class="lead">${esc(t.oque)}</p></section>
      <section><h2>Quando usar</h2><ul class="items">${t.quando.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section><h2>Passo a passo</h2><ol class="passos">${t.passos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>
      ${t.legenda ? `<p class="nota">${esc(t.legenda)}</p>` : ''}
    </article>
    <aside class="guia-side">
      <div class="cta-box">
        <a class="btn primary big" href="#/f/${t.id}/casos/novo">${ic('plus')}Preencher meu caso</a>
        <a class="btn" href="#/f/${t.id}/exemplo">Ver o exemplo</a>
      </div>
      <section><h3>Dicas</h3><ul class="items">${t.dicas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section><h3>Cuidado com</h3><ul class="items warn">${t.cuidados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section><h3>Combina com</h3><ul class="combina">${t.combina.map((id) => byId[id]).filter(Boolean).map((x) => `<li><a href="#/f/${x.id}">${esc(x.nome)}<span>${esc(grupoDe(x).curto)}</span></a></li>`).join('')}</ul></section>
    </aside>
  </div>`;
}

function viewExemplo(t) {
  const e = t.exemplo;
  return `<div class="exemplo">
    <div class="ex-head">
      <div><h2>${esc(e.titulo)}</h2><p class="muted">${esc(e.contexto)}</p></div>
      <div class="row no-print">
        <button class="btn primary" data-act="usar-exemplo">${ic('copy')}Usar como ponto de partida</button>
        <button class="btn ghost" data-act="imprimir">${ic('print')}Imprimir</button>
      </div>
    </div>
    <div class="resultado">${resultado(t, e.dados)}</div>
    <p class="muted small ex-nota">Exemplo ilustrativo, com nomes e números fictícios.</p>
  </div>`;
}

function viewListaCasos(t) {
  const lista = casosDe(t.id);
  if (!lista.length) {
    return emptyState('Nenhum caso ainda', `Registre aqui a sua aplicação de <strong>${esc(t.nome)}</strong>. Os dados ficam só neste computador.`,
      `<div class="row"><a class="btn primary" href="#/f/${t.id}/casos/novo">${ic('plus')}Novo caso</a><button class="btn" data-act="usar-exemplo">${ic('copy')}Começar pelo exemplo</button></div>`);
  }
  return `<div class="row lista-acoes"><a class="btn primary" href="#/f/${t.id}/casos/novo">${ic('plus')}Novo caso</a><button class="btn ghost" data-act="usar-exemplo">${ic('copy')}Começar pelo exemplo</button></div>
  <ul class="casos-lista">${lista.map((c) => `<li><a href="#/f/${t.id}/casos/${c.id}"><strong>${esc(c.titulo || 'Sem título')}</strong><span>${c.projeto ? `${esc(c.projeto)} · ` : ''}atualizado ${quando(c.updatedAt)}</span></a></li>`).join('')}</ul>`;
}

/* ---------- Editor ---------- */
let ED = null; // { caso, t }
let saveTimer, resTimer;

function campoInput(c, v) {
  const val = esc(v ?? '');
  if (c.t === 'longo') return `<label class="field wide"><span>${esc(c.r)}</span><textarea data-c="${c.k}" rows="3" placeholder="${esc(c.d || 'Um item por linha')}">${val}</textarea></label>`;
  if (c.t === 'num') return `<label class="field"><span>${esc(c.r)}</span><input type="number" step="any" inputmode="decimal" data-c="${c.k}" value="${val}" placeholder="${esc(c.d || '')}"></label>`;
  return `<label class="field"><span>${esc(c.r)}</span><input type="text" data-c="${c.k}" value="${val}" placeholder="${esc(c.d || '')}"></label>`;
}

function cellInput(col, v, i) {
  const a = `data-l="${i}" data-k="${col.k}" aria-label="${esc(col.r)}, linha ${i + 1}"`;
  const val = v ?? '';
  if (col.t === 'escala' || col.t === 'escala10') {
    const max = col.t === 'escala' ? 5 : 10;
    return `<select ${a}><option value=""></option>${Array.from({ length: max }, (_, k) => k + 1).map((n) => `<option${String(val) === String(n) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  }
  if (col.t === 'opcao') return `<select ${a}><option value=""></option>${col.o.map((o) => `<option${String(val) === String(o) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (col.t === 'num') return `<input type="number" step="any" inputmode="decimal" ${a} value="${esc(val)}">`;
  if (col.t === 'data') return `<input type="date" ${a} value="${esc(val)}">`;
  return `<input type="text" ${a} value="${esc(val)}">`;
}

function tabelaEditor(t, d) {
  const cols = t.form.cols;
  if (!d.linhas?.length) d.linhas = [{}, {}, {}];
  const tpl = cols.map((c) => `${c.w || (['texto', 'data'].includes(c.t) ? 1.4 : 0.7)}fr`).join(' ');
  return `<div class="ed-tbl" style="--tpl:${tpl} 40px">
    <div class="ed-row ed-h">${cols.map((c) => `<span data-rk="${c.rk || ''}">${esc(colLabel(c, d.campos))}</span>`).join('')}<span></span></div>
    ${d.linhas.map((l, i) => `<div class="ed-row">${cols.map((c) => cellInput(c, l[c.k], i)).join('')}<button class="icon-btn" data-act="del-linha" data-i="${i}" aria-label="Remover linha ${i + 1}" title="Remover linha">${ic('x', 16)}</button></div>`).join('')}
  </div>
  <button class="btn sm ghost add-row" data-act="add-linha">${ic('plus', 16)}Adicionar linha</button>`;
}

function viewEditor(t, casoId) {
  if (casoId === 'novo') return '';
  const caso = S.casos.find((c) => c.id === casoId);
  if (!caso) return emptyState('Caso não encontrado', 'Ele pode ter sido apagado.', `<a class="btn" href="#/f/${t.id}/casos">Voltar à lista</a>`);
  ED = { caso, t };
  const d = caso.dados;
  d.campos = d.campos || {}; d.quads = d.quads || {};
  const f = t.form;
  return `<div class="editor">
    <div class="ed-form no-print">
      <div class="ed-meta">
        <label class="field ed-title"><span>Título do caso</span><input type="text" data-meta="titulo" value="${esc(caso.titulo)}" placeholder="Ex.: ${esc(t.exemplo.titulo)}"></label>
        <label class="field"><span>Projeto ou OM <small class="muted">(opcional, agrupa casos)</small></span><input type="text" data-meta="projeto" list="lista-projetos" value="${esc(caso.projeto)}"><datalist id="lista-projetos">${projetos().map((p) => `<option value="${esc(p)}">`).join('')}</datalist></label>
      </div>
      ${f.campos ? `<fieldset class="ed-campos${f.camposEmPares ? ' pares' : ''}"><legend>${f.camposEmPares ? 'Critérios e pesos' : 'Informações'}</legend>${f.campos.map((c) => campoInput(c, d.campos[c.k])).join('')}</fieldset>` : ''}
      ${f.quads ? `<fieldset class="ed-quads" style="--n:${Math.min(f.quads.length, f.quads.length === 4 ? 2 : 3)}"><legend>Preencha cada área · um item por linha</legend>${f.quads.map((q) => `<label class="field"><span>${esc(q.r)}</span><textarea data-q="${q.k}" rows="4" placeholder="${esc(q.d || 'Um item por linha')}">${esc(d.quads[q.k] || '')}</textarea></label>`).join('')}</fieldset>` : ''}
      ${f.cols ? `<fieldset class="ed-linhas"><legend>Tabela</legend>${t.legenda ? `<p class="nota">${esc(t.legenda)}</p>` : ''}<div id="ed-tbl">${tabelaEditor(t, d)}</div></fieldset>` : ''}
    </div>
    <section class="ed-res print-area" aria-labelledby="res-h">
      <div class="res-head"><h2 id="res-h">Resultado</h2><p class="print-only">${esc(caso.titulo || t.nome)}${caso.projeto ? ` · ${esc(caso.projeto)}` : ''}</p></div>
      <div class="resultado" id="resultado">${resultado(t, d)}</div>
    </section>
    <div class="ed-bar no-print">
      <span class="salvo" id="salvo" aria-live="polite">Salvo ${quando(caso.updatedAt)}</span>
      <div class="row">
        <button class="btn ghost" data-act="excluir">${ic('trash', 16)}Excluir</button>
        <button class="btn ghost" data-act="duplicar">${ic('copy', 16)}Duplicar</button>
        <button class="btn ghost" data-act="imprimir">${ic('print', 16)}Imprimir</button>
        <a class="btn primary" href="#/f/${t.id}/casos" data-act="concluir">${ic('check', 16)}Concluir</a>
      </div>
    </div>
  </div>`;
}

function agendarSalvar() {
  $('#salvo').textContent = 'Salvando…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    if (!ED) return;
    await saveCaso(ED.caso);
    const el = $('#salvo'); if (el) el.textContent = `Salvo às ${hhmm(ED.caso.updatedAt)}`;
  }, 450);
  clearTimeout(resTimer);
  resTimer = setTimeout(() => { const r = $('#resultado'); if (r && ED) r.innerHTML = resultado(ED.t, ED.caso.dados); }, 160);
}
async function salvarJa() {
  if (!ED) return;
  clearTimeout(saveTimer);
  await saveCaso(ED.caso);
}

function onEditorInput(e) {
  if (!ED) return;
  const el = e.target, d = ED.caso.dados;
  if (el.dataset.meta) ED.caso[el.dataset.meta] = el.value;
  else if (el.dataset.c) {
    d.campos[el.dataset.c] = el.value;
    if (ED.t.form.camposEmPares) $$('[data-rk]').forEach((s) => { const col = ED.t.form.cols.find((c) => c.rk === s.dataset.rk); if (col) s.textContent = colLabel(col, d.campos); });
  } else if (el.dataset.q) d.quads[el.dataset.q] = el.value;
  else if (el.dataset.l != null && el.dataset.k) { const i = +el.dataset.l; d.linhas[i] = d.linhas[i] || {}; d.linhas[i][el.dataset.k] = el.value; }
  else return;
  agendarSalvar();
}

function redesenharTabela() {
  const box = $('#ed-tbl');
  if (box && ED) box.innerHTML = tabelaEditor(ED.t, ED.caso.dados);
  agendarSalvar();
}

/* =========================================================================
   Meus casos (todos)
   ========================================================================= */
let filtro = { projeto: '', texto: '' };
function viewCasos() {
  const ps = projetos();
  const lista = [...S.casos].filter((c) => (!filtro.projeto || (c.projeto || '') === filtro.projeto)
    && (!filtro.texto || semAcento(`${c.titulo} ${byId[c.tool]?.nome} ${c.projeto}`).includes(semAcento(filtro.texto))))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return `<header class="view-head"><h1>Meus casos</h1><p class="sub">Tudo o que você preencheu, de todas as ferramentas. Use o campo "Projeto ou OM" para agrupar casos do mesmo trabalho.</p></header>
  ${S.casos.length ? `<div class="filtros">
    <label class="field"><span>Buscar</span><input type="search" id="f-texto" value="${esc(filtro.texto)}" placeholder="Título, ferramenta ou projeto"></label>
    <label class="field"><span>Projeto</span><select id="f-projeto"><option value="">Todos</option>${ps.map((p) => `<option${p === filtro.projeto ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
  </div>
  <div class="tbl-wrap"><table class="tbl casos-tbl"><thead><tr><th>Caso</th><th>Ferramenta</th><th>Etapa</th><th>Projeto</th><th>Atualizado</th></tr></thead>
  <tbody>${lista.map((c) => { const t = byId[c.tool]; return `<tr><td><a href="#/f/${c.tool}/casos/${c.id}"><strong>${esc(c.titulo || 'Sem título')}</strong></a></td><td>${t ? toolLink(t) : esc(c.tool)}</td><td>${t ? esc(grupoDe(t).curto) : ''}</td><td>${esc(c.projeto || '—')}</td><td class="nowrap">${quando(c.updatedAt)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Nenhum caso com esse filtro.</td></tr>'}</tbody></table></div>`
    : emptyState('Nenhum caso ainda', 'Abra qualquer ferramenta pelo menu ou pelo sumário e use a aba "Meus casos".', '<a class="btn primary" href="#/inicio">Ir para o início</a>')}`;
}

/* =========================================================================
   Dados e backup
   ========================================================================= */
let confirmaApagar = false;
function syncCard() {
  const s = syncState;
  const erro = s.error ? `<p class="sync-err" role="alert">${esc(s.error)}</p>` : '';
  if (s.status === 'off') return '';
  if (s.status === 'unavailable') return `<section class="card sync-card"><h2>Sincronização</h2>${erro || '<p class="muted small">Indisponível no momento.</p>'}</section>`;
  if (!s.user) {
    return `<form class="card sync-card" data-form="sync-login" autocomplete="on">
      <h2>Sincronizar entre aparelhos</h2>
      <p class="muted small">Entre com o mesmo e-mail e senha do ARSENAL. Os casos passam a aparecer no PC, no tablet e no celular. Sem entrar, tudo continua funcionando só neste aparelho.</p>
      <label class="field"><span>E-mail</span><input type="email" name="email" autocomplete="username" required></label>
      <label class="field"><span>Senha</span><input type="password" name="password" autocomplete="current-password" required minlength="6"></label>
      ${erro}
      <div class="row"><button class="btn primary" type="submit">Entrar e sincronizar</button><button type="button" class="btn ghost" data-act="sync-reset">Esqueci a senha</button></div>
    </form>`;
  }
  const lbl = SYNC_LABEL[s.status]?.[0] || '';
  const ult = s.lastSync ? ` · última confirmação ${new Date(s.lastSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : '';
  return `<section class="card sync-card">
    <h2>Sincronização</h2>
    <p class="sync-line" data-kind="${SYNC_LABEL[s.status]?.[1] || ''}"><i aria-hidden="true"></i>${esc(lbl)}${ult}</p>
    <p class="muted small">Conta: <strong>${esc(s.user.email)}</strong></p>
    ${erro}
    <div class="row"><button type="button" class="btn primary" data-act="sync-now">Sincronizar agora</button><button type="button" class="btn ghost" data-act="sync-out">Sair</button></div>
  </section>`;
}
async function syncAuth(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); } catch { /* a mensagem aparece no cartão */ }
  render();
}
function viewDados() {
  const usados = new Set(S.casos.map((c) => c.tool)).size;
  return `<header class="view-head"><h1>Dados e backup</h1><p class="sub">Os casos ficam guardados neste navegador. Com a sincronização ligada, também vão para a sua conta no Firebase (Google), protegidos pelo seu login. Faça um backup de vez em quando.</p></header>
  <div class="dados-grid">
    ${syncCard()}
    <section class="card">
      <h2>Backup</h2>
      <dl class="resumo"><div><dt>Casos</dt><dd>${S.casos.length}</dd></div><div><dt>Ferramentas usadas</dt><dd>${usados} de ${TOOLS.length}</dd></div><div><dt>Projetos</dt><dd>${projetos().length}</dd></div></dl>
      <div class="row"><button class="btn primary" data-act="exportar">${ic('download', 16)}Baixar backup (.json)</button>
      <label class="btn">${ic('upload', 16)}Restaurar backup<input type="file" id="importar" accept="application/json,.json" hidden></label></div>
      <p class="muted small">Restaurar junta os casos do arquivo aos que já existem. Casos com o mesmo identificador ficam com a versão mais recente.</p>
    </section>
    <section class="card">
      <h2>Apagar tudo</h2>
      <p class="muted small">Remove todos os casos. Com a sincronização ligada, eles somem também dos outros aparelhos. Não dá para desfazer; baixe um backup antes.</p>
      <button class="btn danger" data-act="apagar-tudo" ${S.casos.length ? '' : 'disabled'}>${ic('trash', 16)}${confirmaApagar ? 'Clique de novo para confirmar' : 'Apagar todos os casos'}</button>
    </section>
  </div>`;
}

async function exportar() {
  const data = { app: 'ESCOPO', versao: 1, exportadoEm: new Date().toISOString(), casos: S.casos };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `escopo-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Backup baixado.');
}
async function importar(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.casos)) throw new Error('formato');
    let n = 0;
    for (const c of data.casos) {
      if (!c?.id || !byId[c.tool]) continue;
      const atual = S.casos.find((x) => x.id === c.id);
      if (atual && atual.updatedAt >= c.updatedAt) continue;
      S.casos = S.casos.filter((x) => x.id !== c.id).concat(c);
      await db.put('casos', c); await dropTombstone(c.id); sync?.track('casos', c.id); n++;
    }
    toast(n ? `${n} caso(s) restaurado(s).` : 'Nada novo no arquivo.');
    render();
  } catch { toast('Arquivo inválido. Use um backup gerado pelo ESCOPO.'); }
}

/* =========================================================================
   Roteamento
   ========================================================================= */
let current = '';
function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  return parts;
}

function render() {
  const [v, a, b, c] = route();
  const main = $('#main');
  let html, nav = v;
  if (v === 'f' && byId[a]) {
    const t = byId[a];
    if (b === 'casos' && c === 'novo') {
      const caso = novoCaso(t);
      saveCaso(caso).then(() => location.replace(`#/f/${t.id}/casos/${caso.id}`));
      return;
    }
    if (!(b === 'casos' && c)) ED = null;
    html = viewTool(t, b || 'guia', c);
    nav = `g${t.grupo}`;
    document.title = `${t.nome} · ESCOPO`;
  } else if (v === 'g' && GRUPOS.some((g) => String(g.n) === a)) {
    location.replace(`#/f/${doGrupo(+a)[0].id}`);
    return;
  } else if (v === 'casos') { ED = null; html = viewCasos(); document.title = 'Meus casos · ESCOPO'; }
  else if (v === 'dados') { ED = null; html = viewDados(); document.title = 'Dados · ESCOPO'; }
  else { ED = null; nav = 'inicio'; html = viewInicio(); document.title = 'ESCOPO'; }
  main.innerHTML = html;
  current = nav;
  $$('.nav a').forEach((el) => {
    const on = el.dataset.nav === nav;
    el.classList.toggle('active', on);
    if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
}

let lastPath = '';
function onHash() {
  const [v, a, b] = route();
  const path = `${v}/${a || ''}`;
  const trocaTela = path !== lastPath;
  const go = () => { render(); if (trocaTela) { window.scrollTo({ top: 0, behavior: 'instant' }); $('#main').focus({ preventScroll: true }); } };
  lastPath = path;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !reduz && !(v === 'f' && b === 'casos')) document.startViewTransition(go);
  else go();
}

/* =========================================================================
   Eventos
   ========================================================================= */
document.addEventListener('input', (e) => {
  if (e.target.id === 'busca') return buscar(e.target.value);
  if (e.target.id === 'f-texto') { filtro.texto = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#f-texto'); el.focus(); el.setSelectionRange(pos, pos); return; }
  if (e.target.closest('.editor')) onEditorInput(e);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'f-projeto') { filtro.projeto = e.target.value; render(); return; }
  if (e.target.id === 'importar' && e.target.files[0]) { importar(e.target.files[0]); return; }
  if (e.target.closest('.editor') && e.target.tagName === 'SELECT') onEditorInput(e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#busca-res') && !$('#busca-res').hidden) { $('#busca').value = ''; buscar(''); }
});

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  const [, toolId] = route();
  const t = byId[toolId];
  if (act === 'imprimir') { e.preventDefault(); await salvarJa(); window.print(); }
  else if (act === 'usar-exemplo' && t) {
    const caso = novoCaso(t, t.exemplo.dados);
    caso.titulo = `${t.exemplo.titulo} (cópia do exemplo)`;
    await saveCaso(caso);
    location.hash = `#/f/${t.id}/casos/${caso.id}`;
    toast('Exemplo copiado. Agora é só adaptar.');
  } else if (act === 'add-linha' && ED) { ED.caso.dados.linhas.push({}); redesenharTabela(); $$('#ed-tbl .ed-row').at(-1)?.querySelector('input,select')?.focus(); }
  else if (act === 'del-linha' && ED) { ED.caso.dados.linhas.splice(+btn.dataset.i, 1); redesenharTabela(); }
  else if (act === 'concluir') { await salvarJa(); toast('Caso salvo.'); }
  else if (act === 'duplicar' && ED) {
    await salvarJa();
    const c = { ...clone(ED.caso), id: uid(), titulo: `${ED.caso.titulo || 'Sem título'} (cópia)`, createdAt: Date.now() };
    await saveCaso(c);
    location.hash = `#/f/${c.tool}/casos/${c.id}`;
    toast('Cópia criada.');
  } else if (act === 'excluir' && ED) {
    if (btn.dataset.confirma !== '1') { btn.dataset.confirma = '1'; btn.innerHTML = `${ic('trash', 16)}Confirmar exclusão`; btn.classList.add('danger'); setTimeout(() => { if (btn.isConnected) { btn.dataset.confirma = ''; btn.innerHTML = `${ic('trash', 16)}Excluir`; btn.classList.remove('danger'); } }, 4000); return; }
    const tid = ED.caso.tool;
    clearTimeout(saveTimer);
    await removeCaso(ED.caso.id);
    ED = null;
    location.hash = `#/f/${tid}/casos`;
    toast('Caso excluído.');
  } else if (act === 'exportar') exportar();
  else if (act === 'sync-now') syncAuth(async () => { const r = await sync.syncNow(); if (r) toast(`Sincronizado: ${r.applied} recebido(s), ${r.pushed} enviado(s).`); });
  else if (act === 'sync-out') syncAuth(() => sync.signOut(), 'Você saiu. Os casos continuam neste aparelho.');
  else if (act === 'sync-reset') {
    const email = $('#main form[data-form="sync-login"] [name=email]')?.value.trim();
    if (!email) { toast('Digite o e-mail primeiro.'); return; }
    syncAuth(() => sync.reset(email), 'Enviamos um e-mail para redefinir a senha.');
  }
  else if (act === 'apagar-tudo') {
    if (!confirmaApagar) { confirmaApagar = true; render(); setTimeout(() => { confirmaApagar = false; if (current === 'dados') render(); }, 5000); return; }
    confirmaApagar = false;
    for (const c of [...S.casos]) await removeCaso(c.id);
    render();
    toast('Todos os casos foram apagados.');
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form="sync-login"]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f);
  syncAuth(() => sync.signIn(String(fd.get('email')).trim(), String(fd.get('password'))), 'Conectado. Sincronizando…');
});
window.addEventListener('hashchange', onHash);
window.addEventListener('beforeunload', () => { if (ED) db.put('casos', ED.caso); });

/* =========================================================================
   Início
   ========================================================================= */
(async function init() {
  try { await load(); } catch (e) { console.error(e); toast(e.message || 'Não foi possível abrir os dados.'); }
  { const [v0, a0] = route(); lastPath = `${v0}/${a0 || ''}`; }
  render();
  sync = createSync({ config: window.__escopoTestConfig || firebaseConfig, hooks: syncHooks, backendFactory: window.__escopoTestBackend, schema: 1 });
  syncState = sync.state;
  pintarSync();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
