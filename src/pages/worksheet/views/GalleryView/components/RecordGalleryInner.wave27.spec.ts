import type { ComponentType } from 'react';
import type { SpecHarness } from '../../../../../../scripts/spec-harness';

process.env['NODE_ENV'] = 'development';
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const { test }: typeof import('node:test') = require('node:test');
const { EventEmitter }: typeof import('node:events') = require('node:events');
const { act, createElement: h }: typeof import('react') = require('react');
const { createRoot }: typeof import('react-dom/client') = require('react-dom/client');
const { Window }: typeof import('happy-dom') = require('happy-dom');
const { deferred, transformFileSync }: SpecHarness = require('../../../../../../scripts/spec-harness.ts');

type Row = { rowid: string; title: string };
type GalleryAction = { type: 'CHANGE_GALLERY_VIEW_DATA'; list: Row[] } | { type: 'NAV_GROUP_COUNT' };
type MutateGallery = (
  dispatch: (action: GalleryAction) => void,
  getState: () => { sheet: { galleryview: { gallery: Row[] } } },
) => void;
type Detail = { resultCode: number; isViewData: boolean; rowData: string };
type DetailArgs = { worksheetId: string; viewId: string; rowId: string };

test('record refreshes dispatch only while the originating gallery and request are current', async t => {
  const browser = new Window();
  const host = browser.document.createElement('div');
  browser.document.body.append(host);
  Object.assign(globalThis, { window: browser, document: browser.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = createRoot(host as unknown as Parameters<typeof createRoot>[0]);
  t.after(async () => {
    await act(() => root.unmount());
    await browser.happyDOM.close();
  });

  const emitter = new EventEmitter();
  const requests: Array<DetailArgs & ReturnType<typeof deferred<Detail>>> = [];
  const stubs: Record<string, unknown> = {
    'ming-ui': { LoadDiv: () => null, ScrollView: 'div' },
    'src/api/worksheet': {
      getRowDetail: (args: DetailArgs) => {
        const request = deferred<Detail>();
        requests.push({ ...args, ...request });
        return request.promise;
      },
    },
    'src/pages/worksheet/common/ViewConfig/utils': { getCoverStyle: () => ({}) },
    'src/pages/worksheet/components/WorksheetTable/components/NoRecords': () => null,
    'src/utils/common': { emitter },
    'src/utils/control': { getAdvanceSetting: () => ({}) },
    'src/utils/project': {},
    'src/utils/record': {},
    'src/utils/filter': {},
    'src/utils/worksheet': {},
    '../../components/ViewEmpty': () => null,
    '../hooks/useGalleryFetchEffect': { useGalleryFetchEffect: () => {} },
    '../RecordInfoForGallery': () => null,
    '../util': { getWidth: () => 200 },
    './GalleryContent': () => null,
    './navFilter': { getNavGroupCount: () => ({ type: 'NAV_GROUP_COUNT' }) },
    './util': {},
  };
  function load<T>(file: string): T {
    const code = transformFileSync(`${__dirname}/${file}`)?.code;
    assert.ok(code);
    const exportsObject = {};
    new Function('require', 'exports', 'safeParse', code)(
      (name: string) => stubs[name] ?? require(name),
      exportsObject,
      JSON.parse,
    );
    return exportsObject as T;
  }
  const { updateRow, deleteRow } = load<{
    updateRow(row: Row, group?: string): MutateGallery;
    deleteRow(id: string, group?: string): MutateGallery;
  }>('../../../redux/actions/galleryview.ts');

  let gallery: Row[] = [];
  const actions: GalleryAction[] = [];
  const dispatch = (action: GalleryAction) => {
    actions.push(action);
    if (action.type === 'CHANGE_GALLERY_VIEW_DATA') gallery = action.list;
  };
  const getState = () => ({ sheet: { galleryview: { gallery } } });
  const props = (viewId: string, worksheetId: string) => ({
    worksheetId,
    base: { viewId, worksheetId },
    galleryview: { gallery },
    updateRow: (row: Row, key?: string) => updateRow(row, key)(dispatch, getState),
    deleteRow: (id: string, key?: string) => deleteRow(id, key)(dispatch, getState),
  });
  const { default: Gallery } = load<{ default: ComponentType<ReturnType<typeof props>> }>('RecordGalleryInner.tsx');
  const render = (viewId: string, rowid: string, worksheetId = 'sheet') => {
    gallery = [{ rowid, title: rowid }];
    return act(() => root.render(h(Gallery, props(viewId, worksheetId))));
  };
  const reload = (recordId: string, worksheetId = 'sheet') =>
    act(() => {
      emitter.emit('RELOAD_RECORD_INFO', { recordId, worksheetId });
    });
  const finish = (index: number, rowid: string, title: string, isViewData = true) =>
    act(async () => {
      const request = requests[index];
      assert.ok(request);
      request.resolve({ resultCode: 1, isViewData, rowData: JSON.stringify({ rowid, title }) });
    });

  await render('A', 'old-A');
  await reload('old-A');
  await reload('old-A');
  await render('B', 'B-row');
  await reload('B-row');
  assert.deepEqual(
    requests.map(({ viewId }) => viewId),
    ['A', 'A', 'B'],
  );
  await finish(2, 'B-row', 'fresh B');
  assert.deepEqual(gallery, [{ rowid: 'B-row', title: 'fresh B' }]);
  actions.length = 0;
  await finish(1, 'B-row', 'stale removal', false);
  await finish(0, 'old-A', 'stale insertion');
  assert.deepEqual(
    gallery.map(row => row.rowid),
    ['B-row'],
  );
  assert.deepEqual(actions, []);

  await reload('B-row');
  await reload('B-row');
  await finish(4, 'B-row', 'latest B');
  await finish(3, 'B-row', 'older B');
  assert.deepEqual(gallery, [{ rowid: 'B-row', title: 'latest B' }]);

  await reload('B-row');
  await render('B', 'other-row', 'other-sheet');
  actions.length = 0;
  await finish(5, 'B-row', 'other worksheet');
  assert.deepEqual(actions, []);

  await reload('other-row', 'other-sheet');
  await act(() => root.render(null));
  await finish(6, 'other-row', 'after unmount');
  assert.deepEqual(actions, []);
  assert.equal(emitter.listenerCount('RELOAD_RECORD_INFO'), 0);
});
