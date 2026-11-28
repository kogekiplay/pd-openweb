export const GOOGLE_MAP_LANGUAGE: Record<string, string> = {
  en: 'en',
  ja: 'ja',
  'zh-Hans': 'zh-CN',
  zh_hans: 'zh-CN',
  'zh-Hant': 'zh-TW',
  zh_hant: 'zh-TW',
};

export interface GoogleMapLanguageEnv {
  href?: string | undefined;
  accountAppLang?: string | null | undefined;
  currentLang?: string | null | undefined;
}

export function getGoogleMapLanguage(env?: GoogleMapLanguageEnv): string {
  let appLang: string | null = null;
  const href = env?.href ?? (typeof window !== 'undefined' ? window.location?.href : undefined);
  if (href) {
    try {
      appLang = new URL(href).searchParams.get('app_lang');
    } catch {
      appLang = null;
    }
  }

  const accountAppLang =
    env?.accountAppLang !== undefined
      ? env.accountAppLang
      : typeof md !== 'undefined'
        ? (md.global?.Account as { appLang?: string } | undefined)?.appLang
        : undefined;
  const currentLang =
    env?.currentLang !== undefined
      ? env.currentLang
      : typeof window !== 'undefined' && typeof window.getCurrentLang === 'function'
        ? window.getCurrentLang()
        : undefined;

  const language = appLang === '_base_' ? currentLang : appLang || accountAppLang || currentLang;

  return (language && GOOGLE_MAP_LANGUAGE[language]) || 'zh-CN';
}
