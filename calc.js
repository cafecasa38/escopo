// Cálculos das ferramentas. Funções puras, sem tela: recebem os dados de um caso
// e devolvem colunas calculadas, ordem sugerida e um resumo. Testadas em ../tests/.

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const round = (n, d = 1) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);
const pct = (n, d = 1) => (n == null ? '—' : `${round(n, d).toLocaleString('pt-BR')}%`);
const fmt = (n, d = 1) => (n == null ? '—' : round(n, d).toLocaleString('pt-BR'));
const filled = (linhas, key) => (linhas || []).filter((l) => String(l[key] ?? '').trim() !== '');

export { num, round, pct, fmt };

/* ---------- Priorização ---------- */
export function gut(linhas) {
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

export function rice(linhas) {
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
export function decisao(linhas, campos = {}) {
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

export function esforcoImpacto(linhas) {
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

export function stakeholders(linhas) {
  const rows = filled(linhas, 'parte').map((l) => {
    const p = alto(l.poder), i = alto(l.interesse);
    const q = p && i ? 'Gerenciar de perto' : p ? 'Manter satisfeito' : i ? 'Manter informado' : 'Monitorar';
    return { ...l, _q: num(l.poder) && num(l.interesse) ? q : null };
  });
  const order = ['Gerenciar de perto', 'Manter satisfeito', 'Manter informado', 'Monitorar'];
  rows.sort((a, b) => order.indexOf(a._q) - order.indexOf(b._q));
  return { linhas: rows, cols: [{ k: '_q', r: 'Estratégia' }], resumo: rows.length ? [{ r: 'Gerenciar de perto', v: rows.filter((r) => r._q === order[0]).length }] : [] };
}

export function bcg(linhas) {
  const rows = filled(linhas, 'item').map((l) => {
    const c = num(l.crescimento), p = num(l.participacao);
    let q = null;
    if (c != null && p != null) q = c >= 10 ? (p >= 1 ? 'Estrela' : 'Interrogação') : (p >= 1 ? 'Vaca leiteira' : 'Abacaxi');
    return { ...l, _q: q };
  });
  return { linhas: rows, cols: [{ k: '_q', r: 'Quadrante' }], resumo: [] };
}

// Curva ABC: A até 80% do valor acumulado, B até 95%, C o restante.
export function abc(linhas) {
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
export function pareto(linhas) {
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

export const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex'];
export function verificacao(linhas) {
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

export function stats(vals) {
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
export function histograma(linhas) {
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
export function controle(linhas) {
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

export function nps(campos = {}) {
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

export function kpi(linhas) {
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

export function okr(linhas) {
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
export function riscos(linhas) {
  const nivel = (s) => (s == null ? null : s >= 17 ? 'Extremo' : s >= 10 ? 'Alto' : s >= 5 ? 'Médio' : 'Baixo');
  const rows = filled(linhas, 'risco').map((l) => {
    const p = num(l.prob), i = num(l.impacto);
    const s = p && i ? p * i : null;
    return { ...l, _s: s, _nivel: nivel(s) };
  }).sort((a, b) => (b._s ?? -1) - (a._s ?? -1));
  const alto = rows.filter((r) => r._nivel === 'Alto' || r._nivel === 'Extremo').length;
  return { linhas: rows, cols: [{ k: '_s', r: 'P×I' }, { k: '_nivel', r: 'Nível' }], resumo: rows.length ? [{ r: 'Riscos altos ou extremos', v: `${alto} de ${rows.length}` }] : [] };
}

export function fmea(linhas) {
  const rows = filled(linhas, 'modo').map((l) => {
    const s = num(l.s), o = num(l.o), d = num(l.d);
    const npr = s && o && d ? s * o * d : null;
    return { ...l, _npr: npr, _alerta: s >= 9 ? 'Severidade crítica' : npr >= 100 ? 'Prioritário' : '' };
  }).sort((a, b) => (b._npr ?? -1) - (a._npr ?? -1));
  return { linhas: rows, cols: [{ k: '_npr', r: 'NPR (S×O×D)' }, { k: '_alerta', r: 'Atenção' }], resumo: rows.length && rows[0]._npr ? [{ r: 'Maior NPR', v: `${rows[0].modo} (${rows[0]._npr})` }] : [] };
}

export function vsm(linhas) {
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
export function dur(min) {
  if (min == null) return '—';
  if (min >= 480) { const d = min / 480; return `${fmt(d)} ${Math.round(d * 10) / 10 < 2 ? 'dia útil' : 'dias úteis'}`; }
  if (min >= 60) return `${fmt(min / 60)} h`;
  return `${fmt(min, 0)} min`;
}

export function toc(linhas, campos = {}) {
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

export function gantt(linhas) {
  const d = (s) => (s ? new Date(`${s}T00:00:00`) : null);
  const rows = filled(linhas, 'atividade').map((l) => ({ ...l, _i: d(l.inicio), _f: d(l.fim) })).filter((r) => r._i && r._f && r._f >= r._i);
  if (!rows.length) return { linhas: [], resumo: [] };
  const ini = new Date(Math.min(...rows.map((r) => r._i))), fim = new Date(Math.max(...rows.map((r) => r._f)));
  const dias = Math.round((fim - ini) / 86400000) + 1;
  return { linhas: rows, ini, fim, dias, resumo: [{ r: 'Duração total', v: `${dias} dias corridos` }, { r: 'Atividades', v: rows.length }] };
}

export function rowsTotal(linhas, key) { return (linhas || []).reduce((a, l) => a + (num(l[key]) ?? 0), 0); }
