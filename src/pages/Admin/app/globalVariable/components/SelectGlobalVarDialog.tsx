import { useLayoutEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import variableApi from 'src/api/variable';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import GlobalVarTable from './GlobalVarTable';

const SelectVarDialog = styled(Dialog)`
  position: relative;
  .mui-dialog-body {
    padding: 0 !important;
  }
  .selectVarWrapper {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0 var(--space-5);
    .searchCon {
      width: 100%;
      height: 36px;
    }
    .tabWrap {
      display: flex;
      border-bottom: 1px solid var(--color-border-secondary);
      .tabItem {
        padding: 0 var(--space-5);
        height: 48px;
        line-height: 48px;
        font-size: var(--font-md);
        font-weight: 600;
        &:last-child {
          margin-left: var(--space-8);
        }
        &.active {
          border-bottom: 3px solid var(--color-primary);
          color: var(--color-primary-text);
        }
      }
    }
  }
`;

const tabInfos = [
  { label: _l('应用'), value: 'app' },
  { label: _l('组织'), value: 'project' },
];

type VariableOption = { name: string; controlType: number; allowEdit: number; [key: string]: any };
type SelectGlobalVarProps = {
  projectId?: string | undefined;
  appId?: string | undefined;
  filterTypes?: number[] | undefined;
  filterNoEdit?: boolean | undefined;
  onOk: (value: VariableOption) => void;
  onClose?: () => void;
};

function SelectGlobalVar(props: SelectGlobalVarProps) {
  const { onOk, onClose, projectId, appId, filterTypes = [], filterNoEdit = false } = props;
  const [keyWord, setKeyWord] = useState('');
  const [currentTab, setCurrentTab] = useState(appId ? 'app' : 'project');
  const [loading, setLoading] = useState(false);
  const [varList, setVarList] = useState<VariableOption[]>([]);
  const [selectedVar, setSelectedVar] = useState<VariableOption>();
  const sourceId = appId || projectId;
  const sourceType = !appId ? 0 : currentTab === 'project' ? 11 : 1;

  useLayoutEffect(() => {
    let active = true;
    setSelectedVar(undefined);
    setVarList([]);
    setLoading(true);
    variableApi.gets({ sourceId, sourceType }).then(
      res => {
        if (!active) return;
        setLoading(false);
        setVarList(res.resultCode === 1 ? res.variables : []);
      },
      () => {
        if (active) setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [sourceId, sourceType, currentTab]);

  return (
    <SelectVarDialog
      visible
      type="fixed"
      width={800}
      title={_l('选择全局变量')}
      okDisabled={!selectedVar}
      onOk={() => {
        if (!selectedVar) return;
        onOk(selectedVar);
        onClose!();
      }}
      onCancel={() => {
        onClose!();
      }}
    >
      <div className="selectVarWrapper">
        <SearchInput
          className="searchCon"
          placeholder={_l('搜索变量名称')}
          onChange={_.debounce(value => {
            setKeyWord(value);
          }, 500)}
        />
        <div className="tabWrap">
          {tabInfos
            .filter(o => appId || (!appId && o.value === 'project'))
            .map((item, index) => (
              <div
                key={index}
                className={cx('tabItem Hand', { active: item.value === currentTab })}
                onClick={() => setCurrentTab(item.value)}
              >
                {item.label}
              </div>
            ))}
        </div>
        <div className="flex overflowHidden">
          <GlobalVarTable
            key={JSON.stringify([sourceId, sourceType])}
            data={varList.filter(
              item =>
                item.name.toLocaleLowerCase().indexOf(keyWord.toLocaleLowerCase()) > -1 &&
                (!filterTypes.length || _.includes(filterTypes, item.controlType)) &&
                (item.allowEdit === 1 || !filterNoEdit),
            )}
            readOnly={true}
            allowSelected={true}
            onSelect={(varObj: VariableOption) => setSelectedVar(varObj)}
            loading={loading}
            emptyText={keyWord ? _l('暂无搜索结果') : _l('暂无全局变量')}
            emptyNoBorder={true}
          />
        </div>
      </div>
    </SelectVarDialog>
  );
}

export default (props: SelectGlobalVarProps) => FunctionWrap(SelectGlobalVar, { ...props });
