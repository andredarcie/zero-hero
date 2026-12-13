import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from 'canvas';

const root = new URL('../', import.meta.url);
const readJson = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const names = await readJson('src/game/dialogs/valleyGlyphs.json');
const quantities = await readJson('src/game/dialogs/valleyQuantity.json');
const original = await loadImage(fileURLToPath(new URL('public/assets/ui/valley-glyphs.png', root)));
const revised = createCanvas(original.width, original.height);
const atlas = revised.getContext('2d');
atlas.drawImage(original, 0, 0);

const cream = '#f7dfa4';
const gold = '#f1b959';
const brown = '#8e4f30';
const rust = '#d76642';
const silver = '#8ca8ad';
const teal = '#92cdcb';
const dark = '#42565b';
const tile = 32;
const columns = 12;

const designs = {
  'Ir': [
    [teal, [[1,7],[9,7],[9,3],[15,8],[9,13],[9,9],[1,9]]],
    [cream, [[6,7],[9,7],[9,3],[15,8],[9,13],[9,9],[6,9]]],
  ],
  'Em seguida': [
    [gold, [[2,4],[5,4],[9,8],[5,12],[2,12],[6,8]]],
    [cream, [[8,4],[11,4],[15,8],[11,12],[8,12],[12,8]]],
  ],
  'Colher': [
    [cream, [[3,15],[2,12],[2,9],[4,9],[5,11],[10,11],[12,9],[14,9],[14,11],[11,14],[10,15]]],
    [rust, [[6,5],[8,4],[11,5],[12,7],[10,10],[7,10],[5,8]]],
    ['#a4b968', [[8,4],[9,2],[12,1],[12,3],[10,5]]],
    [gold, [[6,6],[7,5],[8,5],[8,7],[6,7]]],
  ],
  'Entregar': [
    [cream, [[1,8],[3,8],[4,10],[7,10],[7,12],[5,13],[1,12]]],
    [cream, [[15,8],[13,8],[12,10],[9,10],[9,12],[11,13],[15,12]]],
    [gold, [[6,5],[8,3],[10,5],[8,8]]],
  ],
  'Colocar': [
    [cream, [[7,1],[9,1],[9,4],[11,4],[8,7],[5,4],[7,4]]],
    [gold, [[6,8],[10,8],[10,11],[6,11]]],
    [brown, [[2,10],[4,10],[4,12],[12,12],[12,10],[14,10],[14,14],[2,14]]],
    [cream, [[2,12],[14,12],[14,13],[2,13]]],
  ],
  'Cortar': [
    [brown, [[1,12],[5,9],[7,11],[3,15],[1,15]]],
    [brown, [[9,11],[13,11],[15,13],[13,15],[9,14]]],
    [gold, [[5,9],[7,11],[6,12],[4,10]]],
    [gold, [[9,11],[11,11],[11,14],[9,14]]],
    [silver, [[5,4],[12,3],[10,8],[8,11],[6,9]]],
    [cream, [[9,4],[12,3],[10,8],[8,11],[7,10],[9,7]]],
    [gold, [[7,12],[8,11],[9,12],[8,14]]],
  ],
  'Machado': [
    [brown, [[2,14],[3,15],[11,6],[9,4]]],
    [gold, [[3,12],[4,13],[10,6],[9,5]]],
    [silver, [[7,3],[11,2],[14,2],[15,7],[13,10],[10,7],[7,6]]],
    [cream, [[13,2],[14,2],[15,7],[13,10],[12,9],[13,7]]],
  ],
  'Acender': [
    [brown, [[2,13],[12,10],[14,12],[4,15]]],
    [brown, [[4,10],[14,13],[12,15],[2,12]]],
    [gold, [[2,11],[4,10],[5,11],[3,13]]],
    [cream, [[7,1],[9,1],[9,4],[12,4],[12,6],[9,6],[9,9],[7,9],[7,6],[4,6],[4,4],[7,4]]],
    [rust, [[12,2],[14,1],[15,2],[13,3]]],
  ],
  'Vento': [
    [teal, [[1,4],[11,4],[12,3],[11,2],[9,2],[9,1],[13,1],[14,3],[13,5],[1,5]]],
    [cream, [[1,7],[14,7],[16,9],[15,12],[11,12],[11,11],[14,11],[14,9],[1,9]]],
    [teal, [[3,12],[8,12],[10,14],[9,15],[6,15],[6,14],[8,14],[7,13],[3,13]]],
  ],
  'Respirar': [
    [cream, [[2,2],[7,2],[9,4],[9,6],[11,8],[9,9],[9,12],[6,13],[6,15],[2,15]]],
    [brown, [[2,11],[5,11],[6,13],[6,15],[2,15]]],
    [dark, [[6,5],[8,5],[8,6],[6,6]]],
    [teal, [[11,8],[15,8],[15,9],[11,9]]],
    [teal, [[11,10],[16,10],[16,11],[11,11]]],
    [teal, [[10,12],[14,12],[14,13],[10,13]]],
  ],
  'Cogumelo': [
    [cream, [[7,8],[9,8],[9,13],[11,14],[11,15],[5,15],[5,14],[7,13]]],
    [brown, [[1,8],[2,6],[5,3],[11,3],[14,6],[15,8],[14,10],[2,10]]],
    [rust, [[3,6],[6,4],[10,4],[12,6],[10,7],[4,7]]],
  ],
  'Porcini': [
    [cream, [[5,7],[10,7],[10,9],[12,12],[11,15],[5,15],[4,13],[5,10]]],
    [gold, [[8,9],[10,9],[12,12],[11,15],[9,15]]],
    [brown, [[2,7],[2,5],[4,2],[11,2],[14,4],[15,7],[13,9],[3,9]]],
    ['#c98d4d', [[3,6],[4,4],[10,3],[13,5],[12,6]]],
  ],
  'Carga': [
    [brown, [[2,5],[5,2],[11,2],[14,5],[15,12],[12,15],[4,15],[1,12]]],
    [gold, [[3,5],[6,3],[10,3],[13,5],[14,10],[11,12],[4,12],[2,10]]],
    [cream, [[4,4],[6,3],[6,10],[10,10],[10,3],[12,4],[12,12],[10,14],[6,14],[4,12]]],
    [brown, [[6,9],[10,9],[10,13],[6,13]]],
    [gold, [[7,10],[9,10],[9,12],[7,12]]],
  ],
  'Portão quebrado': [
    [gold, [[1,3],[3,3],[3,12],[1,12]]],
    [gold, [[13,3],[15,3],[15,12],[13,12]]],
    [brown, [[2,8],[6,12],[5,13],[1,10]]],
    [brown, [[14,8],[15,10],[11,13],[10,12]]],
    [cream, [[4,9],[7,11],[5,11],[6,14],[3,12]]],
    [cream, [[12,9],[13,12],[10,14],[11,11],[9,11]]],
    [rust, [[9,2],[6,6],[8,6],[7,10],[11,5],[9,5]]],
  ],
  'Repetir': [
    [teal, [[2,4],[4,2],[10,2],[10,0],[15,4],[10,8],[10,5],[5,5],[4,6],[4,8],[2,8]]],
    [cream, [[14,12],[12,14],[6,14],[6,16],[1,12],[6,8],[6,11],[11,11],[12,10],[12,8],[14,8]]],
  ],
  'Pergunta': [
    [brown, [[4,3],[6,1],[11,1],[14,4],[14,7],[10,10],[10,12],[6,12],[6,8],[10,5],[8,4],[7,6],[3,6]]],
    [cream, [[5,3],[7,2],[11,2],[13,4],[13,6],[9,9],[9,11],[7,11],[7,8],[11,5],[10,4],[7,4],[6,6],[4,6]]],
    [gold, [[7,13],[9,13],[9,15],[7,15]]],
  ],
  'Presente': [
    [rust, [[2,7],[14,7],[14,15],[2,15]]],
    [gold, [[1,5],[15,5],[15,9],[1,9]]],
    [cream, [[7,5],[4,5],[3,3],[4,1],[6,1],[8,4],[10,1],[12,1],[13,3],[12,5],[9,5],[9,15],[7,15]]],
  ],
};

const pixel = createCanvas(16, 16).getContext('2d');
pixel.antialias = 'none';
atlas.imageSmoothingEnabled = false;

function cell(index) {
  return [(index % columns) * tile, Math.floor(index / columns) * tile];
}

for (const [name, shapes] of Object.entries(designs)) {
  const index = names.indexOf(name);
  if (index === -1) throw new Error('Símbolo ausente: ' + name);
  pixel.clearRect(0, 0, 16, 16);
  for (const [color, points] of shapes) {
    pixel.fillStyle = color;
    pixel.beginPath();
    pixel.moveTo(...points[0]);
    for (const point of points.slice(1)) pixel.lineTo(...point);
    pixel.closePath();
    pixel.fill();
  }
  const [x, y] = cell(index);
  atlas.clearRect(x, y, tile, tile);
  atlas.drawImage(pixel.canvas, x, y, tile, tile);
}
await writeFile(new URL('public/assets/ui/valley-glyphs-revised.png', root), revised.toBuffer('image/png'));

const cardsAcross = 7;
const stepX = 178;
const stepY = 82;
const margin = 28;
const top = 214;
const sheet = createCanvas(margin * 2 + cardsAcross * stepX, top + Math.ceil(names.length / cardsAcross) * stepY + 22);
const preview = sheet.getContext('2d');
preview.imageSmoothingEnabled = false;
preview.fillStyle = '#151e1b';
preview.fillRect(0, 0, sheet.width, sheet.height);
const label = (value, x, y, size, color = cream) => {
  preview.font = size + 'px Segoe UI, sans-serif';
  preview.fillStyle = color;
  preview.fillText(value, x, y);
};

label('ZERO THE HERO', margin, 46, 18, gold);
label('Símbolos do vale', margin, 103, 49);
label(names.length + ' símbolos · antes à esquerda, depois à direita · borda dourada marca o que mudou', margin, 138, 20);
label('Quantidades', margin, 181, 19, gold);

quantities.forEach((positions, index) => {
  const groupX = 175 + index * 126;
  const count = index + 1;
  label(String(count), groupX, 183, 16);
  preview.fillStyle = gold;
  const oldColumns = count > 4 ? 4 : count > 1 ? 2 : 1;
  for (let dot = 0; dot < count; dot++) {
    const x = groupX + 22 + (dot % oldColumns) * 5;
    const y = 170 + Math.floor(dot / oldColumns) * 5;
    preview.beginPath();
    preview.moveTo(x, y - 2);
    preview.lineTo(x + 2, y);
    preview.lineTo(x, y + 2);
    preview.lineTo(x - 2, y);
    preview.fill();
  }
  preview.fillStyle = '#0b120f';
  preview.fillRect(groupX + 54, 164, 21, 21);
  preview.fillStyle = '#ffe3a1';
  for (const position of positions) {
    preview.fillRect(groupX + 57 + (position % 3) * 5, 167 + Math.floor(position / 3) * 5, 4, 4);
  }
});

names.forEach((name, index) => {
  const x = margin + (index % cardsAcross) * stepX;
  const y = top + Math.floor(index / cardsAcross) * stepY;
  const changed = Object.hasOwn(designs, name);
  preview.fillStyle = changed ? '#2b2921' : '#202d28';
  preview.fillRect(x, y, stepX - 7, stepY - 6);
  preview.strokeStyle = changed ? '#d8a450' : '#35473d';
  preview.strokeRect(x + .5, y + .5, stepX - 8, stepY - 7);
  label(name, x + 9, y + 18, 15);
  const [sourceX, sourceY] = cell(index);
  preview.drawImage(original, sourceX, sourceY, tile, tile, x + 16, y + 23, 46, 46);
  label('›', x + 79, y + 53, 20, changed ? gold : '#698175');
  preview.drawImage(revised, sourceX, sourceY, tile, tile, x + 107, y + 23, 46, 46);
});

await writeFile(new URL('docs/zero-the-hero-simbolos-antes-e-depois.png', root), sheet.toBuffer('image/png'));
