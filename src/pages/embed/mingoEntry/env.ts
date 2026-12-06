const ENV_FLAG_RULES = {
  isDingTalk: (ua: string) => ua.includes('dingtalk'),
  isWxWork: (ua: string) => ua.includes('wxwork'),
  isWeLink: (ua: string) => ua.includes('huawei-anyoffice'),
  isFeiShu: (ua: string) => ua.includes('feishu'),
  isWeiXin: (ua: string) => ua.includes('micromessenger'),
  isOceanEngine: (ua: string) => ua.includes('oceanengine'),
  isDouYin: (ua: string) => ua.includes('aweme'),
};

type IntegrationFlag = keyof typeof ENV_FLAG_RULES;
type IntegrationFlags = Partial<Record<IntegrationFlag, boolean>>;

export function getThirdPartyIntegrationFlags() {
  const ua = typeof window !== 'undefined' && window.navigator ? window.navigator.userAgent.toLowerCase() : '';

  return (Object.keys(ENV_FLAG_RULES) as IntegrationFlag[]).reduce<IntegrationFlags>((result, key) => {
    result[key] =
      typeof window !== 'undefined' && typeof window[key] === 'boolean' ? window[key] : ENV_FLAG_RULES[key](ua);
    return result;
  }, {});
}

export function ensureThirdPartyIntegrationFlags() {
  if (typeof window === 'undefined') return {};

  const flags = getThirdPartyIntegrationFlags();

  (Object.keys(flags) as IntegrationFlag[]).forEach(key => {
    if (typeof window[key] !== 'boolean') {
      window[key] = flags[key]!;
    }
  });

  return flags;
}

export function isThirdPartyIntegration() {
  const flags = getThirdPartyIntegrationFlags();

  return (Object.keys(flags) as IntegrationFlag[]).some(key => flags[key]);
}
