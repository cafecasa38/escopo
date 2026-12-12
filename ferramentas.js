// Catálogo do ESCOPO: 6 grupos, 39 ferramentas do guia + 12 extras.
import { G1, G2 } from './ferramentas-1.js';
import { G3, G4 } from './ferramentas-2.js';
import { G5, G6 } from './ferramentas-3.js';

export const GRUPOS = [
  { n: 1, id: 'entender', nome: 'Entender o problema', curto: 'Entender', sub: 'Antes de resolver, descubra o que está acontecendo, onde e por quê.' },
  { n: 2, id: 'priorizar', nome: 'Priorizar', curto: 'Priorizar', sub: 'Não dá para fazer tudo. Estas ferramentas mostram o que vem primeiro.' },
  { n: 3, id: 'estrategia', nome: 'Definir a estratégia', curto: 'Estratégia', sub: 'Para onde ir, o que o ambiente permite e como medir a chegada.' },
  { n: 4, id: 'pratica', nome: 'Colocar em prática', curto: 'Prática', sub: 'Plano com responsável, prazo, papéis e riscos tratados.' },
  { n: 5, id: 'melhorar', nome: 'Melhorar o processo', curto: 'Melhorar', sub: 'Tirar desperdício, espera e erro do jeito como o trabalho é feito.' },
  { n: 6, id: 'medir', nome: 'Medir resultados', curto: 'Medir', sub: 'Saber com números se melhorou e manter o ganho.' },
];

export const TOOLS = [...G1, ...G2, ...G3, ...G4, ...G5, ...G6];
export const byId = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
export const doGrupo = (n) => TOOLS.filter((t) => t.grupo === n);

export const ROTEIROS = [
  { nome: 'Resolver um problema que se repete', ids: ['verificacao', 'pareto', 'ishikawa', 'porques', 'w2h', 'pdca'] },
  { nome: 'Agilizar um processo lento', ids: ['sipoc', 'fluxograma', 'vsm', 'toc', 'lean', 'kaizen'] },
  { nome: 'Tirar um projeto do papel', ids: ['csd', 'stakeholders', 'moscow', 'gantt', 'raci', 'riscos', 'comunicacao'] },
  { nome: 'Fazer o planejamento estratégico', ids: ['mvv', 'pestel', 'swot', 'tows', 'okr', 'bsc'] },
  { nome: 'Preparar e fechar uma operação ou evento', ids: ['riscos', 'w2h', 'gantt', 'aar'] },
];
