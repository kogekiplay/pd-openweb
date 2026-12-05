const { parse }: typeof import('@babel/parser') = require('@babel/parser');

function matchesFallback(key: string, value: string): boolean {
  // _l ignores an empty translation. Deletion must also leave the property absent on the prototype.
  if (Object.hasOwn(Object.prototype, key)) return false;
  if (value === '' || value === key) return true;

  // Parameter replacements and context suffix handling precede backslash removal.
  // If neither string has a numbered token, those earlier operations cannot change either string.
  return !/%\d/.test(key) && !/%\d/.test(value) && key.replace(/\\/g, '') === value.replace(/\\/g, '');
}

function pruneLocaleTranslations(source: string): string {
  // Upstream can emit either a JSON-shaped object or a minified JS object literal.
  const { body, directives } = parse(source, { sourceType: 'script' }).program;
  const statement = body[0];
  if (directives.length || body.length !== 1 || statement?.type !== 'VariableDeclaration') return source;

  const declaration = statement.declarations[0];
  if (
    statement.kind !== 'var' ||
    statement.declarations.length !== 1 ||
    declaration?.id.type !== 'Identifier' ||
    declaration.id.name !== 'translations' ||
    declaration.init?.type !== 'ObjectExpression'
  ) {
    return source;
  }

  const table = declaration.init;
  const keys = new Set<string>();
  const retained: string[] = [];
  for (const property of table.properties) {
    if (property.type !== 'ObjectProperty' || property.computed || property.shorthand) return source;

    const { key, value } = property;
    if (key.type !== 'Identifier' && key.type !== 'StringLiteral' && key.type !== 'NumericLiteral') return source;
    const name = key.type === 'Identifier' ? key.name : String(key.value);
    // Duplicates and custom prototypes can change which entry is visible after deletion.
    if (name === '__proto__' || keys.has(name)) return source;
    keys.add(name);

    if (value.type !== 'StringLiteral' || !matchesFallback(name, value.value)) {
      retained.push(source.slice(property.start, property.end));
    }
  }

  if (retained.length === keys.size) return source;
  return source.slice(0, table.start + 1) + retained.join(',') + source.slice(table.end - 1);
}

module.exports = { pruneLocaleTranslations };
