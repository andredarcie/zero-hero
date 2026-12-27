# Relatório da Jornada Completa — Zero the Hero (Vale Solitário)

**Data:** 2026-12-27  
**Cenário:** [`playtest/scenarios/jornada-completa.mjs`](../playtest/scenarios/jornada-completa.mjs)  
**Dados brutos locais:** `playtest/results/jornada-tempos.json` *(diretório ignorado no Git)*  
**Modo de execução:** Chromium visível (`PLAYTEST_DSF=1`, `PLAYTEST_UNTHROTTLED=1`, `PLAYTEST_SLOWMO=0`), 100% a pé via teclado/mouse reais — sem teleporte, sem injeção de itens e sem manipulação de relógio (com retomada por checkpoint real de save entre ajustes do roteiro).

---

## Resumo geral

| Métrica | Resultado |
|---|---|
| **Tempo real total** | **31 min 49,1 s** (`1909,1 s`) |
| **Tempo total no jogo** | **4 dias e 6 h 45 min** (`6165 min` acumulados) |
| **Relógio no jogo** | `Dia 0 · 23:27` → `Dia 5 · 06:07` |
| **Caderno de campo** | **54 / 59 páginas** |
| **Acampamento** | **12 / 12 peças** (8 construções + 4 lembranças), capa (`garanca`), manta (`anil`) e placa (`Vale Solitário`) |
| **Cogumelos** | **8 / 8 espécies** + chá e assado na cesta ao lado do fogo |
| **Relíquias enterradas** | **11 / 11** (`nomadPostcard` na Praia do Norte + 10 no vale) |
| **Observação do céu** | **4 / 4 astros** (`saturn`, `moon`, `pleiades`, `jupiter`) |
| **Desenho de fauna** | **1 / 6** (`koi`; os 5 animais silvestres restantes foram as únicas 5 páginas não preenchidas do caderno) |
| **NPCs encontrados** | **0** do início ao fim |
| **Final atingido** | Jardim Alto, névoa/vento, fogueira final + marshmallow, créditos solo e manhã seguinte (`endingSeen: true`) |

---

## Tempos por fase (11 fases)

| # | Fase | Tempo real | % real | Tempo no jogo | Relógio no jogo | Caderno |
|---:|---|---:|---:|---:|---|---:|
| 1 | **Abertura** (título `/?intro`, cutscene e fincar espada) | 37,1 s | 1,9% | — | `? → Dia 0 · 23:27` | 0/59 |
| 2 | **Ferramentas e lazer** (pá, foice, caderno, carpa, pedra 5 quiques, meditação) | 92,7 s (1m33s) | 4,9% | 316 min (5h16) | `Dia 0 · 23:28 → Dia 1 · 04:44` | 3/59 |
| 3 | **Horta e pintura** (4 covas, semear, regar, dormir, colher flores, tintas e quadro) | 134,9 s (2m15s) | 7,1% | 1570 min (1d 2h10) | `Dia 1 · 04:44 → Dia 2 · 06:55` | 8/59 |
| 4 | **Lenha e fogueira** (machado, 2 árvores secas, 2× rachar, empilhar e acender solo) | 75,0 s (1m15s) | 3,9% | 111 min (1h51) | `Dia 2 · 06:55 → Dia 2 · 08:45` | 12/59 |
| 5 | **Forja, fonte termal e Praia do Norte** (lava, gruta, tripé, praia a pé + guarda-sol + areia, vidro) | 163,2 s (2m43s) | 8,5% | 464 min (7h44) | `Dia 2 · 08:45 → Dia 2 · 16:29` | 22/59 |
| 6 | **Telescópio e céu** (polir lente, montar no mirante `(32,20)`, anoitecer e ver 4 astros) | 118,6 s (1m59s) | 6,2% | 233 min (3h53) | `Dia 2 · 16:28 → Dia 2 · 20:20` | 28/59 |
| 7 | **Bosque e cesta** (faca, 8/8 espécies de cogumelos, chá e assado ao fogo) | 309,8 s (5m10s) | 16,2% | 751 min (12h31) | `Dia 2 · 20:20 → Dia 3 · 08:52` | 38/59 |
| 8 | **Relíquias enterradas** (escavação a pé das 10 restantes; total 11/11) | 157,4 s (2m37s) | 8,2% | 214 min (3h34) | `Dia 3 · 08:53 → Dia 3 · 12:28` | 48/59 |
| 9 | **Coleta do acampamento** (19 viagens a pé: 9 gravetos, 6 pedras, 3 carvões, 1 minério) | 651,4 s (10m51s) | 34,1% | 1283 min (21h23) | `Dia 3 · 12:21 → Dia 4 · 09:44` | 49/59 |
| 10 | **Construção e personalização** (12 peças, tina garança/anil, placa e caderno) | 54,7 s | 2,9% | 58 min | `Dia 4 · 09:44 → Dia 4 · 10:41` | 54/59 |
| 11 | **Chave, Jardim Alto e final** (portão `(30,35)`, névoa, fogueira final + marshmallow, créditos e manhã seguinte) | 114,3 s (1m54s) | 6,0% | 1165 min (19h25) | `Dia 4 · 10:41 → Dia 5 · 06:07` | 54/59 |
| | **TOTAL** | **1909,1 s (31m49s)** | **100%** | **6165 min (4d 6h45)** | **`Dia 0 · 23:27 → Dia 5 · 06:07`** | **54/59** |

---

## Detalhamento por sub-atividade (26 etapas)

| Fase | Sub-atividade | Tempo real | Tempo no jogo | Intervalo no jogo |
|---|---|---:|---:|---|
| Ferramentas e lazer | Pá e foice | 6,8 s | 25 min | `Dia 0 · 23:28 → Dia 0 · 23:52` |
| Ferramentas e lazer | Caderno de campo | 16,7 s | 58 min | `Dia 0 · 23:52 → Dia 1 · 00:51` |
| Ferramentas e lazer | Desenho da carpa (`koi`) | 15,8 s | 52 min | `Dia 1 · 00:51 → Dia 1 · 01:43` |
| Ferramentas e lazer | Pedra na água (5 quiques) | 13,5 s | 51 min | `Dia 1 · 01:43 → Dia 1 · 02:34` |
| Ferramentas e lazer | Meditação na clareira (2 respirações, 1 pensamento) | 39,3 s | 130 min | `Dia 1 · 02:34 → Dia 1 · 04:44` |
| Horta e pintura | Cavar 4 covas, pegar balde/sementes e semear | 30,4 s | 43 min | `Dia 1 · 04:44 → Dia 1 · 05:27` |
| Horta e pintura | Encher balde e regar 4 canteiros | 24,8 s | 37 min | `Dia 1 · 05:27 → Dia 1 · 06:04` |
| Horta e pintura | Dormir no colchão do acampamento (amadurecer horta, sem Morte) | 40,7 s | 1436 min | `Dia 1 · 06:04 → Dia 2 · 06:01` |
| Horta e pintura | Colher 4 flores, misturar tintas e pintar quadro | 38,4 s | 54 min | `Dia 2 · 06:01 → Dia 2 · 06:55` |
| Lenha e fogueira | Machado, 2 galhos rachados e fogueira acesa | 74,8 s | 111 min | `Dia 2 · 06:55 → Dia 2 · 08:45` |
| Forja, fonte e praia | Picareta e travessia da lava (2 rochas) | 27,7 s | 41 min | `Dia 2 · 08:45 → Dia 2 · 09:26` |
| Forja, fonte e praia | Fonte termal na gruta | 9,1 s | 138 min | `Dia 2 · 09:26 → Dia 2 · 11:44` |
| Forja, fonte e praia | Carvão, minério, forno e barra na bigorna (tripé solo) | 66,6 s | 98 min | `Dia 2 · 11:44 → Dia 2 · 13:23` |
| Forja, fonte e praia | Praia do Norte a pé (guarda-sol, relíquia `nomadPostcard` em `(15,-15)` e areia) | 34,0 s | 149 min | `Dia 2 · 13:23 → Dia 2 · 15:51` |
| Forja, fonte e praia | Voltar da praia, fundir areia + cinza e fazer vidro | 25,6 s | 38 min | `Dia 2 · 15:51 → Dia 2 · 16:29` |
| Telescópio e céu | Polir lente no mouse e instalar telescópio no mirante `(32,20)` | 75,6 s | 110 min | `Dia 2 · 16:28 → Dia 2 · 18:18` |
| Telescópio e céu | Aguardar anoitecer na fogueira e observar os 4 astros | 42,3 s | 123 min | `Dia 2 · 18:18 → Dia 2 · 20:20` |
| Bosque e cesta | Faca e colheita das 8 espécies de cogumelos | 278,6 s | 711 min | `Dia 2 · 20:20 → Dia 3 · 08:11` |
| Bosque e cesta | Preparar chá e assado na cesta ao lado do fogo | 31,0 s | 40 min | `Dia 3 · 08:11 → Dia 3 · 08:52` |
| Relíquias | Escavar as 10 relíquias enterradas restantes no vale | 156,8 s | 214 min | `Dia 3 · 08:53 → Dia 3 · 12:28` |
| Acampamento (coleta) | Coletar e depositar 9 gravetos, 6 pedras, 3 carvões e 1 minério na bancada | 650,6 s | 1283 min | `Dia 3 · 12:21 → Dia 4 · 09:44` |
| Acampamento (construção) | Cortar mato e construir todas as 12 peças (8 construções + 4 lembranças) | 39,8 s | 38 min | `Dia 4 · 09:44 → Dia 4 · 10:22` |
| Acampamento (construção) | Tingir capa/manta, nomear placa (`Vale Solitário`) e abrir caderno | 14,6 s | 20 min | `Dia 4 · 10:22 → Dia 4 · 10:41` |
| Chave, jardim e fim | Portão `(30,35)` e acesso ao Jardim Alto | 20,9 s | 30 min | `Dia 4 · 10:41 → Dia 4 · 11:12` |
| Chave, jardim e fim | Subir Jardim Alto, névoa/vento, fogueira final e marshmallow | 23,9 s | 695 min | `Dia 4 · 11:12 → Dia 4 · 22:47` |
| Chave, jardim e fim | Créditos solo e manhã seguinte no acampamento | 69,1 s | 440 min | `Dia 4 · 22:47 → Dia 5 · 06:07` |

---

## Análise de ritmo de jogo

1. **Coleta para o acampamento (`34,1%` do tempo real — `10m51s`):** é de longe o maior gargalo de uma partida 100%, pois Zero carrega 1 material por viagem (`9 gravetos + 6 pedras + 3 carvões + 1 minério = 19 viagens` de ida e volta até a bancada `(55,45)`, com destaque para as 4 travessias longas até o corredor das minas ao norte).
2. **Colheita completa dos 8 cogumelos (`16,2%` — `5m10s`):** segunda atividade mais longa, combinando deslocamento por todo o vale, abertura de caminhos (foice, ponte do morel, fogo e lava), minigame de corte das 8 espécies e preparo de chá/assado na cesta.
3. **Demais ofícios e exploração:** horta + pintura (`2m15s`), lenha + fogueira (`1m15s`), forja + fonte termal + Praia do Norte (`2m43s`), telescópio + céu (`1m59s`) e relíquias (`2m37s`) mantêm um ritmo equilibrado de ~1,5 a 3 minutos reais cada em percurso direto.

---

## Bug real corrigido durante a jornada

- **Arquivo:** [`src/game/scenes/game/ActionInput.ts`](../src/game/scenes/game/ActionInput.ts)
- **Sintoma:** ao ficar em pé sobre uma trinca de relíquia/cova olhando para uma árvore verde ou beirada de penhasco (encontrado na relíquia `journey` em `(36,36)` virado para `(36,37)`), `ActionVerbs` exibia `[Pá] [X]`, mas `pressUse()` caía em `useItemAt()` → `isTreeTileAt()` e engolia o comando `X` sem cavar sob os pés.
- **Correção:** alinhado `pressUse()` a `ActionVerbs` para executar `digUnderfoot()` imediatamente quando `aheadVerb === null` (ou `buriedAt === 'key'`).
- **Validação:** `npm run typecheck`, `npm run lint` e 29/29 testes (`gameplay.test.ts`, `relicDig.test.ts`, `ending.test.ts`) passaram após a correção.

---

## Observações encontradas na sessão viva

1. **Escavação acidental da chave ao minerar `(28,43)`:** durante `acampamento-coleta`, ao tentar quebrar a rocha comum em `(28,43)` estando em pé sobre `(29,43)`, a prioridade `buriedAt === 'key'` em `ActionInput.ts` cavou a chave do jardim sob os pés antes de quebrar a rocha. A chave não foi concedida por nenhuma atividade (foi cavada fisicamente em `(29,43)`), mas vale avaliar se minerar a rocha `(28,43)` com a picareta deve ter precedência ou se `(28,43)` convida à descoberta acidental.
2. **Erro de console não fatal pós-créditos:** durante o reinício automático em `MorningAfter.restartAtCamp()`, ocorreu um único `console.error: Failed to process file: json "world"` (0 erros de página não capturados; a manhã seguinte carregou normalmente com todas as 12 peças do acampamento, o quadro no cavalete, o bilhete pós-créditos e controle livre em `Dia 5 · 06:07`).

---

## Rodadas locais de referência

As capturas e logs desta jornada ficam em `playtest/results/` (fora do versionamento):

- Fases 1–2: `playtest/results/run-2026-12-27T18-48-51/`
- Fases 3–5: `playtest/results/run-2026-12-27T18-54-26/`
- Fases 6–7: `playtest/results/run-2026-12-27T19-04-10/`
- Fase 8: `playtest/results/run-2026-12-27T19-37-12/`
- Fases 9–11: `playtest/results/run-2026-12-27T20-01-07/`
