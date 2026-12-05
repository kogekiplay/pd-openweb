export function formatLangValue(value: string, args: unknown[] = []) {
  let content = value;

  if (args.length > 0) {
    for (let i = 0; i < args.length; i++) {
      // Native replace also accepts callbacks; keep that protocol without claiming the raw argument's type.
      const next: unknown = Reflect.apply(String.prototype.replace, content, [new RegExp(`%${i}`, 'g'), args[i]]);
      if (typeof next !== 'string') throw new TypeError('Language substitution did not return text');
      content = next;
    }
  } else if (/.*%\d{5}/.test(content)) {
    content = content.replace(/%\d{5}$/, '');
  }

  return content.replace(/\\/g, '');
}

export function translateWithHost(key: string, ...args: unknown[]): string {
  if (typeof _l !== 'function') return formatLangValue(key, args);

  const result: unknown = Reflect.apply(_l, undefined, [key, ...args]);
  if (typeof result !== 'string') throw new TypeError('Translation did not return text');
  return result;
}

type Translate = typeof translateWithHost;
let translate = translateWithHost;

export function getLang(key: string, ...args: unknown[]): string {
  return translate(key, ...args);
}

// Standalone callers supply their own locale for the duration of one synchronous evaluation.
export function withFormulaTranslation<Result>(translation: Translate, run: () => Result): Result {
  const previous = translate;
  translate = translation;
  try {
    return run();
  } finally {
    translate = previous;
  }
}
