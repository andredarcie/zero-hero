# Zero the Hero · Um vale só para Zero

Plano de adaptação da aventura 2,5D | Documento de projeto e implementação

## 1. O que muda para quem joga

Zero chega sozinho, finca a espada e recupera o controle. Pode seguir a trilha, olhar o céu ou passar a tarde à beira da água. Quando encontra uma pá, talvez se lembre da terra remexida que viu antes. Ali há uma chave. Ela abre o Jardim Alto. Se preferir voltar ao acampamento e pintar, o portão pode esperar.

**Única sequência necessária para entrar no jardim**  
Encontrar a pá → cavar o ponto da chave → obter a chave → usá-la no portão.

**Regra para todas as outras atividades**  
A primeira experiência deixa uma lembrança no caderno. A próxima depende apenas das condições físicas da ação. Mesmo com o caderno completo ou os créditos vistos, o jogador pode continuar.

| Decisão | Efeito verificável |
| --- | --- |
| Zero é o único personagem | Nenhuma conversa, visita, voz de personagem, entrega, companhia, aceno ou reunião, inclusive durante abertura, descanso e final. |
| O mundo convida | Objetos e rastros mostram possibilidades. Sem aceitar missão, ordem global, prazo, exclamação, seta permanente ou aviso de tarefa pendente. |
| O caderno é opcional | Registra ações mesmo fechado. Pode ser completado, mas nenhum sistema exige abrir ou completar páginas. |
| O jardim é independente | Fazer tudo sem cavar nunca dá a chave. Cavar antes de praticar qualquer ofício funciona. |
| O tempo continua | Receitas, instalações e descobertas permanecem. Fogo, colheitas, tela e sessões de observação têm ciclos próprios. |

### Escolhas propostas para os detalhes em aberto

- Manter fauna silvestre observável e desenhável como parte da paisagem. Retirar o gato companheiro, inclusive do barril, e todos os animais que atuem como interlocutores. Se a intenção artística for um mapa sem qualquer criatura, rever também a página de fauna e os efeitos ambientais antes de produzir essa variante.
- Usar um esconderijo fixo por mapa. A graça é perceber o chão e lembrar do lugar. Não sortear a posição ao carregar.
- Manter o ciclo de dia e noite. O telescópio pode ser usado a qualquer hora. Os quatro alvos celestes pertencem à noite.
- Conservar um epílogo solitário opcional, acessível no jardim sem materiais. A entrada já cumpre a jornada. Créditos nunca encerram o arquivo de jogo.
- Manter uma pintura atual. Apagar exige confirmação. Não criar galeria ilimitada nem exigir outro cultivo para cada tela.

## 2. Levantamento da versão atual

Base de trabalho conferida nos arquivos locais, incluindo mudanças ainda sem commit. O README e parte das orientações descrevem um construtor de chunks. Para esta mudança, seguir a aventura que RunBoot.ts ativa em appMode = game e o conteúdo atual de public/world.json, Hearth Valley. Preservar o editor, níveis isolados e outros modos. Não tocar em backup/zelda-open-world.

Os caminhos curtos abaixo partem de src/game. O mapa tem 5 × 7 chunks de 12 × 12, com origem vertical em −2. Coordenadas são mundiais. Os pontos dos antigos moradores identificam regiões de trabalho, não garantem que um objeto novo caiba no mesmo tile.

| Região atual | Dependência encontrada | Reutilização proposta |
| --- | --- | --- |
| Entrada (30,57), mago (31,53) | Intro, espada, câmera e abertura falada | Preservar a chegada, o vento e a espada. Deixar visível uma trilha interrompida. |
| Shui (5,40) | Faca, cesta, entrega, chá e aceno | Posto de coleta com faca e cesto junto aos primeiros fungos. |
| Sisi (17,17) | Pá, sementes, balde, quatro covas, pincel, avaliação | Horta de tintas e ateliê. Mover a origem da pá para perto da entrada. |
| Marco (53,5) | Machado, cepo, lenha, brasa e noite acompanhada | Quintal de trabalho com machado acessível e círculo de pedras vazio. |
| Thea (41,5) | Picareta, forja, montagem, chá, nave e despedida | Oficina com forno (44,6), bigorna (43,7) e base para o tripé. Revisar destroços que prometam uma partida de nave. |
| Mirante (32,20) | Instalação, ocular e encerramento após quatro alvos | Apoio permanente de observação. Conferir acesso pela escada (31,23). |
| Portão (30,35), fogo do cume (30,30) | Chave por conclusão, névoa, assado, reunião e créditos | Fechadura única, vento no cume, pausa contemplativa e retorno livre. |

**Acoplamentos que precisam ser desfeitos antes de retirar os spawns**

1. QuestSetup procura moradores para montar os ofícios. QuestMarks, Garden, ForgeWork e WorldBoot dependem das instâncias e de suas posições. Remover apenas os cinco registros de npcs faria estações desaparecerem.
2. QuestDelivery entrega a chave quando allQuestsDone() passa a verdadeiro. WorldBoot volta a chamar restoreMissingKey() depois de carregar. GardenUnlock hoje pode conceder uma chave nunca descoberta. Remover os dois disparos e restringir a restauração.
3. systems/RunArc.ts considera todos os marcos anteriores alcançados. Acender um fogo comum ou tocar créditos pelo menu jamais pode avançar esse arco.
4. runtime/notebook.ts já usa found, seenItems e sketches. A seção neighbours contém sementes, feixe de tintas, pincel e telescópio. A cesta recebe cogumelos diretamente em ForagingWork, fora do caminho normal de Inventory.add.
5. BuildMode e objects/homeBuilds.ts vinculam quatro peças a pedidos. CampHome aponta para a pintora. WorldBoot cria o gato após uma missão. A foice depende da visita da Morte. O caderno ficaria impossível de completar se esses caminhos apenas sumissem.

## 3. Exploração e acesso ao jardim

### 3.1 Ensinar pelo espaço

- Colocar a pá apoiada em um monte baixo, em terreno livre na primeira clareira ou na saída imediata. Ela é permanente e independente do ateliê. Permitir passar direto.
- Criar um ponto exclusivo de terra rachada num desvio curto do caminho entre a clareira e o lado externo do portão. Repetir discretamente o motivo da fechadura numa pedra próxima. A chave fica invisível até a escavação. Evitar brilho de item, raio de luz ou marcador no mapa.
- Quem chega primeiro ao portão ouve o metal e vê o símbolo da chave. Quem examina a terra sem pá vê um pensamento breve de pá. Nenhuma das duas interações habilita a outra. Não revelar coordenadas no caderno.
- Escolher os tiles definitivos em vista de jogo. Testar visibilidade com árvores, paralaxe, relevo, noite e chuva. Validar caminho a pé desde (30,57) até pá, escavação, portão e cume, sem ponte construída, corte de mato, ferramentas extras, estação do ano ou passagem pelo jardim trancado. Conferir que não existe entrada lateral antes da chave.
- Reservar chão e pelo menos uma aproximação livre. Impedir que construção, plantio, descarte, regeneração, pedras e máquinas cubram o ponto ou bloqueiem a passagem. Validar contra RELIC_SPOTS, canteiros e peças antigas. Se houver conflito num save, preservar os bens e reposicionar o obstáculo em lugar acessível.

### 3.2 Um único achado, sem risco de perder a partida

Aproveitar scenes/game/RelicDig.ts, ShovelStab e GroundCracks. Extrair o gesto comum das duas pazadas, partículas e salto do objeto. A recompensa da chave usa o inventário e RunArc, sem ocupar uma vaga de relíquia. Preservar a escavação de frente e sob os pés, inclusive com pá guardada.

| Estado persistido | Chão e inventário | Próxima ação |
| --- | --- | --- |
| Sem gardenKey e sem gate | Trinca intacta, nenhuma chave | Cavar com a pá. |
| gardenKey alcançado, gate fechado | Terra revirada, exatamente uma chave protegida | Interagir com o portão, mesmo com a mão ocupada. |
| gate alcançado | Terra revirada, nenhuma chave utilizável, passagem livre | Entrar e sair livremente. |

- Resolver a prioridade em ActionInput, ActionVerbs, ItemUseGround, BodyBumps e Garden. No ponto reservado, escavar precede abrir cova ou plantar. Fora dele, manter as regras de relíquias e horta.
- No salto da chave, registrar descoberta, posse e marco juntos e salvar antes da celebração. Se interromper antes do registro, restaurar a trinca. Depois dele, restaurar a chave. Bloquear entrada repetida durante a animação e liberar controles mesmo sem billboard.
- Usar a representação existente de key. Proteger contra descarte, consumo em receitas ou outra fechadura. Preservar o que estava nas costas conforme as regras de transporte. A interação no portão equipa a chave automaticamente, consome uma unidade e grava gate junto com a remoção do bloqueio.
- Ao carregar, reparar posse somente com prova de descoberta e portão fechado. Nunca inferir posse por caderno completo, todas as atividades feitas ou tempo transcorrido. Não alterar chaves de níveis isolados.

## 4. Quatro atividades que continuam disponíveis

### 4.1 Cogumelos e cesta

**Convite.** Uma faca ao alcance do jogador perto dos fungos. Ao se aproximar de um cogumelo sem faca, mostrar o instrumento necessário. Preservar o corte e a limpeza de ForagingWork.

- Concluir o minijogo retira um exemplar do mundo, soma uma unidade na cesta da própria pessoa e registra a espécie no caderno, juntos. Cancelar mantém o exemplar no chão. A faca continua disponível.
- Usar as oito espécies reais de fungi/fungi.ts, sem o antigo mínimo de entregas. Porcini, morel, puffball, inkCap, chanterelle, flyAgaric, oyster e jackOLantern contam uma vez cada para a coleção. Repetições aumentam o estoque.
- A própria cesta é armazenamento permanente. Mostrar quantidades agrupadas, permitir consultar e retirar um exemplar pelo menu de itens, sem precisar abrir o caderno. Nenhum esvaziamento ao dormir, colher a última espécie ou entrar no jardim.
- Cada ponto colhido volta na manhã seguinte proposta, se livre. Persistir dia de retorno por ponto. Se ocupado, tentar novamente ao liberar. Revisitar o chunk ou recarregar não antecipa nem impede a reposição.
- Preservar a opção de preparar chá e assar por iniciativa própria junto ao fogo, respeitando as regras de espécie e preparo do jogo. Mostrar o que será gasto. Consumir só quando confirmado. Não selecionar automaticamente o último exemplar. Tirar a entrega, o empréstimo, o aceno e os serviços de Shui.

**Teste decisivo.** Guardar as oito espécies, dormir, colher uma nona unidade repetida, carregar a partida e encontrar oito descobertas e nove unidades.

### 4.2 Lenha e fogueira

**Convite.** O machado no cepo, um galho caído e o círculo de pedras sugerem o uso. Conservar LumberWork, o ritmo das machadadas, a disposição da lenha e o sopro na brasa.

1. Permitir coletar e rachar os dois galhos previstos por LOGS_TO_SPLIT sem conversa. Indicar espaços restantes pelo desenho da pilha. Permitir sair e voltar com um galho em pé ou já assentado.
2. Montar a primeira fogueira, secar a lenha e acender. Uma brasa que falha permite nova tentativa. Não consumir outra pilha inteira por erro de tempo no minijogo.
3. Guardar a estrutura separadamente do combustível. Enquanto acesa, emitir luz, som e calor e permitir descanso, preparo e tocha. Ao terminar o combustível, reduzir chama, deixar cinzas e cessar luz, áudio e ações de fogo.
4. Manter o círculo e oferecer reabastecer com lenha renovável e reacender. A pessoa pode repetir o preparo completo de madeira. Remover a condição done que hoje sustenta o fogo para sempre.
5. Definir duração ajustável em tempo do mundo. Começar com uma noite de combustível por carga. Usar o mesmo relógio de dia e hora ao dormir, meditar e continuar. Pausa e aplicativo fechado não gastam combustível. Não cortar uma interação em andamento. Resolver a expiração ao sair dela.

Auditar CampfireObject, CampfireNight, CampLife, FireSpread, HeldTorch, MorningAfter, WorldQuery e as duas fogueiras autoradas acesas. Aplicar o ciclo aos fogos de uso livre, inclusive o do acampamento. Garantir uma fonte independente de ignição e descanso no colchão se todos apagarem. O marco histórico do cume jamais mantém a chama acesa.

**Teste decisivo.** Acender, descansar, ver apagar, salvar, voltar e reacender no mesmo lugar, sem convidado nem duplicação de objeto.

### 4.3 Forja e telescópio

**Convite.** Picareta no suporte, minério próximo, peças desenhadas na bancada e encaixe vazio no mirante. O balde deve estar acessível sem pintar. Manter os gestos da forja e do polimento.

- Em AstronomerForge, ForgeWork e nas estações existentes, conferir a cadeia de carvão, minério, esponja de ferro, marteladas e barra. Converter a barra em tripé pela interação com o suporte. Eliminar a espera pela chegada de Thea. Preservar insumos já preparados antes de chegar à oficina.
- Transportar areia da praia, usar cinza e forno para produzir vidro, polir a lente, encaixar e montar. Mostrar ingredientes no próprio equipamento. Persistir forno, tripé, lente e transporte. Verificar balde vazio, cheio e com areia. Não prender a única ferramenta numa receita.
- Levar ao mirante e instalar uma vez. Se cair no caminho, recuperar o mesmo instrumento. Depois da instalação, a interação abre diretamente a ocular. A saída devolve câmera, tempo e controle no mesmo ponto.
- Durante o dia, permitir contemplar a paisagem ou o céu claro e indicar a mudança noturna. À noite, permitir explorar, reencontrar alvos e fechar quando quiser. Manter os quatro alvos conhecidos entre sessões. Distinguir foco atual de descoberta histórica. O quarto alvo registra uma lembrança sem fechar a ocular, remover o telescópio ou disparar decolagem.
- Em AstronomerScope, substituir a passagem terminal para done por instalado. Retirar assento de visitante, canecas em dupla e nave animada. Verificar o que acontece se amanhecer durante o uso.

**Teste decisivo.** Observar dois alvos, sair, carregar, descobrir os restantes, voltar em outra noite e focar os quatro novamente sem fabricar nada.

### 4.4 Horta de tintas e quadro

**Convite.** Quatro marcas de terra, sementes em recipiente reutilizável, balde junto da água e cavalete visível. O pincel pertence a Zero.

- Desvincular PainterCracks, PainterGarden, PainterStudio e Garden de PainterTalk. Cada cova permite cavar, semear, regar, crescer e colher no seu próprio ritmo. Aceitar etapas intercaladas. Mostrar água e maturidade no solo e nas plantas.
- Liberar a primeira paleta ao obter as quatro tintas (urucum, anil, cúrcuma e garança). Disponibilizar o pincel no cavalete. Conservar as cores descobertas também para a tina, a capa e a manta. Repor sementes após a colheita e permitir replantar para repetir a jardinagem. Não recolher pá, balde ou pincel.
- No cavalete vazio, oferecer pintar. No quadro existente, oferecer ver, continuar e apagar. Mostrar a obra no mundo usando o PNG já salvo. Retirar avaliação, fala final e devolução de ferramentas.
- Editar em cópia temporária. Salvar substitui a obra e atualiza todas as representações. Cancelar preserva a anterior. Apagar pede confirmação explícita. Confirmar limpa a tela e libera nova pintura imediatamente, sem perder paleta nem descoberta. Em falha de gravação, manter a última obra válida e informar o jogador.
- Descartar texturas e eventos antigos ao trocar de tela. O cavalete do acampamento e o do ateliê exibem a mesma obra. Não confundir o quadro atual com o registro de já ter pintado.

**Teste decisivo.** Pintar A, cancelar o apagamento, rever A, apagar de fato, salvar o jogo vazio, voltar e pintar B. Só B aparece no mundo. A lembrança continua preenchida.

## 5. Caderno e acampamento

### Uma página para o que Zero viveu

Usar CampNotebook, runtime/notebook.ts e NotebookOverlay. Manter o caderno físico do acampamento, a navegação por folhas, os desenhos e a revelação gradual. Separar itens de experiências. Ter um pincel não significa ter pintado.

| Página | O que entra | Quando fica preenchida |
| --- | --- | --- |
| Ferramentas, materiais, lar e relíquias | Catálogo atual, inclusive a chave depois de usada | Primeira descoberta de cada entrada, com equivalências do balde preservadas. |
| Ofícios | Substitui neighbours e conserva sementes, feixe de tintas, pincel e telescópio | Primeiro contato com cada item. |
| Cogumelos | Ilustração das oito espécies, distinta da quantidade guardada | Primeira coleta de cada espécie. |
| Fauna | Desenhos parciais de esquilo, ave, lebre, sapo, libélula e carpa | Completar cada desenho. Excluir o gato do total e respeitar desenhos antigos como lembrança arquivada. |
| Atividades | Pequenas vinhetas do fogo, da colheita, da pintura e do céu | Registrar o primeiro fogo que Zero preparou, a primeira coleta, o primeiro quadro salvo e a primeira observação. |
| Céu | Quatro motivos observáveis, revelados ao focar | Cada alvo distinto uma vez. |

- Antes da descoberta, reservar espaço discreto no papel. Após a primeira ação, revelar a vinheta correspondente. Exemplo de legenda curta no passado, “Acendi uma fogueira”. Evitar instruções de missão e porcentagem fixa na tela. Mostrar totais por coleção só dentro do caderno.
- Definir conclusão como o conjunto finito das entradas alcançáveis da edição atual. Repetições, recordes de quique, quantidade em estoque, peças repetidas e tempo de jogo não entram no denominador. Um detalhe gráfico pode marcar a última página. Não entregar chave, habilidade ou cena por isso.
- Usar eventos confirmados no mundo e atualizar mesmo com caderno fechado. Não contar abrir uma interface, cancelar, recarregar ou restaurar um objeto. Uma atividade jamais lê o estado da página para decidir se pode começar.
- Substituir a origem das peças de homeBuilds, preservando o acesso permanente após a primeira experiência. Liberar rack ao guardar o primeiro cogumelo, easel ao salvar uma pintura, woodpile ao montar o primeiro fogo e chart ao instalar o telescópio. São peças extras do lar. Nenhuma inicia o próprio ciclo que a libera.
- Manter a bancada, a sequência normal de construções, estoque, mover e desmontar, nome do acampamento, colchão, barraca, tina, capa e manta. Revisar os rótulos de presente e as referências à Sisi na tina.
- Disponibilizar a foice em suporte junto ao mato alto, alcançável sem cortar mato. A cama continua avançando noites sem aparição da Morte. Validar que não há espera por despedida ou por uma fala antes de amanhecer.

### Demais atividades livres

Conferir meditação, quicar pedras, contemplar o mar, desenhar bichos, flor da lua, cortar mato, quebrar rocha, plantar, transportar água, construir ponte, fabricar e usar máquinas, tochas e exploração das estações. Preservar suas regras locais. Para cada recurso consumido pelos quatro ciclos, garantir uma fonte renovável alcançável dentro da mesma partida, sem reiniciar o aplicativo. Não depender das árvores derrubadas que persistem como alteração de terreno. Usar galhos repostos, por exemplo. Relíquias, primeira descoberta e passagem aberta continuam únicas.

## 6. Retirar toda presença de personagens

| Frente | Alteração e verificação |
| --- | --- |
| Título e chegada | Revisar TitleValley, RunBoot, Intro, SwordPlanting e abertura ao continuar. Retirar o mago, sua pergunta e a espera pelo fechamento do balão. Preservar enquadramento, possibilidade de pular e gravação de introSeen. |
| Mapa e ferramentas de autoria | Substituir referências a getNpcHome por posições explícitas dos objetos. Só então retirar os cinco spawns de public/world.json. Conferir NpcHomes, trilhas, valleyGuidance, placas, quintais, varais, sombras, colisões e áreas reservadas. Testar exportar e reabrir no editor. Revisar scripts que recriam NPCs ou falas no vale, inclusive quintal-do-lenhador.mjs. |
| Atualização e desenho | Rever GameScene, WorldBoot, FrameTick, SceneRender, SceneTeardown, WorldQuery e BodyBumps. Desligar criação, passos, ocupação, olhares, interação de frente, balões e marcadores. Substituir as marcas físicas de QuestMarks por objetos persistentes independentes. Preservar a espera por tile livre para não prender Zero sob um objeto. |
| Eventos fora do mapa | Remover FireVisitor, TeaBreak em dupla, NpcWave, visita da Morte nas três noites, gato, aproximação na bigorna, passageira no mirante, TheaShip e HearthReunion. Conferir CampLife, ShuiTea, CampfireNight e RoastEnding. Retirar também temporizadores e callbacks que aguardam essas entidades. |
| Interação e interface | Remover “falar”, “entregar”, exclamações, atalhos de conversa, histórico de falas e indicadores de pedidos. Verificar ActionVerbs, ActionInput, PauseControl, NpcDialog, QuestDelivery, QuestLog e talkLog. Conservar pensamentos de Zero sobre ferramentas, mensagens de item e confirmação de apagar. |
| Texto, som e acessibilidade | Atualizar pt-br e en, descrições acessíveis, tutoriais, nomes próprios, créditos narrativos, legendas e prompts para teclado, controle e toque. Remover vozes e sinais sonoros de diálogo. Preservar sons de trabalho e ambiente. Não depender só de cor ou som para notar uma pista. |
| Editor, depuração e manutenção | Revisar DevTools, questProbe, worldProbe, painel de testes e cenários. Manter recursos genéricos de diálogo usados fora da aventura. Excluir catálogos e assets compartilhados apenas após confirmar ausência de consumidores. Atualizar a documentação da aventura e o inventário de comandos. |

## 7. Jardim, epílogo e continuidade

1. Sem chave, a grade permanece sólida. Com chave, manter o som, a animação e a passagem aberta também depois de sair do chunk e continuar.
2. Preservar a primeira chegada ao cume em GardenUnlock.playMistClearing. O vento leva a névoa uma vez. Devolver a câmera e permitir ir embora sem acender nada.
3. No fogo do cume, oferecer um momento solitário opcional. Garantir material de ignição local, mesmo com a mochila vazia. Preservar o espeto já disponível no final. Assar um dos cogumelos guardados é escolha separada. Nunca gastar a coleção para ver créditos.
4. Em RoastEnding, substituir a reunião por Zero junto ao fogo, som do vento e uma vista do vale. Eliminar falas, nave e deslocamento de convidados. Rever a frase final e CreditsRoll. Permitir pular e voltar à partida sem perder posição, horário, inventário ou pintura.
5. Gravar endingSeen uma vez. Interações posteriores continuam permitindo acender, repousar e assar sem reiniciar créditos automaticamente. Se mantida a ordem de RunArc, o epílogo só avança depois da névoa e do primeiro fogo do cume. Nenhum desses marcos condiciona a abertura do portão.

## 8. Estado, compatibilidade e falhas

Manter a leitura de zh.cozy.v1 em runtime/adventureState.ts. Introduzir versão interna e migração testável antes de RunSave e WorldBoot reconstruírem o cenário. Validar uma cópia migrada antes de substituir o registro válido. Se a gravação falhar, preservar o original e indicar que a alteração não foi salva.

| Grupo | O que persiste | O que termina ao sair da interação |
| --- | --- | --- |
| Jornada | introSeen, gardenKeyGiven como descoberta, gateOpened, mistCleared, hearthLit histórico, endingSeen | Câmera, tremor, comandos bloqueados e animações. |
| Atividades | Primeiras experiências, liberações do lar, espécies, cores e alvos conhecidos | Aviso de descoberta e destaques. |
| Fogo | Identidade e posição, estrutura, galho, pilha, combustível e instante de expiração | Sopro, barra de força e efeitos de chama. |
| Coleta | Quantidade por espécie e retorno por ponto colhido | Corte e limpeza não confirmados. |
| Pintura | Canteiros, crescimento, sementes, paleta, cavalete, último PNG ou tela vazia | Rascunho não salvo e caixa de confirmação. |
| Astronomia | Insumos no forno, peças, instrumento em transporte ou instalado, alvos conhecidos | Foco, zoom e sessão atual. |

### Conversão de partidas antigas

- **Chave.** Portão aberto prevalece sobre qualquer cópia de chave. Se já recebida ou existente na mão, mochila ou chão da aventura, reconhecer a descoberta e normalizar para uma chave protegida. Se apenas as quests foram feitas, manter a terra intacta. Preservar névoa, fogo histórico e final já vistos.
- **Pintura.** Traduzir paintQuest.plots, easel e art. Uma obra em review ou done continua exposta e editável. Recuperar paleta e ferramentas devolvidas. Preservar fases intermediárias sem exigir o diálogo seguinte.
- **Céu.** Preservar skyQuest.furnace e found. Converter iron, glass, polish e carry para o ponto material equivalente. Em night, done ou departed, restaurar o telescópio instalado, inclusive para quem já viu a nave partir.
- **Fogo.** Converter lumberQuest.standing e laid. Manter pilha e preparo incompletos. Em done, deixar estrutura pronta, reconhecer a primeira experiência e iniciar uma carga com duração finita apenas na migração.
- **Cesta.** Somar ocorrências reais de basket por espécie. Usar entregas antigas comprovadas e descobertas para o catálogo, sem fabricar estoque de itens já gastos. Separar a memória de coleta da posse atual.
- **Lar e ferramentas.** Preservar peças liberadas e instaladas, estoque, tinturas, atalhos, desenhos, relíquias e posição segura. Conferir inventário, itens no chão e variantes do balde antes de repor ferramentas. Corrigir respawn dentro de obstáculo. Campos de conversa e questProgress só servem à conversão.
- **Robustez.** Rodar a conversão duas vezes deve produzir o mesmo estado. Testar arquivo parcial, versão antiga sem caderno, falta de espaço para PNG e fechamento durante recompensa. Garantir que editor e níveis não gravem na aventura.

## 9. Ordem de execução

Cada etapa deve deixar uma versão jogável. Manter alterações locais existentes e separar a transformação de conteúdo da limpeza de código.

- [ ] **1 · Fixar a referência.** Capturar início, quatro áreas, caderno e final. Criar amostras de saves novos, intermediários e concluídos. Mapear consumidores de NPC_QUESTS, getNpcHome, questProgress e dos catálogos.
- [ ] **2 · Separar dados do mundo.** Definir posições das estações, fontes de ferramentas e estado persistente. Criar migração e testes. Confirmar que as estações surgem num mapa de teste sem moradores.
- [x] **3 · Entregar a rota mínima.** Implementar pá, trinca, chave e portão. Eliminar as duas concessões automáticas. Jogar do início ao jardim sem ofícios e sem depuração.
- [ ] **4 · Converter os ofícios.** Coleta e estoque, lenha e fogo, horta e tela, forja e ocular. Em cada entrega integrar caderno, primeira lembrança, peça do lar, retomada e segundo ciclo.
- [ ] **5 · Retirar personagens.** Limpar mapa, abertura, descanso, final, áudio, interface e eventos dinâmicos. Verificar as três noites e uma quarta manhã, além do retorno pós-créditos.
- [ ] **6 · Revisar o vale em jogo.** Ajustar pistas, acessos, silhuetas e iluminação. Fazer uma sessão sem instruções externas. Se ninguém notar a pá ou a terra, ajustar cenário e enquadramento antes de acrescentar texto.
- [ ] **7 · Fechar regressões.** Atualizar testes, cenários, sondas e documentação. Remover código exclusivo das missões antigas após validar a migração. Registrar resultados e capturas no fluxo de playtest do projeto.

## 10. Critérios de aceite e testes

| Cenário | Resultado obrigatório |
| --- | --- |
| Partida nova, rota curta | Chegar andando até o jardim com apenas pá e chave, caderno fechado e zero atividades opcionais concluídas. Sem teleporte, item injetado ou mudança de relógio. |
| Rota inversa | Concluir os quatro ofícios antes de cavar, dormir e recarregar. A chave continua enterrada e a grade fechada. |
| Escavação | Testar frente, sob os pés, sem pá, mão cheia, dois comandos rápidos, cavar de novo e interromper a animação. Uma chave no máximo, nenhuma perda. |
| Portão | Tentar antes da chave, abrir, recarregar no meio e voltar depois da névoa. Sem duplicação, bloqueio invisível ou câmera presa. |
| Solidão | Visitar todas as áreas, descansar em fogos diferentes, dormir quatro noites, forjar, terminar o céu, abrir o jardim e assistir aos créditos. Nenhum personagem adicional em cena, áudio ou interface. |
| Repetição | Exercitar pelo menos três ciclos de cada ofício, inclusive após créditos. Intercalar atividades, cancelar no meio e recarregar entre ciclos. Verificar consumo, reposição e ausência de duplicações. |
| Caderno completo | Obter todas as entradas em uma única partida, inclusive foice, chave consumida e alvos do céu. Apagar o quadro, gastar um cogumelo e deixar o fogo morrer. O total permanece completo. |
| Mundo e lar | Construir, mover, tingir, descansar, usar ponte e estações. Confirmar acesso às quatro peças extras e impossibilidade de cobrir pontos essenciais. |
| Saves antigos | Carregar cada amostra duas vezes e comparar estado, inventário, posição, arte e marcos. Testar final antigo e personagem no local de nova estação. |
| Apresentação | Teclado, controle e toque, PT-BR e inglês, dia, noite e chuva. Pistas legíveis com som desligado. Verificar sombra, oclusão e altura na visão 2,5D. |
| Estabilidade | Abrir e fechar ocular, caderno e pintura repetidamente. Verificar câmera, foco, memória de texturas, sons, eventos, tempo e comandos após cada saída. |

### Automação prevista

- Atualizar window.render_game_to_text e window.advanceTime(ms) para expor estado da chave, jardim, ferramentas, estações, cesta, retornos, fogo, pintura, ocular e lembranças. Distinguir ausência de NPC de ausência de fauna. Conferir que avançar tempo respeita pausa e expiração.
- Adaptar playtest/scenarios/abertura.mjs, zerar.mjs, jardim-alto.mjs, telescopio.mjs, reliquias.mjs e os cenários de forja, descanso, construção e caderno aplicáveis. Dividir zerar em rota mínima e exploração completa.
- Substituir expectativas de conversas, visitas, gato, marcas e presentes por testes de ausência na aventura e acesso físico aos recursos. Manter cenários próprios de editor válidos. Registrar os novos cenários em playtest/scenarios/index.mjs.
- Incluir testes unitários de RunArc, migração, regras de caderno, progressão da bancada, estoque e relógio. Atualizar ending.test.ts e demais testes que afirmam o fluxo antigo.
- Após implementar, executar npm test, npm run lint, npm run build, os cenários alterados e npm run playtest -- all. Conferir capturas e erros do navegador. Registrar separadamente problemas que já existiam.

**Condição de entrega.** Uma pessoa pode atravessar o vale e abrir o jardim sem atender a ninguém. Outra pode passar dias no mesmo arquivo, preencher a última página, voltar ao cavalete e começar um quadro novo.
