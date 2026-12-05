export function installUrlCanParse(URLConstructor: typeof URL = URL) {
  if (typeof URLConstructor.canParse === 'function') return;

  Object.defineProperty(URLConstructor, 'canParse', {
    configurable: true,
    writable: true,
    value: function canParse(url: string | URL, base: string | URL | undefined = undefined): boolean {
      if (arguments.length === 0) throw new TypeError('URL.canParse requires a URL');

      // Web IDL converts both inputs before parsing. Conversion errors must still propagate.
      const input = `${url}`;
      const baseUrl = base === undefined ? undefined : `${base}`;
      try {
        new URLConstructor(input, baseUrl);
        return true;
      } catch {
        return false;
      }
    },
  });
}
