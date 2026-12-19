export const STORE_IMAGES = {
  hero: '/src/assets/images/hero_kestrel_studio_1797656508138.jpg',
  lightingLamp: '/src/assets/images/category_lighting_lamp_1797656511415.jpg',
  pendantLight: '/src/assets/images/product_pendant_light_1797656512678.jpg',
  audioSpeaker: '/src/assets/images/category_audio_speaker_1797656508967.jpg',
  studioHeadphones: '/src/assets/images/product_studio_headphones_1797656512217.jpg',
  deskObjects: '/src/assets/images/category_desk_objects_1797656511905.jpg',
} as const;

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL = '7d';
export const REFRESH_COOKIE_NAME = 'kestrel_refresh';
export const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Shipping: free over $150 (15000 cents), otherwise $12 (1200 cents)
export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const STANDARD_SHIPPING_CENTS = 1200;

// Orders pending longer than 30 minutes are automatically cancelled and stock released
export const ORDER_EXPIRY_MS = 30 * 60 * 1000;
export const ORDER_EXPIRY_CHECK_INTERVAL_MS = 60 * 1000;

export const LOW_STOCK_THRESHOLD = 5;
export const MAX_PRODUCT_IMAGES = 4;
