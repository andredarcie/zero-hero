import smoke from './smoke.mjs';
import explore from './explore.mjs';
import hd2dFx from './hd2d-fx.mjs';
import heroView from './hero-view.mjs';
import movementFeel from './movement-feel.mjs';
import perfBurn from './perf-burn.mjs';
import perfProfile from './perf-profile.mjs';
import perfLugares from './perf-lugares.mjs';
import visualRef from './visual-ref.mjs';
import aaTruth from './aa-truth.mjs';
import tour from './tour.mjs';
import uiTour from './ui-tour.mjs';
import menuFlow from './menu-flow.mjs';
import machado from './machado.mjs';
import pedra from './pedra.mjs';
import florDaLua from './flor-da-lua.mjs';
import sombras from './sombras.mjs';
import montanha from './montanha.mjs';
import altar from './altar.mjs';
import vento from './vento.mjs';
import semFabrica from './sem-fabrica.mjs';
import solo from './vale-solitario.mjs';
import zerar from './zerar.mjs';
import telescopio from './telescopio.mjs';
import jardimAlto from './jardim-alto.mjs';
import chaoSemRisco from './chao-sem-risco.mjs';
import legendas from './legendas.mjs';
import acampamento from './acampamento.mjs';
import lazer from './lazer.mjs';
import abertura from './abertura.mjs';
import semParede from './sem-parede.mjs';
import itemGet from './item-get.mjs';
import ciclosSolitarios from './ciclos-solitarios.mjs';
import descanso from './descanso.mjs';
import dia from './dia.mjs';
import cachoeira from './cachoeira.mjs';
import chuva from './chuva.mjs';
import bosque from './bosque.mjs';
import natureza from './natureza.mjs';
import neblina from './neblina.mjs';
import cerca from './cerca.mjs';
import forja from './forja.mjs';
import biomas from './biomas.mjs';
import lar from './lar.mjs';
import matoAlto from './mato-alto.mjs';
import construirTelas from './construir-telas.mjs';
import painelTestes from './painel-testes.mjs';
import matoVolta from './mato-volta.mjs';
import troncoBancada from './tronco-bancada.mjs';
import reliquias from './reliquias.mjs';
import mataViva from './mata-viva.mjs';
import praia from './praia.mjs';
import fonte from './fonte.mjs';
import praiaEditor from './praia-editor.mjs';
import cameraHd2d from './camera-hd2d.mjs';
import pegadas from './pegadas.mjs';
import jornadaCompleta from './jornada-completa.mjs';

export const scenarios = {
  smoke,
  explore,
  'hd2d-fx': hd2dFx,
  'hero-view': heroView,
  'movement-feel': movementFeel,
  'perf-burn': perfBurn,
  'perf-profile': perfProfile,
  'perf-lugares': perfLugares,
  'visual-ref': visualRef,
  'aa-truth': aaTruth,
  tour,
  'ui-tour': uiTour,
  'menu-flow': menuFlow,
  machado,
  pedra,
  'flor-da-lua': florDaLua,
  sombras,
  montanha,
  altar,
  vento,
  'sem-fabrica': semFabrica,
  'vale-solitario': solo,
  zerar,
  telescopio,
  abertura,
  'sem-parede': semParede,
  'item-get': itemGet,
  'jardim-alto': jardimAlto,
  'chao-sem-risco': chaoSemRisco,
  legendas,
  acampamento,
  lazer,
  'ciclos-solitarios': ciclosSolitarios,
  descanso,
  dia,
  cachoeira,
  chuva,
  bosque,
  natureza,
  neblina,
  cerca,
  forja,
  biomas,
  lar,
  'mato-alto': matoAlto,
  'construir-telas': construirTelas,
  'painel-testes': painelTestes,
  'mato-volta': matoVolta,
  'tronco-bancada': troncoBancada,
  reliquias,
  'mata-viva': mataViva,
  praia,
  'praia-editor': praiaEditor,
  fonte,
  'camera-hd2d': cameraHd2d,
  pegadas,
  'jornada-completa': jornadaCompleta,
};

// What `npm run playtest` runs when no scenario is named: exploration, then the solo key route.
export const DEFAULT_SEQUENCE = ['smoke', 'explore', 'vale-solitario'];
