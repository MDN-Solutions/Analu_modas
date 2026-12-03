import type { StoreAddress, StoreConfig } from '../config';

export const instagramUrl = (user: string) => `https://www.instagram.com/${encodeURIComponent(user)}/`;

/** Link oficial do Instagram para abrir uma conversa no Direct. */
export const directUrl = (user: string) => `https://ig.me/m/${encodeURIComponent(user)}`;

/** Mantém só dígitos e valida o tamanho de um número internacional (E.164 sem +). */
export function normalizeWhatsapp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 12 && digits.length <= 15 ? digits : null;
}

export function whatsappUrl(number: string, message?: string): string {
  const n = normalizeWhatsapp(number);
  if (!n) throw new Error(`Número de WhatsApp inválido: "${number}"`);
  const text = message?.trim();
  return text ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/${n}`;
}

export function formatAddress(a: StoreAddress): string {
  const tail = [a.district, `${a.city} - ${a.state}`, a.postalCode].filter(Boolean).join(', ');
  return `${a.street}, ${tail}`;
}

export const mapsUrl = (a: StoreAddress) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatAddress(a))}`;

export const directionsUrl = (a: StoreAddress) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(formatAddress(a))}`;

export function pieceMessage(pieceLabel: string): string {
  return `Olá! Vi no site da Analu Store a ${pieceLabel} e queria saber tamanhos, valor e disponibilidade.`;
}

export const generalMessage = 'Olá! Vim pelo site da Analu Store e queria tirar uma dúvida.';

export interface Channel {
  kind: 'whatsapp' | 'instagram';
  /** Texto do botão principal de contato */
  actionLabel: string;
  /** Monta o link; no Direct a mensagem não pode ser pré-preenchida pela URL */
  href(message?: string): string;
  /** No Direct, a mensagem precisa ser copiada antes de abrir a conversa */
  needsCopy: boolean;
}

export function channelFor(cfg: Pick<StoreConfig, 'whatsapp' | 'instagram'>): Channel {
  const wa = normalizeWhatsapp(cfg.whatsapp);
  if (wa) {
    return {
      kind: 'whatsapp',
      actionLabel: 'Abrir conversa no WhatsApp',
      href: (m) => whatsappUrl(wa, m),
      needsCopy: false,
    };
  }
  return {
    kind: 'instagram',
    actionLabel: 'Copiar mensagem e abrir o Direct',
    href: () => directUrl(cfg.instagram),
    needsCopy: true,
  };
}
