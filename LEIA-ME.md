# ESCOPO

PWA offline com **51 ferramentas de gestão**: as 39 do guia *As 39 ferramentas* mais 12 extras. Mesmo estilo e mesma base do ARSENAL: sem dependências, sem servidor remoto, sem telemetria. Os casos ficam no IndexedDB do navegador, neste computador.

## Como abrir

1. Dê dois cliques em `iniciar.cmd` (ou direto no `index.html`, que também abre, mas sem instalar como app). Ele sobe um servidor local com o Python (`http://localhost:5180`) e abre o navegador.
2. Para instalar como aplicativo no Edge ou no Chrome, use o ícone "Instalar" na barra de endereço.
3. Depois da primeira abertura, funciona sem internet.

**Importante:** use sempre a mesma porta (5180). O navegador guarda os dados por endereço. O ARSENAL usa a 5179; os dois podem rodar ao mesmo tempo.

Para publicar no GitHub Pages ou na Cloudflare, envie o conteúdo desta pasta `escopo\`, do mesmo jeito que o ARSENAL.

## Como está organizado

| Tela | O que tem |
|---|---|
| Início | Busca por situação ("fila", "prazo", "risco"), sumário das 6 etapas com a página do guia, roteiros prontos (sequências de ferramentas) e os últimos casos |
| 1 a 6 | Uma etapa por item do menu. No topo, uma aba para cada ferramenta da etapa (as extras têm um ponto azul) |
| Ferramenta | Três abas: **Guia** (o que é, quando usar, passo a passo, dicas, cuidados, com que combina), **Exemplo** (caso de gestão militar ou pública já preenchido) e **Meus casos** |
| Meus casos | Formulário próprio de cada ferramenta, com o resultado desenhado embaixo enquanto você digita: quadros, matrizes, tabelas calculadas e gráficos. Salva sozinho. Botões para duplicar, imprimir (ou salvar em PDF) e excluir |
| Meus casos (menu) | Todos os casos de todas as ferramentas, com filtro por projeto ou OM |
| Dados e backup | Baixar e restaurar backup em JSON, apagar tudo |

"Usar como ponto de partida" copia o exemplo para um caso novo, pronto para adaptar.

## As 6 etapas

1. **Entender o problema:** SIPOC, Fluxograma, Ishikawa, 5 Porquês, Pareto, Folha de Verificação, Histograma · extras: Matriz CSD, Árvore de Problemas, Diagrama de Afinidade
2. **Priorizar:** GUT, Eisenhower, Matriz de Decisão, Esforço × Impacto, Curva ABC · extras: MoSCoW, RICE
3. **Definir a estratégia:** Missão/Visão/Valores, SWOT, PESTEL, 5 Forças, BCG, Canvas, Benchmarking, OKR e SMART · extras: TOWS, Mapa de Partes Interessadas
4. **Colocar em prática:** 5W2H, Gantt, PDCA, RACI, Matriz de Riscos, Scrum · extras: Relatório A3, Plano de Comunicação
5. **Melhorar o processo:** Lean e 8 Desperdícios, Mapa de Fluxo de Valor, 5S, Kanban, Gargalos (TOC), Poka-Yoke, Just in Time · extra: FMEA
6. **Medir resultados:** KPIs, Balanced Scorecard, Gestão à Vista, NPS, Kaizen, DMAIC · extras: Carta de Controle, AAR / Lições Aprendidas

## Cálculos automáticos

GUT (G×U×T), Pareto e Curva ABC (acumulado e classes 80/95%), Matriz de Decisão (soma ponderada), Esforço × Impacto, BCG e Partes Interessadas (quadrante e gráfico), RICE, Riscos (P×I e mapa de calor), FMEA (NPR = S×O×D), Histograma (faixas pela regra de Sturges), Carta de Controle (média ± 2,66 × amplitude móvel; ponto fora e sequência de 7), KPIs (atingimento), OKR (progresso), NPS, Mapa de Fluxo de Valor (tempo total e eficiência), Gargalo (menor capacidade × demanda), Gantt e Folha de Verificação (totais).

## Arquivos

`index.html` (estrutura), `styles.css` (visual), `app.js` (telas, editor, backup), `render.js` (quadros e gráficos), `calc.js` (cálculos), `ferramentas.js` e `ferramentas-1/2/3.js` (conteúdo das 51 ferramentas: guia, formulário e exemplo), `db.js` (IndexedDB), `sw.js` (offline), `manifest.webmanifest` e ícones.

O navegador carrega só o `escopo.bundle.js`, que junta todos os `.js` num arquivo. Depois de editar qualquer `.js`, gere de novo com `python ..\build\juntar.py .` (na pasta `escopo\`).

Testes em `..\tests\`: `node --test tests\calculos.test.mjs` (na pasta ESCOPO).

Para corrigir um texto ou exemplo, edite o arquivo `ferramentas-N.js` do grupo. Se mudar arquivos, troque `escopo-v1` em `sw.js` para forçar a atualização nos aparelhos que já instalaram.
