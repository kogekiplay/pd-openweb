import { Fragment, useCallback, useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import { find } from 'lodash';
import styled from 'styled-components';
import { Button, Dialog, Dropdown, Icon, Support } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { useGetApps } from '../../../hooks';
import { SettingItem } from '../../../styled';
import { formatAppsToDropdown } from '../../../util';
import EditOptionList from './EditOptionList';

const DialogFooter = styled.div`
  margin-top: var(--space-6);
  justify-content: space-between;
  .addOptionList {
    cursor: pointer;
    color: var(--color-primary-text);
    &:hover {
      color: var(--color-link-hover);
    }
  }
  .btns {
    .text {
      margin-right: var(--space-6);
    }
  }
`;

type OptionList = {
  name?: string;
  collectionId?: string;
  options?: import('src/utils/controlTypes').ControlOption[];
  colorful?: boolean;
  enableScore?: boolean;
};
type CompleteOptionList = OptionList & {
  name: string;
  options: NonNullable<OptionList['options']>;
  colorful: boolean;
  enableScore: boolean;
};

export default function SelectOptionList(props: {
  globalSheetInfo: { projectId?: string | undefined; appId?: string | undefined };
  onOk: (result: { app: string | undefined; listId: string | undefined; listItem: CompleteOptionList }) => void;
  onCancel: () => void;
}) {
  const { globalSheetInfo, onOk, onCancel } = props;
  const { projectId, appId } = globalSheetInfo;
  const [apps] = useGetApps({ projectId });
  const [visible, setVisible] = useState(false);
  const [{ app, list, listId, listItem }, setInfo] = useSetState<{
    app: string | undefined;
    list: OptionList[];
    listId: string | undefined;
    listItem: OptionList | undefined;
  }>({ app: appId, list: [], listId: '', listItem: {} });

  const getList = useCallback(() => {
    if (!app) return;
    worksheetAjax.getCollectionsByAppId({ appId: app }).then(({ code, data, msg }) => {
      if (code === 1) {
        setInfo({ list: data });
      } else {
        alert(msg);
      }
    });
  }, [app]);

  useEffect(() => {
    getList();
  }, [getList]);

  return (
    <Dialog
      visible
      width={560}
      title={<span className="Bold">{_l('使用选项集')}</span>}
      footer={null}
      onCancel={onCancel}
    >
      <Fragment>
        <div className="hint textTertiary">
          {_l('选项集可以使一组选项在其他工作表中共用。你可以新建选项集或将一个已有的自定义选项转为选项集后再使用。')}
          <Support href="https://help.mingdao.com/worksheet/option-set" type={3} text={_l('帮助')} />
        </div>
        <SettingItem>
          <div className="settingItemTitle">{_l('应用')}</div>
          <Dropdown
            isAppendToBody
            border
            openSearch
            value={app}
            data={formatAppsToDropdown(apps, appId)}
            onChange={value => setInfo({ app: value })}
          />
        </SettingItem>
        <SettingItem>
          <div className="settingItemTitle">{_l('选项集')}</div>
          <Dropdown
            value={listId || undefined}
            isAppendToBody
            border
            openSearch
            data={list.map(({ name, collectionId }) => ({ text: name, value: collectionId }))}
            onChange={value => setInfo({ listId: value, listItem: find(list, item => item.collectionId === value) })}
          />
        </SettingItem>
      </Fragment>
      <DialogFooter className="flexCenter">
        <div className="flexCenter addOptionList Bold" onClick={() => setVisible(true)}>
          <Icon icon="add" className="Font18" />
          {_l('新建选项集')}
        </div>
        <div className="btns flexCenter">
          <div className="text hoverText textTertiary pointer" onClick={onCancel}>
            {_l('取消')}
          </div>
          <Button disabled={!listId} onClick={() => onOk({ app, listId, listItem } as Parameters<typeof onOk>[0])}>
            {_l('确定')}
          </Button>
        </div>
      </DialogFooter>
      {visible && (
        <EditOptionList
          projectId={projectId}
          appId={appId}
          onOk={() => {
            getList();
            setVisible(false);
          }}
          onCancel={() => setVisible(false)}
        />
      )}
    </Dialog>
  );
}
