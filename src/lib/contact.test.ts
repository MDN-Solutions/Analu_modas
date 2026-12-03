import { describe, expect, it } from 'vitest';
import {
  channelFor,
  directUrl,
  directionsUrl,
  formatAddress,
  instagramUrl,
  normalizeWhatsapp,
  pieceMessage,
  whatsappUrl,
} from './contact';

describe('contato', () => {
  it('monta o link oficial do Instagram e do Direct', () => {
    expect(instagramUrl('analustoreolinda')).toBe('https://www.instagram.com/analustoreolinda/');
    expect(directUrl('analustoreolinda')).toBe('https://ig.me/m/analustoreolinda');
  });

  it('normaliza e valida número de WhatsApp', () => {
    expect(normalizeWhatsapp('+55 (81) 99999-0000')).toBe('5581999990000');
    expect(normalizeWhatsapp('81 9999-0000')).toBeNull();
    expect(normalizeWhatsapp(null)).toBeNull();
  });

  it('codifica a mensagem do WhatsApp corretamente', () => {
    const url = whatsappUrl('5581999990000', 'Olá! Peça 3 & tamanho M?');
    expect(url).toBe('https://wa.me/5581999990000?text=Ol%C3%A1!%20Pe%C3%A7a%203%20%26%20tamanho%20M%3F');
    expect(() => whatsappUrl('123')).toThrow();
  });

  it('sem WhatsApp confirmado, usa o Direct e pede cópia da mensagem', () => {
    const ch = channelFor({ whatsapp: null, instagram: 'analustoreolinda' });
    expect(ch.kind).toBe('instagram');
    expect(ch.needsCopy).toBe(true);
    expect(ch.href(pieceMessage('peça 1'))).toBe('https://ig.me/m/analustoreolinda');
  });

  it('com WhatsApp confirmado, leva a mensagem no link', () => {
    const ch = channelFor({ whatsapp: '5581999990000', instagram: 'analustoreolinda' });
    expect(ch.kind).toBe('whatsapp');
    expect(ch.href('Oi')).toBe('https://wa.me/5581999990000?text=Oi');
  });

  it('formata endereço e rota do Google Maps', () => {
    const a = { street: 'Rua Teste, 10', district: 'Casa Caiada', city: 'Olinda', state: 'PE' };
    expect(formatAddress(a)).toBe('Rua Teste, 10, Casa Caiada, Olinda - PE');
    expect(directionsUrl(a)).toContain('destination=Rua%20Teste%2C%2010%2C%20Casa%20Caiada');
  });
});
