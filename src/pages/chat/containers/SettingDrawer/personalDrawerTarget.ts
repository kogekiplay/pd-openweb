export function getPersonalDrawerTarget(href: string | undefined, personalUrl: string) {
  if (!href) return undefined;
  try {
    const personal = new URL(personalUrl);
    const target = new URL(href, personal);
    const trim = (value: string) => value.replace(/\/+$/, '');
    if (personal.origin !== target.origin || trim(personal.pathname) !== trim(target.pathname)) return undefined;
    switch (target.searchParams.get('type')) {
      case 'enterprise':
        return 'enterprise';
      case 'authorizedApp':
        return 'authorizedApp';
      case 'pat':
      case 'personalAccessToken':
        return 'pat';
      default:
        return undefined;
    }
  } catch {
    return undefined;
  }
}

export type PersonalDrawerTarget = NonNullable<ReturnType<typeof getPersonalDrawerTarget>>;
