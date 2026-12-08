import { useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import update from 'immutability-helper';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Dialog, Dropdown } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';
import homeAppAjax from 'src/api/homeApp';

// disabled / filter 在渲染处被解构，但两个条目都没有提供 —— 保持行为不变，
// 显式声明为可选，避免把「永远读到 undefined」伪装成正常字段访问。
interface WorksheetOption { text?: string | undefined; value?: string | undefined }

const Config: { text: string; key: 'app' | 'sheet'; disabled?: boolean; filter?: (item: WorksheetOption) => boolean }[] = [
  {
    text: _l('应用'),
    key: 'app',
  },
  {
    text: _l('工作表'),
    key: 'sheet',
  },
];

const idContrast = {
  app: 'appId',
  sheet: 'sheetId',
} as const;

const SelectSheetWrap = styled.div`
  .footerBtn {
    text-align: right;
    margin-top: var(--space-8);
  }
  .title {
    margin: var(--space-6) 0 6px 0;
  }
  .ming.Dropdown,
  .ming.Menu {
    width: 100%;
    &.disabled {
      background-color: var(--color-background-secondary);
      .Dropdown--input {
        &:hover {
          border-color: var(--color-border-tertiary);
        }
      }
    }
  }
  .ming.Menu {
    max-height: 160px;
  }
`;

interface WorksheetSelection {
  appId?: string | undefined;
  sheetId?: string | undefined;
  appName?: string | undefined;
}
interface SelectWorksheetProps extends WorksheetSelection {
  visible?: boolean | undefined;
  onClose: () => void;
  onOk: { select(value: WorksheetSelection): void }['select'];
  globalSheetInfo?:
    { appId?: string | undefined; projectId?: string | undefined; worksheetId?: string | undefined } | undefined;
}

export default function SelectWorksheetDialog(props: SelectWorksheetProps) {
  const { onClose, onOk, globalSheetInfo = {} } = props;
  const { appId: currentAppId, projectId, worksheetId } = globalSheetInfo;
  const [data, setData] = useSetState<Record<keyof typeof idContrast, WorksheetOption[]>>({ app: [], sheet: [] });
  // 原为 useSetState(true)：react-use 的 useSetState 内部是 Object.assign({}, prev, patch)，
  // 传布尔值时 setLoading(false) 会得到 {}（恒为真值），下面的 `!loading` 永远为 false，
  // 「应用/工作表已删除」提示因此从来不显示。布尔状态必须用 useState。
  const [loading, setLoading] = useState(true);
  const [ids, setIds] = useSetState<WorksheetSelection>({
    appId: currentAppId,
    sheetId: '',
    appName: '',
    ..._.pick(props, ['appId', 'sheetId', 'appName']),
  });
  const { appId, sheetId, appName = '' } = ids;

  const isDelete = (key: keyof typeof idContrast) => {
    const currentData = data[key] || [];
    return ids[idContrast[key]] && !_.find(currentData, da => da.value === ids[idContrast[key]]);
  };

  useEffect(() => {
    appManagementAjax.getAppForManager({ projectId, type: 0 }).then(res => {
      const getFormatApps = () => {
        const currentIndex = _.findIndex(res, item => item.appId === globalSheetInfo.appId);
        // 当前应用排到第一个。原来没找到时补的是 []（下拉里多出一个空选项），
        // 同时 $splice 的起点是 -1，会把列表最后一个应用删掉
        const appList =
          currentIndex > -1 ? [res[currentIndex]!].concat(update(res, { $splice: [[currentIndex, 1]] })) : res;
        if (appList.length < 1) return [];
        return appList.map(({ appName, appId }) =>
          appId === currentAppId
            ? { text: _l('%0  (本应用)', appName), value: appId }
            : { text: appName, value: appId },
        );
      };

      setData({
        app: getFormatApps(),
      });
    });
  }, []);

  useEffect(() => {
    if (!appId) return;
    homeAppAjax.getWorksheetsByAppId({ appId, type: 0 }).then(res => {
      setData({
        sheet: res.map(({ workSheetId: value, workSheetName: text }) =>
          value === worksheetId ? { text: _l('%0  (本表)', text), value } : { text, value },
        ),
      });
      setLoading(false);
    });
  }, [appId]);

  return (
    <Dialog
      width={560}
      visible={true}
      title={<span className="Bold">{_l('选择工作表')}</span>}
      footer={null}
      onCancel={onClose}
    >
      <SelectSheetWrap>
        {Config.map(({ text, key, disabled, filter = item => item as unknown as boolean }) => (
          <div key={key}>
            <div className="title Bold">{text}</div>
            <Dropdown
              value={ids[idContrast[key]] || undefined}
              border
              openSearch
              isAppendToBody
              placeholder={
                isDelete(key) && !loading ? (
                  <span className="Red">{_l('%0已删除', key === 'app' ? '应用' : '工作表')}</span>
                ) : (
                  _l('请选择')
                )
              }
              disabled={disabled}
              data={_.filter(data[key], filter)}
              onChange={value => {
                if (key === 'app') {
                  setIds({
                    appId: value,
                    sheetId: '',
                    appName: _.get(
                      _.find(data.app || [], da => da.value === value),
                      'text',
                    ),
                  });
                } else {
                  setIds({ [idContrast[key]]: value });
                }
              }}
            />
          </div>
        ))}
        <div className="footerBtn">
          <Button type="link" onClick={onClose}>
            {_l('取消')}
          </Button>
          <Button
            type="primary"
            disabled={!sheetId}
            onClick={() => {
              onOk({ sheetId, appId, appName });
              onClose();
            }}
          >
            {_l('确定')}
          </Button>
        </div>
      </SelectSheetWrap>
    </Dialog>
  );
}
