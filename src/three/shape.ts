/**
 * Pétala da flor do logo (o "asterisco" de Analu*), em coordenadas unitárias:
 * base perto do centro (y = 0.2) e ponta arredondada em y ≈ 1.
 * Usada tanto no modelo 3D quanto no SVG de fallback, para os dois serem iguais.
 */
export type Cmd = ['M', number, number] | ['C', number, number, number, number, number, number];

export const petal: Cmd[] = [
  ['M', 0, 0.25],
  ['C', 0.12, 0.31, 0.2, 0.58, 0.175, 0.82],
  ['C', 0.155, 1.0, -0.155, 1.0, -0.175, 0.82],
  ['C', -0.2, 0.58, -0.12, 0.31, 0, 0.25],
];

export const PETALS = 6;
export const RING_OUTER = 0.2;
export const RING_INNER = 0.075;

/** Caminho SVG da flor inteira (escala em unidades do viewBox, y para baixo). */
export function flowerSvgPath(scale = 100): string {
  const parts: string[] = [];
  for (let k = 0; k < PETALS; k++) {
    const a = (k * Math.PI * 2) / PETALS;
    const c = Math.cos(a), s = Math.sin(a);
    const tx = (x: number, y: number) => {
      const rx = x * c - y * s, ry = x * s + y * c;
      return `${(rx * scale).toFixed(2)} ${(-ry * scale).toFixed(2)}`;
    };
    parts.push(
      petal.map((cmd) => (cmd[0] === 'M' ? `M${tx(cmd[1], cmd[2])}` : `C${tx(cmd[1], cmd[2])} ${tx(cmd[3], cmd[4])} ${tx(cmd[5], cmd[6])}`)).join('') + 'Z',
    );
  }
  const ro = RING_OUTER * scale, ri = RING_INNER * scale;
  parts.push(`M${ro} 0A${ro} ${ro} 0 1 0 ${-ro} 0A${ro} ${ro} 0 1 0 ${ro} 0Z`);
  parts.push(`M${ri} 0A${ri} ${ri} 0 1 1 ${-ri} 0A${ri} ${ri} 0 1 1 ${ri} 0Z`);
  return parts.join('');
}
