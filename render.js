// Desenho do resultado de um caso (ou do exemplo): quadros, tabelas e gráficos em SVG.
// Recebe a ferramenta e os dados; devolve HTML. Não lê nem grava nada.
import * as C from './calc.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
const ul = (s, cls = 'items') => { const l = lines(s); return l.length ? `<ul class="${cls}">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="vazio">—</p>'; };
const nf = (n, d = 1) => C.fmt(n, d);
const fmtData = (s) => { if (!s) return ''; const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : esc(s); };

/* ---------- Ícones (traço único, 1.75) ---------- */
const P = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  print: '<path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2"/><path d="M7 14h10v6H7z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  folder: '<path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
  disk: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  download: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
};
export const ic = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------- Cálculos por nome ---------- */
const CALC = {
  gut: (d) => C.gut(d.linhas), rice: (d) => C.rice(d.linhas), decisao: (d) => C.decisao(d.linhas, d.campos),
  esforcoImpacto: (d) => C.esforcoImpacto(d.linhas), stakeholders: (d) => C.stakeholders(d.linhas), bcg: (d) => C.bcg(d.linhas),
  abc: (d) => C.abc(d.linhas), pareto: (d) => C.pareto(d.linhas), verificacao: (d) => C.verificacao(d.linhas),
  histograma: (d) => C.histograma(d.linhas), controle: (d) => C.controle(d.linhas), nps: (d) => C.nps(d.campos),
  kpi: (d) => C.kpi(d.linhas), okr: (d) => C.okr(d.linhas), riscos: (d) => C.riscos(d.linhas), fmea: (d) => C.fmea(d.linhas),
  vsm: (d) => C.vsm(d.linhas), toc: (d) => C.toc(d.linhas, d.campos), gantt: (d) => C.gantt(d.linhas),
};
export const calcular = (t, dados) => (t.form.calc ? CALC[t.form.calc](norm(dados)) : null);
export const norm = (d = {}) => ({ campos: d.campos || {}, linhas: d.linhas || [], quads: d.quads || {} });

// Rótulo de coluna: na Matriz de Decisão, o nome vem do critério digitado.
export const colLabel = (col, campos = {}) => (col.rk && String(campos[col.rk] ?? '').trim() ? campos[col.rk] : col.r);

/* ---------- Resultado ---------- */
export function resultado(t, dadosIn) {
  const d = norm(dadosIn);
  const f = t.form;
  const calc = calcular(t, d);
  const out = [];
  const camposVis = ['cadeia', 'a3', 'aar', 'antesdepois', 'nps', 'progresso', 'sprint', 'afinidade'];
  if (f.campos && !camposVis.includes(f.vis) && !f.camposEmPares && !['ishikawa', 'arvore'].includes(f.layout)) out.push(camposBloco(f.campos, d.campos));
  if (f.camposEmPares) out.push(criteriosBloco(d.campos));
  if (calc?.resumo?.length) out.push(resumo(calc.resumo));
  if (f.quads) out.push(quadros(f, d));
  if (f.vis && VIS[f.vis]) out.push(VIS[f.vis](t, d, calc));
  if (f.cols && !['fluxo', 'afinidade', 'sprint', 'histograma'].includes(f.vis)) out.push(tabela(t, d, calc));
  if (f.vis === 'histograma') out.push(observacoes(d.linhas));
  return out.join('') || '<p class="vazio">Preencha os campos para ver o resultado.</p>';
}

function camposBloco(campos, v) {
  const fs = campos.filter((c) => String(v[c.k] ?? '').trim() !== '');
  if (!fs.length) return '';
  return `<dl class="campos-res">${fs.map((c) => `<div class="${c.t === 'longo' ? 'longo' : ''}"><dt>${esc(c.r)}</dt><dd>${c.t === 'longo' ? ul(v[c.k], 'items plain') : esc(v[c.k])}</dd></div>`).join('')}</dl>`;
}
function criteriosBloco(v) {
  const ks = [1, 2, 3, 4].filter((i) => String(v[`c${i}`] ?? '').trim());
  if (!ks.length) return '';
  return `<dl class="resumo">${ks.map((i) => `<div><dt>${esc(v[`c${i}`])}</dt><dd>peso ${esc(v[`p${i}`] || '—')}</dd></div>`).join('')}</dl>`;
}
function observacoes(linhas) {
  const obs = linhas.filter((l) => String(l.obs ?? '').trim() && String(l.valor ?? '').trim() !== '');
  return obs.length ? `<dl class="resumo">${obs.map((l) => `<div><dt>Valor ${esc(l.valor)}</dt><dd>${esc(l.obs)}</dd></div>`).join('')}</dl>` : '';
}
export function resumo(items) {
  return `<dl class="resumo">${items.map((i) => `<div><dt>${esc(i.r)}</dt><dd>${esc(i.v)}</dd></div>`).join('')}</dl>`;
}

const TAG = { 'Atingida': 'ok', 'Perto': 'warn', 'Abaixo': 'bad', 'Extremo': 'bad', 'Alto': 'bad', 'Médio': 'warn', 'Baixo': 'ok', 'Gargalo': 'bad', 'Fora de controle': 'bad', 'Prioritário': 'warn', 'Severidade crítica': 'bad', 'Vital': 'acc', 'A': 'acc', 'Faça já': 'acc', 'Gerenciar de perto': 'acc', 'Estrela': 'acc' };
const cell = (v, col) => {
  if (v == null || v === '') return '<span class="muted">—</span>';
  if (col?.t === 'data') return fmtData(v);
  if (typeof v === 'number') return nf(v, Number.isInteger(v) ? 0 : 1);
  if (TAG[v]) return `<span class="tag ${TAG[v]}">${esc(v)}</span>`;
  return esc(v);
};

function tabela(t, d, calc) {
  const cols = t.form.cols;
  const rows = calc?.linhas ?? d.linhas.filter((l) => cols.some((c) => String(l[c.k] ?? '').trim() !== ''));
  if (!rows.length) return '';
  const extra = calc?.cols || [];
  const numCol = (c) => ['num', 'escala', 'escala10'].includes(c.t);
  const showIdx = ['dispersao', 'calor'].includes(t.form.vis);
  let foot = '';
  if (t.form.calc === 'verificacao' && calc.porDia) {
    foot = `<tfoot><tr><th>Total</th>${calc.porDia.map((n) => `<td class="n">${n}</td>`).join('')}<td class="n"><strong>${calc.total}</strong></td></tr></tfoot>`;
  }
  return `<div class="tbl-wrap"><table class="tbl">
    <thead><tr>${showIdx ? '<th class="n">#</th>' : ''}${cols.map((c) => `<th class="${numCol(c) ? 'n' : ''}">${esc(colLabel(c, d.campos))}</th>`).join('')}${extra.map((c) => `<th class="calc">${esc(c.r)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r, i) => `<tr>${showIdx ? `<td class="n idx">${i + 1}</td>` : ''}${cols.map((c) => `<td class="${numCol(c) ? 'n' : ''}">${cell(r[c.k], c)}</td>`).join('')}${extra.map((c) => `<td class="calc">${cell(r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody>${foot}
  </table></div>`;
}

/* ---------- Quadros (listas por área) ---------- */
function quadros(f, d) {
  const q = d.quads;
  const box = (x, cls = '') => `<section class="qb ${cls}" data-k="${x.k}"><h4>${esc(x.r)}</h4>${x.d && !lines(q[x.k]).length ? `<p class="vazio">${esc(x.d)}</p>` : ul(q[x.k])}</section>`;
  const Q = Object.fromEntries(f.quads.map((x) => [x.k, x]));
  const L = f.layout;
  if (L === '2x2') {
    const [a, b, c2, e] = f.quads;
    const ex = f.eixos;
    return `<div class="m2x2">${ex ? `<span></span><span class="ax">${esc(ex.cols[0])}</span><span class="ax">${esc(ex.cols[1])}</span><span class="ax v">${esc(ex.rows[0])}</span>` : ''}${box(a, 'q1')}${box(b, 'q2')}${ex ? `<span class="ax v">${esc(ex.rows[1])}</span>` : ''}${box(c2, 'q3')}${box(e, 'q4')}</div>`.replace('class="m2x2"', `class="m2x2${ex ? ' eixos' : ''}"`);
  }
  if (L === 'ishikawa') {
    const [m1, m2, m3, m4, m5, m6] = f.quads;
    return `<div class="fish"><div class="fish-row">${[m1, m2, m3].map((x) => box(x, 'bone top')).join('')}</div>
      <div class="fish-spine"><span class="line"></span><div class="head"><span>Efeito</span><strong>${esc(d.campos.efeito || '—')}</strong></div></div>
      <div class="fish-row">${[m4, m5, m6].map((x) => box(x, 'bone bot')).join('')}</div></div>`;
  }
  if (L === 'arvore') {
    return `<div class="tree">${box(Q.efeitos, 'galhos')}<div class="tronco"><span>Problema central</span><strong>${esc(d.campos.problema || '—')}</strong></div>${box(Q.causas, 'raizes')}</div>`;
  }
  if (L === 'porter') {
    return `<div class="porter"><div class="p-n">${box(Q.entrantes)}</div><div class="p-w">${box(Q.fornecedores)}</div><div class="p-c">${box(Q.rivais, 'centro')}</div><div class="p-e">${box(Q.clientes)}</div><div class="p-s">${box(Q.substitutos)}</div></div>`;
  }
  if (L === 'canvas') {
    return `<div class="canvas-bm">${['parceiros', 'atividades', 'recursos', 'proposta', 'relacionamento', 'canais', 'segmentos', 'custos', 'receitas'].map((k) => box(Q[k], `cv-${k}${k === 'proposta' ? ' destaque' : ''}`)).join('')}</div>`;
  }
  if (L === 'pdca') {
    return `<div class="pdca">${box(Q.p, 'pd-p')}${box(Q.d, 'pd-d')}${box(Q.a, 'pd-a')}${box(Q.c, 'pd-c')}<span class="pdca-ring" aria-hidden="true">P → D → C → A</span></div>`;
  }
  if (L === 'kanban') {
    const lim = C.num(d.campos.limite);
    return `<div class="kanban">${f.quads.map((x) => {
      const it = lines(q[x.k]);
      const over = x.k === 'fazendo' && lim && it.length > lim;
      return `<section class="kcol${over ? ' over' : ''}"><h4>${esc(x.r)} <small>${it.length}${x.k === 'fazendo' && lim ? ` / ${lim}` : ''}</small></h4>${over ? '<p class="aviso">Acima do limite: termine antes de puxar mais.</p>' : ''}${it.map((s) => `<div class="kcard">${esc(s)}</div>`).join('') || '<p class="vazio">—</p>'}</section>`;
    }).join('')}</div>`;
  }
  if (L === 'pilha') {
    return `<div class="pilha">${f.quads.map((x, i) => `${i ? `<span class="seta" aria-hidden="true">${ic('up', 16)}</span>` : ''}${box(x)}`).join('')}</div>`;
  }
  const cls = { colunas: 'cols', grade3: 'grade g3x', grade4: 'grade g4x' }[L] || 'cols';
  return `<div class="${cls}" style="--n:${f.quads.length}">${f.quads.map((x) => box(x)).join('')}</div>`;
}

/* ---------- Gráficos ---------- */
const W = 940;
const svg = (h, body, label) => `<figure class="chart"><svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}">${body}</svg></figure>`;
const trunc = (s, n) => { s = String(s ?? ''); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const T = (x, y, s, a = 'start', cls = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${cls}">${esc(s)}</text>`;

function barrasAcum(items, label, { vital } = {}) {
  // items: [{nome, v, acum, destaque}]. Eixo da esquerda vai até o total, alinhado aos 100% da direita.
  if (!items.length) return '';
  const h = 360, L = 64, R = 48, top = 20, bot = 110, cw = W - L - R, ch = h - top - bot;
  const max = items.reduce((a, i) => a + i.v, 0) || 1;
  const bw = cw / items.length;
  let b = '';
  for (let k = 0; k <= 4; k++) {
    const y = top + ch - (ch * k) / 4;
    b += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="grid"/>${T(L - 6, y + 4, nf((max * k) / 4, 0), 'end', 'ax')}${T(W - R + 6, y + 4, `${k * 25}%`, 'start', 'ax')}`;
  }
  const y80 = top + ch * 0.2;
  b += `<line x1="${L}" x2="${W - R}" y1="${y80}" y2="${y80}" class="ref"/>${T(W - R - 4, y80 - 6, '80%', 'end', 'ax ref-t')}`;
  items.forEach((it, i) => {
    const hh = (it.v / max) * ch, x = L + i * bw + bw * 0.14;
    b += `<rect x="${x}" y="${top + ch - hh}" width="${bw * 0.72}" height="${hh}" class="${it.destaque ? 'bar acc' : 'bar'}"><title>${esc(it.nome)}: ${nf(it.v, 0)}</title></rect>`;
    b += `<text class="ax lbl" transform="translate(${L + i * bw + bw / 2} ${top + ch + 12}) rotate(${items.length > 5 ? 32 : 0})" text-anchor="${items.length > 5 ? 'start' : 'middle'}">${esc(trunc(it.nome, items.length > 5 ? 24 : 22))}</text>`;
  });
  const pts = items.map((it, i) => `${L + i * bw + bw / 2},${top + ch - (it.acum / 100) * ch}`).join(' ');
  b += `<polyline points="${pts}" class="cum"/>${items.map((it, i) => `<circle cx="${L + i * bw + bw / 2}" cy="${top + ch - (it.acum / 100) * ch}" r="3.5" class="cum-dot"/>`).join('')}`;
  return svg(h, b, label) + (vital ? `<p class="legenda"><span class="sw acc"></span>${esc(vital)}<span class="sw line"></span>% acumulado</p>` : '');
}

const VIS = {
  pareto: (t, d, c) => barrasAcum(c.linhas.map((r) => ({ nome: r.causa, v: r._n, acum: r._acum, destaque: r._vital })), 'Gráfico de Pareto', { vital: 'Poucas vitais (até 80%)' }),
  abc: (t, d, c) => barrasAcum(c.linhas.map((r) => ({ nome: r.item, v: r._v, acum: r._acum, destaque: r._classe === 'A' })), 'Curva ABC', { vital: 'Classe A' }),
  histograma(t, d, c) {
    if (!c.bins?.length) return '';
    const h = 280, L = 40, R = 16, top = 22, bot = 50, cw = W - L - R, ch = h - top - bot;
    const max = Math.max(...c.bins.map((x) => x.n)) || 1;
    const bw = cw / c.bins.length;
    let b = '';
    for (let k = 0; k <= max; k += Math.max(1, Math.ceil(max / 4))) { const y = top + ch - (k / max) * ch; b += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="grid"/>${T(L - 6, y + 4, k, 'end', 'ax')}`; }
    c.bins.forEach((x, i) => {
      const hh = (x.n / max) * ch;
      b += `<rect x="${L + i * bw + 1}" y="${top + ch - hh}" width="${bw - 2}" height="${hh}" class="bar"><title>${nf(x.de)} a ${nf(x.ate)}: ${x.n}</title></rect>`;
      if (x.n) b += T(L + i * bw + bw / 2, top + ch - hh - 6, x.n, 'middle', 'ax val');
      b += T(L + i * bw + bw / 2, top + ch + 16, `${nf(x.de)}–${nf(x.ate)}`, 'middle', 'ax');
    });
    const xm = L + ((c.stats.media - c.bins[0].de) / (c.bins.at(-1).ate - c.bins[0].de || 1)) * cw;
    b += `<line x1="${xm}" x2="${xm}" y1="${top}" y2="${top + ch}" class="ref"/>${T(xm + 4, h - 2, `média ${nf(c.stats.media)}`, 'start', 'ax ref-t')}`;
    return svg(h, b, 'Histograma') + (d.campos.unidade ? `<p class="legenda">Faixas em ${esc(d.campos.unidade)}</p>` : '');
  },
  controle(t, d, c) {
    if (!c.lsc) return c.linhas?.length ? '<p class="vazio">Lance pelo menos 2 valores para calcular os limites.</p>' : '';
    const pts = c.linhas, h = 280, L = 44, R = 110, top = 16, bot = 36, cw = W - L - R, ch = h - top - bot;
    const vals = pts.map((p) => p._v);
    const lo = Math.min(c.lic, ...vals), hi = Math.max(c.lsc, ...vals), pad = (hi - lo) * 0.08 || 1;
    const y = (v) => top + ch - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * ch;
    const x = (i) => L + (pts.length === 1 ? cw / 2 : (i / (pts.length - 1)) * cw);
    let b = '';
    [[c.lsc, 'LSC', 'lim'], [c.media, 'Média', 'mean'], [c.lic, 'LIC', 'lim']].forEach(([v, n, cls]) => { b += `<line x1="${L}" x2="${L + cw}" y1="${y(v)}" y2="${y(v)}" class="${cls}"/>${T(L + cw + 8, y(v) + 4, `${n} ${nf(v)}`, 'start', 'ax')}`; });
    b += `<polyline points="${pts.map((p, i) => `${x(i)},${y(p._v)}`).join(' ')}" class="serie"/>`;
    pts.forEach((p, i) => { b += `<circle cx="${x(i)}" cy="${y(p._v)}" r="${p._fora ? 5.5 : 3.5}" class="${p._fora ? 'pt fora' : 'pt'}"><title>${esc(p.periodo || i + 1)}: ${nf(p._v)}</title></circle>`; });
    const step = Math.ceil(pts.length / 10);
    pts.forEach((p, i) => { if (i % step === 0) b += T(x(i), h - 12, trunc(p.periodo || i + 1, 8), 'middle', 'ax'); });
    return svg(h, b, 'Carta de controle') + `<p class="legenda"><span class="sw dot-bad"></span>Ponto fora dos limites<span class="sw dash"></span>Limites de controle</p>`;
  },
  dispersao(t, d, c) {
    const o = t.form.disp;
    const rows = (c?.linhas || []).filter((r) => C.num(r[o.x]) != null && C.num(r[o.y]) != null);
    const h = 380, L = 56, R = 20, top = 20, bot = 44, cw = W - L - R, ch = h - top - bot;
    const escala = !o.cortes;
    const xs = rows.map((r) => C.num(r[o.x])), ys = rows.map((r) => C.num(r[o.y]));
    const xmin = escala ? 0.5 : Math.min(0, ...xs), xmax = escala ? 5.5 : Math.max(o.cortes.x * 2, ...xs) * 1.1;
    const ymin = escala ? 0.5 : Math.min(0, ...ys) - 5, ymax = escala ? 5.5 : Math.max(o.cortes.y * 2, ...ys) + 5;
    const cx = escala ? 2.5 : o.cortes.x, cy = escala ? 2.5 : o.cortes.y;
    let X = (v) => L + ((v - xmin) / (xmax - xmin)) * cw;
    if (o.invX) X = (v) => L + cw - ((v - xmin) / (xmax - xmin)) * cw;
    const Y = (v) => top + ch - ((v - ymin) / (ymax - ymin)) * ch;
    let b = `<rect x="${L}" y="${top}" width="${cw}" height="${ch}" class="frame"/>`;
    b += `<line x1="${X(cx)}" x2="${X(cx)}" y1="${top}" y2="${top + ch}" class="mid"/><line x1="${L}" x2="${L + cw}" y1="${Y(cy)}" y2="${Y(cy)}" class="mid"/>`;
    const q = o.quad; // [sup-esq, sup-dir, inf-esq, inf-dir]
    b += T(L + 10, top + 20, q[0], 'start', 'qlab acc') + T(L + cw - 10, top + 20, q[1], 'end', 'qlab') + T(L + 10, top + ch - 10, q[2], 'start', 'qlab') + T(L + cw - 10, top + ch - 10, q[3], 'end', 'qlab');
    b += T(L + cw / 2, h - 10, `${o.rx}${o.invX ? ' (maior à esquerda)' : ''} →`, 'middle', 'ax') + `<text class="ax" transform="translate(16 ${top + ch / 2}) rotate(-90)" text-anchor="middle">${esc(o.ry)} →</text>`;
    if (escala) for (let v = 1; v <= 5; v++) { b += T(X(v), top + ch + 16, v, 'middle', 'ax') + T(L - 8, Y(v) + 4, v, 'end', 'ax'); }
    // pontos sobrepostos: espalha em círculo pequeno
    const seen = {};
    rows.forEach((r, i) => {
      const key = `${r[o.x]}|${r[o.y]}`; const k = (seen[key] = (seen[key] || 0) + 1) - 1;
      const ang = k * 2.2, rad = k ? 14 : 0;
      const px = X(C.num(r[o.x])) + Math.cos(ang) * rad, py = Y(C.num(r[o.y])) + Math.sin(ang) * rad;
      b += `<g class="pt-g"><circle cx="${px}" cy="${py}" r="11" class="${r._q === q[0] ? 'dot acc' : 'dot'}"/><text x="${px}" y="${py + 4}" text-anchor="middle" class="dot-n">${i + 1}</text><title>${esc(r[o.rotulo])}</title></g>`;
    });
    return svg(h, b, 'Matriz de dispersão') + (rows.length ? '<p class="legenda">Os números dos pontos correspondem às linhas da tabela abaixo.</p>' : '');
  },
  calor(t, d, c) {
    const grid = {}; (c.linhas || []).forEach((r, i) => { const k = `${r.prob}|${r.impacto}`; (grid[k] = grid[k] || []).push(i + 1); });
    const nivel = (s) => (s >= 17 ? 'ext' : s >= 10 ? 'alto' : s >= 5 ? 'med' : 'baixo');
    let cells = '';
    for (let p = 5; p >= 1; p--) {
      cells += `<div class="hm-y">${p}</div>`;
      for (let i = 1; i <= 5; i++) { const ids = grid[`${p}|${i}`] || []; cells += `<div class="hm-c ${nivel(p * i)}">${ids.map((n) => `<span>${n}</span>`).join('')}</div>`; }
    }
    cells += `<div></div>${[1, 2, 3, 4, 5].map((i) => `<div class="hm-x">${i}</div>`).join('')}`;
    return `<div class="heat"><div class="hm-lab-y">Probabilidade</div><div class="hm">${cells}</div><div class="hm-lab-x">Impacto</div></div><p class="legenda"><span class="sw baixo"></span>Baixo<span class="sw med"></span>Médio<span class="sw alto"></span>Alto<span class="sw ext"></span>Extremo · os números indicam a posição do risco na tabela</p>`;
  },
  gantt(t, d, c) {
    if (!c.linhas?.length) return '';
    const rows = c.linhas, L = 210, R = 12, rh = 30, top = 30, h = top + rows.length * rh + 10, cw = W - L - R;
    const day = 86400000, x = (dt) => L + ((dt - c.ini) / day / c.dias) * cw;
    let b = '';
    const ticks = Math.min(c.dias, 8);
    for (let k = 0; k <= ticks; k++) { const dt = new Date(+c.ini + Math.round((c.dias - 1) * (k / ticks)) * day); const xx = x(dt); b += `<line x1="${xx}" x2="${xx}" y1="${top - 6}" y2="${h - 6}" class="grid"/>${T(xx, top - 12, dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), 'middle', 'ax')}`; }
    rows.forEach((r, i) => {
      const y = top + i * rh, x1 = x(r._i), x2 = x(new Date(+r._f + day));
      b += T(8, y + 19, trunc(r.atividade, 30), 'start', 'ax lbl2') + `<rect x="${x1}" y="${y + 6}" width="${Math.max(4, x2 - x1)}" height="${rh - 12}" rx="2" class="${i % 2 ? 'bar' : 'bar acc'}"><title>${esc(r.atividade)}: ${fmtData(r.inicio)} a ${fmtData(r.fim)}</title></rect>`;
    });
    return svg(h, b, 'Gráfico de Gantt');
  },
  vsm(t, d, c) {
    const rows = c.linhas || [];
    if (!c.lead) return '';
    const h = 120, L = 8, cw = W - 16;
    let b = '', x = L;
    rows.forEach((r) => {
      const wc = (r._c / c.lead) * cw, we = (r._e / c.lead) * cw;
      b += `<rect x="${x}" y="40" width="${Math.max(2, wc)}" height="34" class="bar acc"><title>${esc(r.etapa)}: trabalho ${C.dur(r._c)}</title></rect>`; x += Math.max(2, wc);
      if (we) { b += `<rect x="${x}" y="48" width="${we}" height="18" class="wait"><title>Espera após ${esc(r.etapa)}: ${C.dur(r._e)}</title></rect>`; if (we > 70) b += T(x + we / 2, 98, `espera ${C.dur(r._e)}`, 'middle', 'ax'); x += we; }
    });
    b += T(L, 24, `Tempo total ${C.dur(c.lead)}`, 'start', 'ax lbl2');
    return svg(h, b, 'Fluxo de valor') + '<p class="legenda"><span class="sw acc"></span>Trabalho (agrega valor)<span class="sw wait"></span>Espera</p>';
  },
  barras(t, d, c) {
    const rows = (c.linhas || []).filter((r) => r._cap != null);
    if (!rows.length) return '';
    const L = 200, R = 60, rh = 34, top = 10, h = top + rows.length * rh + 24, cw = W - L - R;
    const max = Math.max(...rows.map((r) => r._cap), c.demanda || 0) || 1;
    let b = '';
    rows.forEach((r, i) => { const y = top + i * rh; b += T(8, y + 21, trunc(r.etapa, 26), 'start', 'ax lbl2') + `<rect x="${L}" y="${y + 6}" width="${(r._cap / max) * cw}" height="${rh - 12}" class="${r._g ? 'bar acc' : 'bar'}"/>` + T(L + (r._cap / max) * cw + 6, y + 21, nf(r._cap, 0), 'start', 'ax'); });
    if (c.demanda) { const xd = L + (c.demanda / max) * cw; b += `<line x1="${xd}" x2="${xd}" y1="${top}" y2="${h - 16}" class="ref"/>${T(xd, h - 4, `demanda ${nf(c.demanda, 0)}`, 'middle', 'ax ref-t')}`; }
    return svg(h, b, 'Capacidade por etapa') + '<p class="legenda"><span class="sw acc"></span>Gargalo (menor capacidade)</p>';
  },
  kpi(t, d, c) {
    const rows = (c.linhas || []).filter((r) => r._at != null);
    if (!rows.length) return '';
    return `<div class="bullets">${rows.map((r) => `<div class="bl"><div class="bl-t"><strong>${esc(r.indicador)}</strong><span>${esc(nf(C.num(r.atual)))} ${esc(r.unidade || '')} · meta ${esc(nf(C.num(r.meta)))}</span></div><div class="bl-bar"><span class="fill ${TAG[r._st] || ''}" style="width:${Math.min(100, r._at / 1.2)}%"></span><span class="alvo" style="left:${100 / 1.2}%"></span></div><span class="tag ${TAG[r._st]}">${esc(r._st)} · ${esc(r._atT)}</span></div>`).join('')}</div>`;
  },
  progresso(t, d, c) {
    const rows = (c.linhas || []).filter((r) => r._p != null);
    if (!rows.length && !d.campos.objetivo) return '';
    return `<div class="okr"><p class="okr-o">${esc(d.campos.objetivo || '')}${d.campos.ciclo ? ` <small>${esc(d.campos.ciclo)}</small>` : ''}</p>${rows.map((r) => `<div class="okr-kr"><span>${esc(r.kr)}</span><div class="bl-bar"><span class="fill" style="width:${r._p}%"></span></div><strong>${r._pT}</strong></div>`).join('')}</div>`;
  },
  fluxo(t, d) {
    const rows = d.linhas.filter((r) => String(r.etapa ?? '').trim());
    if (!rows.length) return '';
    const cls = { 'Início': 'ini', 'Fim': 'fim', 'Decisão': 'dec', 'Espera': 'esp' };
    return `<ol class="flow">${rows.map((r) => `<li class="fl ${cls[r.tipo] || 'atv'}"><div class="fl-box"><span class="fl-tipo">${esc(r.tipo || 'Atividade')}</span><strong>${esc(r.etapa)}</strong>${r.resp ? `<span class="fl-resp">${esc(r.resp)}</span>` : ''}</div>${r.obs ? `<p class="fl-obs">${esc(r.obs)}</p>` : ''}</li>`).join('')}</ol>`;
  },
  cadeia(t, d) {
    const v = d.campos;
    const ps = ['p1', 'p2', 'p3', 'p4', 'p5'].filter((k) => String(v[k] ?? '').trim());
    if (!v.problema && !ps.length) return '';
    return `<ol class="chain"><li class="ch prob"><span>Problema</span><p>${esc(v.problema)}</p></li>${ps.map((k, i) => `<li class="ch"><span>${i + 1}º por quê</span><p>${esc(v[k])}</p></li>`).join('')}${v.raiz ? `<li class="ch raiz"><span>Causa raiz</span><p>${esc(v.raiz)}</p></li>` : ''}${v.acao ? `<li class="ch acao"><span>Ação</span><p>${esc(v.acao)}</p></li>` : ''}</ol>`;
  },
  afinidade(t, d) {
    const g = {};
    d.linhas.filter((r) => String(r.ideia ?? '').trim()).forEach((r) => { const k = String(r.grupo || '').trim() || 'Sem grupo'; (g[k] = g[k] || []).push(r.ideia); });
    const ks = Object.keys(g);
    if (!ks.length) return '';
    return `${d.campos.tema ? `<p class="okr-o">${esc(d.campos.tema)}</p>` : ''}<div class="cols aff" style="--n:${Math.min(ks.length, 4)}">${ks.map((k) => `<section class="qb"><h4>${esc(k)} <small>${g[k].length}</small></h4><ul class="items">${g[k].map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}</div>`;
  },
  sprint(t, d) {
    const st = ['A fazer', 'Fazendo', 'Feito'];
    const rows = d.linhas.filter((r) => String(r.item ?? '').trim());
    if (!rows.length && !d.campos.objetivo) return '';
    const pts = (s) => rows.filter((r) => (r.status || 'A fazer') === s).reduce((a, r) => a + (C.num(r.pontos) || 0), 0);
    const tot = rows.reduce((a, r) => a + (C.num(r.pontos) || 0), 0);
    return `${d.campos.objetivo ? `<p class="okr-o">${esc(d.campos.objetivo)}${d.campos.periodo ? ` <small>${esc(d.campos.periodo)}</small>` : ''}</p>` : ''}${tot ? resumo([{ r: 'Pontos concluídos', v: `${pts('Feito')} de ${tot}` }]) : ''}<div class="kanban">${st.map((s) => `<section class="kcol"><h4>${s} <small>${pts(s)} pts</small></h4>${rows.filter((r) => (r.status || 'A fazer') === s).map((r) => `<div class="kcard">${esc(r.item)}<small>${esc(r.resp || '')}${r.pontos ? ` · ${esc(r.pontos)} pts` : ''}</small></div>`).join('') || '<p class="vazio">—</p>'}</section>`).join('')}</div>`;
  },
  radar5s(t, d) {
    const rows = d.linhas.filter((r) => C.num(r.nota) != null);
    if (!rows.length) return '';
    const media = rows.reduce((a, r) => a + C.num(r.nota), 0) / rows.length;
    return `${resumo([{ r: 'Nota média', v: `${nf(media)} de 5` }])}<div class="okr">${rows.map((r) => `<div class="okr-kr"><span>${esc(r.senso)}</span><div class="bl-bar"><span class="fill ${C.num(r.nota) <= 2 ? 'bad' : C.num(r.nota) >= 4 ? 'ok' : 'warn'}" style="width:${C.num(r.nota) * 20}%"></span></div><strong>${esc(r.nota)}</strong></div>`).join('')}</div>`;
  },
  nps(t, d, c) {
    if (c.score == null) return '';
    const w = (n) => (n / c.t) * 100;
    return `${d.campos.servico ? `<p class="okr-o">${esc(d.campos.servico)}${d.campos.periodo ? ` <small>${esc(d.campos.periodo)}</small>` : ''}</p>` : ''}<div class="nps"><div class="nps-score"><strong>${c.score}</strong><span>${esc(c.zona)}</span></div><div class="nps-bar"><span class="bad" style="width:${w(c.d)}%">${Math.round(w(c.d))}% detratores</span><span class="neu" style="width:${w(c.n)}%">${w(c.n) > 12 ? `${Math.round(w(c.n))}% neutros` : ''}</span><span class="ok" style="width:${w(c.p)}%">${Math.round(w(c.p))}% promotores</span></div></div>${d.campos.comentarios ? `<h4 class="h4">Principais comentários</h4>${ul(d.campos.comentarios)}` : ''}`;
  },
  a3(t, d) {
    const v = d.campos, F = Object.fromEntries(t.form.campos.map((c) => [c.k, c.r]));
    const sec = (k) => `<section class="qb"><h4>${esc(F[k])}</h4>${ul(v[k], 'items plain')}</section>`;
    if (!Object.values(v).some((x) => String(x ?? '').trim())) return '';
    return `<div class="a3">${v.titulo ? `<h3 class="a3-t">${esc(v.titulo)}</h3>` : ''}<div class="a3-l">${['contexto', 'atual', 'meta', 'causa'].map(sec).join('')}</div><div class="a3-r">${['contra', 'plano', 'acomp'].map(sec).join('')}</div></div>`;
  },
  aar(t, d) {
    const v = d.campos, F = Object.fromEntries(t.form.campos.map((c) => [c.k, c.r]));
    if (!['previsto', 'aconteceu', 'porque', 'manter', 'mudar'].some((k) => String(v[k] ?? '').trim())) return '';
    const sec = (k, cls = '') => `<section class="qb ${cls}"><h4>${esc(F[k])}</h4>${ul(v[k], 'items plain')}</section>`;
    return `${v.atividade ? `<p class="okr-o">${esc(v.atividade)}${v.data ? ` <small>${fmtData(v.data)}</small>` : ''}</p>` : ''}<div class="cols" style="--n:3">${sec('previsto')}${sec('aconteceu')}${sec('porque')}</div><div class="cols" style="--n:2">${sec('manter')}${sec('mudar', 'destaque')}</div>`;
  },
  antesdepois(t, d) {
    const v = d.campos;
    if (!['antes', 'melhoria', 'depois'].some((k) => String(v[k] ?? '').trim())) return '';
    return `${v.tema ? `<p class="okr-o">${esc(v.tema)}${v.autor ? ` <small>por ${esc(v.autor)}</small>` : ''}</p>` : ''}<div class="ad"><section class="qb"><h4>Antes</h4>${ul(v.antes, 'items plain')}</section><section class="qb destaque"><h4>O que foi feito</h4>${ul(v.melhoria, 'items plain')}</section><section class="qb"><h4>Depois</h4>${ul(v.depois, 'items plain')}</section></div>${v.ganho ? `<dl class="resumo"><div><dt>Ganho</dt><dd>${esc(v.ganho)}</dd></div></dl>` : ''}`;
  },
};
