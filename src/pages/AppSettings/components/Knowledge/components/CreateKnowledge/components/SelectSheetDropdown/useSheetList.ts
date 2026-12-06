import { useEffect, useMemo } from 'react';
import homeAppAjax from 'src/api/homeApp';
import { getTranslateInfo } from 'src/utils/app';
import { setAllWorksheetList, setWorksheetIsLoaded } from '../../store/actions';

export function useSheetList({ appId, selectedWorksheetList = [], allWorksheetList = [], dispatch }: {
  appId?: string | undefined;
  [key: string]: any;
}) {
  // 如果 store 里已经有数据，直接使用
  const worksheetList = useMemo(() => {
    return allWorksheetList.length ? allWorksheetList : [];
  }, [allWorksheetList]);

  // 请求数据（只在没有缓存时请求）
  useEffect(() => {
    if (!appId) return undefined;
    if (allWorksheetList.length) return undefined; // 已缓存

    let active = true;
    homeAppAjax
      .getWorksheetsByAppId({ appId, type: 0 })
      .then(data => {
        if (!active) return;
        if (!data?.length) {
          setAllWorksheetList(dispatch, []);
          return;
        }

        const list = data.map(item => ({
          worksheetId: item.workSheetId,
          worksheetName: getTranslateInfo(appId, null, item.workSheetId).name || item.workSheetName,
          worksheet: item,
        }));

        setAllWorksheetList(dispatch, list);
      })
      .catch(() => {
        if (active) setAllWorksheetList(dispatch, []);
      })
      .finally(() => {
        if (active) setWorksheetIsLoaded(dispatch, { loaded: true });
      });

    return () => {
      active = false;
    };
  }, [appId, allWorksheetList.length, dispatch]);

  // 过滤掉已选择的工作表
  const availableList = useMemo(
    () =>
      worksheetList.filter(
        (item: { worksheetId: string }) =>
          !selectedWorksheetList.some((selected: { worksheetId: string }) => selected.worksheetId === item.worksheetId),
      ),
    [worksheetList, selectedWorksheetList],
  );

  return {
    list: availableList,
    // worksheetMap,
    isEmpty: !availableList.length,
  };
}
