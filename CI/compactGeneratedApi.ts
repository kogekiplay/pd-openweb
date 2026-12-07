import type { PluginAPI, PluginObject } from '@babel/core';
import type { Identifier, ObjectExpression } from '@babel/types';

// A production-only Babel preprocessing pass. Keeping the original AST locations lets Babel
// compose source maps with its TypeScript and target transforms.
module.exports = function compactGeneratedApi({ types: t }: Pick<PluginAPI, 'types'>): PluginObject {
  function forwardingMethod(property: ObjectExpression['properties'][number]) {
    if (!t.isObjectProperty(property) || property.computed || !t.isFunctionExpression(property.value)) return;
    const { key } = property;
    const name = t.isIdentifier(key) ? key.name : t.isStringLiteral(key) ? key.value : undefined;
    if (typeof name !== 'string' || name === '__proto__' || !/^[\w$]+$/.test(name)) return;
    const fn = property.value;
    const [args, options] = fn.params;
    if (
      fn.id ||
      fn.async ||
      fn.generator ||
      fn.params.length !== 2 ||
      !t.isIdentifier(args, { name: 'args' }) ||
      !t.isAssignmentPattern(options) ||
      !t.isIdentifier(options.left, { name: 'options' }) ||
      !t.isObjectExpression(options.right) ||
      options.right.properties.length ||
      fn.body.directives.length ||
      fn.body.body.length !== 1
    )
      return;
    const [statement] = fn.body.body;
    if (!t.isReturnStatement(statement) || !t.isCallExpression(statement.argument)) return;
    const call = statement.argument;
    const [controller, action, argsRef, optionsRef] = call.arguments;
    if (
      !t.isIdentifier(call.callee, { name: 'mdyAPI' }) ||
      call.arguments.length !== 4 ||
      !t.isStringLiteral(controller) ||
      !t.isStringLiteral(action) ||
      !t.isIdentifier(argsRef, { name: 'args' }) ||
      !t.isIdentifier(optionsRef, { name: 'options' })
    )
      return;
    return { name, controller: controller.value, action: action.value };
  }

  type Endpoint = NonNullable<ReturnType<typeof forwardingMethod>>;
  function hasDerivedAction({ name, action }: Endpoint) {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) && action === name.charAt(0).toUpperCase() + name.slice(1);
  }

  return {
    name: 'compact-generated-api',
    visitor: {
      Program(program, { filename }) {
        if (!filename || !/[\\/]src[\\/](?:.*[\\/])?api[\\/]/i.test(filename) || program.scope.getBinding('mdyAPI'))
          return;
        const declaration = program.node.body.find(statement => t.isExportDefaultDeclaration(statement))?.declaration;
        if (!t.isObjectExpression(declaration)) return;
        let factory: Identifier | undefined;
        const properties = declaration.properties;
        const compacted: ObjectExpression['properties'] = [];
        function addGroup(endpoints: Endpoint[], start: number, deriveActions: boolean) {
          const first = endpoints[0];
          const property = properties[start];
          if (!first || !property) return;
          const pairs = deriveActions
            ? t.callExpression(
                t.memberExpression(t.arrayExpression(endpoints.map(({ name }) => t.stringLiteral(name))), t.identifier('flatMap')),
                [t.arrowFunctionExpression([t.identifier('name')], t.arrayExpression([
                  t.identifier('name'),
                  t.binaryExpression('+',
                    t.callExpression(t.memberExpression(t.memberExpression(t.identifier('name'), t.numericLiteral(0), true),
                      t.identifier('toUpperCase')), []),
                    t.callExpression(t.memberExpression(t.identifier('name'), t.identifier('slice')), [t.numericLiteral(1)]),
                  ),
                ]))],
              )
            : t.arrayExpression(endpoints.flatMap(({ name, action }) => [t.stringLiteral(name), t.stringLiteral(action)]));
          factory ??= program.scope.generateUidIdentifier('createGeneratedApiMethods');
          const spread = t.spreadElement(t.callExpression(t.cloneNode(factory), [t.stringLiteral(first.controller), pairs]));
          spread.loc = property.loc;
          compacted.push(spread);
        }

        for (let index = 0; index < properties.length;) {
          const first = forwardingMethod(properties[index]);
          if (!first) {
            compacted.push(properties[index++]);
            continue;
          }
          const start = index++;
          const endpoints = [first];
          while (index < properties.length) {
            const next = forwardingMethod(properties[index]);
            if (next?.controller !== first.controller) break;
            endpoints.push(next);
            index += 1;
          }
          if (index === start + 1) {
            compacted.push(properties[start]);
            continue;
          }
          let pairedStart = 0;
          for (let offset = 0; offset < endpoints.length;) {
            if (!hasDerivedAction(endpoints[offset]!)) {
              offset += 1;
              continue;
            }
            const runStart = offset++;
            while (offset < endpoints.length && hasDerivedAction(endpoints[offset]!)) offset += 1;
            if (offset - runStart < 8) continue;
            addGroup(endpoints.slice(pairedStart, runStart), start + pairedStart, false);
            addGroup(endpoints.slice(runStart, offset), start + runStart, true);
            pairedStart = offset;
          }
          addGroup(endpoints.slice(pairedStart), start + pairedStart, false);
        }
        if (!factory) return;
        declaration.properties = compacted;
        program.unshiftContainer(
          'body',
          t.importDeclaration(
            [t.importSpecifier(factory, t.identifier('createGeneratedApiMethods'))],
            t.stringLiteral('src/common/globalRequestTypes'),
          ),
        );
      },
    },
  };
};
