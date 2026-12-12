/* ESCOPO — arquivo gerado por build/juntar.py a partir dos módulos. Não edite aqui. */
(() => {
'use strict';
/* ---- calc.js ---- */
const M_calc = (() => {
// Cálculos das ferramentas. Funções puras, sem tela: recebem os dados de um caso
// e devolvem colunas calculadas, ordem sugerida e um resumo. Testadas em ../tests/.

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const round = (n, d = 1) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);
const pct = (n, d = 1) => (n == null ? '—' : `${round(n, d).toLocaleString('pt-BR')}%`);
const fmt = (n, d = 1) => (n == null ? '—' : round(n, d).toLocaleString('pt-BR'));
const filled = (linhas, key) => (linhas || []).filter((l) => String(l[key] ?? '').trim() !== '');



/* ---------- Priorização ---------- */
function gut(linhas) {
  const rows = filled(linhas, 'problema').map((l) => {
    const g = num(l.g), u = num(l.u), t = num(l.t);
    return { ...l, _score: g && u && t ? g * u * t : null };
  }).sort((a, b) => (b._score ?? -1) - (a._score ?? -1));
  rows.forEach((r, i) => { r._rank = r._score == null ? null : i + 1; });
  return {
    linhas: rows,
    cols: [{ k: '_score', r: 'G×U×T' }, { k: '_rank', r: 'Ordem' }],
    resumo: rows.length && rows[0]._score ? [{ r: 'Atacar primeiro', v: rows[0].problema }, { r: 'Pontuação', v: rows[0]._score }] : [],
  };
}

function rice(linhas) {
  const rows = filled(linhas, 'iniciativa').map((l) => {
    const r = num(l.alcance), i = num(l.impacto), c = num(l.confianca), e = num(l.esforco);
    return { ...l, _score: r != null && i != null && c != null && e ? round((r * i * (c / 100)) / e, 1) : null };
  }).sort((a, b) => (b._score ?? -1) - (a._score ?? -1));
  rows.forEach((r, i) => { r._rank = r._score == null ? null : i + 1; });
  return {
    linhas: rows,
    cols: [{ k: '_score', r: 'RICE' }, { k: '_rank', r: 'Ordem' }],
    resumo: rows.length && rows[0]._score != null ? [{ r: 'Maior pontuação', v: rows[0].iniciativa }, { r: 'RICE', v: fmt(rows[0]._score) }] : [],
  };
}

// Matriz de decisão: até 4 critérios com peso (campos c1..c4 e p1..p4), notas n1..n4 por opção.
function decisao(linhas, campos = {}) {
  const ks = [1, 2, 3, 4].filter((i) => String(campos[`c${i}`] ?? '').trim() !== '');
  const pesoTotal = ks.reduce((a, i) => a + (num(campos[`p${i}`]) ?? 0), 0);
  const rows = filled(linhas, 'opcao').map((l) => {
    let soma = 0, ok = ks.length > 0;
    for (const i of ks) {
      const n = num(l[`n${i}`]), p = num(campos[`p${i}`]) ?? 0;
      if (n == null) ok = false; else soma += n * p;
    }
    return { ...l, _score: ok ? soma : null, _norm: ok && pesoTotal ? round(soma / pesoTotal, 2) : null };
  }).sort((a, b) => (b._score ?? -1) - (a._score ?? -1));
  rows.forEach((r, i) => { r._rank = r._score == null ? null : i + 1; });
  return {
    linhas: rows,
    cols: [{ k: '_score', r: 'Total ponderado' }, { k: '_norm', r: 'Média' }, { k: '_rank', r: 'Ordem' }],
    resumo: rows.length && rows[0]._score != null ? [{ r: 'Melhor opção', v: rows[0].opcao }, { r: 'Total ponderado', v: fmt(rows[0]._score) }] : [],
  };
}

// Quadrante de uma matriz 2×2 em escala de 1 a 5: "alto" é 3 ou mais.
const alto = (v, corte = 3) => (num(v) ?? 0) >= corte;

function esforcoImpacto(linhas) {
  const Q = { fj: 'Faça já', pj: 'Projeto', st: 'Se sobrar tempo', ev: 'Evite' };
  const rows = filled(linhas, 'acao').map((l) => {
    const i = alto(l.impacto), e = alto(l.esforco);
    const q = i && !e ? Q.fj : i && e ? Q.pj : !i && !e ? Q.st : Q.ev;
    return { ...l, _q: num(l.impacto) && num(l.esforco) ? q : null };
  });
  const order = [Q.fj, Q.pj, Q.st, Q.ev];
  rows.sort((a, b) => order.indexOf(a._q) - order.indexOf(b._q) || (num(b.impacto) ?? 0) - (num(a.impacto) ?? 0));
  const fj = rows.filter((r) => r._q === Q.fj).length;
  return { linhas: rows, cols: [{ k: '_q', r: 'Quadrante' }], resumo: rows.length ? [{ r: 'Ganhos rápidos', v: fj }, { r: 'Ações avaliadas', v: rows.length }] : [] };
}

function stakeholders(linhas) {
  const rows = filled(linhas, 'parte').map((l) => {
    const p = alto(l.poder), i = alto(l.interesse);
    const q = p && i ? 'Gerenciar de perto' : p ? 'Manter satisfeito' : i ? 'Manter informado' : 'Monitorar';
    return { ...l, _q: num(l.poder) && num(l.interesse) ? q : null };
  });
  const order = ['Gerenciar de perto', 'Manter satisfeito', 'Manter informado', 'Monitorar'];
  rows.sort((a, b) => order.indexOf(a._q) - order.indexOf(b._q));
  return { linhas: rows, cols: [{ k: '_q', r: 'Estratégia' }], resumo: rows.length ? [{ r: 'Gerenciar de perto', v: rows.filter((r) => r._q === order[0]).length }] : [] };
}

function bcg(linhas) {
  const rows = filled(linhas, 'item').map((l) => {
    const c = num(l.crescimento), p = num(l.participacao);
    let q = null;
    if (c != null && p != null) q = c >= 10 ? (p >= 1 ? 'Estrela' : 'Interrogação') : (p >= 1 ? 'Vaca leiteira' : 'Abacaxi');
    return { ...l, _q: q };
  });
  return { linhas: rows, cols: [{ k: '_q', r: 'Quadrante' }], resumo: [] };
}

// Curva ABC: A até 80% do valor acumulado, B até 95%, C o restante.
function abc(linhas) {
  const rows = filled(linhas, 'item').map((l) => ({ ...l, _v: num(l.valor) ?? 0 })).sort((a, b) => b._v - a._v);
  const total = rows.reduce((a, r) => a + r._v, 0);
  let acc = 0;
  for (const r of rows) {
    const antes = total ? (acc / total) * 100 : 0;
    acc += r._v;
    r._pct = total ? (r._v / total) * 100 : 0;
    r._acum = total ? (acc / total) * 100 : 0;
    // A classe é decidida pelo acumulado ANTES do item: o item que cruza 80% ainda é A.
    r._classe = antes < 80 ? 'A' : antes < 95 ? 'B' : 'C';
  }
  const cont = (c) => rows.filter((r) => r._classe === c);
  const parte = (c) => (total ? (cont(c).reduce((a, r) => a + r._v, 0) / total) * 100 : 0);
  return {
    linhas: rows.map((r) => ({ ...r, _pctT: pct(r._pct), _acumT: pct(r._acum) })),
    cols: [{ k: '_pctT', r: '% do total' }, { k: '_acumT', r: '% acumulado' }, { k: '_classe', r: 'Classe' }],
    total,
    resumo: rows.length ? [
      { r: 'Classe A', v: `${cont('A').length} itens · ${pct(parte('A'))} do valor` },
      { r: 'Classe B', v: `${cont('B').length} itens · ${pct(parte('B'))}` },
      { r: 'Classe C', v: `${cont('C').length} itens · ${pct(parte('C'))}` },
    ] : [],
  };
}

/* ---------- Entender o problema ---------- */
function pareto(linhas) {
  const rows = filled(linhas, 'causa').map((l) => ({ ...l, _n: num(l.n) ?? 0 })).sort((a, b) => b._n - a._n);
  const total = rows.reduce((a, r) => a + r._n, 0);
  let acc = 0;
  for (const r of rows) {
    const antes = total ? (acc / total) * 100 : 0;
    acc += r._n;
    r._acum = total ? (acc / total) * 100 : 0;
    r._vital = antes < 80;
  }
  const vitais = rows.filter((r) => r._vital);
  return {
    linhas: rows.map((r) => ({ ...r, _acumT: pct(r._acum), _vitalT: r._vital ? 'Vital' : 'Trivial' })),
    cols: [{ k: '_acumT', r: '% acumulado' }, { k: '_vitalT', r: 'Grupo' }],
    total,
    resumo: rows.length ? [
      { r: 'Total de ocorrências', v: total },
      { r: 'Causas vitais', v: `${vitais.length} de ${rows.length} · ${pct(total ? (vitais.reduce((a, r) => a + r._n, 0) / total) * 100 : 0)} das ocorrências` },
    ] : [],
  };
}

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex'];
function verificacao(linhas) {
  const rows = filled(linhas, 'item').map((l) => ({ ...l, _total: DIAS.reduce((a, d) => a + (num(l[d]) ?? 0), 0) }));
  const porDia = DIAS.map((d) => rows.reduce((a, r) => a + (num(r[d]) ?? 0), 0));
  const total = porDia.reduce((a, b) => a + b, 0);
  const top = [...rows].sort((a, b) => b._total - a._total)[0];
  const diaMax = porDia.indexOf(Math.max(...porDia));
  return {
    linhas: rows, porDia, total,
    cols: [{ k: '_total', r: 'Total' }],
    resumo: rows.length ? [
      { r: 'Total de registros', v: total },
      { r: 'Mais frequente', v: top && top._total ? `${top.item} (${top._total})` : '—' },
      { r: 'Dia com mais registros', v: total ? ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'][diaMax] : '—' },
    ] : [],
  };
}

function stats(vals) {
  const v = vals.filter((x) => x != null);
  const n = v.length;
  if (!n) return { n: 0 };
  const media = v.reduce((a, b) => a + b, 0) / n;
  const sorted = [...v].sort((a, b) => a - b);
  const mediana = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const dp = n > 1 ? Math.sqrt(v.reduce((a, x) => a + (x - media) ** 2, 0) / (n - 1)) : 0;
  return { n, media, mediana, dp, min: sorted[0], max: sorted[n - 1] };
}

// Histograma: número de classes pela regra de Sturges (1 + log2 n).
function histograma(linhas) {
  const vals = (linhas || []).map((l) => num(l.valor)).filter((x) => x != null);
  const s = stats(vals);
  if (!s.n) return { linhas: [], bins: [], resumo: [] };
  const k = Math.max(1, Math.ceil(1 + Math.log2(s.n)));
  const amp = s.max - s.min;
  const w = amp === 0 ? 1 : amp / k;
  const bins = Array.from({ length: amp === 0 ? 1 : k }, (_, i) => ({ de: s.min + i * w, ate: s.min + (i + 1) * w, n: 0 }));
  for (const x of vals) {
    let i = amp === 0 ? 0 : Math.floor((x - s.min) / w);
    if (i >= bins.length) i = bins.length - 1;
    bins[i].n++;
  }
  return {
    linhas: linhas.filter((l) => num(l.valor) != null), bins, stats: s,
    resumo: [
      { r: 'Medições', v: s.n }, { r: 'Média', v: fmt(s.media) }, { r: 'Mediana', v: fmt(s.mediana) },
      { r: 'Desvio-padrão', v: fmt(s.dp) }, { r: 'Menor · maior', v: `${fmt(s.min)} · ${fmt(s.max)}` },
    ],
  };
}

/* ---------- Medir ---------- */
// Carta de controle de valores individuais (I-MR): limites = média ± 2,66 × amplitude móvel média.
function controle(linhas) {
  const rows = (linhas || []).filter((l) => num(l.valor) != null).map((l) => ({ ...l, _v: num(l.valor) }));
  const s = stats(rows.map((r) => r._v));
  if (s.n < 2) return { linhas: rows, resumo: s.n ? [{ r: 'Medições', v: s.n }] : [], fora: [] };
  const mr = rows.slice(1).map((r, i) => Math.abs(r._v - rows[i]._v));
  const mrBar = mr.reduce((a, b) => a + b, 0) / mr.length;
  const lsc = s.media + 2.66 * mrBar;
  // Contagens e tempos não ficam negativos: o limite inferior para em zero.
  const lic = s.min >= 0 ? Math.max(0, s.media - 2.66 * mrBar) : s.media - 2.66 * mrBar;
  rows.forEach((r) => { r._fora = r._v > lsc || r._v < lic; r._status = r._fora ? 'Fora de controle' : 'Dentro'; });
  // Regra de sequência: 7 pontos seguidos do mesmo lado da média indicam mudança no processo.
  let seq = 0, lado = 0, sequencia = false;
  for (const r of rows) {
    const l = Math.sign(r._v - s.media);
    if (l !== 0 && l === lado) seq++; else { seq = l === 0 ? 0 : 1; lado = l; }
    if (seq >= 7) sequencia = true;
  }
  const fora = rows.filter((r) => r._fora);
  return {
    linhas: rows, media: s.media, lsc, lic, fora, sequencia,
    cols: [{ k: '_status', r: 'Situação' }],
    resumo: [
      { r: 'Média', v: fmt(s.media) }, { r: 'Limite superior', v: fmt(lsc) }, { r: 'Limite inferior', v: fmt(lic) },
      { r: 'Pontos fora', v: fora.length },
      { r: 'Sequência de 7 do mesmo lado', v: sequencia ? 'Sim, investigar' : 'Não' },
    ],
  };
}

function nps(campos = {}) {
  const p = num(campos.promotores) ?? 0, n = num(campos.neutros) ?? 0, d = num(campos.detratores) ?? 0;
  const t = p + n + d;
  if (!t) return { resumo: [], score: null };
  const score = Math.round(((p - d) / t) * 100);
  const zona = score >= 75 ? 'Excelência' : score >= 50 ? 'Qualidade' : score >= 0 ? 'Aperfeiçoamento' : 'Crítica';
  return {
    score, zona, p, n, d, t,
    resumo: [
      { r: 'NPS', v: score }, { r: 'Zona', v: zona }, { r: 'Respostas', v: t },
      { r: 'Promotores', v: pct((p / t) * 100) }, { r: 'Detratores', v: pct((d / t) * 100) },
    ],
  };
}

function kpi(linhas) {
  const rows = filled(linhas, 'indicador').map((l) => {
    const m = num(l.meta), a = num(l.atual);
    let at = null;
    if (m != null && a != null) {
      if (l.sentido === 'Menor é melhor') at = a === 0 ? 100 : (m / a) * 100;
      else at = m === 0 ? null : (a / m) * 100;
    }
    const st = at == null ? '—' : at >= 100 ? 'Atingida' : at >= 90 ? 'Perto' : 'Abaixo';
    return { ...l, _at: at, _atT: at == null ? '—' : pct(at, 0), _st: st };
  });
  const ok = rows.filter((r) => r._st === 'Atingida').length;
  return { linhas: rows, cols: [{ k: '_atT', r: 'Atingimento' }, { k: '_st', r: 'Situação' }], resumo: rows.length ? [{ r: 'Metas atingidas', v: `${ok} de ${rows.length}` }] : [] };
}

function okr(linhas) {
  const rows = filled(linhas, 'kr').map((l) => {
    const i = num(l.inicio) ?? 0, m = num(l.meta), a = num(l.atual);
    const p = m == null || a == null || m === i ? null : Math.max(0, Math.min(100, ((a - i) / (m - i)) * 100));
    return { ...l, _p: p, _pT: p == null ? '—' : pct(p, 0) };
  });
  const vals = rows.map((r) => r._p).filter((x) => x != null);
  const media = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  return { linhas: rows, media, cols: [{ k: '_pT', r: 'Progresso' }], resumo: vals.length ? [{ r: 'Progresso do objetivo', v: pct(media, 0) }, { r: 'Leitura', v: media >= 70 ? 'Bom (0,7 já é sucesso em OKR)' : media >= 40 ? 'Em andamento' : 'Atrasado' }] : [] };
}

/* ---------- Colocar em prática / melhorar ---------- */
function riscos(linhas) {
  const nivel = (s) => (s == null ? null : s >= 17 ? 'Extremo' : s >= 10 ? 'Alto' : s >= 5 ? 'Médio' : 'Baixo');
  const rows = filled(linhas, 'risco').map((l) => {
    const p = num(l.prob), i = num(l.impacto);
    const s = p && i ? p * i : null;
    return { ...l, _s: s, _nivel: nivel(s) };
  }).sort((a, b) => (b._s ?? -1) - (a._s ?? -1));
  const alto = rows.filter((r) => r._nivel === 'Alto' || r._nivel === 'Extremo').length;
  return { linhas: rows, cols: [{ k: '_s', r: 'P×I' }, { k: '_nivel', r: 'Nível' }], resumo: rows.length ? [{ r: 'Riscos altos ou extremos', v: `${alto} de ${rows.length}` }] : [] };
}

function fmea(linhas) {
  const rows = filled(linhas, 'modo').map((l) => {
    const s = num(l.s), o = num(l.o), d = num(l.d);
    const npr = s && o && d ? s * o * d : null;
    return { ...l, _npr: npr, _alerta: s >= 9 ? 'Severidade crítica' : npr >= 100 ? 'Prioritário' : '' };
  }).sort((a, b) => (b._npr ?? -1) - (a._npr ?? -1));
  return { linhas: rows, cols: [{ k: '_npr', r: 'NPR (S×O×D)' }, { k: '_alerta', r: 'Atenção' }], resumo: rows.length && rows[0]._npr ? [{ r: 'Maior NPR', v: `${rows[0].modo} (${rows[0]._npr})` }] : [] };
}

function vsm(linhas) {
  const rows = filled(linhas, 'etapa').map((l) => ({ ...l, _c: num(l.ciclo) ?? 0, _e: num(l.espera) ?? 0 }));
  const va = rows.reduce((a, r) => a + r._c, 0), esp = rows.reduce((a, r) => a + r._e, 0);
  const lead = va + esp;
  const pior = [...rows].sort((a, b) => b._e - a._e)[0];
  return {
    linhas: rows, va, esp, lead,
    resumo: rows.length ? [
      { r: 'Tempo total (lead time)', v: dur(lead) }, { r: 'Tempo de trabalho', v: dur(va) },
      { r: 'Eficiência do fluxo', v: pct(lead ? (va / lead) * 100 : 0) }, { r: 'Maior espera', v: pior && pior._e ? pior.etapa : '—' },
    ] : [],
  };
}
// Durações em minutos, mostradas em dias úteis de 8 h quando passam de um dia.
function dur(min) {
  if (min == null) return '—';
  if (min >= 480) { const d = min / 480; return `${fmt(d)} ${Math.round(d * 10) / 10 < 2 ? 'dia útil' : 'dias úteis'}`; }
  if (min >= 60) return `${fmt(min / 60)} h`;
  return `${fmt(min, 0)} min`;
}

function toc(linhas, campos = {}) {
  const rows = filled(linhas, 'etapa').map((l) => ({ ...l, _cap: num(l.capacidade) }));
  const validos = rows.filter((r) => r._cap != null);
  const min = validos.length ? Math.min(...validos.map((r) => r._cap)) : null;
  const dem = num(campos.demanda);
  rows.forEach((r) => { r._g = r._cap != null && r._cap === min ? 'Gargalo' : ''; });
  const g = rows.find((r) => r._g);
  return {
    linhas: rows, min, demanda: dem,
    cols: [{ k: '_g', r: 'Restrição' }],
    resumo: g ? [
      { r: 'Gargalo', v: g.etapa }, { r: 'Capacidade do sistema', v: `${fmt(min, 0)} por dia` },
      ...(dem ? [{ r: 'Demanda', v: `${fmt(dem, 0)} por dia · ${dem > min ? `faltam ${fmt(dem - min, 0)}` : 'atendida'}` }] : []),
    ] : [],
  };
}

function gantt(linhas) {
  const d = (s) => (s ? new Date(`${s}T00:00:00`) : null);
  const rows = filled(linhas, 'atividade').map((l) => ({ ...l, _i: d(l.inicio), _f: d(l.fim) })).filter((r) => r._i && r._f && r._f >= r._i);
  if (!rows.length) return { linhas: [], resumo: [] };
  const ini = new Date(Math.min(...rows.map((r) => r._i))), fim = new Date(Math.max(...rows.map((r) => r._f)));
  const dias = Math.round((fim - ini) / 86400000) + 1;
  return { linhas: rows, ini, fim, dias, resumo: [{ r: 'Duração total', v: `${dias} dias corridos` }, { r: 'Atividades', v: rows.length }] };
}

function rowsTotal(linhas, key) { return (linhas || []).reduce((a, l) => a + (num(l[key]) ?? 0), 0); }

return { num, round, pct, fmt, gut, rice, decisao, esforcoImpacto, stakeholders, bcg, abc, pareto, DIAS, verificacao, stats, histograma, controle, nps, kpi, okr, riscos, fmea, vsm, dur, toc, gantt, rowsTotal };
})();
/* ---- db.js ---- */
const M_db = (() => {
// Camada mínima sobre o IndexedDB. Cada coleção é um object store com chave "id".
const DB_NAME = 'escopo';
const VERSION = 2;
const STORES = ['casos', 'settings', 'tombstones'];

let dbPromise;
function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Feche as outras janelas do ESCOPO e recarregue.'));
    });
  }
  return dbPromise;
}

async function run(stores, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let result;
    const r = fn(tx);
    if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transação abortada'));
  });
}

const db = {
  all: (s) => run(s, 'readonly', (tx) => tx.objectStore(s).getAll()),
  get: (s, id) => run(s, 'readonly', (tx) => tx.objectStore(s).get(id)),
  put: (s, v) => run(s, 'readwrite', (tx) => { tx.objectStore(s).put(v); }),
  del: (s, id) => run(s, 'readwrite', (tx) => { tx.objectStore(s).delete(id); }),
  replaceAll: (data) => run(STORES, 'readwrite', (tx) => {
    for (const s of STORES) {
      const st = tx.objectStore(s);
      st.clear();
      for (const v of data[s] || []) st.put(v);
    }
  }),
};

return { STORES, db };
})();
/* ---- sync.js ---- */
const M_sync = (() => {
// Sincronização entre aparelhos (mesma base do ARSENAL, no mesmo projeto Firebase).
//
// Modelo: o IndexedDB de cada aparelho continua sendo a fonte principal (o app funciona
// offline). Cada registro vira um documento na nuvem em users/{uid}/escopo/{coleção~id}
// (o ARSENAL usa users/{uid}/items: as duas áreas não se misturam)
// com: s (coleção), i (id), u (hora da última mudança, ms), d (excluído), v (dados) e
// t (hora do servidor, usada para buscar só o que mudou). Em conflito, vence a mudança
// mais recente (maior "u"). Exclusões viram "tombstones" para se propagarem.
//
// A nuvem padrão é o Firebase (Google), carregado sob demanda do CDN oficial. Os
// módulos ficam em cache pelo service worker, então o app abre offline mesmo assim.

const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };

const keyOf = (s, i) => `${s}~${i}`;

/* ---------- Mesclagem (função pura, testável) ----------
   Recebe as entradas locais e remotas ({s,i,u,d,v}) e diz o que enviar e o que aplicar. */
function plan(localList, remoteList) {
  const L = new Map(localList.map((e) => [keyOf(e.s, e.i), e]));
  const R = new Map(remoteList.map((e) => [keyOf(e.s, e.i), e]));
  const push = [];
  const apply = [];
  for (const [k, l] of L) {
    const r = R.get(k);
    if (!r || l.u > r.u) push.push(l);
    else if (r.u > l.u) apply.push(r);
  }
  for (const [k, r] of R) if (!L.has(k) && !r.d) apply.push(r);
  return { push, apply };
}

/* ---------- Backend Firebase ---------- */
async function firebaseBackend(config) {
  const [A, Au, F] = await Promise.all([
    import(`${FB}firebase-app.js`),
    import(`${FB}firebase-auth.js`),
    import(`${FB}firebase-firestore.js`),
  ]);
  const app = A.initializeApp(config);
  const auth = Au.initializeAuth(app, {
    persistence: [Au.indexedDBLocalPersistence],
    popupRedirectResolver: Au.browserPopupRedirectResolver,
  });
  let fs;
  try {
    fs = F.initializeFirestore(app, {
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    });
  } catch {
    fs = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
  }
  const col = (uid) => F.collection(fs, 'users', uid, 'escopo');
  const toEntry = (snap) => {
    const x = snap.data({ serverTimestamps: 'estimate' });
    return { s: x.s, i: x.i, u: x.u || 0, d: !!x.d, v: x.v ?? null, t: x.t?.toMillis?.() ?? 0, pending: snap.metadata.hasPendingWrites };
  };
  return {
    onAuth: (cb) => Au.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: u.email || u.displayName || 'conta Google' } : null)),
    signIn: (e, p) => Au.signInWithEmailAndPassword(auth, e, p),
    signUp: (e, p) => Au.createUserWithEmailAndPassword(auth, e, p),
    google: () => Au.signInWithPopup(auth, new Au.GoogleAuthProvider()),
    reset: (e) => Au.sendPasswordResetEmail(auth, e),
    signOut: () => Au.signOut(auth),
    getAll: async (uid) => (await F.getDocs(col(uid))).docs.map(toEntry),
    listen: (uid, since, cb, onErr) => F.onSnapshot(
      F.query(col(uid), F.where('t', '>=', F.Timestamp.fromMillis(since))),
      { includeMetadataChanges: true },
      (snap) => cb(snap.docChanges().filter((c) => c.type !== 'removed').map((c) => toEntry(c.doc)), snap.metadata.fromCache),
      onErr
    ),
    put: (uid, e) => F.setDoc(F.doc(col(uid), keyOf(e.s, e.i)), {
      s: e.s, i: e.i, u: e.u, d: !!e.d, v: e.d ? null : e.v, t: F.serverTimestamp(),
    }),
  };
}

/* ---------- Mensagens de erro em português ---------- */
function errorText(err) {
  const code = err?.code || '';
  const map = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'Não existe conta com esse e-mail.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Use “Entrar”.',
    'auth/weak-password': 'Senha fraca: use pelo menos 6 caracteres.',
    'auth/missing-password': 'Digite a senha.',
    'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
    'auth/network-request-failed': 'Sem internet. Tente de novo quando estiver conectado.',
    'auth/popup-closed-by-user': 'Janela do Google fechada antes de concluir.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Use e-mail e senha.',
    'auth/unauthorized-domain': 'Este endereço não está autorizado no Firebase.',
    'auth/operation-not-allowed': 'Esse tipo de login não está ativado no Firebase.',
    'auth/admin-restricted-operation': 'Criação de contas desativada no Firebase. Use “Entrar”.',
    'permission-denied': 'A nuvem recusou o acesso. Confira as regras do Firestore.',
    'unavailable': 'Nuvem indisponível no momento. Os dados ficam salvos no aparelho.',
  };
  if (code.startsWith('auth/api-key-not-valid') || code === 'auth/invalid-api-key') return 'Configuração do Firebase inválida: confira o arquivo firebase-config.js.';
  if (code === 'auth/configuration-not-found') return 'O login ainda não foi ativado no Firebase.';
  return map[code] || err?.message || 'Erro desconhecido.';
}

/* ---------- Controlador ----------
   hooks:
     localEntries()        -> todas as entradas locais {s,i,u,d,v}
     localEntry(s, i)      -> entrada local ou null
     apply(entries)        -> grava no aparelho o que veio da nuvem
     clearTombstone(s, i)  -> descarta uma exclusão já enviada
     onChange(state)       -> estado mudou (para a interface) */
// schema: versão das coleções do app. Quando muda (coleções novas), o aparelho refaz a
// mesclagem completa uma vez, para buscar registros que a versão antiga ignorava.
function createSync({ config, hooks, backendFactory = firebaseBackend, ns = '', schema = 1 }) {
  const LS = { uid: `${ns}escopo.sync.uid`, seen: `${ns}escopo.sync.seen`, dirty: `${ns}escopo.sync.dirty`, last: `${ns}escopo.sync.last`, schema: `${ns}escopo.sync.schema` };
  const st = { status: config ? 'loading' : 'off', user: null, lastSync: lsGet(LS.last), error: null };
  let be = null;
  let unsub = null;
  let fullRunning = false;
  const emit = () => hooks.onChange({ ...st });
  const dirty = new Set(lsGet(LS.dirty) || []);
  const saveDirty = () => lsSet(LS.dirty, [...dirty]);

  function fail(err) {
    console.warn('Sincronização:', err);
    st.error = errorText(err);
    st.status = err?.code === 'unavailable' ? 'offline' : 'error';
    emit();
  }
  const put = (e) => {
    be.put(st.user.uid, e).catch(fail);
    if (e.d) hooks.clearTombstone(e.s, e.i);
  };

  function flush() {
    if (!be || !st.user || fullRunning) return;
    for (const k of dirty) {
      const [s, ...rest] = k.split('~');
      const e = hooks.localEntry(s, rest.join('~'));
      if (e) put(e);
      dirty.delete(k);
    }
    saveDirty();
  }

  async function full() {
    if (!be || !st.user) return;
    fullRunning = true;
    st.status = 'syncing';
    st.error = null;
    emit();
    try {
      const remote = await be.getAll(st.user.uid);
      const { push, apply } = plan(hooks.localEntries(), remote);
      if (apply.length) await hooks.apply(apply);
      push.forEach(put);
      const seen = Math.max(lsGet(LS.seen) || 0, ...remote.map((e) => e.t));
      lsSet(LS.seen, seen);
      lsSet(LS.uid, st.user.uid);
      lsSet(LS.schema, schema);
      st.lastSync = Date.now();
      lsSet(LS.last, st.lastSync);
      st.status = navigator.onLine === false ? 'offline' : 'ok';
      emit();
      listen();
      return { pushed: push.length, applied: apply.length };
    } catch (err) {
      fail(err);
      return null;
    } finally {
      fullRunning = false;
      flush(); // envia o que mudou no aparelho enquanto a mesclagem rodava
    }
  }

  function listen() {
    unsub?.();
    const since = lsGet(LS.seen) || 0;
    unsub = be.listen(st.user.uid, since, async (entries, fromCache) => {
      const fresh = entries.filter((e) => !e.pending);
      const apply = fresh.filter((e) => {
        const l = hooks.localEntry(e.s, e.i);
        return l ? e.u > l.u : !e.d;
      });
      if (apply.length) await hooks.apply(apply);
      if (fresh.length) lsSet(LS.seen, Math.max(lsGet(LS.seen) || 0, ...fresh.map((e) => e.t)));
      st.status = fromCache ? 'offline' : 'ok';
      if (!fromCache) { st.lastSync = Date.now(); lsSet(LS.last, st.lastSync); st.error = null; }
      emit();
    }, fail);
  }

  async function onUser(user) {
    st.user = user;
    if (!user) {
      unsub?.();
      unsub = null;
      st.status = 'signedOut';
      emit();
      return;
    }
    if (lsGet(LS.uid) !== user.uid) {
      lsSet(LS.seen, 0); // conta nova neste aparelho: mescla tudo uma vez
      await full();
    } else if (lsGet(LS.schema) !== schema) {
      await full(); // app atualizado com coleções novas: mescla tudo uma vez
    } else {
      st.status = 'syncing';
      emit();
      flush();
      listen();
    }
  }

  const ready = (async () => {
    if (!config) return;
    try {
      be = await backendFactory(config);
      be.onAuth((u) => { onUser(u); });
    } catch (err) {
      // Sem internet na primeira abertura, o SDK não carrega. O app segue local.
      st.status = 'unavailable';
      st.error = 'Não foi possível carregar a sincronização (sem internet?). Os dados ficam salvos no aparelho.';
      emit();
    }
  })();

  addEventListener('online', () => { if (st.user) { st.status = 'syncing'; emit(); flush(); } });
  addEventListener('offline', () => { if (st.user) { st.status = 'offline'; emit(); } });

  const guard = async (fn) => {
    await ready;
    if (!be) throw new Error(st.error || 'Sincronização indisponível.');
    st.error = null;
    try { return await fn(); } catch (err) { st.error = errorText(err); emit(); throw err; }
  };

  return {
    get state() { return { ...st }; },
    ready,
    // Chamado a cada mudança local. Só registra pendências se este aparelho já sincronizou
    // alguma vez (antes disso, a primeira mesclagem envia tudo).
    track(s, i) {
      if (!config || !lsGet(LS.uid)) return;
      dirty.add(keyOf(s, i));
      saveDirty();
      flush();
    },
    signIn: (e, p) => guard(() => be.signIn(e, p)),
    signUp: (e, p) => guard(() => be.signUp(e, p)),
    google: () => guard(() => be.google()),
    reset: (e) => guard(() => be.reset(e)),
    signOut: () => guard(() => be.signOut()),
    syncNow: () => guard(() => full()),
  };
}

return { keyOf, plan, firebaseBackend, errorText, createSync };
})();
/* ---- firebase-config.js ---- */
const M_firebase_config = (() => {
// Configuração da sincronização (Firebase): o mesmo projeto do ARSENAL, "arsenal-2755a".
// Os casos do ESCOPO ficam em users/{uid}/escopo, separados dos dados do ARSENAL.
// Esses valores NÃO são senha: identificam o projeto e podem ficar públicos.
// Quem protege os dados são o login e as regras do Firestore.
// Para desligar a sincronização, troque o bloco por: export const firebaseConfig = null;
const firebaseConfig = {
  apiKey: 'AIzaSyDkAJlgUElJWy-7hkBVlmLaltGNH7BQXZQ',
  authDomain: 'arsenal-2755a.firebaseapp.com',
  projectId: 'arsenal-2755a',
  storageBucket: 'arsenal-2755a.firebasestorage.app',
  messagingSenderId: '57195757975',
  appId: '1:57195757975:web:d419e0f5409011698704d2',
};

return { firebaseConfig };
})();
/* ---- ferramentas-1.js ---- */
const M_ferramentas_1 = (() => {
// Grupos 1 (Entender o problema) e 2 (Priorizar).
// Cada ferramenta: guia (oque, quando, passos, dicas, cuidados), formulário (form) e exemplo.
// Tipos de campo: texto, longo, num. Tipos de coluna: texto, num, escala (1–5), escala10, data, opcao.

const G1 = [
  {
    id: 'sipoc', nome: 'SIPOC', grupo: 1, pag: 6,
    resumo: 'O processo inteiro numa folha: de quem vem, o que entra, o que se faz, o que sai e para quem.',
    oque: 'Mapa de alto nível com cinco colunas: Fornecedores (Suppliers), Entradas (Inputs), Processo, Saídas (Outputs) e Clientes (Customers). Serve para todos combinarem onde o processo começa e onde termina antes de discutir problema ou solução.',
    quando: ['No início de qualquer trabalho de melhoria, para delimitar o escopo', 'Quando ninguém concorda sobre quem é o cliente do processo', 'Para apresentar um processo a quem chega na seção'],
    passos: ['Dê nome ao processo e defina o primeiro e o último passo', 'Escreva o Processo no meio, em 4 a 7 etapas grandes (verbo + objeto)', 'Liste as Saídas e quem as recebe (Clientes)', 'Liste as Entradas necessárias e quem as fornece (Fornecedores)', 'Confira com quem executa: falta alguma entrada ou cliente?'],
    dicas: ['Comece pelo P do meio, depois vá para a direita (saídas e clientes) e por último para a esquerda', 'Cliente pode ser interno: outra seção, o comandante, o militar atendido'],
    cuidados: ['Detalhar demais: SIPOC é visão de helicóptero; o detalhe fica no fluxograma', 'Esquecer o cliente final e listar só quem está perto'],
    combina: ['fluxograma', 'vsm', 'stakeholders'],
    form: {
      campos: [{ k: 'processo', r: 'Nome do processo', d: 'Ex.: Movimentação de militar transferido' }],
      quads: [
        { k: 's', r: 'Fornecedores', d: 'Quem fornece as entradas' }, { k: 'i', r: 'Entradas', d: 'Documentos, dados, materiais' },
        { k: 'p', r: 'Processo', d: 'Etapas, uma por linha' }, { k: 'o', r: 'Saídas', d: 'O que o processo entrega' },
        { k: 'c', r: 'Clientes', d: 'Quem recebe as saídas' },
      ], layout: 'colunas',
    },
    exemplo: {
      titulo: 'Apresentação de militar transferido na OM',
      contexto: 'A Seção de Pessoal (S1) de um batalhão quer entender o processo de apresentação de militares transferidos, que costuma atrasar a inclusão em folha.',
      dados: {
        campos: { processo: 'Apresentação e inclusão de militar transferido' },
        quads: {
          s: 'OM de origem\nDGP / boletim de movimentação\nPróprio militar\nSeção de saúde',
          i: 'Publicação da movimentação\nDocumentação pessoal\nAlterações e ficha individual\nInspeção de saúde',
          p: 'Receber o militar e conferir a publicação\nConferir documentos\nPublicar a apresentação em boletim interno\nIncluir no sistema de pessoal e em folha\nDistribuir para a subunidade',
          o: 'Apresentação publicada\nCadastro atualizado\nMilitar incluído em folha\nMilitar distribuído',
          c: 'Militar transferido\nSubunidade de destino\nSeção de pagamento\nComando da OM',
        },
      },
    },
  },
  {
    id: 'fluxograma', nome: 'Fluxograma de Processo', grupo: 1, pag: 8,
    resumo: 'O passo a passo do processo desenhado, com decisões, responsáveis e tempos.',
    oque: 'Representação gráfica da sequência de atividades de um processo, com início, atividades, decisões (sim/não) e fim. Mostra retrabalhos, voltas, esperas e etapas que ninguém sabia que existiam.',
    quando: ['Para padronizar como uma tarefa é feita', 'Para achar retrabalho, idas e vindas e gargalos', 'Para treinar quem acabou de chegar'],
    passos: ['Defina o início e o fim (use o SIPOC)', 'Liste as atividades na ordem real, como é feito hoje, não como deveria ser', 'Marque as decisões e para onde vai cada resposta', 'Anote o responsável e o tempo de cada etapa', 'Valide com quem executa e marque as etapas que não agregam valor'],
    dicas: ['Desenhe primeiro o "como é"; o "como deveria ser" vem depois', 'Etapas com volta para trás costumam ser retrabalho: investigue'],
    cuidados: ['Desenhar a norma em vez da prática', 'Misturar dois processos no mesmo fluxo'],
    combina: ['sipoc', 'vsm', 'pokayoke'],
    form: {
      campos: [{ k: 'processo', r: 'Processo', d: 'Ex.: Concessão de férias' }],
      cols: [
        { k: 'etapa', r: 'Etapa', t: 'texto', w: 3 },
        { k: 'tipo', r: 'Tipo', t: 'opcao', o: ['Início', 'Atividade', 'Decisão', 'Espera', 'Fim'] },
        { k: 'resp', r: 'Responsável', t: 'texto' },
        { k: 'obs', r: 'Se "não" / observação', t: 'texto', w: 2 },
      ],
      vis: 'fluxo',
      modelo: { linhas: [{ etapa: '', tipo: 'Início' }, { etapa: '', tipo: 'Atividade' }, { etapa: '', tipo: 'Fim' }] },
    },
    exemplo: {
      titulo: 'Concessão de férias na subunidade',
      contexto: 'O pedido de férias passa por várias mãos e às vezes volta para correção. O fluxograma mostra onde.',
      dados: {
        campos: { processo: 'Concessão de férias' },
        linhas: [
          { etapa: 'Militar preenche o pedido de férias', tipo: 'Início', resp: 'Militar' },
          { etapa: 'Sargenteante confere o plano de férias da SU', tipo: 'Atividade', resp: 'Sargenteante' },
          { etapa: 'Período está previsto no plano?', tipo: 'Decisão', resp: 'Sargenteante', obs: 'Não: devolve ao militar para ajustar a data' },
          { etapa: 'Comandante da SU dá o ciente', tipo: 'Atividade', resp: 'Cmt SU' },
          { etapa: 'Aguarda remessa à S1 (lote semanal)', tipo: 'Espera', resp: 'Sargenteante', obs: 'Até 5 dias parado' },
          { etapa: 'S1 confere e minuta a nota para o boletim', tipo: 'Atividade', resp: 'S1' },
          { etapa: 'Documentação completa?', tipo: 'Decisão', resp: 'S1', obs: 'Não: volta à SU (retrabalho)' },
          { etapa: 'Publicação em boletim interno', tipo: 'Fim', resp: 'Ajudância' },
        ],
      },
    },
  },
  {
    id: 'ishikawa', nome: 'Diagrama de Ishikawa', grupo: 1, pag: 10,
    resumo: 'Espinha de peixe: organiza as possíveis causas de um efeito em 6 famílias (6M).',
    oque: 'Também chamado de diagrama de causa e efeito. O problema fica na "cabeça do peixe" e as causas possíveis são agrupadas nas espinhas: Método, Máquina, Mão de obra, Material, Medida e Meio ambiente.',
    quando: ['Em reunião de análise de um problema, para não pular direto para a solução', 'Quando há muitas opiniões soltas sobre a causa', 'Antes dos 5 Porquês, para escolher qual causa aprofundar'],
    passos: ['Escreva o efeito (problema) de forma objetiva e medível', 'Para cada M, pergunte "o que neste grupo pode causar o efeito?"', 'Escreva uma causa por linha, sem julgar ainda', 'Marque as 2 ou 3 causas mais prováveis', 'Confirme com dados (Folha de Verificação, Pareto) antes de agir'],
    dicas: ['Os 6M são um roteiro, não uma camisa de força: deixe vazia a espinha que não se aplica', 'Use verbo e fato: "escala publicada com 1 dia de antecedência" é melhor que "falta de planejamento"'],
    cuidados: ['Tratar hipótese como causa comprovada', 'Escrever o efeito vago ("serviço ruim")'],
    combina: ['porques', 'verificacao', 'pareto'],
    form: {
      campos: [{ k: 'efeito', r: 'Efeito (problema)', d: 'Ex.: 30% das viaturas saem com atraso' }],
      quads: [
        { k: 'metodo', r: 'Método' }, { k: 'maquina', r: 'Máquina' }, { k: 'mao', r: 'Mão de obra' },
        { k: 'material', r: 'Material' }, { k: 'medida', r: 'Medida' }, { k: 'meio', r: 'Meio ambiente' },
      ], layout: 'ishikawa',
    },
    exemplo: {
      titulo: 'Atraso na saída de viaturas',
      contexto: 'O pelotão de transporte registrou que 30% das saídas de viatura no último mês passaram do horário previsto.',
      dados: {
        campos: { efeito: '30% das viaturas saem depois do horário previsto' },
        quads: {
          metodo: 'Pedido de viatura chega no mesmo dia\nNão há checklist de saída padronizado',
          maquina: 'Viaturas paradas aguardando manutenção\nBateria descarregada em viatura pouco usada',
          mao: 'Motorista escalado também cumpre outro serviço\nPoucos motoristas habilitados na categoria D',
          material: 'Falta de cartão de combustível na hora\nPeças de reposição com atraso',
          medida: 'Horário de saída não é registrado no sistema\nNão se mede o tempo de preparação',
          meio: 'Garagem com uma só saída\nChuva atrasa a inspeção externa',
        },
      },
    },
  },
  {
    id: 'porques', nome: '5 Porquês', grupo: 1, pag: 12,
    resumo: 'Pergunte "por quê?" até sair do sintoma e chegar à causa que dá para corrigir.',
    oque: 'Técnica simples de análise de causa raiz: parte do problema e pergunta "por quê?" sucessivamente, em geral umas cinco vezes, até encontrar uma causa sobre a qual se possa agir e que, corrigida, impede a repetição.',
    quando: ['Problemas de causa única ou cadeia linear', 'Depois do Ishikawa, para aprofundar a causa mais provável', 'Em análise de falha ou incidente simples'],
    passos: ['Escreva o problema como fato observado', 'Pergunte "por que isso aconteceu?" e responda com fato, não com culpado', 'Repita a pergunta sobre a resposta anterior', 'Pare quando a resposta for algo que a organização controla e possa corrigir', 'Teste de volta: "se eu corrigir isto, o problema some?"'],
    dicas: ['Cinco é referência: às vezes três bastam, às vezes são sete', 'Se aparecerem duas respostas, abra dois ramos'],
    cuidados: ['Parar em "erro humano": pergunte por que o erro foi possível', 'Responder com opinião em vez de fato verificado'],
    combina: ['ishikawa', 'w2h', 'pokayoke'],
    form: {
      campos: [
        { k: 'problema', r: 'Problema', t: 'longo', d: 'O que aconteceu, onde e quando' },
        { k: 'p1', r: '1º Por quê?' }, { k: 'p2', r: '2º Por quê?' }, { k: 'p3', r: '3º Por quê?' },
        { k: 'p4', r: '4º Por quê?' }, { k: 'p5', r: '5º Por quê?' },
        { k: 'raiz', r: 'Causa raiz', t: 'longo' }, { k: 'acao', r: 'Ação para eliminar a causa', t: 'longo' },
      ], vis: 'cadeia',
    },
    exemplo: {
      titulo: 'Militar ficou sem receber o adicional no mês',
      contexto: 'Um sargento transferido não recebeu o adicional de habilitação no primeiro pagamento na nova OM.',
      dados: {
        campos: {
          problema: 'Sargento transferido em março não recebeu o adicional de habilitação no pagamento de abril.',
          p1: 'O adicional não estava lançado no sistema de pagamento da nova OM.',
          p2: 'A S1 não enviou a alteração para a seção de pagamento.',
          p3: 'A S1 não sabia que o militar tinha o adicional.',
          p4: 'A ficha recebida da OM de origem não destacava os adicionais em vigor.',
          p5: 'Não há item de conferência de adicionais no checklist de apresentação.',
          raiz: 'O checklist de apresentação de transferidos não exige conferir os adicionais em vigor.',
          acao: 'Incluir no checklist a conferência de adicionais e auxílios e enviar à seção de pagamento no mesmo dia da apresentação.',
        },
      },
    },
  },
  {
    id: 'pareto', nome: 'Gráfico de Pareto', grupo: 1, pag: 14,
    resumo: 'Poucas causas respondem pela maior parte dos problemas: o gráfico mostra quais são.',
    oque: 'Gráfico de barras em ordem decrescente com a linha do percentual acumulado. Baseia-se no princípio 80/20: cerca de 80% das ocorrências costumam vir de cerca de 20% das causas (as "poucas vitais").',
    quando: ['Para decidir onde concentrar esforço', 'Depois de coletar dados com a Folha de Verificação', 'Para mostrar ao comando por que uma causa foi escolhida'],
    passos: ['Defina o que contar (ocorrências, horas, custo) e o período', 'Liste as categorias e a contagem de cada uma', 'O app ordena do maior para o menor e calcula o acumulado', 'Identifique as categorias até cerca de 80% do acumulado', 'Ataque primeiro essas "poucas vitais"'],
    dicas: ['Agrupe categorias muito pequenas em "Outros", e deixe "Outros" no fim', 'Refaça o gráfico depois da ação: a barra atacada deve cair'],
    cuidados: ['Contar frequência quando o que importa é o custo ou a gravidade', 'Usar dados de um período curto ou atípico'],
    combina: ['verificacao', 'ishikawa', 'abc'],
    form: {
      campos: [{ k: 'tema', r: 'O que está sendo contado', d: 'Ex.: Motivos de devolução de processos, jan–mar' }],
      cols: [{ k: 'causa', r: 'Categoria / causa', t: 'texto', w: 3 }, { k: 'n', r: 'Ocorrências', t: 'num' }],
      calc: 'pareto', vis: 'pareto',
    },
    exemplo: {
      titulo: 'Motivos de devolução de processos de pessoal',
      contexto: 'A seção de pessoal de uma Região Militar contou, em um trimestre, por que os processos enviados pelas OM voltaram para correção.',
      dados: {
        campos: { tema: 'Processos devolvidos às OM, 1º trimestre (184 devoluções)' },
        linhas: [
          { causa: 'Documento obrigatório faltando', n: 71 }, { causa: 'Assinatura ou data ausente', n: 46 },
          { causa: 'Dado divergente do sistema', n: 29 }, { causa: 'Modelo desatualizado', n: 14 },
          { causa: 'Fundamentação legal errada', n: 11 }, { causa: 'Enviado à seção errada', n: 8 }, { causa: 'Outros', n: 5 },
        ],
      },
    },
  },
  {
    id: 'verificacao', nome: 'Folha de Verificação', grupo: 1, pag: 16,
    resumo: 'Formulário simples para contar ocorrências na hora em que acontecem.',
    oque: 'Planilha de coleta em que se marca cada ocorrência por categoria e por período. Transforma "acho que acontece muito" em número, e alimenta o Pareto e o Histograma.',
    quando: ['Antes de analisar um problema, para ter dados reais', 'Para confirmar uma causa apontada no Ishikawa', 'Para acompanhar se uma ação reduziu as ocorrências'],
    passos: ['Defina exatamente o que será contado e como reconhecer cada categoria', 'Escolha o período (ex.: uma semana) e quem anota', 'Marque cada ocorrência na hora, na categoria e no dia', 'Some por categoria e por dia', 'Leve os totais para o Pareto'],
    dicas: ['Poucas categorias e bem definidas; deixe uma linha "Outros" com descrição', 'Quem vive o processo é quem deve anotar'],
    cuidados: ['Preencher de memória no fim do dia', 'Mudar as categorias no meio da coleta'],
    combina: ['pareto', 'histograma', 'ishikawa'],
    form: {
      campos: [{ k: 'tema', r: 'O que está sendo verificado', d: 'Ex.: Pendências no atendimento do protocolo' }, { k: 'periodo', r: 'Período', d: 'Ex.: 6 a 10 de outubro' }],
      cols: [{ k: 'item', r: 'Ocorrência', t: 'texto', w: 3 }, { k: 'seg', r: 'Seg', t: 'num' }, { k: 'ter', r: 'Ter', t: 'num' }, { k: 'qua', r: 'Qua', t: 'num' }, { k: 'qui', r: 'Qui', t: 'num' }, { k: 'sex', r: 'Sex', t: 'num' }],
      calc: 'verificacao',
    },
    exemplo: {
      titulo: 'Pendências no balcão de atendimento da S1',
      contexto: 'O sargento do balcão anotou, durante uma semana, por que cada atendimento não pôde ser concluído na hora.',
      dados: {
        campos: { tema: 'Atendimentos não concluídos no balcão da S1', periodo: 'Semana de 6 a 10 de outubro' },
        linhas: [
          { item: 'Falta de documento do militar', seg: 6, ter: 4, qua: 5, qui: 3, sex: 7 },
          { item: 'Sistema fora do ar', seg: 0, ter: 3, qua: 0, qui: 4, sex: 0 },
          { item: 'Responsável pela assinatura ausente', seg: 2, ter: 1, qua: 3, qui: 1, sex: 4 },
          { item: 'Pedido fora da competência da S1', seg: 1, ter: 2, qua: 1, qui: 0, sex: 1 },
        ],
      },
    },
  },
  {
    id: 'histograma', nome: 'Histograma', grupo: 1, pag: 18,
    resumo: 'Mostra como os valores medidos se distribuem: onde se concentram e quanto variam.',
    oque: 'Gráfico de barras que agrupa medições (tempo, quantidade, nota) em faixas e mostra quantas caem em cada faixa. Revela se o processo é estável, se tem dois comportamentos misturados ou valores fora do comum.',
    quando: ['Para entender a variação de um tempo de atendimento ou prazo', 'Para comparar antes e depois de uma melhoria', 'Para ver se uma meta é realista diante da variação atual'],
    passos: ['Colete pelo menos 30 medições do mesmo indicador', 'Lance os valores, um por linha', 'O app define as faixas (regra de Sturges) e conta cada uma', 'Observe o formato: centrado, inclinado, com dois picos, com valores isolados', 'Compare com o limite ou a meta'],
    dicas: ['Dois picos geralmente indicam dois processos misturados (dois turnos, duas equipes)', 'Valores isolados longe do resto merecem uma investigação própria'],
    cuidados: ['Tirar conclusão com poucas medições', 'Misturar unidades ou períodos diferentes'],
    combina: ['verificacao', 'controle', 'kpi'],
    form: {
      campos: [{ k: 'tema', r: 'O que foi medido', d: 'Ex.: Dias para publicar uma transferência' }, { k: 'unidade', r: 'Unidade', d: 'Ex.: dias' }],
      cols: [{ k: 'valor', r: 'Valor medido', t: 'num' }, { k: 'obs', r: 'Observação', t: 'texto', w: 2 }],
      calc: 'histograma', vis: 'histograma',
    },
    exemplo: {
      titulo: 'Prazo para publicar transferências',
      contexto: 'A S1 mediu quantos dias úteis se passaram entre o recebimento da movimentação e a publicação em boletim, em 32 casos.',
      dados: {
        campos: { tema: 'Dias úteis entre o recebimento e a publicação da transferência', unidade: 'dias' },
        linhas: [3, 4, 2, 5, 4, 3, 6, 4, 5, 3, 4, 7, 5, 4, 3, 2, 4, 5, 6, 4, 3, 5, 4, 12, 4, 5, 3, 4, 6, 5, 4, 3].map((v) => ({ valor: v, obs: v === 12 ? 'Militar em missão no exterior' : '' })),
      },
    },
  },
  {
    id: 'csd', nome: 'Matriz CSD', grupo: 1, extra: true,
    resumo: 'Separa o que já se sabe, o que se supõe e o que ainda é dúvida.',
    oque: 'Três colunas: Certezas (fatos comprovados), Suposições (o que acreditamos, mas não verificamos) e Dúvidas (o que precisamos descobrir). Evita que um palpite seja tratado como fato no começo de um trabalho.',
    quando: ['No primeiro encontro de um grupo de trabalho', 'Ao receber uma demanda pouco clara do escalão superior', 'Para planejar o que pesquisar ou perguntar'],
    passos: ['Liste tudo o que o grupo sabe sobre o tema', 'Mova cada item para a coluna certa: tem prova? é certeza', 'Para cada suposição, defina como validar', 'Transforme cada dúvida em pergunta com responsável', 'Revise a matriz conforme as respostas chegam'],
    dicas: ['Uma suposição validada vira certeza; uma derrubada sai da matriz', 'As dúvidas viram a pauta da próxima reunião ou da diligência'],
    cuidados: ['Colocar opinião do chefe como certeza sem verificar'],
    combina: ['ishikawa', 'stakeholders', 'w2h'],
    form: { campos: [{ k: 'tema', r: 'Tema', d: 'Ex.: Implantação do agendamento on-line na S1' }], quads: [{ k: 'c', r: 'Certezas' }, { k: 's', r: 'Suposições' }, { k: 'd', r: 'Dúvidas' }], layout: 'colunas' },
    exemplo: {
      titulo: 'Agendamento on-line de atendimento na S1',
      contexto: 'O comando pediu um estudo para implantar agendamento de atendimento na seção de pessoal.',
      dados: {
        campos: { tema: 'Implantar agendamento on-line de atendimento na S1' },
        quads: {
          c: 'A fila do balcão passa de 40 min às segundas\n70% dos atendimentos são de documentação\nA OM tem intranet própria',
          s: 'Os militares preferem agendar pelo celular\nO agendamento reduz a fila pela metade\nA equipe atual dá conta sem reforço',
          d: 'A intranet aceita um formulário de agendamento?\nQuem administra a agenda?\nComo atender quem não agendou?',
        },
      },
    },
  },
  {
    id: 'arvore', nome: 'Árvore de Problemas', grupo: 1, extra: true,
    resumo: 'Problema no tronco, causas nas raízes, efeitos nos galhos.',
    oque: 'Diagrama usado em projetos públicos e no marco lógico: o problema central fica no meio, as causas embaixo (raízes) e as consequências em cima (galhos). Depois, invertendo cada frase, nasce a árvore de objetivos.',
    quando: ['Para fundamentar um projeto ou pedido de recurso', 'Para explicar a um decisor por que um problema importa', 'Quando as causas e os efeitos estão misturados na discussão'],
    passos: ['Escreva o problema central como uma situação negativa (não como falta de solução)', 'Liste as causas diretas e, abaixo delas, as causas das causas', 'Liste os efeitos que o problema gera', 'Confira a lógica de baixo para cima: "isto causa aquilo"', 'Inverta as frases para obter objetivos'],
    dicas: ['"Falta de sistema" não é problema, é solução disfarçada', 'Use a árvore como base do 5W2H ou do A3'],
    cuidados: ['Juntar dois problemas centrais na mesma árvore'],
    combina: ['ishikawa', 'a3', 'okr'],
    form: { campos: [{ k: 'problema', r: 'Problema central', t: 'longo' }], quads: [{ k: 'efeitos', r: 'Efeitos (galhos)' }, { k: 'causas', r: 'Causas (raízes)' }], layout: 'arvore' },
    exemplo: {
      titulo: 'Baixa aprovação no teste físico',
      contexto: 'Uma OM teve 22% de reprovação no último Teste de Avaliação Física e o comando quer um projeto de recuperação.',
      dados: {
        campos: { problema: '22% do efetivo reprovado no último Teste de Avaliação Física' },
        quads: {
          efeitos: 'Militares impedidos de cursos e promoções\nMais afastamentos por lesão\nQueda do preparo para missões\nDesgaste da imagem da OM',
          causas: 'Treinamento físico cancelado por serviços e escalas\nFalta de acompanhamento individual\nSem avaliação diagnóstica no meio do ano\nPista e academia em manutenção',
        },
      },
    },
  },
  {
    id: 'afinidade', nome: 'Diagrama de Afinidade', grupo: 1, extra: true,
    resumo: 'Agrupa muitas ideias soltas em poucos temas.',
    oque: 'Depois de um brainstorming ou de uma pesquisa com muitas respostas, as ideias são agrupadas por semelhança e cada grupo recebe um título. Transforma 40 papéis em 5 temas que dá para discutir.',
    quando: ['Depois de um brainstorming', 'Para organizar sugestões de uma caixa de ideias ou de uma pesquisa aberta', 'Quando o tema é confuso e ninguém sabe por onde começar'],
    passos: ['Escreva uma ideia por linha, sem filtrar', 'Leia todas e junte as parecidas, de preferência em silêncio', 'Dê um título a cada grupo que resuma a ideia comum', 'Ideias que não se encaixam podem ficar sozinhas', 'Escolha os grupos mais importantes para trabalhar'],
    dicas: ['O título do grupo deve ser uma frase, não uma palavra'],
    cuidados: ['Criar grupos antes de ler todas as ideias'],
    combina: ['csd', 'gut', 'esforco'],
    form: { campos: [{ k: 'tema', r: 'Pergunta ou tema' }], cols: [{ k: 'ideia', r: 'Ideia', t: 'texto', w: 3 }, { k: 'grupo', r: 'Grupo', t: 'texto' }], vis: 'afinidade' },
    exemplo: {
      titulo: 'Sugestões para melhorar o rancho',
      contexto: 'A caixa de sugestões do rancho recebeu 12 ideias em um mês. O fiscal agrupou por afinidade.',
      dados: {
        campos: { tema: 'O que melhoraria o rancho?' },
        linhas: [
          { ideia: 'Abrir 15 min mais cedo no café', grupo: 'Horários' }, { ideia: 'Horário estendido para quem está de serviço', grupo: 'Horários' },
          { ideia: 'Mais opções de salada', grupo: 'Cardápio' }, { ideia: 'Opção sem carne um dia por semana', grupo: 'Cardápio' }, { ideia: 'Divulgar o cardápio da semana', grupo: 'Cardápio' },
          { ideia: 'Fila única demora muito', grupo: 'Fluxo e fila' }, { ideia: 'Separar fila de bandeja e de bebidas', grupo: 'Fluxo e fila' }, { ideia: 'Sinalizar entrada e saída', grupo: 'Fluxo e fila' },
          { ideia: 'Trocar bandejas riscadas', grupo: 'Instalações' }, { ideia: 'Ventiladores no salão', grupo: 'Instalações' }, { ideia: 'Mais tomadas para o micro-ondas', grupo: 'Instalações' },
          { ideia: 'Pesquisa de satisfação mensal', grupo: 'Escuta' },
        ],
      },
    },
  },
];

const G2 = [
  {
    id: 'gut', nome: 'Matriz GUT', grupo: 2, pag: 21,
    resumo: 'Dá nota de 1 a 5 para Gravidade, Urgência e Tendência e multiplica.',
    oque: 'Prioriza problemas pelo produto de três notas: Gravidade (o tamanho do estrago), Urgência (o prazo para agir) e Tendência (se piora com o tempo). Quanto maior o G×U×T, antes se ataca.',
    quando: ['Quando há uma lista de problemas e pouco tempo ou gente', 'Para justificar uma ordem de prioridade com critério', 'Em diagnóstico de seção ou de OM'],
    passos: ['Liste os problemas', 'Dê nota de 1 a 5 em Gravidade, Urgência e Tendência', 'O app multiplica e ordena', 'Confira se a ordem faz sentido para o grupo', 'Leve os primeiros para o 5W2H'],
    dicas: ['Combine antes o que significa cada nota (ex.: Urgência 5 = prazo legal vencendo)', 'Dê as notas em grupo, para reduzir o viés de uma pessoa'],
    cuidados: ['Dar 5 para tudo', 'Usar a GUT para comparar coisas de natureza muito diferente sem conversar'],
    combina: ['w2h', 'esforco', 'eisenhower'],
    form: {
      cols: [{ k: 'problema', r: 'Problema', t: 'texto', w: 3 }, { k: 'g', r: 'G', t: 'escala' }, { k: 'u', r: 'U', t: 'escala' }, { k: 't', r: 'T', t: 'escala' }],
      calc: 'gut',
    },
    legenda: 'G: 1 sem gravidade … 5 extremamente grave · U: 1 pode esperar … 5 ação imediata · T: 1 não vai piorar … 5 piora rápido',
    exemplo: {
      titulo: 'Problemas levantados no diagnóstico da S1',
      contexto: 'Na reunião de diagnóstico, a S1 listou seis problemas e priorizou com a GUT.',
      dados: {
        linhas: [
          { problema: 'Alterações de militares com 3 meses de atraso', g: 4, u: 4, t: 4 },
          { problema: 'Arquivo físico sem índice', g: 2, u: 2, t: 3 },
          { problema: 'Prazo de recadastramento anual vencendo', g: 5, u: 5, t: 3 },
          { problema: 'Só um militar sabe operar o sistema de pagamento', g: 5, u: 3, t: 4 },
          { problema: 'Fila no balcão às segundas', g: 3, u: 3, t: 2 },
          { problema: 'Modelos de documentos desatualizados', g: 3, u: 2, t: 3 },
        ],
      },
    },
  },
  {
    id: 'eisenhower', nome: 'Matriz de Eisenhower', grupo: 2, pag: 23,
    resumo: 'Urgente × importante: faça, agende, delegue ou elimine.',
    oque: 'Divide as tarefas em quatro quadrantes. Importante e urgente: faça agora. Importante e não urgente: agende (é onde mora o trabalho que evita incêndios). Urgente e não importante: delegue. Nem um nem outro: elimine.',
    quando: ['No planejamento da semana do chefe de seção', 'Quando tudo parece urgente', 'Para decidir o que delegar'],
    passos: ['Liste as tarefas pendentes', 'Pergunte: contribui para a missão da seção? (importante)', 'Pergunte: tem prazo próximo ou consequência imediata? (urgente)', 'Coloque cada tarefa no quadrante', 'Reserve horário fixo para o quadrante "Agende"'],
    dicas: ['Muitas tarefas em "Faça agora" é sinal de que o "Agende" está sendo ignorado'],
    cuidados: ['Confundir urgente de outra pessoa com importante para você'],
    combina: ['gut', 'kanban', 'raci'],
    form: {
      quads: [{ k: 'faca', r: 'Faça agora', d: 'Importante e urgente' }, { k: 'agende', r: 'Agende', d: 'Importante, não urgente' }, { k: 'delegue', r: 'Delegue', d: 'Urgente, não importante' }, { k: 'elimine', r: 'Elimine', d: 'Nem urgente nem importante' }],
      layout: '2x2', eixos: { cols: ['Urgente', 'Não urgente'], rows: ['Importante', 'Não importante'] },
    },
    exemplo: {
      titulo: 'Semana do chefe da S1',
      contexto: 'O chefe da seção organizou as pendências da semana antes da reunião de comando.',
      dados: {
        quads: {
          faca: 'Responder diligência da Região (prazo quinta)\nConferir folha de pagamento antes do fechamento',
          agende: 'Treinar segundo operador do sistema de pagamento\nRevisar modelos de documentos\nPlanejar o recadastramento anual',
          delegue: 'Separar processos para o arquivo\nAgendar sala para a palestra\nResponder e-mails de rotina sobre férias',
          elimine: 'Relatório impresso que ninguém lê\nReunião semanal sem pauta',
        },
      },
    },
  },
  {
    id: 'decisao', nome: 'Matriz de Decisão', grupo: 2, pag: 25,
    resumo: 'Compara opções em critérios com pesos e mostra a mais bem avaliada.',
    oque: 'Tabela em que cada opção recebe nota em cada critério e cada critério tem um peso. A soma ponderada mostra qual opção atende melhor ao conjunto. Torna a escolha transparente e auditável.',
    quando: ['Escolha de fornecedor, sistema, local ou linha de ação', 'Quando várias pessoas precisam concordar com a escolha', 'Para registrar o porquê de uma decisão'],
    passos: ['Defina até 4 critérios e o peso de cada um (ex.: 1 a 5)', 'Liste as opções', 'Dê nota de 1 a 5 para cada opção em cada critério', 'O app calcula o total ponderado e ordena', 'Discuta o resultado: ele apoia, não substitui, a decisão'],
    dicas: ['Defina os pesos antes de olhar as opções', 'Critérios eliminatórios (legal, orçamento máximo) ficam fora da conta: filtre antes'],
    cuidados: ['Ajustar pesos depois para favorecer a opção preferida'],
    combina: ['gut', 'benchmarking', 'riscos'],
    form: {
      campos: [
        { k: 'c1', r: 'Critério 1', d: 'Ex.: Custo' }, { k: 'p1', r: 'Peso 1', t: 'num' },
        { k: 'c2', r: 'Critério 2' }, { k: 'p2', r: 'Peso 2', t: 'num' },
        { k: 'c3', r: 'Critério 3' }, { k: 'p3', r: 'Peso 3', t: 'num' },
        { k: 'c4', r: 'Critério 4' }, { k: 'p4', r: 'Peso 4', t: 'num' },
      ], camposEmPares: true,
      cols: [{ k: 'opcao', r: 'Opção', t: 'texto', w: 3 }, { k: 'n1', rk: 'c1', r: 'Nota 1', t: 'escala' }, { k: 'n2', rk: 'c2', r: 'Nota 2', t: 'escala' }, { k: 'n3', rk: 'c3', r: 'Nota 3', t: 'escala' }, { k: 'n4', rk: 'c4', r: 'Nota 4', t: 'escala' }],
      calc: 'decisao',
    },
    exemplo: {
      titulo: 'Local para o estágio de tiro da OM',
      contexto: 'O S3 precisa escolher onde realizar o estágio anual de tiro, entre três estandes disponíveis.',
      dados: {
        campos: { c1: 'Distância e deslocamento', p1: 3, c2: 'Segurança do estande', p2: 5, c3: 'Disponibilidade de datas', p3: 4, c4: 'Custo de apoio', p4: 2 },
        linhas: [
          { opcao: 'Estande da própria guarnição', n1: 5, n2: 3, n3: 2, n4: 5 },
          { opcao: 'Campo de instrução regional', n1: 2, n2: 5, n3: 4, n4: 3 },
          { opcao: 'Estande da OM vizinha', n1: 4, n2: 4, n3: 4, n4: 4 },
        ],
      },
    },
  },
  {
    id: 'esforco', nome: 'Matriz Esforço × Impacto', grupo: 2, pag: 27,
    resumo: 'Acha os ganhos rápidos: muito impacto com pouco esforço.',
    oque: 'Cada ação recebe nota de esforço e de impacto e cai em um quadrante: Faça já (alto impacto, baixo esforço), Projeto (alto impacto, alto esforço), Se sobrar tempo (baixo e baixo) e Evite (baixo impacto, alto esforço).',
    quando: ['Para escolher por onde começar entre muitas ideias de melhoria', 'Para mostrar resultado rápido e ganhar apoio', 'Depois de um brainstorming ou do Diagrama de Afinidade'],
    passos: ['Liste as ações possíveis', 'Dê nota de 1 a 5 para o impacto e para o esforço', 'O app posiciona cada ação no gráfico (3 ou mais é "alto")', 'Execute os "Faça já" e planeje os "Projeto"', 'Descarte ou adie os "Evite"'],
    dicas: ['Esforço inclui tempo, gente, dinheiro e desgaste político'],
    cuidados: ['Fazer só ganhos rápidos e nunca atacar os projetos estruturantes'],
    combina: ['afinidade', 'w2h', 'gantt'],
    form: { cols: [{ k: 'acao', r: 'Ação', t: 'texto', w: 3 }, { k: 'impacto', r: 'Impacto', t: 'escala' }, { k: 'esforco', r: 'Esforço', t: 'escala' }], calc: 'esforcoImpacto', vis: 'dispersao', disp: { x: 'esforco', y: 'impacto', rx: 'Esforço', ry: 'Impacto', rotulo: 'acao', quad: ['Faça já', 'Projeto', 'Se sobrar tempo', 'Evite'] } },
    exemplo: {
      titulo: 'Melhorias para o atendimento da S1',
      contexto: 'Depois de agrupar as sugestões, a seção avaliou sete ações.',
      dados: {
        linhas: [
          { acao: 'Lista de documentos por tipo de pedido no mural', impacto: 4, esforco: 1 },
          { acao: 'Agendamento on-line', impacto: 5, esforco: 4 },
          { acao: 'Segundo guichê às segundas', impacto: 4, esforco: 2 },
          { acao: 'Digitalizar o arquivo antigo', impacto: 3, esforco: 5 },
          { acao: 'Novo uniforme para o balconista', impacto: 1, esforco: 2 },
          { acao: 'Painel de senhas eletrônico', impacto: 2, esforco: 4 },
          { acao: 'Modelos de requerimento na intranet', impacto: 4, esforco: 2 },
        ],
      },
    },
  },
  {
    id: 'abc', nome: 'Curva ABC', grupo: 2, pag: 29,
    resumo: 'Classifica itens pelo valor: poucos itens A concentram quase todo o valor.',
    oque: 'Ordena itens (de estoque, de despesa, de demanda) pelo valor e calcula o acumulado. Classe A: itens até cerca de 80% do valor; B: até 95%; C: o restante. O controle mais rigoroso vai para a classe A.',
    quando: ['Gestão de almoxarifado e de estoque', 'Para decidir onde cortar ou controlar despesas', 'Para definir a frequência de inventário por item'],
    passos: ['Liste os itens e o valor de cada um no período (consumo × preço)', 'O app ordena, calcula percentuais e classifica', 'Defina regras por classe (ex.: A conferida mensalmente)', 'Revise a curva a cada semestre'],
    dicas: ['Use valor (quantidade × preço), não só quantidade', 'Item C crítico para a missão também merece atenção'],
    cuidados: ['Ignorar a criticidade operacional e olhar só o dinheiro'],
    combina: ['pareto', 'kanban', 'jit'],
    form: { campos: [{ k: 'tema', r: 'Base de cálculo', d: 'Ex.: Consumo anual do almoxarifado em R$' }], cols: [{ k: 'item', r: 'Item', t: 'texto', w: 3 }, { k: 'valor', r: 'Valor', t: 'num' }], calc: 'abc', vis: 'abc' },
    exemplo: {
      titulo: 'Almoxarifado: consumo anual por item',
      contexto: 'O almoxarife quer definir quais itens conferir todo mês e quais podem ser conferidos no inventário anual.',
      dados: {
        campos: { tema: 'Consumo anual em R$ (quantidade × preço médio)' },
        linhas: [
          { item: 'Combustível (diesel)', valor: 182000 }, { item: 'Pneus', valor: 64000 }, { item: 'Gêneros não perecíveis', valor: 41000 },
          { item: 'Material de limpeza', valor: 12500 }, { item: 'Papel A4', valor: 8200 }, { item: 'Toner de impressora', valor: 7400 },
          { item: 'Lâmpadas', valor: 3100 }, { item: 'Material de escritório', valor: 2600 }, { item: 'Pilhas', valor: 900 }, { item: 'Cadeados', valor: 600 },
        ],
      },
    },
  },
  {
    id: 'moscow', nome: 'Método MoSCoW', grupo: 2, extra: true,
    resumo: 'Separa requisitos em Deve ter, Deveria ter, Poderia ter e Não terá agora.',
    oque: 'Classifica requisitos ou entregas em quatro grupos: Must (obrigatório), Should (importante, mas o projeto sobrevive sem), Could (desejável) e Won\'t (fica fora desta vez). Muito usado para definir o escopo de um sistema ou de uma entrega.',
    quando: ['Para fechar o escopo de um sistema, evento ou projeto', 'Quando o prazo é fixo e algo terá de ficar de fora', 'Para alinhar expectativas com o demandante'],
    passos: ['Liste todos os requisitos pedidos', 'Para cada um pergunte: sem isto a entrega falha? Se sim, é Deve', 'Distribua o restante entre Deveria e Poderia', 'Registre explicitamente o que Não terá agora', 'Valide com o demandante e guarde o registro'],
    dicas: ['Se mais de 60% estiver em "Deve", o escopo ainda não foi priorizado'],
    cuidados: ['Não registrar o "Não terá", e ele voltar como cobrança'],
    combina: ['rice', 'scrum', 'okr'],
    form: { campos: [{ k: 'entrega', r: 'Entrega ou sistema' }], quads: [{ k: 'm', r: 'Deve ter' }, { k: 's', r: 'Deveria ter' }, { k: 'c', r: 'Poderia ter' }, { k: 'w', r: 'Não terá agora' }], layout: 'colunas' },
    exemplo: {
      titulo: 'Sistema de controle de viaturas',
      contexto: 'A seção de logística vai desenvolver um pequeno sistema na intranet e precisa caber em 3 meses.',
      dados: {
        campos: { entrega: 'Sistema de pedido e controle de viaturas (versão 1)' },
        quads: {
          m: 'Pedido de viatura pela intranet\nAprovação pelo S4\nRegistro de saída e chegada com quilometragem',
          s: 'Aviso por e-mail ao motorista escalado\nRelatório mensal de uso por viatura',
          c: 'Painel com viaturas disponíveis\nHistórico de abastecimento',
          w: 'Aplicativo de celular\nIntegração com o sistema de manutenção',
        },
      },
    },
  },
  {
    id: 'rice', nome: 'Pontuação RICE', grupo: 2, extra: true,
    resumo: 'Alcance × Impacto × Confiança ÷ Esforço.',
    oque: 'Prioriza iniciativas por uma conta: quantas pessoas são alcançadas (Reach), o impacto em cada uma (Impact), quanta certeza se tem das estimativas (Confidence) e o esforço necessário (Effort). Útil para comparar projetos de natureza diferente.',
    quando: ['Para ordenar um portfólio de projetos ou melhorias', 'Quando há disputa sobre qual iniciativa vem primeiro', 'Em carteira de projetos de TI ou de processos'],
    passos: ['Alcance: quantas pessoas ou processos atingidos por mês ou trimestre', 'Impacto: 3 enorme, 2 alto, 1 médio, 0,5 baixo, 0,25 mínimo', 'Confiança: 100%, 80% ou 50%, conforme a qualidade dos dados', 'Esforço: pessoas × meses', 'O app calcula e ordena'],
    dicas: ['A confiança baixa pune estimativas otimistas sem base'],
    cuidados: ['Comparar alcances medidos em períodos diferentes'],
    combina: ['moscow', 'esforco', 'okr'],
    form: { cols: [{ k: 'iniciativa', r: 'Iniciativa', t: 'texto', w: 3 }, { k: 'alcance', r: 'Alcance', t: 'num' }, { k: 'impacto', r: 'Impacto', t: 'opcao', o: ['3', '2', '1', '0.5', '0.25'] }, { k: 'confianca', r: 'Confiança %', t: 'opcao', o: ['100', '80', '50'] }, { k: 'esforco', r: 'Esforço (p×m)', t: 'num' }], calc: 'rice' },
    exemplo: {
      titulo: 'Carteira de melhorias da seção de pessoal',
      contexto: 'Alcance = militares atendidos por trimestre.',
      dados: {
        linhas: [
          { iniciativa: 'Requerimentos digitais na intranet', alcance: 900, impacto: '1', confianca: '80', esforco: 2 },
          { iniciativa: 'Checklist de apresentação de transferidos', alcance: 120, impacto: '2', confianca: '100', esforco: 0.5 },
          { iniciativa: 'Digitalização do arquivo antigo', alcance: 200, impacto: '0.5', confianca: '50', esforco: 6 },
          { iniciativa: 'Agendamento on-line', alcance: 600, impacto: '1', confianca: '50', esforco: 3 },
        ],
      },
    },
  },
];

return { G1, G2 };
})();
/* ---- ferramentas-2.js ---- */
const M_ferramentas_2 = (() => {
// Grupos 3 (Definir a estratégia) e 4 (Colocar em prática).

const G3 = [
  {
    id: 'mvv', nome: 'Missão, Visão e Valores', grupo: 3, pag: 32,
    resumo: 'Para que existimos, aonde queremos chegar e o que não negociamos.',
    oque: 'Missão é a razão de ser da organização (o que faz, para quem, com que propósito). Visão é a situação desejada num horizonte definido. Valores são os princípios que orientam as decisões, inclusive quando ninguém está olhando.',
    quando: ['No planejamento estratégico de uma OM, diretoria ou seção', 'Para alinhar uma equipe nova', 'Para dar critério a decisões difíceis'],
    passos: ['Missão: responda "o que fazemos, para quem e por quê?" em uma ou duas frases', 'Visão: descreva onde a organização quer estar em 3 a 5 anos, de forma verificável', 'Valores: escolha de 3 a 5 e descreva o comportamento esperado de cada um', 'Teste com a equipe: alguém de fora entenderia?', 'Use nas decisões e nas avaliações, não só no quadro da parede'],
    dicas: ['Na área pública, a missão costuma derivar de norma: comece por ela', 'Valor sem comportamento descrito vira palavra bonita'],
    cuidados: ['Visão sem prazo ou impossível de verificar', 'Copiar a missão do escalão superior sem adaptar'],
    combina: ['swot', 'bsc', 'okr'],
    form: { campos: [{ k: 'org', r: 'Organização ou seção' }, { k: 'missao', r: 'Missão', t: 'longo' }, { k: 'visao', r: 'Visão', t: 'longo' }, { k: 'valores', r: 'Valores (um por linha, com o comportamento esperado)', t: 'longo' }] },
    exemplo: {
      titulo: 'Seção de Pessoal de um batalhão',
      contexto: 'A S1 definiu sua identidade para orientar o plano de melhoria do ano.',
      dados: {
        campos: {
          org: 'Seção de Pessoal (S1) do batalhão',
          missao: 'Garantir que cada militar da OM tenha seus direitos, registros e movimentações tratados com correção e no prazo, para que o comando conte com o efetivo certo e bem cuidado.',
          visao: 'Até dezembro de 2027, ser referência na Brigada em prazo e qualidade: publicações em até 5 dias úteis e zero processo devolvido por falta de documento.',
          valores: 'Exatidão: conferir antes de publicar\nRespeito: atender cada militar como gostaria de ser atendido\nDiscrição: dado pessoal é tratado só por quem precisa\nMelhoria contínua: cada erro vira ajuste no processo',
        },
      },
    },
  },
  {
    id: 'swot', nome: 'Análise SWOT', grupo: 3, pag: 34,
    resumo: 'Forças e fraquezas internas, oportunidades e ameaças externas.',
    oque: 'Também chamada de FOFA. Cruza o ambiente interno (Forças e Fraquezas, que a organização controla) com o externo (Oportunidades e Ameaças, que ela não controla). É a base para definir a estratégia.',
    quando: ['No planejamento estratégico', 'Antes de assumir uma nova missão ou função', 'Para preparar um estudo de situação'],
    passos: ['Liste as forças: o que a organização faz bem, recursos próprios', 'Liste as fraquezas: o que falta ou funciona mal internamente', 'Liste as oportunidades: mudanças externas que podem ajudar', 'Liste as ameaças: mudanças externas que podem prejudicar', 'Cruze os quadrantes na Matriz TOWS para gerar estratégias'],
    dicas: ['Interno é o que você controla; externo é o que não controla', 'Seja específico: "efetivo 15% abaixo do previsto" vale mais que "falta pessoal"'],
    cuidados: ['Parar na lista e não transformar em ação'],
    combina: ['tows', 'pestel', 'mvv'],
    form: {
      campos: [{ k: 'org', r: 'Organização ou tema' }],
      quads: [{ k: 'f', r: 'Forças', d: 'Internas, positivas' }, { k: 'fr', r: 'Fraquezas', d: 'Internas, negativas' }, { k: 'o', r: 'Oportunidades', d: 'Externas, positivas' }, { k: 'a', r: 'Ameaças', d: 'Externas, negativas' }],
      layout: '2x2', eixos: { cols: ['Ajuda', 'Atrapalha'], rows: ['Interno', 'Externo'] },
    },
    exemplo: {
      titulo: 'Centro de instrução regional',
      contexto: 'O comando de um centro de instrução fez a SWOT para o plano de 2027.',
      dados: {
        campos: { org: 'Centro de instrução regional' },
        quads: {
          f: 'Instrutores experientes e com cursos de especialização\nÁrea de instrução própria e ampla\nBoa avaliação dos alunos nos últimos cursos',
          fr: 'Simuladores defasados\nAlta rotatividade de monitores\nProcessos de matrícula manuais',
          o: 'Programa de ensino a distância do escalão superior\nParceria possível com universidade federal da cidade\nAumento da demanda de cursos de capacitação',
          a: 'Corte previsto no orçamento de custeio\nConcorrência por instrutores com outras OM\nRestrições ambientais na área de instrução',
        },
      },
    },
  },
  {
    id: 'pestel', nome: 'Análise PESTEL', grupo: 3, pag: 36,
    resumo: 'Varre o ambiente externo em seis frentes: Político, Econômico, Social, Tecnológico, Ambiental e Legal.',
    oque: 'Roteiro para não esquecer nenhum fator externo que afete a organização. Alimenta as Oportunidades e Ameaças da SWOT.',
    quando: ['Antes da SWOT, para mapear o ambiente externo', 'Em planejamento de médio e longo prazo', 'Ao avaliar o impacto de uma mudança de cenário'],
    passos: ['Para cada letra, liste os fatores externos relevantes', 'Marque se cada fator é oportunidade ou ameaça', 'Avalie probabilidade e impacto dos principais', 'Leve os principais para a SWOT e a Matriz de Riscos'],
    dicas: ['No setor público, o L (legal) e o P (político) costumam pesar mais'],
    cuidados: ['Listar fatores genéricos que não afetam de fato a organização'],
    combina: ['swot', 'riscos', 'porter'],
    form: { campos: [{ k: 'org', r: 'Organização ou tema' }], quads: [{ k: 'p', r: 'Político' }, { k: 'e', r: 'Econômico' }, { k: 's', r: 'Social' }, { k: 't', r: 'Tecnológico' }, { k: 'a', r: 'Ambiental' }, { k: 'l', r: 'Legal' }], layout: 'grade3' },
    exemplo: {
      titulo: 'Ambiente externo da gestão de pessoal militar',
      contexto: 'Uma diretoria de pessoal mapeou o cenário externo para os próximos três anos.',
      dados: {
        campos: { org: 'Diretoria de pessoal' },
        quads: {
          p: 'Prioridade do governo para modernização administrativa\nMudanças na estrutura de carreiras em discussão',
          e: 'Restrição fiscal e teto de gastos com pessoal\nCustos de movimentação em alta',
          s: 'Novas gerações valorizam estabilidade da família na movimentação\nAumento de cônjuges com carreira própria',
          t: 'Assinatura digital e processo eletrônico\nUso de dados e painéis para gestão de efetivo',
          a: 'Eventos climáticos exigem apoio a defesa civil e remanejamento de efetivo',
          l: 'Lei Geral de Proteção de Dados (LGPD)\nNovas regras de transparência e prestação de contas',
        },
      },
    },
  },
  {
    id: 'porter', nome: '5 Forças de Porter', grupo: 3, pag: 38,
    resumo: 'O que pressiona a organização: rivais, novos entrantes, substitutos, fornecedores e clientes.',
    oque: 'Modelo de análise de um setor criado para empresas. No setor público, adapte: rivais viram outros órgãos que disputam o mesmo recurso ou talento; substitutos são outras formas de o usuário resolver a necessidade; clientes são os usuários e quem decide o orçamento.',
    quando: ['Para entender a posição de um serviço ou de uma unidade frente a alternativas', 'Antes de propor um novo serviço', 'Em análise de contratações com poucos fornecedores'],
    passos: ['Descreva cada uma das 5 forças no seu contexto', 'Avalie a intensidade de cada uma (baixa, média, alta)', 'Identifique as forças mais intensas', 'Defina como reduzir a pressão das mais fortes'],
    dicas: ['Em compras públicas, o poder dos fornecedores aparece em itens com fornecedor único'],
    cuidados: ['Aplicar o modelo empresarial ao pé da letra no setor público'],
    combina: ['swot', 'benchmarking', 'bcg'],
    form: { campos: [{ k: 'setor', r: 'Serviço ou setor analisado' }], quads: [{ k: 'rivais', r: 'Rivalidade entre concorrentes' }, { k: 'entrantes', r: 'Ameaça de novos entrantes' }, { k: 'substitutos', r: 'Ameaça de substitutos' }, { k: 'fornecedores', r: 'Poder dos fornecedores' }, { k: 'clientes', r: 'Poder dos clientes' }], layout: 'porter' },
    exemplo: {
      titulo: 'Curso de capacitação oferecido pelo centro de instrução',
      contexto: 'O centro quer saber se seu curso de gestão continuará sendo procurado pelas OM.',
      dados: {
        campos: { setor: 'Curso presencial de gestão administrativa para sargentos' },
        quads: {
          rivais: 'Alta: outras escolas oferecem cursos parecidos e disputam as mesmas vagas',
          entrantes: 'Média: plataformas de ensino a distância do governo estão crescendo',
          substitutos: 'Alta: cursos on-line gratuitos e treinamento dentro da própria OM',
          fornecedores: 'Baixa: instrutores são do próprio quadro; média para a plataforma de EAD contratada',
          clientes: 'Alta: as OM escolhem quem enviar e o escalão superior define o orçamento das vagas',
        },
      },
    },
  },
  {
    id: 'bcg', nome: 'Matriz BCG', grupo: 3, pag: 40,
    resumo: 'Classifica um portfólio por crescimento da demanda e participação relativa.',
    oque: 'Posiciona itens de um portfólio em quatro quadrantes: Estrela (alto crescimento e alta participação), Vaca leiteira (baixo crescimento, alta participação), Interrogação (alto crescimento, baixa participação) e Abacaxi (baixo e baixo). No setor público, use para serviços, cursos ou programas.',
    quando: ['Para decidir onde investir, manter ou encerrar um serviço ou programa', 'Na revisão anual do portfólio de cursos ou projetos'],
    passos: ['Liste os itens do portfólio', 'Informe o crescimento da demanda no período (%)', 'Informe a participação relativa (sua fatia ÷ a do maior concorrente; 1 = igual)', 'O app classifica: crescimento ≥ 10% é alto; participação ≥ 1 é alta', 'Defina a ação para cada quadrante'],
    dicas: ['Estrela: invista · Vaca leiteira: mantenha com eficiência · Interrogação: decida investir ou sair · Abacaxi: reavalie'],
    cuidados: ['Encerrar um "abacaxi" que é obrigação legal ou essencial à missão'],
    combina: ['porter', 'swot', 'decisao'],
    form: { cols: [{ k: 'item', r: 'Serviço / curso / programa', t: 'texto', w: 3 }, { k: 'crescimento', r: 'Crescimento %', t: 'num' }, { k: 'participacao', r: 'Participação relativa', t: 'num' }], calc: 'bcg', vis: 'dispersao', disp: { x: 'participacao', y: 'crescimento', rx: 'Participação relativa', ry: 'Crescimento %', rotulo: 'item', cortes: { x: 1, y: 10 }, quad: ['Estrela', 'Interrogação', 'Vaca leiteira', 'Abacaxi'], invX: true } },
    exemplo: {
      titulo: 'Portfólio de cursos do centro de instrução',
      contexto: 'Crescimento = variação da procura em 2 anos. Participação = vagas ocupadas ÷ vagas da maior escola concorrente.',
      dados: {
        linhas: [
          { item: 'Gestão administrativa (presencial)', crescimento: 2, participacao: 1.6 },
          { item: 'Gestão de dados e painéis', crescimento: 35, participacao: 1.3 },
          { item: 'Licitações e contratos', crescimento: 18, participacao: 0.6 },
          { item: 'Datilografia e arquivo', crescimento: -15, participacao: 0.4 },
          { item: 'Gestão de pessoal', crescimento: 6, participacao: 2.1 },
        ],
      },
    },
  },
  {
    id: 'canvas', nome: 'Canvas de Negócios', grupo: 3, pag: 42,
    resumo: 'O modelo de um serviço inteiro em 9 blocos numa só tela.',
    oque: 'Quadro com nove blocos: parceiros, atividades e recursos principais, proposta de valor, relacionamento, canais, segmentos de usuários, custos e fontes de recursos. No setor público, "receitas" vira "fontes de recurso e de valor público".',
    quando: ['Para desenhar um serviço novo', 'Para explicar um projeto em uma página', 'Para revisar um serviço que perdeu o sentido'],
    passos: ['Comece pelos usuários (segmentos) e pela proposta de valor', 'Defina canais e relacionamento com o usuário', 'Liste atividades, recursos e parceiros necessários', 'Feche com custos e fontes de recurso', 'Revise a coerência entre os blocos'],
    dicas: ['Uma ideia curta por linha; o canvas não é texto corrido'],
    cuidados: ['Preencher em ordem aleatória e perder a lógica usuário → valor'],
    combina: ['mvv', 'stakeholders', 'a3'],
    form: {
      campos: [{ k: 'servico', r: 'Serviço ou projeto' }],
      quads: [{ k: 'parceiros', r: 'Parceiros' }, { k: 'atividades', r: 'Atividades principais' }, { k: 'recursos', r: 'Recursos principais' }, { k: 'proposta', r: 'Proposta de valor' }, { k: 'relacionamento', r: 'Relacionamento' }, { k: 'canais', r: 'Canais' }, { k: 'segmentos', r: 'Usuários (segmentos)' }, { k: 'custos', r: 'Custos' }, { k: 'receitas', r: 'Fontes de recurso e de valor' }],
      layout: 'canvas',
    },
    exemplo: {
      titulo: 'Central de atendimento ao militar e à família',
      contexto: 'Uma Região Militar desenhou uma central única para dúvidas de pessoal, saúde e movimentação.',
      dados: {
        campos: { servico: 'Central de atendimento ao militar e à família' },
        quads: {
          parceiros: 'Seções de pessoal das OM\nSistema de saúde\nAssistência social',
          atividades: 'Triagem de demandas\nResposta a dúvidas frequentes\nEncaminhamento e acompanhamento',
          recursos: 'Equipe de 6 atendentes\nBase de respostas padronizadas\nSistema de chamados',
          proposta: 'Uma porta única para resolver dúvidas de pessoal em até 3 dias úteis, sem precisar ir à OM',
          relacionamento: 'Atendimento pessoal e protocolo com número de acompanhamento',
          canais: 'Telefone\nE-mail institucional\nFormulário na intranet\nBalcão presencial',
          segmentos: 'Militares da ativa\nInativos e pensionistas\nFamiliares',
          custos: 'Pessoal\nTelefonia e sistema\nCapacitação dos atendentes',
          receitas: 'Orçamento de custeio da Região\nValor público: menos deslocamentos e processos devolvidos',
        },
      },
    },
  },
  {
    id: 'benchmarking', nome: 'Benchmarking', grupo: 3, pag: 44,
    resumo: 'Compara seu desempenho com uma referência e copia o que funciona, adaptando.',
    oque: 'Processo de comparar indicadores e práticas com outra organização reconhecida pelo bom desempenho, entender o que explica a diferença e adaptar a prática. No setor público é comum e incentivado entre órgãos.',
    quando: ['Quando a meta parece impossível e é bom ver quem já chegou lá', 'Antes de redesenhar um processo', 'Para fundamentar um pedido de mudança com exemplo real'],
    passos: ['Escolha o processo e os indicadores a comparar', 'Escolha a referência (outra OM, órgão ou setor)', 'Colete os números dos dois lados com o mesmo critério', 'Entenda a prática que explica a diferença (visite, converse)', 'Adapte e teste em pequena escala'],
    dicas: ['A melhor referência às vezes está em outra área com processo parecido'],
    cuidados: ['Copiar sem adaptar ao contexto', 'Comparar números medidos de jeitos diferentes'],
    combina: ['kpi', 'pdca', 'decisao'],
    form: { campos: [{ k: 'processo', r: 'Processo comparado' }, { k: 'ref', r: 'Referência', d: 'Organização usada na comparação' }], cols: [{ k: 'criterio', r: 'Indicador / critério', t: 'texto', w: 2 }, { k: 'nos', r: 'Nós', t: 'texto' }, { k: 'refv', r: 'Referência', t: 'texto' }, { k: 'pratica', r: 'Prática que explica a diferença', t: 'texto', w: 3 }] },
    exemplo: {
      titulo: 'Publicação de movimentações',
      contexto: 'A S1 comparou seu processo com o de outra OM da mesma Brigada, conhecida pela rapidez.',
      dados: {
        campos: { processo: 'Publicação de movimentação de pessoal', ref: 'S1 de outra OM da Brigada' },
        linhas: [
          { criterio: 'Dias úteis até a publicação', nos: '9', refv: '3', pratica: 'Minuta da nota pronta no dia em que chega a movimentação' },
          { criterio: 'Processos devolvidos por mês', nos: '14', refv: '2', pratica: 'Checklist por tipo de processo afixado na mesa' },
          { criterio: 'Militares que operam o sistema', nos: '1', refv: '3', pratica: 'Rodízio mensal de operadores' },
        ],
      },
    },
  },
  {
    id: 'okr', nome: 'OKR e Metas SMART', grupo: 3, pag: 46,
    resumo: 'Um objetivo inspirador e de 2 a 5 resultados-chave medidos.',
    oque: 'OKR (Objectives and Key Results) liga um Objetivo qualitativo a resultados-chave numéricos. Cada meta deve ser SMART: eSpecífica, Mensurável, Atingível, Relevante e Temporal. Em OKR, chegar a 70% de um resultado ambicioso já é considerado bom.',
    quando: ['No desdobramento do planejamento estratégico para o trimestre ou semestre', 'Para alinhar várias seções em torno de um objetivo comum', 'Para acompanhar progresso de forma simples'],
    passos: ['Escreva um objetivo claro e motivador', 'Defina de 2 a 5 resultados-chave com valor inicial e meta', 'Confira cada um pelo SMART', 'Atualize o valor atual a cada semana ou quinzena', 'Ao fim do ciclo, avalie e defina o próximo'],
    dicas: ['Resultado-chave é resultado, não tarefa: "publicar em 5 dias" e não "fazer reunião"'],
    cuidados: ['OKRs demais: no máximo 3 objetivos por equipe'],
    combina: ['mvv', 'kpi', 'bsc'],
    form: { campos: [{ k: 'objetivo', r: 'Objetivo', t: 'longo' }, { k: 'ciclo', r: 'Ciclo', d: 'Ex.: 1º semestre de 2027' }], cols: [{ k: 'kr', r: 'Resultado-chave', t: 'texto', w: 3 }, { k: 'inicio', r: 'Início', t: 'num' }, { k: 'meta', r: 'Meta', t: 'num' }, { k: 'atual', r: 'Atual', t: 'num' }], calc: 'okr', vis: 'progresso' },
    exemplo: {
      titulo: 'Atendimento rápido e sem retrabalho na S1',
      contexto: 'Acompanhamento no meio do semestre.',
      dados: {
        campos: { objetivo: 'Tornar a S1 rápida e confiável para cada militar da OM', ciclo: '1º semestre de 2027' },
        linhas: [
          { kr: 'Reduzir o prazo médio de publicação de 9 para 5 dias úteis', inicio: 9, meta: 5, atual: 6.5 },
          { kr: 'Reduzir devoluções de processos de 14 para 4 por mês', inicio: 14, meta: 4, atual: 9 },
          { kr: 'Ter 3 militares habilitados no sistema de pagamento', inicio: 1, meta: 3, atual: 2 },
        ],
      },
    },
  },
  {
    id: 'tows', nome: 'Matriz TOWS (SWOT cruzada)', grupo: 3, extra: true,
    resumo: 'Transforma a SWOT em estratégias, cruzando os quatro quadrantes.',
    oque: 'Cruza o interno com o externo para gerar quatro tipos de estratégia: FO (usar forças para aproveitar oportunidades), FA (usar forças para reduzir ameaças), DO (corrigir fraquezas aproveitando oportunidades) e DA (reduzir fraquezas para não ficar exposto às ameaças).',
    quando: ['Logo depois da SWOT', 'Para sair do diagnóstico e chegar a ações'],
    passos: ['Tenha a SWOT pronta', 'Para cada cruzamento, escreva estratégias concretas', 'Escolha as estratégias prioritárias (use a GUT ou a Esforço × Impacto)', 'Desdobre em OKR ou 5W2H'],
    dicas: ['DA costuma revelar riscos que merecem plano de contingência'],
    cuidados: ['Escrever estratégias vagas como "melhorar a comunicação"'],
    combina: ['swot', 'okr', 'w2h'],
    form: { quads: [{ k: 'fo', r: 'FO · Forças × Oportunidades', d: 'Ataque' }, { k: 'fa', r: 'FA · Forças × Ameaças', d: 'Defesa' }, { k: 'do', r: 'DO · Fraquezas × Oportunidades', d: 'Reforço' }, { k: 'da', r: 'DA · Fraquezas × Ameaças', d: 'Sobrevivência' }], layout: '2x2', eixos: { cols: ['Oportunidades', 'Ameaças'], rows: ['Forças', 'Fraquezas'] } },
    exemplo: {
      titulo: 'Estratégias do centro de instrução',
      contexto: 'Feita a partir do exemplo da SWOT.',
      dados: {
        quads: {
          fo: 'Usar os instrutores especializados para lançar cursos a distância no programa do escalão superior',
          fa: 'Usar a boa avaliação dos alunos para defender a manutenção do orçamento de custeio',
          do: 'Atualizar os simuladores por meio da parceria com a universidade federal',
          da: 'Digitalizar a matrícula para operar com menos monitores se o orçamento for cortado',
        },
      },
    },
  },
  {
    id: 'stakeholders', nome: 'Mapa de Partes Interessadas', grupo: 3, extra: true,
    resumo: 'Poder × interesse: quem gerenciar de perto, quem manter satisfeito, informado ou monitorado.',
    oque: 'Lista quem afeta ou é afetado pelo projeto e posiciona cada parte pelo poder de influenciar e pelo interesse no resultado. Define a estratégia de relacionamento com cada uma.',
    quando: ['No início de um projeto ou mudança', 'Antes do plano de comunicação', 'Quando um projeto trava por resistência'],
    passos: ['Liste todas as partes interessadas (pessoas, seções, órgãos)', 'Dê nota de 1 a 5 para poder e para interesse', 'O app posiciona e sugere a estratégia', 'Defina ações para os que estão em "gerenciar de perto"', 'Leve para o Plano de Comunicação'],
    dicas: ['Quem tem poder e pouco interesse pode virar opositor se for surpreendido'],
    cuidados: ['Esquecer quem executa o trabalho no dia a dia'],
    combina: ['comunicacao', 'raci', 'csd'],
    form: { cols: [{ k: 'parte', r: 'Parte interessada', t: 'texto', w: 2 }, { k: 'poder', r: 'Poder', t: 'escala' }, { k: 'interesse', r: 'Interesse', t: 'escala' }, { k: 'acao', r: 'Como envolver', t: 'texto', w: 3 }], calc: 'stakeholders', vis: 'dispersao', disp: { x: 'interesse', y: 'poder', rx: 'Interesse', ry: 'Poder', rotulo: 'parte', quad: ['Manter satisfeito', 'Gerenciar de perto', 'Monitorar', 'Manter informado'], ordemQuad: 'xEsq' } },
    exemplo: {
      titulo: 'Implantação do processo eletrônico na OM',
      contexto: 'A OM vai abandonar o papel nos processos internos em seis meses.',
      dados: {
        linhas: [
          { parte: 'Comandante da OM', poder: 5, interesse: 4, acao: 'Reunião quinzenal de situação e decisões' },
          { parte: 'Chefes de seção', poder: 4, interesse: 3, acao: 'Validar os fluxos de cada seção' },
          { parte: 'Militares que protocolam documentos', poder: 2, interesse: 5, acao: 'Treinamento e manual rápido' },
          { parte: 'Seção de informática do escalão superior', poder: 4, interesse: 2, acao: 'Ofício com cronograma e pedidos com antecedência' },
          { parte: 'Arquivo geral', poder: 2, interesse: 2, acao: 'Informar marcos do projeto' },
        ],
      },
    },
  },
];

const G4 = [
  {
    id: 'w2h', nome: '5W2H', grupo: 4, pag: 49,
    resumo: 'Plano de ação: o quê, por quê, onde, quando, quem, como e quanto custa.',
    oque: 'Tabela que transforma decisão em ação definindo sete perguntas: What (o quê), Why (por quê), Where (onde), When (quando), Who (quem), How (como) e How much (quanto custa). Uma linha por ação.',
    quando: ['Depois de decidir o que fazer (GUT, Ishikawa, reunião)', 'Para registrar responsabilidades e prazos de uma reunião', 'Como plano de ação de um relatório de inspeção'],
    passos: ['Escreva cada ação com verbo no infinitivo', 'Preencha os sete campos de cada linha', 'Um único responsável por ação (nome, não seção)', 'Prazo com data, não "breve"', 'Revise o plano em reunião periódica'],
    dicas: ['Se o "como" ficar grande demais, a ação precisa ser dividida', 'Custo zero também é informação: escreva "sem custo"'],
    cuidados: ['Responsável coletivo ("a seção") faz a ação ser de ninguém'],
    combina: ['gantt', 'pdca', 'raci'],
    form: { cols: [{ k: 'what', r: 'O quê', t: 'texto', w: 3 }, { k: 'why', r: 'Por quê', t: 'texto', w: 2 }, { k: 'where', r: 'Onde', t: 'texto' }, { k: 'when', r: 'Quando', t: 'data' }, { k: 'who', r: 'Quem', t: 'texto' }, { k: 'how', r: 'Como', t: 'texto', w: 2 }, { k: 'howmuch', r: 'Quanto', t: 'texto' }] },
    exemplo: {
      titulo: 'Plano de ação para reduzir devoluções de processos',
      contexto: 'Ações saídas do Pareto de devoluções.',
      dados: {
        linhas: [
          { what: 'Criar checklist de documentos por tipo de processo', why: 'Documento faltando é 39% das devoluções', where: 'S1', when: '2027-02-10', who: '2º Sgt Almeida', how: 'Levantar exigências na norma e testar com 10 processos', howmuch: 'Sem custo' },
          { what: 'Publicar modelos atualizados na intranet', why: 'Modelos antigos geram 8% das devoluções', where: 'Intranet da OM', when: '2027-02-20', who: '3º Sgt Lima', how: 'Revisar os 12 modelos mais usados', howmuch: 'Sem custo' },
          { what: 'Treinar os sargenteantes das SU', why: 'A maior parte dos erros nasce na SU', where: 'Auditório', when: '2027-03-05', who: 'Ten Souza', how: 'Instrução de 2 h com casos reais', howmuch: 'R$ 150 (impressões)' },
        ],
      },
    },
  },
  {
    id: 'gantt', nome: 'Gráfico de Gantt', grupo: 4, pag: 51,
    resumo: 'O cronograma em barras: o que acontece quando e o que depende do quê.',
    oque: 'Cronograma em que cada atividade é uma barra no tempo, do início ao fim. Mostra sobreposições, folgas e o prazo total do projeto num relance.',
    quando: ['Para planejar um projeto, evento ou operação com várias etapas', 'Para mostrar ao comando o andamento', 'Para negociar prazos com outras seções'],
    passos: ['Liste as atividades (use o 5W2H ou a EAP)', 'Defina início e fim de cada uma', 'Ordene pela sequência lógica', 'O app desenha as barras e calcula a duração total', 'Atualize semanalmente marcando o que atrasou'],
    dicas: ['Marque marcos (entregas importantes) como atividades de 1 dia'],
    cuidados: ['Cronograma sem folga para imprevistos'],
    combina: ['w2h', 'raci', 'riscos'],
    form: { campos: [{ k: 'projeto', r: 'Projeto' }], cols: [{ k: 'atividade', r: 'Atividade', t: 'texto', w: 3 }, { k: 'resp', r: 'Responsável', t: 'texto' }, { k: 'inicio', r: 'Início', t: 'data' }, { k: 'fim', r: 'Fim', t: 'data' }], calc: 'gantt', vis: 'gantt' },
    exemplo: {
      titulo: 'Recadastramento anual do efetivo',
      contexto: 'A S1 planejou o recadastramento de 800 militares em março.',
      dados: {
        campos: { projeto: 'Recadastramento anual 2027' },
        linhas: [
          { atividade: 'Publicar instruções em boletim', resp: 'Ajudância', inicio: '2027-02-22', fim: '2027-02-24' },
          { atividade: 'Preparar formulários e escala de atendimento', resp: 'S1', inicio: '2027-02-22', fim: '2027-03-03' },
          { atividade: 'Atendimento por subunidade', resp: 'S1 e SU', inicio: '2027-03-04', fim: '2027-03-19' },
          { atividade: 'Conferência e lançamento no sistema', resp: 'S1', inicio: '2027-03-08', fim: '2027-03-26' },
          { atividade: 'Cobrança dos faltosos', resp: 'Sargenteantes', inicio: '2027-03-22', fim: '2027-03-26' },
          { atividade: 'Relatório final ao comando', resp: 'Chefe da S1', inicio: '2027-03-29', fim: '2027-03-30' },
        ],
      },
    },
  },
  {
    id: 'pdca', nome: 'Ciclo PDCA', grupo: 4, pag: 53,
    resumo: 'Planejar, executar, checar e agir, e girar de novo.',
    oque: 'Método de melhoria contínua em quatro fases: Plan (planejar a partir da análise do problema), Do (executar, de preferência em escala pequena), Check (verificar o resultado com dados) e Act (padronizar o que deu certo ou corrigir e girar de novo).',
    quando: ['Para conduzir qualquer melhoria do começo ao fim', 'Para testar uma mudança antes de ampliar', 'Como roteiro de reunião de acompanhamento'],
    passos: ['P: defina o problema, a meta, as causas e o plano (Ishikawa, 5W2H)', 'D: execute o plano e registre o que acontece', 'C: compare o resultado com a meta usando indicador', 'A: se atingiu, padronize; se não, aprenda e volte ao P', 'Registre a lição para o próximo ciclo'],
    dicas: ['A fase mais esquecida é o C: sem medir, não há como saber se melhorou'],
    cuidados: ['Pular o P e ir direto para o D'],
    combina: ['w2h', 'kpi', 'kaizen'],
    form: { campos: [{ k: 'tema', r: 'Melhoria' }], quads: [{ k: 'p', r: 'Plan · Planejar' }, { k: 'd', r: 'Do · Executar' }, { k: 'c', r: 'Check · Verificar' }, { k: 'a', r: 'Act · Agir' }], layout: 'pdca' },
    exemplo: {
      titulo: 'Reduzir o prazo de publicação de férias',
      contexto: 'Um ciclo completo de PDCA conduzido pela S1.',
      dados: {
        campos: { tema: 'Prazo de publicação de férias' },
        quads: {
          p: 'Meta: publicar em até 3 dias úteis (hoje são 8)\nCausa: remessa semanal em lote das SU\nPlano: remessa diária por e-mail em uma SU piloto',
          d: 'Piloto na 1ª Cia durante 4 semanas\nRegistro da data de cada pedido e da publicação',
          c: 'Prazo médio da 1ª Cia caiu para 2,5 dias\nOutras SU continuaram em 8 dias',
          a: 'Padronizar a remessa diária em todas as SU por nota em boletim\nPróximo ciclo: atacar devoluções por documento faltando',
        },
      },
    },
  },
  {
    id: 'raci', nome: 'Matriz RACI', grupo: 4, pag: 55,
    resumo: 'Quem executa, quem responde, quem é consultado e quem é informado.',
    oque: 'Tabela de papéis por atividade. R (Responsável): executa. A (Aprovador ou autoridade): responde pelo resultado e aprova; deve haver só um. C (Consultado): opina antes. I (Informado): fica sabendo depois.',
    quando: ['Quando ninguém sabe quem decide', 'Em processos que passam por várias seções', 'Ao montar um grupo de trabalho'],
    passos: ['Liste as atividades ou entregas', 'Para cada uma, indique quem é R, A, C e I', 'Confira: exatamente um A por atividade', 'Confira se alguém tem R demais', 'Publique e use nas reuniões'],
    dicas: ['Muitos C atrasam a decisão; muitos I enchem caixas de e-mail'],
    cuidados: ['Dois A na mesma atividade: ninguém decide'],
    combina: ['w2h', 'stakeholders', 'comunicacao'],
    form: { cols: [{ k: 'atividade', r: 'Atividade', t: 'texto', w: 3 }, { k: 'r', r: 'R · Executa', t: 'texto' }, { k: 'a', r: 'A · Aprova', t: 'texto' }, { k: 'c', r: 'C · Consultado', t: 'texto' }, { k: 'i', r: 'I · Informado', t: 'texto' }] },
    exemplo: {
      titulo: 'Processo de movimentação de pessoal na OM',
      contexto: 'Papéis definidos para acabar com a dúvida sobre quem aprova cada etapa.',
      dados: {
        linhas: [
          { atividade: 'Indicar militares para movimentação', r: 'Cmt SU', a: 'Cmt OM', c: 'S1, S3', i: 'Militar' },
          { atividade: 'Conferir requisitos do militar', r: 'S1', a: 'Chefe da S1', c: 'Seção de saúde', i: 'Cmt SU' },
          { atividade: 'Publicar a movimentação', r: 'Ajudância', a: 'Cmt OM', c: 'S1', i: 'Militar, seção de pagamento' },
          { atividade: 'Desligar e apresentar o militar', r: 'S1', a: 'Chefe da S1', c: '—', i: 'OM de destino' },
        ],
      },
    },
  },
  {
    id: 'riscos', nome: 'Matriz de Riscos', grupo: 4, pag: 57,
    resumo: 'Probabilidade × impacto: quais riscos tratar primeiro e como.',
    oque: 'Lista os riscos de um projeto ou processo e dá nota de 1 a 5 para a probabilidade e para o impacto. O produto define o nível (baixo, médio, alto, extremo) e a resposta: evitar, mitigar, transferir ou aceitar.',
    quando: ['No planejamento de projetos, operações e eventos', 'Em processos de contratação (gerenciamento de riscos é exigido na contratação pública)', 'Na revisão periódica da gestão de riscos'],
    passos: ['Liste os riscos como "evento incerto que, se ocorrer, causa…"', 'Dê nota de probabilidade e de impacto', 'O app calcula o nível e monta o mapa de calor', 'Defina a resposta e o responsável para os altos e extremos', 'Revise a matriz a cada marco do projeto'],
    dicas: ['Nível: 1–4 baixo, 5–9 médio, 10–16 alto, 17–25 extremo'],
    cuidados: ['Confundir risco (incerto) com problema que já está acontecendo'],
    combina: ['fmea', 'gantt', 'pestel'],
    form: { campos: [{ k: 'projeto', r: 'Projeto ou processo' }], cols: [{ k: 'risco', r: 'Risco', t: 'texto', w: 3 }, { k: 'prob', r: 'Probabilidade', t: 'escala' }, { k: 'impacto', r: 'Impacto', t: 'escala' }, { k: 'resposta', r: 'Resposta', t: 'texto', w: 2 }, { k: 'resp', r: 'Responsável', t: 'texto' }], calc: 'riscos', vis: 'calor' },
    exemplo: {
      titulo: 'Formatura de passagem de comando',
      contexto: 'O S3 levantou os riscos do evento com 600 participantes e autoridades.',
      dados: {
        campos: { projeto: 'Formatura de passagem de comando' },
        linhas: [
          { risco: 'Chuva forte no horário da formatura', prob: 3, impacto: 4, resposta: 'Mitigar: plano B no ginásio, decidido até 48 h antes', resp: 'S3' },
          { risco: 'Atraso de autoridades no deslocamento', prob: 3, impacto: 2, resposta: 'Aceitar: roteiro com tempo de espera previsto', resp: 'Cerimonial' },
          { risco: 'Falha no sistema de som', prob: 2, impacto: 4, resposta: 'Mitigar: teste na véspera e equipamento reserva', resp: 'S4' },
          { risco: 'Mal-estar de militar em forma', prob: 4, impacto: 3, resposta: 'Mitigar: equipe de saúde, água e tempo máximo em forma', resp: 'Seção de saúde' },
          { risco: 'Falta de convites para autoridades', prob: 1, impacto: 3, resposta: 'Evitar: lista conferida pelo chefe de gabinete', resp: 'Gabinete' },
        ],
      },
    },
  },
  {
    id: 'scrum', nome: 'Scrum', grupo: 4, pag: 59,
    resumo: 'Trabalho em ciclos curtos (sprints) com entrega a cada ciclo.',
    oque: 'Método ágil: o trabalho fica numa lista priorizada (backlog), a equipe escolhe o que cabe num ciclo de 1 a 4 semanas (sprint), faz reuniões curtas diárias, entrega algo utilizável no fim do ciclo e faz uma retrospectiva para melhorar o próximo.',
    quando: ['Desenvolvimento de sistemas e produtos digitais', 'Projetos em que o pedido muda com frequência', 'Equipes pequenas (até 9 pessoas) com dedicação'],
    passos: ['Monte e priorize o backlog com o demandante (dono do produto)', 'Defina o objetivo da sprint e escolha os itens', 'Faça a reunião diária de 15 min: o que fiz, o que farei, o que me impede', 'No fim, apresente o que foi entregue (revisão)', 'Faça a retrospectiva e ajuste o processo'],
    dicas: ['Mova os itens no Kanban da equipe ao longo da sprint'],
    cuidados: ['Usar Scrum só no nome, com sprint sem entrega'],
    combina: ['kanban', 'moscow', 'rice'],
    form: { campos: [{ k: 'objetivo', r: 'Objetivo da sprint', t: 'longo' }, { k: 'periodo', r: 'Período', d: 'Ex.: 3 a 14 de março' }], cols: [{ k: 'item', r: 'Item do backlog', t: 'texto', w: 3 }, { k: 'pontos', r: 'Pontos', t: 'num' }, { k: 'status', r: 'Situação', t: 'opcao', o: ['A fazer', 'Fazendo', 'Feito'] }, { k: 'resp', r: 'Responsável', t: 'texto' }], vis: 'sprint' },
    exemplo: {
      titulo: 'Sprint 3 do sistema de controle de viaturas',
      contexto: 'Equipe de 3 militares da seção de informática, sprints de 2 semanas.',
      dados: {
        campos: { objetivo: 'Permitir que o S4 aprove pedidos de viatura pela intranet', periodo: '3 a 14 de março' },
        linhas: [
          { item: 'Tela de lista de pedidos pendentes', pontos: 5, status: 'Feito', resp: 'Sgt Rocha' },
          { item: 'Botões aprovar e negar com justificativa', pontos: 3, status: 'Feito', resp: 'Sgt Rocha' },
          { item: 'Aviso por e-mail ao solicitante', pontos: 3, status: 'Fazendo', resp: 'Cb Dias' },
          { item: 'Registro de quem aprovou e quando', pontos: 2, status: 'Fazendo', resp: 'Cb Dias' },
          { item: 'Testes com o S4', pontos: 2, status: 'A fazer', resp: 'Ten Prado' },
        ],
      },
    },
  },
  {
    id: 'a3', nome: 'Relatório A3', grupo: 4, extra: true,
    resumo: 'O problema, a análise e o plano inteiros em uma folha A3.',
    oque: 'Formato de origem japonesa que conta a história de uma melhoria numa única folha: contexto, situação atual, meta, análise de causa, contramedidas, plano e acompanhamento. Obriga a síntese e facilita a aprovação pelo comando.',
    quando: ['Para propor uma melhoria ao comando', 'Para registrar um PDCA de forma padronizada', 'Como relatório de resultado de grupo de trabalho'],
    passos: ['Contexto: por que o tema importa', 'Situação atual com dados', 'Meta numérica e prazo', 'Análise de causa (Ishikawa, 5 Porquês)', 'Contramedidas, plano (5W2H) e como será acompanhado'],
    dicas: ['Gráficos e números valem mais que parágrafos no A3'],
    cuidados: ['Pular direto da situação atual para a solução'],
    combina: ['pdca', 'arvore', 'w2h'],
    form: { campos: [{ k: 'titulo', r: 'Tema' }, { k: 'contexto', r: '1. Contexto', t: 'longo' }, { k: 'atual', r: '2. Situação atual', t: 'longo' }, { k: 'meta', r: '3. Meta', t: 'longo' }, { k: 'causa', r: '4. Análise de causa', t: 'longo' }, { k: 'contra', r: '5. Contramedidas', t: 'longo' }, { k: 'plano', r: '6. Plano', t: 'longo' }, { k: 'acomp', r: '7. Acompanhamento', t: 'longo' }], vis: 'a3' },
    exemplo: {
      titulo: 'Devoluções de processos de pessoal',
      contexto: 'A3 apresentado ao comandante para aprovar o plano.',
      dados: {
        campos: {
          titulo: 'Reduzir as devoluções de processos de pessoal',
          contexto: 'Cada processo devolvido atrasa o direito do militar em média 12 dias e gera retrabalho na S1 e na SU.',
          atual: '14 devoluções por mês. 39% por documento faltando, 25% por assinatura ou data ausente.',
          meta: 'No máximo 4 devoluções por mês até junho de 2027.',
          causa: 'Não há checklist por tipo de processo; sargenteantes não foram treinados; modelos antigos circulam.',
          contra: 'Checklist por tipo de processo · Modelos únicos na intranet · Instrução para sargenteantes',
          plano: 'Checklist até 10/fev (Sgt Almeida) · Modelos até 20/fev (Sgt Lima) · Instrução em 5/mar (Ten Souza)',
          acomp: 'Contagem mensal de devoluções no painel da S1, revisada na reunião de comando.',
        },
      },
    },
  },
  {
    id: 'comunicacao', nome: 'Plano de Comunicação', grupo: 4, extra: true,
    resumo: 'Quem precisa saber o quê, por qual canal, com que frequência e por quem.',
    oque: 'Tabela que organiza a comunicação de um projeto ou mudança: público, mensagem, canal, frequência e responsável. Evita que o comando seja surpreendido e que quem executa fique sem informação.',
    quando: ['Em projetos que mudam a rotina de muitas pessoas', 'Depois do Mapa de Partes Interessadas', 'Em situações de crise'],
    passos: ['Liste os públicos (use o mapa de partes interessadas)', 'Defina a mensagem principal para cada um', 'Escolha canal e frequência adequados', 'Defina um responsável por linha', 'Verifique se a mensagem chegou (retorno)'],
    dicas: ['O mesmo fato pede mensagens diferentes para o comandante e para o executante'],
    cuidados: ['Comunicar só no começo e no fim'],
    combina: ['stakeholders', 'raci', 'avista'],
    form: { campos: [{ k: 'projeto', r: 'Projeto ou mudança' }], cols: [{ k: 'publico', r: 'Público', t: 'texto', w: 2 }, { k: 'mensagem', r: 'Mensagem', t: 'texto', w: 3 }, { k: 'canal', r: 'Canal', t: 'texto' }, { k: 'freq', r: 'Frequência', t: 'texto' }, { k: 'resp', r: 'Responsável', t: 'texto' }] },
    exemplo: {
      titulo: 'Implantação do processo eletrônico',
      contexto: 'Plano feito a partir do mapa de partes interessadas.',
      dados: {
        campos: { projeto: 'Processo eletrônico na OM' },
        linhas: [
          { publico: 'Comandante', mensagem: 'Situação, riscos e decisões necessárias', canal: 'Reunião', freq: 'Quinzenal', resp: 'Gerente do projeto' },
          { publico: 'Chefes de seção', mensagem: 'Fluxos de cada seção e datas de virada', canal: 'Reunião e e-mail', freq: 'Mensal', resp: 'Gerente do projeto' },
          { publico: 'Todo o efetivo', mensagem: 'O que muda, quando e onde tirar dúvidas', canal: 'Boletim e formatura', freq: 'A cada marco', resp: 'Ajudância' },
          { publico: 'Usuários do protocolo', mensagem: 'Passo a passo do novo protocolo', canal: 'Instrução prática e manual', freq: 'Antes da virada', resp: 'Seção de informática' },
        ],
      },
    },
  },
];

return { G3, G4 };
})();
/* ---- ferramentas-3.js ---- */
const M_ferramentas_3 = (() => {
// Grupos 5 (Melhorar o processo) e 6 (Medir resultados).

const G5 = [
  {
    id: 'lean', nome: 'Lean e os 8 Desperdícios', grupo: 5, pag: 62,
    resumo: 'Enxergar e cortar o que consome tempo e recurso sem gerar valor.',
    oque: 'O pensamento Lean busca entregar valor ao usuário com o mínimo de desperdício. Os 8 desperdícios (DOWNTIME): Defeitos, Superprodução, Espera, Talento não aproveitado, Transporte, Estoque, Movimentação e Processamento extra.',
    quando: ['Para olhar um processo administrativo com olhos novos', 'Em mutirões de melhoria (kaizen)', 'Junto com o Mapa de Fluxo de Valor'],
    passos: ['Escolha um processo e acompanhe-o no local, do início ao fim', 'Para cada desperdício, anote exemplos concretos observados', 'Estime o impacto (tempo, retrabalho, custo)', 'Escolha os mais fáceis e maiores para eliminar', 'Transforme em ações no 5W2H'],
    dicas: ['Em escritório, os campeões costumam ser espera, processamento extra (vias, carimbos, conferências repetidas) e defeitos'],
    cuidados: ['Cortar etapa de controle exigida por lei achando que é desperdício'],
    combina: ['vsm', 'kaizen', '5s'],
    form: { campos: [{ k: 'processo', r: 'Processo observado' }], quads: [{ k: 'defeitos', r: 'Defeitos', d: 'Erros e retrabalho' }, { k: 'super', r: 'Superprodução', d: 'Fazer antes ou mais do que o pedido' }, { k: 'espera', r: 'Espera', d: 'Parado aguardando' }, { k: 'talento', r: 'Talento não aproveitado', d: 'Ideias e habilidades ignoradas' }, { k: 'transporte', r: 'Transporte', d: 'Levar documento ou material de um lado a outro' }, { k: 'estoque', r: 'Estoque', d: 'Pilhas de processos ou material parado' }, { k: 'movimento', r: 'Movimentação', d: 'Deslocamento desnecessário de pessoas' }, { k: 'processamento', r: 'Processamento extra', d: 'Etapas, vias e conferências a mais' }], layout: 'grade4' },
    exemplo: {
      titulo: 'Pagamento de diárias de deslocamento',
      contexto: 'A seção de finanças acompanhou cinco processos de diárias do pedido ao pagamento.',
      dados: {
        campos: { processo: 'Concessão e pagamento de diárias' },
        quads: {
          defeitos: 'Pedidos com período errado voltam para correção',
          super: 'Relatório de viagem impresso em 3 vias',
          espera: 'Processo parado 4 dias aguardando assinatura do ordenador',
          talento: 'Sugestão de formulário eletrônico do cabo nunca foi avaliada',
          transporte: 'Processo físico vai e volta entre 3 prédios',
          estoque: '20 processos acumulados na mesa às sextas',
          movimento: 'Militar vai pessoalmente entregar comprovantes',
          processamento: 'Mesma conferência feita na seção e na fiscalização',
        },
      },
    },
  },
  {
    id: 'vsm', nome: 'Mapa de Fluxo de Valor', grupo: 5, pag: 64,
    resumo: 'Mede o tempo de trabalho e o tempo de espera de cada etapa.',
    oque: 'O VSM (Value Stream Mapping) mostra o fluxo de um processo com o tempo que cada etapa gasta trabalhando de fato e o tempo em espera entre as etapas. Quase sempre revela que o processo passa a maior parte do tempo parado.',
    quando: ['Para reduzir o prazo total de um processo', 'Antes de investir em sistema, para ver onde está o tempo perdido', 'Para comparar o fluxo atual e o futuro'],
    passos: ['Defina o processo e acompanhe um caso real', 'Liste as etapas em ordem', 'Para cada uma, registre o tempo de trabalho e a espera antes da próxima', 'O app calcula o tempo total e a eficiência do fluxo', 'Desenhe o fluxo futuro atacando as maiores esperas'],
    dicas: ['Use minutos para tudo; o app converte para horas ou dias úteis (8 h)', 'Eficiência de fluxo abaixo de 10% é comum em processos administrativos'],
    cuidados: ['Medir pela norma, e não acompanhando casos reais'],
    combina: ['fluxograma', 'lean', 'toc'],
    form: { campos: [{ k: 'processo', r: 'Processo' }], cols: [{ k: 'etapa', r: 'Etapa', t: 'texto', w: 3 }, { k: 'ciclo', r: 'Trabalho (min)', t: 'num' }, { k: 'espera', r: 'Espera depois (min)', t: 'num' }], calc: 'vsm', vis: 'vsm' },
    exemplo: {
      titulo: 'Publicação de férias (situação atual)',
      contexto: 'Valores médios de 10 pedidos acompanhados.',
      dados: {
        campos: { processo: 'Pedido de férias até a publicação' },
        linhas: [
          { etapa: 'Preencher pedido', ciclo: 10, espera: 480 },
          { etapa: 'Conferência do sargenteante', ciclo: 15, espera: 960 },
          { etapa: 'Ciente do comandante da SU', ciclo: 5, espera: 1920 },
          { etapa: 'Conferência na S1 e minuta', ciclo: 20, espera: 480 },
          { etapa: 'Publicação em boletim', ciclo: 10, espera: 0 },
        ],
      },
    },
  },
  {
    id: '5s', nome: '5S', grupo: 5, pag: 66,
    resumo: 'Utilização, ordenação, limpeza, padronização e disciplina.',
    oque: 'Programa de organização do ambiente de trabalho em cinco sensos (originalmente em japonês): Seiri (utilização: separar o necessário), Seiton (ordenação: um lugar para cada coisa), Seiso (limpeza), Seiketsu (padronização e saúde) e Shitsuke (disciplina: manter sem precisar cobrar).',
    quando: ['Em seções, almoxarifados, oficinas e arquivos desorganizados', 'Como primeiro passo de um programa de qualidade', 'Antes de uma inspeção ou de uma mudança de instalações'],
    passos: ['Avalie cada senso de 1 a 5 na situação atual', 'Planeje uma ação para cada senso', 'Faça o dia D (descarte e organização) com toda a equipe', 'Crie o padrão (fotos do "como deve ficar", etiquetas)', 'Faça auditorias periódicas e registre a nota'],
    dicas: ['Fotografe antes e depois: é o melhor argumento'],
    cuidados: ['Fazer o mutirão e não criar o padrão: em 2 meses volta tudo'],
    combina: ['kaizen', 'avista', 'lean'],
    form: { campos: [{ k: 'local', r: 'Local' }], cols: [{ k: 'senso', r: 'Senso', t: 'texto', w: 2 }, { k: 'situacao', r: 'Situação atual', t: 'texto', w: 3 }, { k: 'nota', r: 'Nota', t: 'escala' }, { k: 'acao', r: 'Ação', t: 'texto', w: 3 }, { k: 'resp', r: 'Responsável', t: 'texto' }], vis: 'radar5s', modelo: { linhas: ['Utilização (Seiri)', 'Ordenação (Seiton)', 'Limpeza (Seiso)', 'Padronização (Seiketsu)', 'Disciplina (Shitsuke)'].map((s) => ({ senso: s })) } },
    exemplo: {
      titulo: 'Arquivo da Seção de Pessoal',
      contexto: 'Avaliação inicial antes do mutirão.',
      dados: {
        campos: { local: 'Arquivo da S1' },
        linhas: [
          { senso: 'Utilização (Seiri)', situacao: 'Caixas de militares que saíram há mais de 10 anos misturadas às atuais', nota: 2, acao: 'Separar e encaminhar ao arquivo geral conforme a tabela de temporalidade', resp: 'Sgt Almeida' },
          { senso: 'Ordenação (Seiton)', situacao: 'Pastas sem padrão de nome; leva 10 min achar uma', nota: 1, acao: 'Etiquetar por número de identidade e ordenar por SU', resp: 'Cb Nunes' },
          { senso: 'Limpeza (Seiso)', situacao: 'Poeira e papéis soltos no chão', nota: 3, acao: 'Limpeza semanal às sextas', resp: 'Equipe' },
          { senso: 'Padronização (Seiketsu)', situacao: 'Não há regra para guardar o que chega', nota: 2, acao: 'Foto do padrão na porta e regra escrita', resp: 'Chefe da S1' },
          { senso: 'Disciplina (Shitsuke)', situacao: 'Organização depende de uma pessoa', nota: 2, acao: 'Auditoria mensal com nota no mural', resp: 'Chefe da S1' },
        ],
      },
    },
  },
  {
    id: 'kanban', nome: 'Kanban', grupo: 5, pag: 68,
    resumo: 'Quadro visual com colunas: a fazer, fazendo e feito, com limite de trabalho em andamento.',
    oque: 'Sistema visual que mostra cada trabalho como um cartão andando por colunas. O ponto central é limitar quantos itens podem estar "fazendo" ao mesmo tempo: menos coisas em andamento, mais coisas terminadas.',
    quando: ['Para a rotina de uma seção com demandas contínuas', 'Para dar visibilidade ao chefe sem precisar perguntar', 'Junto com o Scrum, para acompanhar a sprint'],
    passos: ['Defina as colunas conforme o seu fluxo real', 'Escreva cada demanda em um cartão, uma por linha', 'Defina o limite da coluna "Fazendo" (ex.: 2 por pessoa)', 'Puxe novo trabalho só quando terminar um', 'Revise o quadro em reunião rápida diária ou semanal'],
    dicas: ['Uma coluna "Aguardando terceiros" mostra onde o trabalho trava'],
    cuidados: ['Quadro desatualizado vira enfeite'],
    combina: ['scrum', 'eisenhower', 'avista'],
    form: { campos: [{ k: 'equipe', r: 'Equipe ou seção' }, { k: 'limite', r: 'Limite da coluna "Fazendo"', t: 'num' }], quads: [{ k: 'afazer', r: 'A fazer' }, { k: 'fazendo', r: 'Fazendo' }, { k: 'aguardando', r: 'Aguardando terceiros' }, { k: 'feito', r: 'Feito' }], layout: 'kanban' },
    exemplo: {
      titulo: 'Quadro da S1 na semana',
      contexto: 'Quadro físico no mural da seção, reproduzido aqui.',
      dados: {
        campos: { equipe: 'S1', limite: 3 },
        quads: {
          afazer: 'Relatório mensal de efetivo\nRevisar modelos de requerimento\nPlanejar recadastramento',
          fazendo: 'Publicar transferências da semana\nResponder diligência da Região\nConferir folha de pagamento',
          aguardando: 'Documentos de 2 militares transferidos (OM de origem)\nParecer jurídico sobre adicional',
          feito: 'Escala de férias do 1º semestre\nAtualização do quadro de efetivo',
        },
      },
    },
  },
  {
    id: 'toc', nome: 'Gargalos (TOC)', grupo: 5, pag: 70,
    resumo: 'O processo só anda na velocidade da sua etapa mais lenta.',
    oque: 'A Teoria das Restrições (TOC) diz que todo sistema tem uma restrição (gargalo) que limita o resultado. Melhorar qualquer outra etapa não aumenta a saída. Os 5 passos: identificar, explorar ao máximo, subordinar o resto, elevar a capacidade e recomeçar.',
    quando: ['Quando há fila crescendo em algum ponto do processo', 'Antes de pedir mais gente: talvez só uma etapa precise', 'Para planejar a capacidade de um evento (ex.: inspeção de saúde em massa)'],
    passos: ['Liste as etapas e a capacidade de cada uma por dia', 'O app aponta a de menor capacidade: o gargalo', 'Explore: o gargalo nunca deve parar (sem pausa, sem retrabalho)', 'Subordine: as outras etapas trabalham no ritmo do gargalo', 'Eleve: só então invista para aumentar a capacidade do gargalo'],
    dicas: ['Uma hora perdida no gargalo é uma hora perdida do sistema inteiro'],
    cuidados: ['Otimizar etapas que não são gargalo e só aumentar a fila'],
    combina: ['vsm', 'kanban', 'fluxograma'],
    form: { campos: [{ k: 'processo', r: 'Processo' }, { k: 'demanda', r: 'Demanda por dia', t: 'num' }], cols: [{ k: 'etapa', r: 'Etapa', t: 'texto', w: 3 }, { k: 'capacidade', r: 'Capacidade por dia', t: 'num' }], calc: 'toc', vis: 'barras' },
    exemplo: {
      titulo: 'Inspeção de saúde para o curso de formação',
      contexto: 'A OM precisa inspecionar 120 candidatos por dia durante uma semana.',
      dados: {
        campos: { processo: 'Inspeção de saúde de candidatos', demanda: 120 },
        linhas: [
          { etapa: 'Recepção e identificação', capacidade: 200 },
          { etapa: 'Antropometria', capacidade: 180 },
          { etapa: 'Exame odontológico', capacidade: 140 },
          { etapa: 'Exame médico clínico', capacidade: 90 },
          { etapa: 'Emissão da ata', capacidade: 160 },
        ],
      },
    },
  },
  {
    id: 'pokayoke', nome: 'Poka-Yoke', grupo: 5, pag: 72,
    resumo: 'À prova de erro: torna o erro impossível ou faz ele aparecer na hora.',
    oque: 'Dispositivo ou regra que impede que um erro aconteça (prevenção) ou que o revela imediatamente (detecção). Em processo administrativo: campos obrigatórios, listas fechadas, validações, modelos que só aceitam o formato certo.',
    quando: ['Para erros repetidos que dependem da atenção das pessoas', 'Depois dos 5 Porquês apontarem "falha humana"', 'Ao desenhar um formulário ou sistema'],
    passos: ['Liste os erros que se repetem', 'Para cada um, pergunte: como tornar impossível errar?', 'Se não der para impedir, como detectar na hora?', 'Implemente o dispositivo mais simples possível', 'Verifique se o erro deixou de ocorrer'],
    dicas: ['Prevenção é melhor que detecção; detecção é melhor que inspeção no fim'],
    cuidados: ['Treinar e cobrar atenção em vez de mudar o processo'],
    combina: ['porques', 'fmea', 'fluxograma'],
    form: { cols: [{ k: 'erro', r: 'Erro que se repete', t: 'texto', w: 3 }, { k: 'tipo', r: 'Tipo', t: 'opcao', o: ['Prevenção', 'Detecção'] }, { k: 'solucao', r: 'Dispositivo / solução', t: 'texto', w: 3 }, { k: 'resp', r: 'Responsável', t: 'texto' }] },
    exemplo: {
      titulo: 'Erros nos requerimentos da S1',
      contexto: 'Ações à prova de erro no novo formulário eletrônico.',
      dados: {
        linhas: [
          { erro: 'Número de identidade digitado errado', tipo: 'Prevenção', solucao: 'Campo busca o militar pela identidade e mostra o nome para confirmar', resp: 'Seção de informática' },
          { erro: 'Requerimento sem anexo obrigatório', tipo: 'Prevenção', solucao: 'Botão de enviar só habilita com os anexos exigidos para o tipo', resp: 'Seção de informática' },
          { erro: 'Data de início das férias em fim de semana', tipo: 'Detecção', solucao: 'Aviso imediato ao escolher a data', resp: 'Seção de informática' },
          { erro: 'Assinatura do comandante esquecida', tipo: 'Prevenção', solucao: 'Fluxo só segue para a S1 depois da assinatura eletrônica', resp: 'S1' },
        ],
      },
    },
  },
  {
    id: 'jit', nome: 'Just in Time', grupo: 5, pag: 74,
    resumo: 'Produzir e entregar só o necessário, na quantidade e na hora certas.',
    oque: 'Filosofia de produção que reduz estoques e esperas puxando o trabalho pela demanda real. Na administração pública, aparece em compras por registro de preços, entregas parceladas e na preparação de documentos só quando há pedido.',
    quando: ['Para reduzir estoques parados no almoxarifado', 'Para diminuir trabalho feito "por via das dúvidas"', 'Em processos com demanda previsível'],
    passos: ['Identifique onde há estoque ou trabalho antecipado', 'Meça a demanda real e o tempo de reposição', 'Defina o gatilho de reposição (ponto de pedido) ou de produção', 'Ajuste contratos ou rotinas para entregas menores e mais frequentes', 'Acompanhe faltas e excessos'],
    dicas: ['Ponto de pedido = consumo médio diário × prazo de entrega + estoque de segurança'],
    cuidados: ['Zerar estoque de item crítico com fornecedor instável'],
    combina: ['abc', 'kanban', 'lean'],
    form: { campos: [{ k: 'item', r: 'Item ou processo' }, { k: 'situacao', r: 'Situação atual', t: 'longo' }, { k: 'demanda', r: 'Demanda real e tempo de reposição', t: 'longo' }, { k: 'gatilho', r: 'Gatilho de reposição ou produção', t: 'longo' }, { k: 'mudanca', r: 'Mudança proposta', t: 'longo' }, { k: 'risco', r: 'Risco e proteção', t: 'longo' }] },
    exemplo: {
      titulo: 'Papel A4 e toner do almoxarifado',
      contexto: 'O almoxarifado mantinha 1 ano de estoque de papel e toner.',
      dados: {
        campos: {
          item: 'Papel A4 e toner',
          situacao: 'Compra anual única; estoque ocupa uma sala inteira; toners vencidos no fim do ano.',
          demanda: 'Consumo de 120 resmas e 8 toners por mês. Entrega pela ata de registro de preços em 10 dias.',
          gatilho: 'Pedir quando o estoque chegar a 2 meses de consumo (240 resmas e 16 toners).',
          mudanca: 'Usar a ata de registro de preços com pedidos bimestrais.',
          risco: 'Atraso do fornecedor: manter estoque de segurança de 1 mês.',
        },
      },
    },
  },
  {
    id: 'fmea', nome: 'FMEA (Modos de Falha)', grupo: 5, extra: true,
    resumo: 'Antecipa como um processo pode falhar e prioriza pela severidade, ocorrência e detecção.',
    oque: 'Análise de Modos de Falha e Efeitos. Para cada etapa, lista como ela pode falhar, o efeito, e dá notas de 1 a 10 para Severidade, Ocorrência e Detecção (10 = difícil de detectar). O Número de Prioridade de Risco (NPR = S×O×D) ordena as ações.',
    quando: ['Antes de implantar um processo ou sistema novo', 'Em processos em que a falha tem consequência grave', 'Para revisar processos críticos periodicamente'],
    passos: ['Liste as etapas do processo', 'Para cada etapa, descreva os modos de falha e os efeitos', 'Dê notas de S, O e D de 1 a 10', 'O app calcula o NPR e ordena', 'Defina ações para os maiores NPR e para severidade 9 ou 10'],
    dicas: ['Severidade 9–10 pede ação mesmo com NPR baixo'],
    cuidados: ['Dar notas sem critério combinado'],
    combina: ['riscos', 'pokayoke', 'fluxograma'],
    form: { campos: [{ k: 'processo', r: 'Processo' }], cols: [{ k: 'etapa', r: 'Etapa', t: 'texto', w: 2 }, { k: 'modo', r: 'Modo de falha', t: 'texto', w: 2 }, { k: 'efeito', r: 'Efeito', t: 'texto', w: 2 }, { k: 's', r: 'S', t: 'escala10' }, { k: 'o', r: 'O', t: 'escala10' }, { k: 'd', r: 'D', t: 'escala10' }, { k: 'acao', r: 'Ação recomendada', t: 'texto', w: 3 }], calc: 'fmea' },
    exemplo: {
      titulo: 'Folha de pagamento da OM',
      contexto: 'A seção de pagamento analisou as falhas possíveis antes do fechamento mensal.',
      dados: {
        campos: { processo: 'Fechamento da folha de pagamento' },
        linhas: [
          { etapa: 'Lançar alterações', modo: 'Alteração não lançada', efeito: 'Militar recebe valor errado', s: 8, o: 5, d: 6, acao: 'Conferência cruzada com o boletim do mês' },
          { etapa: 'Lançar descontos', modo: 'Desconto em duplicidade', efeito: 'Desconto indevido e reclamação', s: 7, o: 3, d: 4, acao: 'Relatório de descontos repetidos antes do fechamento' },
          { etapa: 'Incluir transferido', modo: 'Militar não incluído', efeito: 'Militar fica sem pagamento', s: 10, o: 2, d: 3, acao: 'Checklist de apresentação liga S1 e pagamento no mesmo dia' },
          { etapa: 'Fechar a folha', modo: 'Fechamento após o prazo', efeito: 'Pagamento em folha suplementar', s: 6, o: 2, d: 2, acao: 'Alerta 3 dias antes do prazo' },
        ],
      },
    },
  },
];

const G6 = [
  {
    id: 'kpi', nome: 'KPIs', grupo: 6, pag: 77,
    resumo: 'Poucos indicadores-chave, com meta, para saber se o resultado está vindo.',
    oque: 'Indicadores-chave de desempenho (Key Performance Indicators) medem o que importa para a missão. Cada um precisa de fórmula clara, meta, fonte do dado, frequência e responsável.',
    quando: ['Para acompanhar uma seção, processo ou projeto', 'Para levar números (e não impressões) à reunião de comando', 'Para verificar o efeito de uma melhoria'],
    passos: ['Escolha de 3 a 7 indicadores ligados aos objetivos', 'Defina fórmula, unidade e se maior ou menor é melhor', 'Defina a meta', 'Lance o valor atual a cada período', 'O app calcula o atingimento e a situação'],
    dicas: ['Misture indicadores de resultado (prazo, satisfação) e de esforço (treinamentos feitos)'],
    cuidados: ['Indicador que ninguém consegue medir de verdade', 'Medir muito e não decidir nada com o número'],
    combina: ['bsc', 'okr', 'avista'],
    form: { campos: [{ k: 'area', r: 'Área', d: 'Ex.: Seção de Pessoal' }, { k: 'periodo', r: 'Período', d: 'Ex.: março de 2027' }], cols: [{ k: 'indicador', r: 'Indicador', t: 'texto', w: 3 }, { k: 'formula', r: 'Fórmula', t: 'texto', w: 2 }, { k: 'unidade', r: 'Unidade', t: 'texto' }, { k: 'meta', r: 'Meta', t: 'num' }, { k: 'atual', r: 'Atual', t: 'num' }, { k: 'sentido', r: 'Sentido', t: 'opcao', o: ['Maior é melhor', 'Menor é melhor'] }], calc: 'kpi', vis: 'kpi' },
    exemplo: {
      titulo: 'Painel mensal da Seção de Pessoal',
      contexto: 'Indicadores apresentados na reunião de comando de março.',
      dados: {
        campos: { area: 'Seção de Pessoal', periodo: 'Março de 2027' },
        linhas: [
          { indicador: 'Prazo médio de publicação', formula: 'Soma dos dias ÷ nº de publicações', unidade: 'dias úteis', meta: 5, atual: 6, sentido: 'Menor é melhor' },
          { indicador: 'Processos devolvidos', formula: 'Contagem no mês', unidade: 'processos', meta: 4, atual: 3, sentido: 'Menor é melhor' },
          { indicador: 'Recadastramento concluído', formula: 'Recadastrados ÷ efetivo × 100', unidade: '%', meta: 100, atual: 94, sentido: 'Maior é melhor' },
          { indicador: 'Satisfação no balcão', formula: 'NPS da pesquisa de saída', unidade: 'pontos', meta: 50, atual: 41, sentido: 'Maior é melhor' },
        ],
      },
    },
  },
  {
    id: 'bsc', nome: 'Balanced Scorecard', grupo: 6, pag: 79,
    resumo: 'Estratégia em quatro perspectivas ligadas por causa e efeito.',
    oque: 'O BSC traduz a estratégia em objetivos e indicadores em quatro perspectivas. No setor público, a ordem costuma ser: Sociedade/Usuário (resultado) no topo, Processos internos, Aprendizado e crescimento (pessoas e tecnologia) e Orçamento/Recursos.',
    quando: ['No planejamento estratégico de uma OM, diretoria ou órgão', 'Para ligar a missão a indicadores do dia a dia', 'Para montar o mapa estratégico'],
    passos: ['Defina objetivos estratégicos em cada perspectiva', 'Ligue por causa e efeito: pessoas e recursos → processos → usuário', 'Para cada objetivo, defina indicador e meta', 'Defina iniciativas (projetos) para cada objetivo', 'Acompanhe em reunião de análise da estratégia'],
    dicas: ['Escreva uma linha por objetivo no formato "Objetivo · indicador · meta"'],
    cuidados: ['Objetivos demais: 3 a 4 por perspectiva bastam'],
    combina: ['mvv', 'kpi', 'okr'],
    form: { campos: [{ k: 'org', r: 'Organização' }], quads: [{ k: 'usuario', r: 'Usuário e sociedade' }, { k: 'processos', r: 'Processos internos' }, { k: 'aprendizado', r: 'Aprendizado e crescimento' }, { k: 'recursos', r: 'Orçamento e recursos' }], layout: 'pilha' },
    exemplo: {
      titulo: 'Mapa estratégico do batalhão',
      contexto: 'Objetivos e indicadores do plano de gestão de 2027.',
      dados: {
        campos: { org: 'Batalhão' },
        quads: {
          usuario: 'Efetivo pronto para a missão · militares aptos no TAF · 90%\nMilitar bem atendido · NPS da S1 · 50',
          processos: 'Pessoal ágil · prazo de publicação · 5 dias\nManutenção eficaz · viaturas disponíveis · 85%',
          aprendizado: 'Equipe capacitada · militares com curso da função · 80%\nGestão com dados · indicadores no painel · 100%',
          recursos: 'Custeio bem aplicado · execução do orçamento · 95%\nMenos desperdício · consumo de combustível por km · −10%',
        },
      },
    },
  },
  {
    id: 'avista', nome: 'Gestão à Vista', grupo: 6, pag: 81,
    resumo: 'Informação exposta onde o trabalho acontece, para todos verem sem perguntar.',
    oque: 'Quadros, painéis e murais que mostram metas, indicadores, situação e problemas no próprio local de trabalho. Qualquer um entende em poucos segundos se está tudo bem ou se algo precisa de ação.',
    quando: ['Para engajar a equipe nos resultados', 'Para tornar problemas visíveis cedo', 'Junto com Kanban e KPIs'],
    passos: ['Defina o que precisa ser visto (indicadores, metas, pendências)', 'Escolha o local e o formato (quadro físico, TV, intranet)', 'Defina quem atualiza e com que frequência', 'Use cores e símbolos simples, com legenda', 'Faça a reunião rápida diante do quadro'],
    dicas: ['Situação boa ou ruim deve ser entendida a 2 metros de distância'],
    cuidados: ['Expor dados pessoais ou sigilosos no mural'],
    combina: ['kanban', 'kpi', '5s'],
    form: { campos: [{ k: 'local', r: 'Local ou painel' }], cols: [{ k: 'oque', r: 'O que mostrar', t: 'texto', w: 3 }, { k: 'formato', r: 'Formato', t: 'texto' }, { k: 'freq', r: 'Atualização', t: 'texto' }, { k: 'resp', r: 'Responsável', t: 'texto' }] },
    exemplo: {
      titulo: 'Quadro da Seção de Pessoal',
      contexto: 'Quadro branco na entrada da seção.',
      dados: {
        campos: { local: 'Quadro na entrada da S1' },
        linhas: [
          { oque: 'Prazo médio de publicação × meta', formato: 'Gráfico de linha semanal', freq: 'Toda segunda', resp: 'Sgt Almeida' },
          { oque: 'Processos devolvidos no mês', formato: 'Contador com faixa verde/vermelha', freq: 'Diária', resp: 'Cb Nunes' },
          { oque: 'Pendências por responsável', formato: 'Kanban com ímãs', freq: 'Diária', resp: 'Cada militar' },
          { oque: 'Próximos prazos legais', formato: 'Lista com datas', freq: 'Semanal', resp: 'Chefe da S1' },
        ],
      },
    },
  },
  {
    id: 'nps', nome: 'NPS', grupo: 6, pag: 83,
    resumo: 'De 0 a 10, quanto recomendaria? Promotores menos detratores.',
    oque: 'O Net Promoter Score mede a satisfação com uma única pergunta: "De 0 a 10, quanto você recomendaria este serviço?". Notas 9–10 são promotores, 7–8 neutros e 0–6 detratores. NPS = % promotores − % detratores, de −100 a +100.',
    quando: ['Para medir a satisfação com um serviço de atendimento', 'Para acompanhar o efeito de melhorias no atendimento', 'Em pesquisas rápidas de saída'],
    passos: ['Aplique a pergunta logo após o atendimento', 'Inclua uma pergunta aberta: "o que mais pesou na sua nota?"', 'Conte promotores, neutros e detratores', 'O app calcula o NPS e a zona', 'Leia os comentários dos detratores e aja'],
    dicas: ['Zonas usuais: 75–100 excelência, 50–74 qualidade, 0–49 aperfeiçoamento, abaixo de 0 crítica'],
    cuidados: ['Pesquisar só quem ficou satisfeito', 'Olhar o número e ignorar os comentários'],
    combina: ['kpi', 'pareto', 'afinidade'],
    form: { campos: [{ k: 'servico', r: 'Serviço avaliado' }, { k: 'periodo', r: 'Período' }, { k: 'promotores', r: 'Promotores (9–10)', t: 'num' }, { k: 'neutros', r: 'Neutros (7–8)', t: 'num' }, { k: 'detratores', r: 'Detratores (0–6)', t: 'num' }, { k: 'comentarios', r: 'Principais comentários', t: 'longo' }], calc: 'nps', vis: 'nps' },
    exemplo: {
      titulo: 'Atendimento no balcão da S1',
      contexto: 'Pesquisa de saída com QR code no balcão.',
      dados: {
        campos: { servico: 'Balcão de atendimento da S1', periodo: 'Março de 2027', promotores: 58, neutros: 27, detratores: 15, comentarios: 'Detratores: fila às segundas e ter de voltar por falta de documento\nPromotores: cordialidade e resolver na hora' },
      },
    },
  },
  {
    id: 'kaizen', nome: 'Kaizen', grupo: 6, pag: 85,
    resumo: 'Melhoria contínua em pequenos passos, feita por quem faz o trabalho.',
    oque: 'Kaizen significa "mudança para melhor". São melhorias pequenas, baratas e frequentes, propostas e implantadas pela própria equipe. Pode ser contínuo (sugestões do dia a dia) ou um evento kaizen de 3 a 5 dias focado num processo.',
    quando: ['Para criar a cultura de melhoria na seção', 'Para registrar e reconhecer melhorias feitas pela equipe', 'Em eventos de melhoria rápida'],
    passos: ['Descreva a situação antes (com número, se possível)', 'Descreva a melhoria feita', 'Descreva a situação depois', 'Registre o ganho (tempo, custo, erros) e quem fez', 'Padronize e divulgue'],
    dicas: ['Reconhecer quem fez a melhoria vale mais do que o tamanho do ganho'],
    cuidados: ['Exigir só grandes projetos e desprezar as pequenas melhorias'],
    combina: ['pdca', '5s', 'lean'],
    form: { campos: [{ k: 'tema', r: 'Melhoria' }, { k: 'autor', r: 'Quem fez' }, { k: 'antes', r: 'Antes', t: 'longo' }, { k: 'melhoria', r: 'O que foi feito', t: 'longo' }, { k: 'depois', r: 'Depois', t: 'longo' }, { k: 'ganho', r: 'Ganho', t: 'longo' }], vis: 'antesdepois' },
    exemplo: {
      titulo: 'Fila do balcão às segundas',
      contexto: 'Melhoria proposta por um cabo da S1.',
      dados: {
        campos: {
          tema: 'Lista de documentos por tipo de pedido no mural',
          autor: 'Cb Nunes',
          antes: 'Militares chegavam sem documento e voltavam outro dia. Fila média de 40 min às segundas.',
          melhoria: 'Lista de documentos exigidos por tipo de pedido afixada no mural da SU e publicada na intranet.',
          depois: 'Retornos por falta de documento caíram de 25 para 9 por semana. Fila média de 22 min.',
          ganho: 'Cerca de 6 horas por semana de atendimento economizadas. Custo: uma folha impressa por SU.',
        },
      },
    },
  },
  {
    id: 'dmaic', nome: 'DMAIC', grupo: 6, pag: 87,
    resumo: 'Definir, Medir, Analisar, Melhorar e Controlar: o roteiro do Seis Sigma.',
    oque: 'Roteiro estruturado de projetos de melhoria baseado em dados. Define: problema, cliente e meta. Measure: dados da situação atual. Analyze: causas comprovadas. Improve: soluções testadas. Control: garantir que o ganho se mantém.',
    quando: ['Problemas complexos, de causa desconhecida e com dados disponíveis', 'Projetos de melhoria de médio prazo (2 a 6 meses)', 'Quando o PDCA simples não resolveu'],
    passos: ['D: escreva o termo de abertura (problema, meta, escopo, equipe)', 'M: meça a situação atual com indicador confiável', 'A: identifique e comprove as causas com dados', 'I: teste soluções e implante as que funcionam', 'C: padronize, monitore com carta de controle e entregue ao dono do processo'],
    dicas: ['Cada fase tem ferramentas: M usa Folha de Verificação e Histograma; A usa Ishikawa e Pareto; C usa Carta de Controle'],
    cuidados: ['Usar DMAIC para problema simples que um 5 Porquês resolve'],
    combina: ['pdca', 'controle', 'ishikawa'],
    form: { campos: [{ k: 'projeto', r: 'Projeto' }], quads: [{ k: 'd', r: 'Definir' }, { k: 'm', r: 'Medir' }, { k: 'a', r: 'Analisar' }, { k: 'i', r: 'Melhorar' }, { k: 'c', r: 'Controlar' }], layout: 'colunas' },
    exemplo: {
      titulo: 'Erros na folha de pagamento',
      contexto: 'Projeto de 4 meses na seção de pagamento.',
      dados: {
        campos: { projeto: 'Reduzir erros de lançamento na folha de pagamento' },
        quads: {
          d: 'Problema: 3,2% dos contracheques com erro\nMeta: abaixo de 1% em 4 meses\nEquipe: pagamento e S1',
          m: 'Levantamento de 6 meses: 412 erros\nIndicador mensal de % de contracheques com erro',
          a: 'Pareto: 58% dos erros em alterações de transferidos\nCausa comprovada: informação chega depois do fechamento',
          i: 'Checklist conjunto S1–pagamento na apresentação\nData de corte publicada em boletim',
          c: 'Carta de controle mensal do % de erros\nChecklist incorporado à norma interna',
        },
      },
    },
  },
  {
    id: 'controle', nome: 'Carta de Controle', grupo: 6, extra: true,
    resumo: 'Mostra se a variação de um indicador é normal ou se algo mudou no processo.',
    oque: 'Gráfico do indicador ao longo do tempo com a média e os limites de controle calculados a partir dos próprios dados (aqui, carta de valores individuais: média ± 2,66 × amplitude móvel média). Ponto fora dos limites ou 7 pontos seguidos do mesmo lado da média indicam causa especial a investigar.',
    quando: ['Para acompanhar um indicador e não reagir a toda oscilação', 'Na fase Controlar do DMAIC', 'Para saber se uma melhoria realmente mudou o processo'],
    passos: ['Lance o indicador em ordem de tempo (pelo menos 15 a 20 pontos)', 'O app calcula média e limites', 'Investigue pontos fora dos limites', 'Investigue sequências de 7 pontos do mesmo lado', 'Não mexa no processo por causa de variação dentro dos limites'],
    dicas: ['Limite de controle não é meta: vem do processo, não do desejo'],
    cuidados: ['Recalcular os limites a cada ponto novo'],
    combina: ['histograma', 'kpi', 'dmaic'],
    form: { campos: [{ k: 'indicador', r: 'Indicador' }, { k: 'unidade', r: 'Unidade' }], cols: [{ k: 'periodo', r: 'Período / amostra', t: 'texto' }, { k: 'valor', r: 'Valor', t: 'num' }], calc: 'controle', vis: 'controle' },
    exemplo: {
      titulo: 'Processos devolvidos por semana',
      contexto: '22 semanas de acompanhamento. O checklist de documentos foi implantado na semana 15.',
      dados: {
        campos: { indicador: 'Processos devolvidos por semana', unidade: 'processos' },
        linhas: [4, 3, 5, 4, 2, 4, 3, 5, 3, 4, 6, 3, 4, 11, 2, 2, 1, 2, 1, 2, 1, 2].map((v, i) => ({ periodo: `Sem ${i + 1}`, valor: v })),
      },
    },
  },
  {
    id: 'aar', nome: 'AAR / Lições Aprendidas', grupo: 6, extra: true,
    resumo: 'Revisão pós-ação: o que era previsto, o que aconteceu, por que, e o que fazer da próxima vez.',
    oque: 'A Revisão Após a Ação (After Action Review), de origem militar, é uma conversa estruturada logo depois de uma atividade, sem buscar culpados, com quatro perguntas. As lições viram ajustes em normas, checklists e treinamentos.',
    quando: ['Ao fim de exercícios, operações, eventos e projetos', 'Depois de um incidente', 'Ao fim de cada ciclo de um PDCA ou sprint'],
    passos: ['Reúna os participantes logo após a atividade', 'O que estava previsto acontecer?', 'O que realmente aconteceu?', 'Por que houve diferença?', 'O que manter e o que mudar? Cada lição com responsável'],
    dicas: ['Fale de fatos e do processo, nunca de pessoas', 'Quem tem menos posto fala primeiro'],
    cuidados: ['Registrar lições e não mudar nada: vira "lição anotada", não aprendida'],
    combina: ['pdca', 'kaizen', 'riscos'],
    form: { campos: [{ k: 'atividade', r: 'Atividade' }, { k: 'data', r: 'Data' }, { k: 'previsto', r: '1. O que estava previsto?', t: 'longo' }, { k: 'aconteceu', r: '2. O que aconteceu?', t: 'longo' }, { k: 'porque', r: '3. Por que houve diferença?', t: 'longo' }, { k: 'manter', r: '4a. O que manter', t: 'longo' }, { k: 'mudar', r: '4b. O que mudar (com responsável)', t: 'longo' }], vis: 'aar' },
    exemplo: {
      titulo: 'Formatura de passagem de comando',
      contexto: 'AAR feita pelo estado-maior da OM no dia seguinte.',
      dados: {
        campos: {
          atividade: 'Formatura de passagem de comando', data: '2027-03-12',
          previsto: 'Início às 10h, duração de 1h10, 600 militares em forma, 40 autoridades.',
          aconteceu: 'Início às 10h25, duração de 1h40. Três militares passaram mal em forma.',
          porque: 'Duas autoridades atrasaram e o roteiro não previa espera. A tropa entrou em forma às 9h, ao sol.',
          manter: 'Ensaio geral na véspera\nEquipe de saúde posicionada junto à tropa',
          mudar: 'Tropa entra em forma no máximo 20 min antes (S3)\nRoteiro com tolerância e programa alternativo para atrasos (Cerimonial)\nÁgua distribuída antes da entrada em forma (S4)',
        },
      },
    },
  },
];

return { G5, G6 };
})();
/* ---- ferramentas.js ---- */
const M_ferramentas = (() => {
// Catálogo do ESCOPO: 6 grupos, 39 ferramentas do guia + 12 extras.
const { G1, G2 } = M_ferramentas_1;
const { G3, G4 } = M_ferramentas_2;
const { G5, G6 } = M_ferramentas_3;

const GRUPOS = [
  { n: 1, id: 'entender', nome: 'Entender o problema', curto: 'Entender', sub: 'Antes de resolver, descubra o que está acontecendo, onde e por quê.' },
  { n: 2, id: 'priorizar', nome: 'Priorizar', curto: 'Priorizar', sub: 'Não dá para fazer tudo. Estas ferramentas mostram o que vem primeiro.' },
  { n: 3, id: 'estrategia', nome: 'Definir a estratégia', curto: 'Estratégia', sub: 'Para onde ir, o que o ambiente permite e como medir a chegada.' },
  { n: 4, id: 'pratica', nome: 'Colocar em prática', curto: 'Prática', sub: 'Plano com responsável, prazo, papéis e riscos tratados.' },
  { n: 5, id: 'melhorar', nome: 'Melhorar o processo', curto: 'Melhorar', sub: 'Tirar desperdício, espera e erro do jeito como o trabalho é feito.' },
  { n: 6, id: 'medir', nome: 'Medir resultados', curto: 'Medir', sub: 'Saber com números se melhorou e manter o ganho.' },
];

const TOOLS = [...G1, ...G2, ...G3, ...G4, ...G5, ...G6];
const byId = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
const doGrupo = (n) => TOOLS.filter((t) => t.grupo === n);

const ROTEIROS = [
  { nome: 'Resolver um problema que se repete', ids: ['verificacao', 'pareto', 'ishikawa', 'porques', 'w2h', 'pdca'] },
  { nome: 'Agilizar um processo lento', ids: ['sipoc', 'fluxograma', 'vsm', 'toc', 'lean', 'kaizen'] },
  { nome: 'Tirar um projeto do papel', ids: ['csd', 'stakeholders', 'moscow', 'gantt', 'raci', 'riscos', 'comunicacao'] },
  { nome: 'Fazer o planejamento estratégico', ids: ['mvv', 'pestel', 'swot', 'tows', 'okr', 'bsc'] },
  { nome: 'Preparar e fechar uma operação ou evento', ids: ['riscos', 'w2h', 'gantt', 'aar'] },
];

return { GRUPOS, TOOLS, byId, doGrupo, ROTEIROS };
})();
/* ---- render.js ---- */
const M_render = (() => {
// Desenho do resultado de um caso (ou do exemplo): quadros, tabelas e gráficos em SVG.
// Recebe a ferramenta e os dados; devolve HTML. Não lê nem grava nada.
const C = M_calc;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
const ic = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------- Cálculos por nome ---------- */
const CALC = {
  gut: (d) => C.gut(d.linhas), rice: (d) => C.rice(d.linhas), decisao: (d) => C.decisao(d.linhas, d.campos),
  esforcoImpacto: (d) => C.esforcoImpacto(d.linhas), stakeholders: (d) => C.stakeholders(d.linhas), bcg: (d) => C.bcg(d.linhas),
  abc: (d) => C.abc(d.linhas), pareto: (d) => C.pareto(d.linhas), verificacao: (d) => C.verificacao(d.linhas),
  histograma: (d) => C.histograma(d.linhas), controle: (d) => C.controle(d.linhas), nps: (d) => C.nps(d.campos),
  kpi: (d) => C.kpi(d.linhas), okr: (d) => C.okr(d.linhas), riscos: (d) => C.riscos(d.linhas), fmea: (d) => C.fmea(d.linhas),
  vsm: (d) => C.vsm(d.linhas), toc: (d) => C.toc(d.linhas, d.campos), gantt: (d) => C.gantt(d.linhas),
};
const calcular = (t, dados) => (t.form.calc ? CALC[t.form.calc](norm(dados)) : null);
const norm = (d = {}) => ({ campos: d.campos || {}, linhas: d.linhas || [], quads: d.quads || {} });

// Rótulo de coluna: na Matriz de Decisão, o nome vem do critério digitado.
const colLabel = (col, campos = {}) => (col.rk && String(campos[col.rk] ?? '').trim() ? campos[col.rk] : col.r);

/* ---------- Resultado ---------- */
function resultado(t, dadosIn) {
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
function resumo(items) {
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

return { esc, ic, calcular, norm, colLabel, resultado, resumo };
})();
/* ---- app.js ---- */
const M_app = (() => {
const { db } = M_db;
const { GRUPOS, TOOLS, byId, doGrupo, ROTEIROS } = M_ferramentas;
const { resultado, esc, ic, colLabel } = M_render;
const { createSync } = M_sync;
const { firebaseConfig } = M_firebase_config;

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

return {  };
})();
})();
