export interface FrontendConfig {
  cognitoDomain: string;
  clientId: string;
  redirectUri: string;
  apiBaseUrl: string;
}

declare global {
  interface Window {
    __APP_CONFIG__?: FrontendConfig;
  }
}

export function getFrontendConfig(): FrontendConfig {
  const cfg = window.__APP_CONFIG__;
  if (!cfg) {
    throw new Error('Frontend config not provided on window.__APP_CONFIG__');
  }
  return cfg;
}

