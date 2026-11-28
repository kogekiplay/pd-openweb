(() => {
  const assert: typeof import('node:assert/strict') = require('node:assert/strict');
  const fs: typeof import('node:fs') = require('node:fs');
  const path: typeof import('node:path') = require('node:path');
  const { transformFileSync }: import('../../../../../../scripts/spec-harness').SpecHarness = require('../../../../../../scripts/spec-harness.ts');

  interface HelperExports {
    MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT: number;
    nextRelationSearchRequestId: (tracker: { loadRequestId: number }) => number;
    invalidateRelationSearchRequests: (tracker: { loadRequestId: number }) => number;
    isCurrentRelationSearchRequest: (tracker: { loadRequestId: number }, requestId: number) => boolean;
    resolveRelationSearchPagePlan: <T extends { rowid?: string }>(params: {
      existingRecords: T[];
      responseRecords: T[];
      pageIndex: number;
      loadedCount: number;
      responseCount: number;
      isListStyle: boolean;
      maxListCount?: number;
    }) => {
      newRecords: T[];
      nextLoadedCount: number;
      shouldContinueLoading: boolean;
      showLoadMore: boolean;
    };
    resolveRelationSearchErrorState: (params: {
      failedPageIndex: number;
      failedKeywords?: string;
      loadedCount: number;
      existingRecordCount: number;
    }) => {
      loading: false;
      isLoadingMore: false;
      loadError: true;
      failedPageIndex: number;
      failedKeywords: string;
      failedLoadedCount: number;
      showLoadMore: boolean;
    };
    resolveMobileRelationSearchDisplayMode: (
      control: {
        sourceControlType?: number | undefined;
        enumDefault?: number | undefined;
        advancedSetting?: Record<string, unknown> | undefined;
      },
      isDialog: boolean,
    ) => {
      isConfiguredTable: boolean;
      isMultipleCard: boolean;
      isMultipleCardStyle: boolean;
      isMultipleListStyle: boolean;
      isMultipleTableStyle: boolean;
      useConfiguredRenderer: boolean;
      useConfiguredTableLoadingPosition: boolean;
    };
  }

  function loadHelper(): HelperExports {
    const compiled = transformFileSync(path.join(__dirname, 'relationSearchHelper.ts'), {
      babelrc: false,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
    });
    assert.ok(compiled?.code);
    const mod: { exports: Partial<HelperExports> } = { exports: {} };
    new Function('module', 'exports', 'require', compiled.code)(mod, mod.exports, require);
    return mod.exports as HelperExports;
  }

  const helper = loadHelper();

  // Request generation isolation (P1-18)
  const tracker = { loadRequestId: 0 };
  const req1 = helper.nextRelationSearchRequestId(tracker);
  assert.equal(req1, 1);
  assert.equal(helper.isCurrentRelationSearchRequest(tracker, req1), true);

  const req2 = helper.nextRelationSearchRequestId(tracker);
  assert.equal(req2, 2);
  assert.equal(helper.isCurrentRelationSearchRequest(tracker, req1), false);
  assert.equal(helper.isCurrentRelationSearchRequest(tracker, req2), true);

  helper.invalidateRelationSearchRequests(tracker);
  assert.equal(helper.isCurrentRelationSearchRequest(tracker, req2), false);

  // Configurable table / card / list mode resolution (P1-17)
  const tableMode = helper.resolveMobileRelationSearchDisplayMode(
    { sourceControlType: 2, enumDefault: 2, advancedSetting: { h5showtype: '3' } },
    false,
  );
  assert.equal(tableMode.isConfiguredTable, true);
  assert.equal(tableMode.isMultipleTableStyle, true);
  assert.equal(tableMode.useConfiguredRenderer, true);
  assert.equal(tableMode.useConfiguredTableLoadingPosition, true);

  const listMode = helper.resolveMobileRelationSearchDisplayMode(
    { sourceControlType: 2, enumDefault: 2, advancedSetting: { h5showtype: '1' } },
    true,
  );
  assert.equal(listMode.isMultipleListStyle, true);
  assert.equal(listMode.useConfiguredTableLoadingPosition, false);

  const cardMode = helper.resolveMobileRelationSearchDisplayMode(
    { sourceControlType: 1, enumDefault: 2, advancedSetting: { showtype: '1' } },
    false,
  );
  assert.equal(cardMode.isMultipleCard, true);
  assert.equal(cardMode.isMultipleCardStyle, true);
  assert.equal(cardMode.useConfiguredRenderer, true);

  // List mode 1,000-row cap stops recursion immediately and exits loading
  assert.equal(helper.MOBILE_RELATION_SEARCH_LIST_MAX_LOAD_COUNT, 1000);
  const makeRows = (start: number, len: number) =>
    Array.from({ length: len }, (_, i) => ({ rowid: `row-${start + i}` }));

  let accumulated: Array<{ rowid: string }> = [];
  let loadedCount = 0;
  let pagesFetched = 0;
  for (let page = 1; page <= 10; page++) {
    pagesFetched += 1;
    const plan = helper.resolveRelationSearchPagePlan({
      existingRecords: accumulated,
      responseRecords: makeRows((page - 1) * 200, 200),
      pageIndex: page,
      loadedCount,
      responseCount: 2500,
      isListStyle: true,
    });
    accumulated = plan.newRecords;
    loadedCount = plan.nextLoadedCount;
    if (!plan.shouldContinueLoading) {
      assert.equal(plan.showLoadMore, false);
      break;
    }
  }
  assert.equal(pagesFetched, 5, 'Must stop after reaching 1,000 rows instead of fetching all 2,500');
  assert.equal(accumulated.length, 1000);

  // Error recovery: metadata / page 1 search failure resets loading and preserves failed keywords for retry
  const metaErrorState = helper.resolveRelationSearchErrorState({
    failedPageIndex: 1,
    failedKeywords: 'urgent-order',
    loadedCount: 0,
    existingRecordCount: 0,
  });
  assert.deepEqual(metaErrorState, {
    loading: false,
    isLoadingMore: false,
    loadError: true,
    failedPageIndex: 1,
    failedKeywords: 'urgent-order',
    failedLoadedCount: 0,
    showLoadMore: false,
  });

  // Error recovery: mid-pagination (page 3) failure resets loading, preserves existing records & keywords
  const midPageErrorState = helper.resolveRelationSearchErrorState({
    failedPageIndex: 3,
    failedKeywords: 'alice',
    loadedCount: 400,
    existingRecordCount: 400,
  });
  assert.deepEqual(midPageErrorState, {
    loading: false,
    isLoadingMore: false,
    loadError: true,
    failedPageIndex: 3,
    failedKeywords: 'alice',
    failedLoadedCount: 400,
    showLoadMore: true,
  });

  // Verify RelationSearch/index.tsx guards requests, preserves failed {pageIndex, keywords}, and renders retry inside full-screen Popup
  const componentSource = fs.readFileSync(path.join(__dirname, 'index.tsx'), 'utf8');
  assert.match(componentSource, /resolveRelationSearchPagePlan/);
  assert.match(componentSource, /resolveRelationSearchErrorState/);
  assert.match(componentSource, /failedKeywords:\s*nextKeywords/);
  assert.match(componentSource, /handleRetryLoad = \(\) => loadRecords\(failedPageIndex, failedKeywords, controls, failedLoadedCount\)/);
  assert.match(componentSource, /renderConfiguredContent\(\{ expanded: true, displayType: expandShowType \}\)\}[\s\S]*?handleRetryLoad/);
  assert.match(componentSource, /catch\s*\(error\)\s*\{[\s\S]*?isCurrentRelationSearchRequest/);

  console.log('Mobile RelationSearch helper tests passed');
})();
