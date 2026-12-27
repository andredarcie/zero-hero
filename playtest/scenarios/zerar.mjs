import solo from './vale-solitario.mjs';

// Compatibilidade com o comando histórico `zerar`: agora cobra somente a jornada de Zero,
// do começo ao Jardim Alto, sem completar nenhuma atividade opcional.
export default {
  ...solo,
  name: 'zerar',
  description: 'Abrir o Jardim Alto com a chave escavada, sem NPCs e sem concluir ofícios opcionais.',
};
