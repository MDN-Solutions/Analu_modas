import './styles.css';
import { store } from './config';
import { categories, labelFor, pieces, storePhotos, type Category, type Piece } from './data/pieces';
import {
  channelFor,
  directionsUrl,
  formatAddress,
  generalMessage,
  instagramUrl,
  mapsUrl,
  pieceMessage,
} from './lib/contact';
import { flowerSvgPath } from './three/shape';
import type { RingHandle } from './three/ring';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const channel = channelFor(store);
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
const canWebGL = webglAvailable();

/* ---------------- links oficiais ---------------- */
function wireLinks() {
  $$<HTMLAnchorElement>('[data-instagram-link]').forEach((a) => (a.href = instagramUrl(store.instagram)));
  $$<HTMLAnchorElement>('[data-contact-link]').forEach((a) => (a.href = channel.href(generalMessage)));
  $$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

  if (channel.kind === 'whatsapp') {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${channel.href(generalMessage)}" target="_blank" rel="noopener">WhatsApp</a>`;
    $('[data-footer-contact]').append(li);
  }
}

/* ---------------- header + menu ---------------- */
function initHeader() {
  const header = $('[data-header]');
  const hero = $('.hero');
  let lastY = scrollY;
  const update = () => {
    const y = scrollY;
    const pastHero = y >= hero.offsetHeight - header.offsetHeight - 1;
    header.classList.toggle('is-solid', pastHero);
    header.classList.toggle('is-hidden', pastHero && y > lastY + 4 && y > 700 && !document.body.classList.contains('menu-open'));
    if (Math.abs(y - lastY) > 4) lastY = y;
  };
  addEventListener('scroll', update, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();

  const toggle = $<HTMLButtonElement>('[data-menu-toggle]');
  const menu = $('[data-menu]');
  const label = $('.sr-only', toggle);
  const outside = [$('main'), $('footer')];
  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fechar menu' : 'Abrir menu';
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    outside.forEach((el) => (el.inert = open));
    if (open) $('a', menu).focus();
  };
  toggle.addEventListener('click', () => setOpen(menu.hidden === true));
  menu.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) setOpen(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(min-width: 1041px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}

/* ---------------- vídeos ---------------- */
function initVideos() {
  const autoplayAllowed = () => !reducedMotion.matches && !saveData;
  for (const video of $$<HTMLVideoElement>('video[data-autoplay]')) {
    const btn = video.parentElement!.querySelector<HTMLButtonElement>('[data-media-toggle]')!;
    btn.hidden = false;
    let userPaused = !autoplayAllowed();
    let inView = false;

    const sync = () => {
      const paused = video.paused;
      btn.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-label', paused ? 'Reproduzir vídeo' : 'Pausar vídeo');
    };
    const tryPlay = () => {
      video.preload = 'auto';
      video.play().catch(() => sync());
    };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    sync();

    btn.addEventListener('click', () => {
      if (video.paused) {
        userPaused = false;
        tryPlay();
      } else {
        userPaused = true;
        video.pause();
      }
    });

    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView && !userPaused) tryPlay();
      else if (!inView) video.pause();
    }, { threshold: 0.35 }).observe(video);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else if (inView && !userPaused) tryPlay();
    });
  }
}

/* ---------------- dialog de consulta ---------------- */
const sheet = $<HTMLDialogElement>('[data-sheet]');
let lastFocus: HTMLElement | null = null;

function openSheet(p: Piece) {
  const label = labelFor(p);
  const img = $<HTMLImageElement>('[data-sheet-img]', sheet);
  img.src = p.src;
  img.alt = p.alt;
  img.width = p.width;
  img.height = p.height;
  $('[data-sheet-title]', sheet).textContent = capitalize(label);
  $('[data-sheet-alt]', sheet).textContent = p.alt;
  $<HTMLTextAreaElement>('[data-sheet-msg]', sheet).value = pieceMessage(label);
  $('[data-sheet-hint]', sheet).textContent =
    channel.kind === 'whatsapp'
      ? 'Revise o texto. Ele vai pronto para a conversa no WhatsApp da loja.'
      : 'O Direct do Instagram não recebe mensagem pronta por link. O botão copia o texto e abre a conversa; é só colar e enviar.';
  const send = $<HTMLAnchorElement>('[data-sheet-send]', sheet);
  send.textContent = channel.actionLabel;
  send.href = channel.href(pieceMessage(label));
  $('[data-sheet-status]', sheet).textContent = '';
  lastFocus = document.activeElement as HTMLElement;
  sheet.showModal();
  $<HTMLTextAreaElement>('[data-sheet-msg]', sheet).focus();
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    sheet.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function initSheet() {
  sheet.addEventListener('close', () => lastFocus?.focus());
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close(); // clique no fundo
  });
  const msgEl = $<HTMLTextAreaElement>('[data-sheet-msg]', sheet);
  const send = $<HTMLAnchorElement>('[data-sheet-send]', sheet);
  const status = $('[data-sheet-status]', sheet);
  // link real (não window.open): funciona mesmo com bloqueador de pop-up
  msgEl.addEventListener('input', () => (send.href = channel.href(msgEl.value)));
  send.addEventListener('click', () => {
    const msg = msgEl.value.trim();
    send.href = channel.href(msg);
    if (!channel.needsCopy) {
      status.textContent = 'Conversa aberta em uma nova aba.';
      return;
    }
    copyText(msg).then((ok) => {
      status.textContent = ok
        ? 'Mensagem copiada. Cole na conversa do Direct que abriu.'
        : 'Não deu para copiar automaticamente. Selecione o texto acima e copie antes de colar no Direct.';
    });
  });
}

/* ---------------- vitrine ---------------- */
function pieceButton(p: Piece, i: number, onClick: (p: Piece, i: number, btn: HTMLButtonElement) => void, full = false) {
  const li = document.createElement('li');
  li.className = 'piece';
  const btn = document.createElement('button');
  btn.type = 'button';
  const img = new Image(p.width, p.height);
  img.src = full ? p.src : p.thumb;
  img.alt = p.alt;
  img.decoding = 'async';
  img.loading = 'lazy';
  const span = document.createElement('span');
  span.className = 'piece__label';
  span.textContent = capitalize(labelFor(p));
  btn.append(img, span);
  btn.addEventListener('click', () => onClick(p, i, btn));
  li.append(btn);
  return li;
}

function initVitrine() {
  const section = $('[data-vitrine]');
  const list = $('[data-pieces]', section);
  const chipsEl = $('[data-filters]', section);
  const label = $('[data-stage-label]', section);
  const hint = $('[data-vitrine-hint]', section);
  let current: Piece[] = pieces;
  let activeIndex = 0;
  let ring: RingHandle | null = null;

  const use3d = canWebGL && !reducedMotion.matches && !saveData;
  section.dataset.mode = use3d ? '3d' : 'rail';
  if (!use3d) hint.textContent = 'Deslize para ver as peças e toque em uma para consultar tamanho, valor e disponibilidade.';

  const setActive = (i: number) => {
    activeIndex = i;
    const p = current[i];
    if (!p) return;
    label.textContent = capitalize(labelFor(p));
    $$('button', list).forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  };

  const renderList = () => {
    list.replaceChildren(
      ...current.map((p, i) =>
        pieceButton(p, i, (piece, idx) => {
          if (section.dataset.mode === '3d' && ring) {
            if (idx === activeIndex) openSheet(piece);
            else ring.goTo(idx);
          } else openSheet(piece);
        }, section.dataset.mode === 'rail'),
      ),
    );
    if (section.dataset.mode === '3d') {
      $$('button', list).forEach((b, i) => b.setAttribute('aria-label', `Mostrar ${labelFor(current[i])} na vitrine`));
    }
    setActive(0);
  };

  // filtros
  for (const c of categories) {
    const count = c.id === 'todas' ? pieces.length : pieces.filter((p) => p.tags.includes(c.id as Category)).length;
    if (!count) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-pressed', String(c.id === 'todas'));
    b.innerHTML = `${c.label}<span class="chip__count">${count}</span>`;
    b.addEventListener('click', () => {
      $$('.chip', chipsEl).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      current = c.id === 'todas' ? pieces : pieces.filter((p) => p.tags.includes(c.id as Category));
      renderList();
      ring?.setItems(current);
    });
    chipsEl.append(b);
  }
  renderList();

  $('[data-stage-consult]', section).addEventListener('click', () => current[activeIndex] && openSheet(current[activeIndex]));
  $('[data-next]', section).addEventListener('click', () => ring?.next());
  $('[data-prev]', section).addEventListener('click', () => ring?.prev());

  if (!use3d) return;
  const canvas = $<HTMLCanvasElement>('[data-stage-canvas]', section);
  // carrega o motor 3D só quando a vitrine se aproxima da tela
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    try {
      const { createRing } = await import('./three/ring');
      ring = createRing(canvas, current, {
        onActive: setActive,
        onOpen: (i) => current[i] && openSheet(current[i]),
      });
    } catch (err) {
      console.warn('Vitrine 3D indisponível, usando versão estática.', err);
      section.dataset.mode = 'rail';
      renderList();
    }
  }, { rootMargin: '600px 0px' });
  io.observe(section);
}

/* ---------------- provador ---------------- */
function initStorePhotos() {
  const ul = $('[data-store-photos]');
  storePhotos.forEach((p, i) => {
    const li = pieceButton(p, i, (piece) => openSheet(piece), true);
    $('button', li).setAttribute('aria-label', `Consultar: ${p.alt}`);
    $('.piece__label', li).remove();
    li.className = '';
    ul.append(li);
  });
}

/* ---------------- visite ---------------- */
function initVisit() {
  const a = store.address;
  if (!a) return;
  const body = $('[data-visit-body]');
  const full = formatAddress(a);
  $('[data-visit-area]').textContent = `${a.district}, ${a.city}, ${a.state}`;
  $('[data-footer-place]').textContent = full;
  const hours = store.hours?.length
    ? `<div class="visite__hours"><strong>Horário</strong>${store.hours.map((h) => `<span>${h}</span>`).join('')}</div>`
    : '';
  body.innerHTML = `
    <address class="visite__address">${full}</address>
    ${hours}
    <div class="visite__actions">
      <a class="btn btn--red" href="${directionsUrl(a)}" target="_blank" rel="noopener">Como chegar</a>
      <a class="btn btn--quiet" href="${mapsUrl(a)}" target="_blank" rel="noopener">Abrir no Google Maps</a>
    </div>`;
  // mapa incorporado só depois de um clique (evita carregar o Google sem consentimento)
  const map = document.createElement('div');
  map.className = 'map';
  map.innerHTML = `<div><p>O mapa é carregado do Google Maps.</p><button class="btn btn--quiet" type="button">Mostrar mapa</button></div>`;
  $('button', map).addEventListener('click', () => {
    map.innerHTML = `<iframe title="Mapa da Analu Store: ${full}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(full)}&output=embed"></iframe>`;
  });
  $('.visite__grid').append(map);
}

/* ---------------- hero: flor 3D ---------------- */
function initFlower() {
  const host = $('[data-flower]');
  $('[data-flower-svg]').innerHTML = `<path fill-rule="evenodd" d="${flowerSvgPath(96)}"/>`;
  if (!canWebGL || saveData) return;
  const start = async () => {
    try {
      const { createFlower } = await import('./three/flower');
      createFlower(host, { animate: !reducedMotion.matches });
      host.classList.add('is-3d');
    } catch (err) {
      console.warn('Flor 3D indisponível, mantendo versão estática.', err);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(() => start(), { timeout: 1500 });
  else setTimeout(start, 400);
}

/* ---------------- entrada ---------------- */
function reveal() {
  const go = () => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('is-loaded')));
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(go);
}

wireLinks();
initHeader();
initVideos();
initSheet();
initVitrine();
initStorePhotos();
initVisit();
initFlower();
reveal();
