/**
 * Peças exibidas no site. Só fotos enviadas pela loja.
 * Nada de preço, tamanho, tecido ou estoque aqui: isso é informado no atendimento.
 * `name` só é preenchido quando a própria loja nomeou a peça (ex.: legenda do Instagram).
 */
export type Category = 'vestidos' | 'conjuntos' | 'croche';

export interface Piece {
  id: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  alt: string;
  tags: Category[];
  name?: string;
  /** Onde a foto foi publicada/obtida */
  origin: 'instagram' | 'enviada';
}

export const categories: { id: Category | 'todas'; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'vestidos', label: 'Vestidos' },
  { id: 'conjuntos', label: 'Conjuntos' },
  { id: 'croche', label: 'Crochê e renda' },
];

const m = (dir: string, file: string) => ({
  src: `${import.meta.env.BASE_URL}media/${dir}/${file}.webp`,
  thumb: `${import.meta.env.BASE_URL}media/${dir}/${file}-thumb.webp`,
});

export const pieces: Piece[] = [
  { id: 'f03', ...m('pecas', 'f03'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos', 'croche'],
    alt: 'Vestido longo off-white de renda, modelagem sereia, com recorte no busto e alças finas' },
  { id: 'p40', ...m('posts', 'p40'), width: 552, height: 915, origin: 'instagram', tags: ['vestidos'],
    alt: 'Vestido longo branco tomara que caia, saia ampla e corpete bordado' },
  { id: 'f21', ...m('pecas', 'f21'), width: 720, height: 1280, origin: 'enviada', tags: ['conjuntos', 'croche'],
    alt: 'Conjunto de crochê off-white com top de laço e calça pantalona vazada' },
  { id: 'p37', ...m('posts', 'p37'), width: 552, height: 978, origin: 'instagram', tags: ['vestidos'], name: 'Vestido Virgínia',
    alt: 'Vestido Virgínia: longo azul em degradê, com recorte no busto, amarração no pescoço e saia em tule' },
  { id: 'f26', ...m('pecas', 'f26'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos'],
    alt: 'Dois vestidos longos franzidos com recortes laterais, um nude com bojo dourado e um branco' },
  { id: 'p42', ...m('posts', 'p42'), width: 552, height: 915, origin: 'instagram', tags: ['vestidos'],
    alt: 'Vestido longo off-white de gola halter, cinto e fenda frontal' },
  { id: 'f27', ...m('pecas', 'f27'), width: 720, height: 1280, origin: 'enviada', tags: ['conjuntos', 'croche'],
    alt: 'Conjunto com top de franjas e calça de crochê off-white, visto de frente e de costas' },
  { id: 'p45', ...m('posts', 'p45'), width: 552, height: 977, origin: 'instagram', tags: ['conjuntos'],
    alt: 'Conjunto de corpete off-white e calça pantalona amarelo-clara' },
  { id: 'f44', ...m('pecas', 'f44'), width: 720, height: 941, origin: 'enviada', tags: ['vestidos'],
    alt: 'Vestido vermelho de alças com busto em renda branca' },
  { id: 'p39', ...m('posts', 'p39'), width: 552, height: 976, origin: 'instagram', tags: ['conjuntos'],
    alt: 'Conjunto branco de top cruzado com recortes e saia longa com fenda' },
  { id: 'p47', ...m('posts', 'p47'), width: 454, height: 978, origin: 'instagram', tags: ['vestidos'],
    alt: 'Vestido longo amarelo estampado com babados e amarração no pescoço' },
  { id: 'p41', ...m('posts', 'p41'), width: 552, height: 915, origin: 'instagram', tags: [],
    alt: 'Peça curta branca de gola halter com recorte em gota no decote' },
  { id: 'p46', ...m('posts', 'p46'), width: 552, height: 978, origin: 'instagram', tags: [],
    alt: 'Look amarelo estampado com babados nas mangas e na saia, e cinto' },
];

/** Fotos feitas dentro da loja, em Casa Caiada. */
export const storePhotos: Piece[] = [
  { id: 'l24', ...m('loja', 'l24'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos'],
    alt: 'No provador da loja: vestido longo amarelo-claro de laise, tomara que caia' },
  { id: 'l33', ...m('loja', 'l33'), width: 720, height: 1280, origin: 'enviada', tags: ['conjuntos', 'croche'],
    alt: 'No provador da loja: conjunto de crochê com top frente única e saia longa com franjas' },
  { id: 'l28', ...m('loja', 'l28'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos'],
    alt: 'No provador da loja: vestido longo vermelho de alças finas' },
  { id: 'l31', ...m('loja', 'l31'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos'],
    alt: 'No provador da loja: vestido longo branco de decote profundo e fenda' },
  { id: 'l43', ...m('loja', 'l43'), width: 720, height: 1280, origin: 'enviada', tags: ['conjuntos'],
    alt: 'No provador da loja: conjunto vermelho de top tomara que caia e saia longa com fenda' },
  { id: 'l35', ...m('loja', 'l35'), width: 720, height: 1280, origin: 'enviada', tags: ['vestidos'],
    alt: 'No provador da loja: vestido longo branco com recorte na cintura' },
];

export const allPieces = [...pieces, ...storePhotos];

export function labelFor(p: Piece): string {
  if (p.name) return p.name;
  const i = pieces.indexOf(p);
  if (i >= 0) return `peça ${i + 1} da vitrine`;
  return `peça ${storePhotos.indexOf(p) + 1} do provador`;
}
