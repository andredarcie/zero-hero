// node docs/heroi-cozy/gerar-passada.mjs
// Matrizes em pixels nativos. Deixa os nove quadros antigos intactos, inclusive a arte das cenas.
// A metade seguinte da passada troca o lado do corpo, sem inverter o brilho do elmo.
import { createCanvas, loadImage } from 'canvas';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const base = await loadImage(fileURLToPath(new URL('hero-v9.png', import.meta.url)));
const sheet = createCanvas(80, 112);
const ctx = sheet.getContext('2d');
ctx.drawImage(base, 0, 0);

// As três letras da capa têm de acompanhar CAPE_COLORS (tina de tinta).
const ink = {
  O: '#1d2b53', H: '#7a8aa6', h: '#5a6a86', j: '#414d66', d: '#323c52',
  X: '#c9d4e6', C: '#c8bc96', c: '#9a9078', G: '#d8a838',
  W: '#886644', w: '#63452c', v: '#4a3220',
  R: '#2c4287', r: '#223467', q: '#1b284f',
};

function stamp(id, x, y, rows, reflect = false) {
  rows.forEach((row, dy) => {
    for (const [dx, key] of [...row].entries()) {
      if (key === '.') continue;
      const u = reflect ? 15 - x - dx : x + dx;
      const v = y + dy;
      if (!ink[key] || u < 0 || u > 15 || v < 0 || v > 15) throw Error(`quadro ${id}, pixel ${u},${v}: ${key}`);
      ctx.fillStyle = ink[key];
      ctx.fillRect(id % 5 * 16 + u, Math.floor(id / 5) * 16 + v, 1, 1);
    }
  });
}

// Contato, peso sobre o pé, passagem, impulso. O ombro recua junto com o braço.
// As manoplas atravessam o peito e abrem a silhueta do lado oposto. A perna de apoio
// passa de calcanhar a ponta, enquanto a outra dobra e mostra a sola.
const front = [
  [
    '..ORhOhGGhhOHRO.',
    '.OrhOOhhhhhOHHrO',
    '.OHhOhhhhOHhhOrO',
    'OHHOOjhWWdHHOqrO',
    '..qOHhOOOjvvOqq.',
    '...OwwvO.OOO....',
  ],
  [
    '.ORhOOhGGhhOHRO.',
    '.OhjOOhhhhhOHhrO',
    'OHhOOhhhhhOhHOrO',
    'OHOqOhjWWdHHOrqO',
    '.OqOHhOOOvvOqqO.',
    '....OwwO........',
  ],
  [
    '.ORHOhhGGhhOHRO.',
    '.OrHOhhhhhhOHrO.',
    '.OrhOjhhhhjOhqO.',
    '.OqHOjhWWdjOHO..',
    '..qOjhOOjhOqqO..',
    '....OhjOwvO.....',
    '....OwvO........',
  ],
  [
    '.ORHOhhhGGOhRO..',
    'OrHhOhhhhhOhhrO.',
    'OrOHHOhhhhOOhhO.',
    'OqrOHHdWWhjOOhO.',
    '.OqrOOjhOhhOqO..',
    '...qqOjdOwwvO...',
    '.....OvvO.......',
  ],
];

// De costas, a capa cobre os dois braços do ombro à manopla, como no repouso.
// As pregas acompanham o giro do tronco. A barra se desloca um pixel depois
// dos ombros e levanta do lado da bota que está passando.
const back = [
  [
    '..ORRRRRRRRRRO..',
    '.ORRrRRRRRrRRO..',
    '.ORrRRRRRRrRRrO.',
    '.OqrRRRRRrrRRqO.',
    '..OqOwvOrrrrqqO.',
    '....OOO..OvwO...',
  ],
  [
    '..ORRRRRRRRRRO..',
    '.ORRrRRRRRrRRO..',
    '.ORrRRRRRrrRRrO.',
    '..OrRRRRRrRRRqO.',
    '...OvvOrrrqqqqO.',
    '....OO...OwwO...',
  ],
  [
    '..ORRRRRRRRRRO..',
    '.ORRrRRRRRRrRRO.',
    '.ORrrRRRRRrRRrO.',
    '..OrRRRRRrrRRqO.',
    '..OqrrrrrrrqqqO.',
    '....OwwO.OvvO...',
    '.........OvwO...',
  ],
  [
    '..ORRRRRRRRRRO..',
    '..ORRrRRRRRrRRO.',
    '.OrRRrRRRRRrrRO.',
    '.OqRRrrRRRRRrqO.',
    '.OqqrrrrrrrqqO..',
    '....OvvO.OwwO...',
    '....OvwO........',
  ],
];

for (let phase = 0; phase < 8; phase++) {
  const beat = phase % 4;
  const rise = beat >= 2 ? 1 : 0;
  for (const [id, head, body] of [[10 + phase, 3, front], [18 + phase, 4, back]]) {
    // Do elmo original, só as nove linhas pintadas. A sola sempre termina em y=15.
    ctx.drawImage(base, head * 16, 1, 16, 9, id % 5 * 16, Math.floor(id / 5) * 16 + 1 - rise, 16, 9);
    stamp(id, 0, 10 - rise, body[beat], phase >= 4);
  }
}

// Perfil em três quartos. A fenda e o broche avançam e o chifre próximo ganha a base.
const helmet = [
  '.......OOOO...O.',
  '..O..OOhXHhOO.C.',
  '..COOhHXHHHHOCc.',
  '..cCChHHHHHHhO..',
  '...OcjhOOOOOOO..',
  '...OhjHHhHHOOhO.',
  '...OjjhhhhhOOjO.',
  '....OjjhhhhhhO..',
  '.....OjjjjjO....',
];

// A capa e o braço distante ficam atrás do peitoral. A aba continua
// a viajar quando o braço troca de direção.
const cape = [
  ['...OrRRRO', '..OrRRRrO', '.OrRRRrqO', 'OrrrqqqO', '.OqqO'],
  ['...OrRRRO', '..OrRRRrO', '..OrRRrqO', '.OrrrqqO', 'OqqqqO'],
  ['...OrRRRO', '...OrRRrO', '..OrRRRrO', '..OrrRrqO', '.OqrqqqO', '..OqO'],
  ['...OrRRRO', '..OrRRRrO', '.OrRRRrrO', 'OrrrRRrqO', 'OqqqqrqO', '....OO'],
];
const chest = ['OhhhGGO', 'OhhhhhO', 'OjhhhjO', 'OdWWWdO'];

// Acompanhe o braço próximo do ombro até a manopla.
// O braço afastado executa o mesmo arco, quatro poses depois e na sombra.
const arm = [
  [2, ['....OHhO', '...OHhO', 'OOOhhO', 'OHHhO', '.OO']],
  [3, ['...OHhO', '..OHhO', '.OhhO', 'OHHOO', '.OO']],
  [5, ['..OHO', '..OHO', '.OhhO', '.OHO', '.OHO', '..O']],
  [7, ['OHO', 'OHhO', '.OhhO', '.OHHHO', '...OO']],
  [7, ['OHH', '.OHhOOOHO', '..OhhhHHO', '...OOHHO']],
  [7, ['OHH', '.OHhOOO', '..OhhhHO', '...OHHO']],
  [7, ['OHO', 'OHhO', '.OhO', '.OhHO', '..OHO', '...O']],
  [4, ['..OHO', '..OHO', '.OhhO', 'OHHOO', '.OO']],
];

// Três ou quatro linhas livres sob o cinto. A greva clara é a mais próxima.
const legs = [
  ['....OdjOddjhO', '...OvwO...OHhO', '...OvO....OwwvO'],
  ['.....OdOOjhO', '....OvvO.OHhO', '.........OwwvO'],
  ['......OdOjhO', '.....OvvOjhO', '.......OhjO', '.......OwwvO'],
  ['......OhOjjO', '......OhOOdwO', '.....OwjO.OvvO', '.....OwvO'],
  ['.....OhhOOdjO', '....OhjO..OjvO', '...OwwO...OvwvO'],
  ['.....OhhOOdjO', '....OwwO.OjvO', '.........OvwvO'],
  ['.......OjhHO', '......OwjhO', '.....OWwOjO', '.......OvwvO'],
  ['.......OdhhO', '......OdOOhhO', '.....OvvOOwwO', '.....OvvO'],
];

function profile(id, phase) {
  const idle = phase === null;
  const beat = idle ? 0 : phase % 4;
  const shoulder = beat >= 2 ? 9 : 10;
  const far = arm[idle ? 6 : (phase + 4) % 8];
  stamp(id, 0, shoulder, idle ? ['....OrRR', '...OrRRr', '...OrRRr', '..OrRrrq', '..OqqqqO'] : cape[beat]);
  stamp(id, far[0], shoulder, far[1].map(row => row.replaceAll('h', 'j').replaceAll('H', 'h')));
  stamp(id, 6, shoulder, chest);
  stamp(id, 0, shoulder + 3, idle ? ['......OdWWdO', '.....OhjOjdO', '.....OwvOvwvO'] : legs[phase]);
  const near = arm[idle ? 2 : phase];
  stamp(id, near[0], shoulder, near[1]);
  stamp(id, 0, shoulder - 9, helmet);
}

profile(9, null);
for (let phase = 0; phase < 8; phase++) profile(26 + phase, phase);
writeFileSync(new URL('../../public/assets/characters/player/hero.png', import.meta.url), sheet.toBuffer('image/png'));
