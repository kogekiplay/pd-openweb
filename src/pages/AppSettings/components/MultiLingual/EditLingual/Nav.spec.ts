import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const navPath = path.resolve(
  process.cwd(),
  'src/pages/AppSettings/components/MultiLingual/EditLingual/Nav.tsx',
);
const contentPath = path.resolve(
  process.cwd(),
  'src/pages/AppSettings/components/MultiLingual/EditLingual/Content.tsx',
);
const portalPath = path.resolve(
  process.cwd(),
  'src/pages/AppSettings/components/MultiLingual/EditLingual/ExternalPortal.tsx',
);
const subsectionPath = path.resolve(
  process.cwd(),
  'src/pages/AppSettings/components/MultiLingual/EditLingual/customPage/CustomPageSubsection.tsx',
);

test('MultiLingual Nav and Content wire ExternalPortal and CustomPageSubsection entries', () => {
  const navSource = fs.readFileSync(navPath, 'utf8');
  const contentSource = fs.readFileSync(contentPath, 'utf8');
  const portalSource = fs.readFileSync(portalPath, 'utf8');
  const subsectionSource = fs.readFileSync(subsectionPath, 'utf8');

  assert.match(navSource, /type:\s*'pageSubsection'/);
  assert.match(navSource, /type:\s*'externalPortal'/);
  assert.match(navSource, /isExternalPortalEnabled/);

  assert.match(contentSource, /pageSubsection:\s*CustomPageSubsection/);
  assert.match(contentSource, /externalPortal:\s*ExternalPortal/);

  assert.match(portalSource, /portalName/);
  assert.match(portalSource, /portalTitle/);
  assert.match(portalSource, /userAgreement/);
  assert.match(portalSource, /privacyTerms/);

  assert.match(subsectionSource, /\[12,\s*'subsection'\]\.includes\(c\.type\)/);
});
