import {
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  WebGLRenderer,
} from 'three';

export interface RingItem {
  src: string;
  width: number;
  height: number;
}

export interface RingHandle {
  setItems(items: RingItem[]): void;
  goTo(index: number): void;
  next(): void;
  prev(): void;
  dispose(): void;
}

interface Options {
  onActive(index: number): void;
  onOpen(index: number): void;
}

const PANEL_W = 1;
const PANEL_H = 1.6;
const MIN_SLOTS = 8;
const BG = new Color('#e8d7c7');

/** Máscara de cantos arredondados compartilhada por todos os painéis. */
function roundedAlpha(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 205;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, 7);
  g.fill();
  return new CanvasTexture(c);
}

/**
 * Vitrine circular: fotos reais em painéis curvos dispostos num cilindro.
 * Arrastar gira (com inércia e encaixe), tocar no painel da frente abre a peça.
 * Só renderiza quando há movimento e a seção está visível.
 */
export function createRing(canvas: HTMLCanvasElement, initial: RingItem[], opts: Options): RingHandle {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const ring = new Group();
  scene.add(ring);

  const loader = new TextureLoader();
  const cache = new Map<string, Texture>();
  const alpha = roundedAlpha();
  const raycaster = new Raycaster();

  let items: RingItem[] = [];
  let panels: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  let geometry: PlaneGeometry | null = null;
  let step = 1;
  let radius = 2;
  let rot = 0; // ângulo atual do anel
  let target = 0; // ângulo de destino
  let active = -1;

  // ---------- montagem ----------
  function texFor(item: RingItem, mat: MeshBasicMaterial) {
    const apply = (t: Texture) => {
      const imgAspect = item.width / item.height;
      const panelAspect = PANEL_W / PANEL_H;
      const tt = t.clone();
      tt.colorSpace = SRGBColorSpace;
      tt.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (imgAspect > panelAspect) {
        tt.repeat.set(panelAspect / imgAspect, 1);
        tt.offset.set((1 - tt.repeat.x) / 2, 0);
      } else {
        tt.repeat.set(1, imgAspect / panelAspect);
        tt.offset.set(0, (1 - tt.repeat.y) * 0.85); // privilegia a parte de cima (rosto e busto)
      }
      tt.needsUpdate = true;
      mat.map = tt;
      mat.color.set('#ffffff');
      mat.needsUpdate = true;
      requestRender();
    };
    const cached = cache.get(item.src);
    if (cached) return apply(cached);
    loader.load(item.src, (t) => {
      cache.set(item.src, t);
      apply(t);
    });
  }

  function build(list: RingItem[]) {
    for (const p of panels) {
      p.material.map?.dispose();
      p.material.dispose();
      ring.remove(p);
    }
    geometry?.dispose();
    panels = [];
    items = list;
    const slots = Math.max(list.length, MIN_SLOTS);
    step = (Math.PI * 2) / slots;
    radius = (slots * PANEL_W * 1.16) / (Math.PI * 2);

    // plano curvado sobre o cilindro
    geometry = new PlaneGeometry(PANEL_W, PANEL_H, 24, 1);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const a = x / radius;
      pos.setXYZ(i, Math.sin(a) * radius, pos.getY(i), Math.cos(a) * radius - radius);
    }
    geometry.computeVertexNormals();

    list.forEach((item, i) => {
      const mat = new MeshBasicMaterial({ color: BG, alphaMap: alpha, transparent: true });
      const mesh = new Mesh(geometry!, mat);
      const a = i * step;
      mesh.position.set(Math.sin(a) * radius, 0, Math.cos(a) * radius);
      mesh.rotation.y = a;
      mesh.userData.index = i;
      ring.add(mesh);
      panels.push(mesh);
      texFor(item, mat);
    });
    layoutCamera();
  }

  function layoutCamera() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // painel da frente ocupa ~62% da altura (ou ~58% da largura em telas estreitas)
    const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
    const byHeight = PANEL_H / 0.8 / (2 * tanHalf);
    const byWidth = PANEL_W / 0.6 / (2 * tanHalf * camera.aspect);
    const dist = Math.max(byHeight, byWidth);
    camera.position.set(0, 0.32, radius + dist);
    camera.lookAt(0, 0.02, radius);
    camera.updateProjectionMatrix();
    requestRender();
  }

  // ---------- render sob demanda ----------
  let raf = 0;
  let visible = false;
  let dragging = false;
  let velocity = 0;

  function shade() {
    for (const p of panels) {
      const a = p.userData.index * step + rot;
      const facing = Math.cos(a);
      const k = 0.38 + 0.62 * Math.max(0, facing) ** 2.2;
      if (p.material.map) p.material.color.setScalar(k);
      p.material.opacity = facing < -0.05 ? 0 : 1;
      p.visible = facing > -0.2;
    }
  }

  function frame() {
    raf = 0;
    if (!dragging) {
      const d = target - rot;
      rot += d * 0.12;
      if (Math.abs(d) < 0.0005) rot = target;
    }
    ring.rotation.y = rot;
    shade();
    renderer.render(scene, camera);

    const n = items.length;
    if (n) {
      const idx = ((Math.round(-rot / step) % n) + n) % n;
      if (idx !== active) {
        active = idx;
        opts.onActive(idx);
      }
    }
    if (dragging || rot !== target) requestRender();
  }

  function requestRender() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  const snap = (angle: number) => Math.round(angle / step) * step;

  function goTo(i: number) {
    const n = items.length;
    if (!n) return;
    const idx = ((i % n) + n) % n;
    // caminho mais curto até o índice
    const current = Math.round(-target / step);
    let delta = idx - (((current % n) + n) % n);
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    target = -(current + delta) * step;
    requestRender();
  }

  // ---------- ponteiro ----------
  let startX = 0, startY = 0, lastX = 0, lastT = 0, moved = 0, pointerId = -1;
  const pointer = new Vector2();

  function onDown(e: PointerEvent) {
    if (e.button !== 0) return;
    pointerId = e.pointerId;
    startX = lastX = e.clientX;
    startY = e.clientY;
    lastT = performance.now();
    moved = 0;
    velocity = 0;
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
  }
  function onMove(e: PointerEvent) {
    if (!dragging || e.pointerId !== pointerId) return;
    // gesto mais vertical que horizontal: devolve a rolagem para a página
    if (moved < 8 && Math.abs(e.clientY - startY) > Math.abs(e.clientX - startX) + 6) {
      dragging = false;
      canvas.releasePointerCapture(e.pointerId);
      target = snap(rot);
      requestRender();
      return;
    }
    const dx = e.clientX - lastX;
    const now = performance.now();
    const perPx = (step * 1.6) / Math.max(320, canvas.clientWidth * 0.5);
    rot += dx * perPx;
    velocity = (dx * perPx) / Math.max(1, now - lastT);
    lastX = e.clientX;
    lastT = now;
    moved += Math.abs(dx);
    canvas.classList.toggle('is-dragging', moved > 4);
    requestRender();
  }
  function onUp(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    const wasDragging = dragging;
    dragging = false;
    canvas.classList.remove('is-dragging');
    if (!wasDragging) return;
    if (moved < 6) {
      const r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(panels.filter((p) => p.visible), false)[0];
      if (hit) {
        const i = hit.object.userData.index as number;
        if (i === active) opts.onOpen(i);
        else goTo(i);
      }
      target = snap(rot);
      requestRender();
      return;
    }
    target = snap(rot + velocity * 260);
    requestRender();
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  // ---------- visibilidade / tamanho ----------
  let introduced = false;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !introduced) {
      // entrada única: o anel chega girando até a primeira peça
      introduced = true;
      rot = step * 2.5;
      target = 0;
    }
    requestRender();
  }, { threshold: 0.15 });
  io.observe(canvas);
  const ro = new ResizeObserver(layoutCamera);
  ro.observe(canvas);
  const onVis = () => requestRender();
  document.addEventListener('visibilitychange', onVis);

  build(initial);

  return {
    setItems(list) {
      active = -1;
      rot = target = step * 1.5;
      build(list);
      target = 0;
      requestRender();
    },
    goTo,
    next: () => goTo(active + 1),
    prev: () => goTo(active - 1),
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      for (const p of panels) p.material.dispose();
      geometry?.dispose();
      cache.forEach((t) => t.dispose());
      alpha.dispose();
      renderer.dispose();
    },
  };
}
