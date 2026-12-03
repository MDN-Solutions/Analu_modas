/**
 * Dados oficiais da loja — ÚNICO lugar para editar contato, endereço e horário.
 *
 * Regra: só preencha com informação confirmada pela loja.
 * Campos `null` fazem o site esconder (ou adaptar) o bloco correspondente,
 * sem nunca exibir dado inventado.
 */
export interface StoreAddress {
  /** Ex.: "Av. Exemplo, 123, loja 4" */
  street: string;
  /** Ex.: "Casa Caiada" */
  district: string;
  city: string;
  state: string;
  /** Ex.: "53130-000" (opcional) */
  postalCode?: string;
}

export interface StoreConfig {
  name: string;
  /** Usuário do Instagram, sem @ */
  instagram: string;
  /**
   * WhatsApp oficial, só dígitos com DDI + DDD. Ex.: "5581999999999".
   * Enquanto for null, os botões de compra levam ao Direct do Instagram.
   */
  whatsapp: string | null;
  /** Bairro e cidade confirmados pela geolocalização das publicações oficiais. */
  area: { district: string; city: string; state: string };
  /** Endereço completo — null até a loja confirmar. */
  address: StoreAddress | null;
  /** Horário de funcionamento, uma linha por faixa. null até a loja confirmar. */
  hours: string[] | null;
  /** URL final do site (para canonical/Open Graph). null até o domínio existir. */
  siteUrl: string | null;
}

export const store: StoreConfig = {
  name: 'Analu Store',
  instagram: 'analustoreolinda',
  whatsapp: null,
  area: { district: 'Casa Caiada', city: 'Olinda', state: 'PE' },
  address: null,
  hours: null,
  siteUrl: 'https://analu-store-chi.vercel.app',
};
