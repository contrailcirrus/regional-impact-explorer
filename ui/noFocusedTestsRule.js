const focusedTestFunctions = new Set(['describe', 'it', 'test']);

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow focused tests so the full test suite runs',
    },
    schema: [],
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (
          node.object.type === 'Identifier' &&
          focusedTestFunctions.has(node.object.name) &&
          !node.computed &&
          node.property.type === 'Identifier' &&
          node.property.name === 'only'
        ) {
          context.report({
            node,
            message: 'Remove .only so the full test suite runs.',
          });
        }
      },
    };
  },
};
