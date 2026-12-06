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
        for (let index = 0; index < properties.length;) {
          const first = forwardingMethod(properties[index]);
          if (!first) {
            compacted.push(properties[index++]);
            continue;
          }
          const start = index++;
          const endpoints = [t.stringLiteral(first.name), t.stringLiteral(first.action)];
          while (index < properties.length) {
            const next = forwardingMethod(properties[index]);
            if (next?.controller !== first.controller) break;
            endpoints.push(t.stringLiteral(next.name), t.stringLiteral(next.action));
            index += 1;
          }
          if (index === start + 1) {
            compacted.push(properties[start]);
            continue;
          }
          factory ??= program.scope.generateUidIdentifier('createGeneratedApiMethods');
          const call = t.callExpression(t.cloneNode(factory), [
            t.stringLiteral(first.controller),
            t.arrayExpression(endpoints),
          ]);
          const spread = t.spreadElement(call);
          spread.loc = properties[start].loc;
          compacted.push(spread);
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
