import { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import variableApi from 'src/api/variable';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import GlobalVarTable from 'src/pages/Admin/app/globalVariable/components/GlobalVarTable';
import VarAddOrEditModal from 'src/pages/Admin/app/globalVariable/components/VarAddOrEditModal';
import { REFRESH_TYPE } from 'src/pages/Admin/app/globalVariable/constant';
import { isAppSandboxInProduction } from 'src/utils/domain/app/sandbox';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import AppSettingHeader from '../AppSettingHeader';
import './index.less';

const tabInfos = [
  { label: _l('应用'), value: 'app' },
  { label: _l('组织'), value: 'project' },
];

type GlobalVariable = { id: string; name: string; [key: string]: any };

export default function AppGlobalVariable(props: { projectId?: string | undefined; appId: string; sandboxStatus?: any }) {
  const { projectId, appId } = props;
  const readonly = isAppSandboxInProduction(props.sandboxStatus);
  const [currentTab, setCurrentTab] = useState('app');
  const [loading, setLoading] = useState(true);
  const [keyWord, setKeyWord] = useState('');
  const [addOrEditVar, setAddOrEditVar] = useState<{ visible: boolean; isEdit?: boolean }>({ visible: false, isEdit: false });
  const [defaultFormValue, setDefaultFormValue] = useState({});
  const [varList, setVarList] = useState<GlobalVariable[]>([]);
  const [activeId, setActiveId] = useState('');
  const featureType = getFeatureStatus(projectId, VersionProductType.globalVariable);

  useEffect(() => {
    setLoading(true);
    variableApi.gets({ sourceId: appId, sourceType: currentTab === 'project' ? 11 : 1 }).then(res => {
      setLoading(false);
      if (res.resultCode === 1) {
        setVarList(res.variables);
      } else {
        setVarList([]);
      }
    });
  }, [currentTab]);

  const onRefreshVarList = (type: string, updateItem: GlobalVariable) => {
    let list = [];

    if (type === REFRESH_TYPE.ADD) {
      list = varList.concat([updateItem]);
      setVarList(list);
    } else if (type === REFRESH_TYPE.UPDATE) {
      list = varList.map(item => {
        return item.id === updateItem.id ? updateItem : item;
      });
      setVarList(list);
    } else {
      list = varList.filter(item => item.id !== updateItem.id);
      setVarList(list);
    }
  };

  return (
    <div className="appGlobalVarWrapper">
      <AppSettingHeader
        title={_l('全局变量')}
        showSearch={true}
        addBtnName={readonly ? undefined : _l('应用变量')}
        needUpgrade={featureType === '2'}
        link="https://help.mingdao.com/workflow/node-update-global-variables"
        description={_l('使用全局变量实现组织内数据的共享与传递')}
        handleSearch={_.debounce(value => {
          setKeyWord(value);
        }, 500)}
        handleAdd={() => {
          featureType === '2'
            ? buriedUpgradeVersionDialog(projectId, VersionProductType.globalVariable)
            : setAddOrEditVar({ visible: true, isEdit: false });
        }}
      />
      <div className="tabWrap">
        {tabInfos.map((item, index) => (
          <div
            key={index}
            className={cx('tabItem Hand', { active: item.value === currentTab })}
            onClick={() => setCurrentTab(item.value)}
          >
            {item.label}
          </div>
        ))}
      </div>
      <div className="flex">
        <GlobalVarTable
          data={varList.filter(item => item.name.indexOf(keyWord) > -1)}
          readOnly={currentTab === 'project'}
          hideDelete={readonly}
          loading={loading}
          onRefreshVarList={onRefreshVarList}
          emptyText={keyWord ? _l('暂无搜索结果') : _l('暂无全局变量')}
          onAdd={(name: string) => {
            setAddOrEditVar({ visible: true, isEdit: false });
            setDefaultFormValue({ name });
          }}
          onEdit={(detailData: GlobalVariable) => {
            setActiveId(detailData.id);
            setAddOrEditVar({ visible: true, isEdit: true });
            setDefaultFormValue(detailData);
          }}
          activeId={activeId}
          setActiveId={setActiveId}
          projectId={projectId}
          emptyNoBorder={true}
        />
      </div>

      {addOrEditVar.visible && (
        <VarAddOrEditModal
          visible={addOrEditVar.visible}
          isEdit={addOrEditVar.isEdit}
          onClose={() => {
            setAddOrEditVar({ visible: false });
            setDefaultFormValue({});
            setActiveId('');
          }}
          projectId={projectId}
          appId={appId}
          defaultFormValue={defaultFormValue}
          onRefreshVarList={currentTab === 'app' ? onRefreshVarList : () => {}}
        />
      )}
    </div>
  );
}
