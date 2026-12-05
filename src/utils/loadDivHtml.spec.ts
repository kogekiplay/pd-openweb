const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { createElement }: typeof import('react') = require('react');
const { renderToString }: typeof import('react-dom/server') = require('react-dom/server');
require('../../scripts/spec-harness.ts');
const { default: LoadDiv } = require('../ming-ui/components/LoadDiv/index.tsx');
const { loadDivHtml } = require('./loadDivHtml.ts');

assert.equal(loadDivHtml, renderToString(createElement(LoadDiv)));

console.log('Legacy spinner markup matches default LoadDiv exactly');
