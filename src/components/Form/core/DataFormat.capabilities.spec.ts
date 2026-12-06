const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const path: typeof import('node:path') = require('node:path');
const { transformFileSync }: import('../../../../scripts/spec-harness').SpecHarness = require('../../../../scripts/spec-harness.ts');

interface FormulaControl {
  type: number;
  controlId?: string;
  dataSource?: string;
  value?: string;
  relationControls?: FormulaControl[];
}

interface FormatCapabilities {
  default: new (options: object) => object;
  needsDataFormatPreparation(controls: FormulaControl[]): boolean;
  prepareDataFormat(controls: FormulaControl[]): Promise<void> | undefined;
}

interface FormulaEvaluator {
  parseNewFormula(data: FormulaControl[], formula: FormulaControl): { result?: number | null; columnIsUndefined?: boolean };
}

const modules = new Map<string, object>();
const requests: string[] = [];
let failFormula = true;
let parserLoads = 0;
let phoneLoads = 0;
let failPhone = true;
const round = (_control: FormulaControl, value: number) => Number(value).toFixed(2);
function loadFile(name: string): object {
  const cached = modules.get(name);
  if (cached) return cached;
  const compiled = transformFileSync(path.join(__dirname, name), {
    plugins: ['@babel/plugin-transform-dynamic-import', '@babel/plugin-transform-modules-commonjs'],
  });
  assert.ok(compiled?.code);
  const moduleFixture = { exports: {} };
  function resolve(request: string) {
    switch (request) {
      case 'lodash':
      case 'moment':
        return require(request);
      case 'hot-formula-parser':
        parserLoads++;
        return require(request);
      case './formUtils':
        return loadFile('formUtils/index.ts');
      case 'ming-ui/components/PhoneNumberInput/util':
        requests.push('phone');
        if (failPhone) throw new Error('phone chunk unavailable');
        phoneLoads++;
        return {
          getDefaultCode: () => '+86',
          telIsValidNumber: (value: string) => require('libphonenumber-js').isValidPhoneNumber(value),
        };
      case './DataFormatBase':
        return loadFile('DataFormatBase.ts');
      case './formUtils/activeFormula':
        requests.push('formula');
        if (failFormula) throw new Error('formula chunk unavailable');
        return loadFile('formUtils/activeFormula.ts');
      case './newFormula':
        return loadFile('formUtils/newFormula.ts');
      case './formUtils/relatedStores':
        requests.push('related');
        return {};
      case './index':
        return { handleDotAndRound: round };
      case 'src/pages/widgetConfig/util/data.js':
        return { formatColumnToText: (control: FormulaControl) => String(control.value ?? '') };
      case 'src/utils/control':
        return { toFixed: (value: number, dot: number) => value.toFixed(dot) };
      case './config':
        return { FROM: {}, SYSTEM_ENUM: [] };
      case 'src/utils/common':
        return { browserIsMobile: () => false };
      default:
        return {};
    }
  }
  new Function('module', 'exports', 'require', compiled.code)(moduleFixture, moduleFixture.exports, resolve);
  modules.set(name, moduleFixture.exports);
  return moduleFixture.exports;
}

async function verify() {
  const { default: Base, needsDataFormatPreparation, prepareDataFormat } = loadFile('DataFormatBase.ts') as FormatCapabilities;
  const text = [{ type: 2, controlId: 'text' }];
  assert.equal(needsDataFormatPreparation(text), false);
  assert.equal(prepareDataFormat(text), undefined);
  assert.equal(parserLoads, 0);
  assert.equal(phoneLoads, 0);
  assert.deepEqual(requests, []);

  const phone = { type: 3, controlId: 'phone', value: '13800138000' };
  assert.equal(needsDataFormatPreparation([phone]), true);
  const failedPhone = prepareDataFormat([phone]);
  assert.ok(failedPhone);
  await assert.rejects(failedPhone, /phone chunk unavailable/);
  assert.equal(needsDataFormatPreparation([phone]), true);
  assert.equal(phoneLoads, 0);
  failPhone = false;
  const relationControls: FormulaControl[] = [phone];
  const childTable = { type: 34, relationControls };
  relationControls.push(childTable);
  assert.equal(needsDataFormatPreparation([childTable]), true);
  await prepareDataFormat([childTable]);
  assert.equal(needsDataFormatPreparation([childTable]), false);
  assert.equal(phoneLoads, 1);
  assert.equal(parserLoads, 0);
  assert.deepEqual(requests.splice(0), ['phone', 'phone', 'related']);

  const formula = { type: 31, controlId: 'formula', dataSource: '$number$+1' };
  assert.equal(needsDataFormatPreparation([formula]), true);
  const failed = prepareDataFormat([formula]);
  assert.ok(failed);
  await assert.rejects(failed, /formula chunk unavailable/);
  assert.equal(parserLoads, 0);
  failFormula = false;
  await prepareDataFormat([formula]);
  assert.equal(needsDataFormatPreparation([formula]), false);
  assert.equal(parserLoads, 1);
  assert.deepEqual(requests, ['formula', 'formula']);

  const { parseNewFormula } = loadFile('formUtils/activeFormula.ts') as FormulaEvaluator;
  const data = [{ type: 6, controlId: 'number', value: '2.5' }];
  assert.deepEqual(parseNewFormula(data, formula), { result: 3.5 });
  assert.deepEqual(parseNewFormula(data, { ...formula, dataSource: 'cMOD(5, 2)' }), { result: 1 });
  assert.deepEqual(parseNewFormula(data, { ...formula, dataSource: '$empty$+1' }), { columnIsUndefined: true });
  assert.deepEqual(parseNewFormula(data, { ...formula, dataSource: '1/0' }), { result: null });

  assert.equal(needsDataFormatPreparation([{ type: 34, relationControls: [formula] }]), false);
  await prepareDataFormat([{ type: 34, relationControls: [formula] }]);
  assert.equal(needsDataFormatPreparation([{ type: 29 }]), false);
  assert.equal(parserLoads, 1);
  assert.deepEqual(requests, ['formula', 'formula']);
  const { default: Legacy } = loadFile('DataFormat.ts') as Pick<FormatCapabilities, 'default'>;
  assert.equal(Base, Legacy);
}
void verify();
