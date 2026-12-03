import { StoreSettings } from './types';

export const BRAND_LOGO_URL = '/images/am3d-logo.svg';

export const MEDIA_ASSETS = {
  logo: '/images/am3d-logo.svg',
  mobileHero: '/images/mobile-hero-3d.svg',
  mobileBanner: '/images/mobile-banner-3d.svg',
  categories: {
    chaveiros: '/images/cat-chaveiros.svg',
    decoracoes: '/images/cat-decoracoes.svg',
    articulados: '/images/cat-articulados.svg',
    default: '/images/cat-default.svg',
  },
} as const;

export function getCategoryFallbackImage(slugOrName?: string | null): string {
  const value = (slugOrName || '').toLowerCase();
  if (value.includes('chav')) return MEDIA_ASSETS.categories.chaveiros;
  if (value.includes('decor') || value.includes('casa') || value.includes('vaso')) {
    return MEDIA_ASSETS.categories.decoracoes;
  }
  if (value.includes('artic') || value.includes('brinq') || value.includes('drag')) {
    return MEDIA_ASSETS.categories.articulados;
  }
  return MEDIA_ASSETS.categories.default;
}

export const STORE_SETTINGS_SINGLETON_ID = '00000000-0000-0000-0000-000000000000';

export const DEFAULT_SITE_SETTINGS: StoreSettings = {
  id: STORE_SETTINGS_SINGLETON_ID,
  store_name: 'AM3D Impressões',
  whatsapp: '5547933851551',
  address: 'Joinville, SC',
  shipping_cost: 18.9,
  free_shipping_threshold: 180,
  instagram_url: 'https://www.instagram.com/am3dimpressoes/',
  instagram_handle: '@am3dimpressoes',
  facebook_url: '',
  contact_email: 'am3dimpressoesofc@gmail.com',
  support_message: 'Olá! Vim pelo site da AM3D Impressões e gostaria de atendimento.',
  pix_discount_enabled: true,
  pix_discount_percent: 5,
  welcome_coupon_enabled: true,
  welcome_coupon_code: 'BEMVINDO',
  welcome_coupon_discount: 10,
  primary_color: '#f97316',
  banner_text: 'Cupom de primeira compra: BEMVINDO — 10% OFF',
  banner_image_url: MEDIA_ASSETS.mobileBanner,
  filters: [],
  mobile_hero_subtitle: 'Peças em impressão 3D sob medida, articulados, decoração e presentes exclusivos.',
  mobile_hero_image_url: MEDIA_ASSETS.mobileHero,
  mobile_banner_title: 'Tem uma ideia',
  mobile_banner_highlight: 'ou arquivo 3D?',
  mobile_banner_description: 'Envie sua referência, STL ou medida e receba seu orçamento rápido pelo WhatsApp.',
  mobile_banner_image_url: MEDIA_ASSETS.mobileBanner,
  mobile_primary_color: '#ffad47',
  mobile_bg_color: '#121212',
  mobile_card_color: '#1f1f1f',
  desktop_badge_text: 'Impressão 3D Premium',
  desktop_hero_headline: 'Transforme suas',
  desktop_hero_highlight: 'ideias em 3D',
  desktop_hero_subheadline:
    'Peças personalizadas, chaveiros, decorações e articulados feitos com impressão 3D de alta precisão.',
  desktop_hero_image_url: BRAND_LOGO_URL,
  pickup_enabled: true,
  pickup_address: 'Joinville, SC — Combinar horário após confirmação',
  fixed_shipping_enabled: true,
  shipping_on_request_enabled: true,
  origin_zip: '89200-000',
  extra_shipping_days: 3,
  default_production_deadline_days: 5,
};

export const STORE_SETTINGS_PUBLIC_COLUMNS = [
  'id',
  'store_name',
  'whatsapp',
  'address',
  'shipping_cost',
  'free_shipping_threshold',
  'instagram_url',
  'instagram_handle',
  'facebook_url',
  'contact_email',
  'support_message',
  'pix_discount_enabled',
  'pix_discount_percent',
  'welcome_coupon_enabled',
  'welcome_coupon_code',
  'welcome_coupon_discount',
  'primary_color',
  'banner_text',
  'banner_image_url',
  'mobile_hero_subtitle',
  'mobile_hero_image_url',
  'mobile_banner_title',
  'mobile_banner_highlight',
  'mobile_banner_description',
  'mobile_banner_image_url',
  'mobile_primary_color',
  'mobile_bg_color',
  'mobile_card_color',
  'desktop_badge_text',
  'desktop_hero_headline',
  'desktop_hero_highlight',
  'desktop_hero_subheadline',
  'desktop_hero_image_url',
  'pickup_enabled',
  'pickup_address',
  'fixed_shipping_enabled',
  'shipping_on_request_enabled',
  'origin_zip',
  'extra_shipping_days',
  'default_production_deadline_days',
  'pix_key',
  'pix_receiver_name',
  'pix_receiver_city',
].join(', ');
