import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { petal, PETALS, RING_INNER, RING_OUTER } from './shape';

export interface FlowerHandle {
  dispose(): void;
}

/**
 * Flor 3D derivada do logo: pétalas extrudadas com acabamento perolado.
 * Gira devagar, inclina na direção do ponteiro (só mouse/caneta) e para fora da tela.
 */
export function createFlower(host: HTMLElement, opts: { animate: boolean }): FlowerHandle {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0, 0, 4.6);

  const key = new DirectionalLight(new Color('#fff3ea'), 1.4);
  key.position.set(-2, 3, 4);
  scene.add(key);

  const material = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.32,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.6,
    sheenColor: new Color('#ffd9d4'),
    sheenRoughness: 0.5,
  });

  const extrude = { depth: 0.07, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.035, bevelSegments: 8, curveSegments: 28 };

  const petalShape = new Shape();
  for (const c of petal) {
    if (c[0] === 'M') petalShape.moveTo(c[1], c[2]);
    else petalShape.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  const petalGeo = new ExtrudeGeometry(petalShape, extrude);
  petalGeo.translate(0, 0, -extrude.depth / 2);

  const ringShape = new Shape().absarc(0, 0, RING_OUTER, 0, Math.PI * 2, false);
  ringShape.holes.push(new Path().absarc(0, 0, RING_INNER, 0, Math.PI * 2, true));
  const ringGeo = new ExtrudeGeometry(ringShape, { ...extrude, curveSegments: 48 });
  ringGeo.translate(0, 0, -extrude.depth / 2);

  const flower = new Group();
  for (let k = 0; k < PETALS; k++) {
    const m = new Mesh(petalGeo, material);
    m.rotation.x = -0.16; // pétalas levemente em concha, como uma flor de verdade
    const holder = new Group();
    holder.rotation.z = (k * Math.PI * 2) / PETALS;
    holder.add(m);
    flower.add(holder);
  }
  flower.add(new Mesh(ringGeo, material));
  flower.rotation.set(0.35, -0.45, 0.2);
  scene.add(flower);

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  let raf = 0;
  let visible = true;
  let last = performance.now();
  const target = { x: 0.35, y: -0.45 };
  const finePointer = matchMedia('(pointer: fine)').matches;

  const onPointer = (e: PointerEvent) => {
    const nx = (e.clientX / innerWidth) * 2 - 1;
    const ny = (e.clientY / innerHeight) * 2 - 1;
    target.y = -0.45 + nx * 0.4;
    target.x = 0.35 + ny * 0.3;
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    flower.rotation.z += dt * 0.22;
    flower.rotation.x += (target.x + Math.sin(now / 2400) * 0.06 - flower.rotation.x) * Math.min(1, dt * 3);
    flower.rotation.y += (target.y + Math.cos(now / 2900) * 0.08 - flower.rotation.y) * Math.min(1, dt * 3);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (!opts.animate || raf || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? start() : stop();
  });
  io.observe(host);
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  if (opts.animate && finePointer) addEventListener('pointermove', onPointer, { passive: true });

  renderer.render(scene, camera);
  start();

  return {
    dispose() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('pointermove', onPointer);
      petalGeo.dispose();
      ringGeo.dispose();
      material.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
