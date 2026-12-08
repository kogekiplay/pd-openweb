import { Fragment, useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, Dropdown, LoadDiv, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { dialogSelectIntegrationApi } from 'ming-ui/functions';
import worksheetAjax from 'src/api/worksheet';
import processAjax from 'src/pages/workflow/api/processVersion';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import SelectAuthAccount from 'src/pages/workflow/WorkflowSettings/Detail/components/SelectAuthAccount';
import { pathCompletion } from 'src/utils/common';
import { getRgbaByColor } from 'src/utils/controlCommon';
import type { FormControl } from 'src/utils/controlTypes';
import DropdownSelectFields from '../../../components/DropdownSelectFields';
import { SettingItem } from '../../../styled';
import { dealRequestControls } from '../../../util/data';
import { transferValue } from '../DynamicDefaultValue/util';
import SearchMapping from './SearchMapping';
import SearchMappingFilter from './SearchMappingFilter';
import SearchParams from './SearchParams';

const SearchMode = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  cursor: pointer;
  ${({ isDelete }) =>
    isDelete
      ? 'border: 1px solid var(--color-error);background: var(--color-error-bg);color: var(--color-error-text);'
      : ''}
  &:hover {
    border-color: var(--color-border-tertiary);
  }
  .apiWrap {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    .iconWrap {
      width: 38px;
      height: 38px;
      margin-right: 10px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: var(--radius-md);
      position: relative;
      svg {
        vertical-align: middle !important;
      }
      img,
      .defaultIcon {
        position: absolute;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        left: -6px;
        top: -4px;
      }
      img {
        border: 1px solid var(--color-background-primary);
      }
      .defaultIcon {
        background: var(--color-background-primary);
        color: var(--color-text-tertiary);
        font-size: var(--font-xs);
        text-align: center;
        line-height: 16px;
        border: 1px solid var(--color-border-primary);
      }
    }
    .iconDesc {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
  }
`;

const AuthWrap = styled.div`
  margin-top: var(--space-4);
  position: relative;
  .authRequired {
    color: var(--color-error-text);
    position: absolute;
    margin-top: 1px;
    left: -6px;
  }
  .actionControlMore {
    width: 36px;
    height: 36px;
    border: 1px solid var(--color-border-tertiary);
    border-left: none;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    color: var(--color-text-secondary);
    font-size: 22px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    &:hover {
      color: var(--color-primary-text) !important;
    }
  }
`;

interface ApiSearchInfo {
  iconColor?: string | undefined;
  iconName?: string | undefined;
  iconUrl?: string | undefined;
  linkName?: string | undefined;
  name?: string | undefined;
  explain?: string | undefined;
  hasAuth?: boolean | undefined;
}
interface BasicInfoProps {
  data?: FormControl | undefined;
  apiInfo?: ApiSearchInfo | undefined;
  onClick?: (() => void) | undefined;
  globalSheetInfo?: object | undefined;
}

function BasicInfo(props: BasicInfoProps) {
  const { data = {}, apiInfo = {}, onClick } = props;
  return (
    <SearchMode onClick={onClick} isDelete={data.dataSource && _.isEmpty(apiInfo)}>
      {data.dataSource ? (
        <div className="apiWrap">
          {_.isEmpty(apiInfo) ? (
            _l('模版已删除')
          ) : (
            <Fragment>
              <div
                className="iconWrap"
                style={{ backgroundColor: getRgbaByColor(apiInfo.iconColor || 'var(--color-text-secondary)', '0.08') }}
              >
                <SvgIcon url={apiInfo.iconName} fill={apiInfo.iconColor} size={28} />
                <Tooltip placement="bottom" title={apiInfo.linkName}>
                  {apiInfo.iconUrl ? (
                    <img src={apiInfo.iconUrl} />
                  ) : (
                    <div className="defaultIcon">
                      <Icon icon="connect" />
                    </div>
                  )}
                </Tooltip>
              </div>
              <div className="iconDesc">
                <span className="flexCenter">
                  <span className="Bold ellipsis">{apiInfo.name}</span>{' '}
                  <Icon icon="launch" className="textTertiary mLeft5 hoverColorPrimary Hand" onClick={e => {
                      e.stopPropagation();
                      window.open(pathCompletion(`/integrationApi/${data.dataSource}`));
                    }} />
                </span>
                {apiInfo.explain && (
                  <Tooltip placement="bottom" title={apiInfo.explain}>
                    <span className="Font12 textTertiary ellipsis">{apiInfo.explain}</span>
                  </Tooltip>
                )}
              </div>
            </Fragment>
          )}
        </div>
      ) : (
        <span className="textTertiary">{_l('请选择')}</span>
      )}
      <Icon icon="arrow-down-border" className="Font14 textTertiary mLeft8" />
    </SearchMode>
  );
}

type ApiControl = Omit<FormControl, 'advancedSetting'> & {
  advancedSetting?: object | undefined;
  filterItems?: unknown[] | undefined;
};
interface ApiSearchProps {
  data?: ApiControl | undefined;
  globalSheetInfo?: { appId?: string | undefined; projectId?: string | undefined } | undefined;
  onChange: { update(data: FormControl): void }['update'];
  status?: { saveIndex?: number | undefined } | undefined;
  fromCustomFilter?: boolean | undefined;
  fromCustom?: boolean | undefined;
  fromCustomEventApi?: boolean | undefined;
  handleFilters?: ((filters: unknown[]) => void) | undefined;
  fromOperationFlow?: boolean | undefined;
  allControls?: FormControl[] | undefined;
  setControls?: ((fields: FormControl[]) => void) | undefined;
}
interface ProcessOption { id: string; name: string; enabled?: boolean | undefined }

export default function ApiSearchConfig(props: ApiSearchProps) {
  const {
    data: control = {},
    globalSheetInfo = {},
    onChange,
    status: { saveIndex } = {},
    fromCustomFilter, // 自定义事件条件
    fromOperationFlow, // 业务封装流程
    allControls = [],
  } = props;
  const data = control as FormControl;
  const requestmap = getAdvanceSetting(data, 'requestmap') || [];
  const responsemap = getAdvanceSetting(data, 'responsemap') || [];
  const { authaccount } = getAdvanceSetting(data);
  const [loading, setLoading] = useState(false);
  const [apiInfo, setApiInfo] = useState<ApiSearchInfo>({});
  const [requestControls, setRequestControls] = useState<FormControl[]>([]);
  const [responseControls, setResponseControls] = useState<FormControl[]>([]);
  const [originResponseControls, setOriginResponseControls] = useState<FormControl[]>([]);
  const [flowList, setList] = useState<{ text: string; value: string }[]>([]);
  const [enabled, setEnabled] = useState(true);
  const newAuthAccount = safeParse(authaccount, 'object');
  const { authId, authIdAccounts, authIdKeywords } = newAuthAccount.authIdAccounts
    ? newAuthAccount
    : { authId: authaccount };

  useEffect(() => {
    if (!data.dataSource) return;
    setLoading(true);

    worksheetAjax
      .getApiControlDetail({ apiTemplateId: data.dataSource, actionType: fromOperationFlow ? 13 : 8 })
      .then(res => {
        const { basicInfo = {}, requestControls = [], responseControls = [], enabled } = res || {};

        if (_.isFunction(props.setControls)) {
          props.setControls(requestControls);
        }

        setEnabled(enabled);
        setApiInfo(basicInfo);
        dealResult(requestControls, responseControls, basicInfo);
        setOriginResponseControls(responseControls);
        setLoading(false);
      });
  }, [data.dataSource]);

  useEffect(() => {
    if (!data.dataSource) {
      setApiInfo({});
      setRequestControls([]);
      setResponseControls([]);
    }
  }, [data.controlId, data.enumDefault2]);

  useEffect(() => {
    if (saveIndex! > 0) {
      const { allControls = [], data = {} } = props;
      const curControl = _.find(allControls, i => i.controlId === data.controlId);
      curControl && onChange(curControl);
    }
  }, [saveIndex]);

  useEffect(() => {
    processAjax.list({ relationId: globalSheetInfo.appId, processListType: 10 }).then(res => {
      const groups: { processList?: ProcessOption[] }[] = res || [];
      const list = groups.reduce<ProcessOption[]>((total, its) => {
        const enabledList = (its.processList || []).filter(i => i.enabled);
        return total.concat(enabledList);
      }, []);

      setList(list.map(i => ({ text: i.name, value: i.id })));
    });
  }, [globalSheetInfo.appId]);

  // 输入参数 | 输出参数
  const dealResult = (requestControls: FormControl[] = [], responseControls: FormControl[] = [], basicInfo: ApiSearchInfo = {}) => {
    setRequestControls(dealRequestControls(requestControls, true));
    setResponseControls(dealRequestControls(responseControls));

    // 过滤无效配置
    const filterRequestMap = requestmap.filter(item => _.find(requestControls, i => i.controlId === item.id));
    const newResponseMap = responsemap.filter(item => _.find(responseControls, i => i.controlId === item.id));

    // 初始化输入参数配置
    const dealControls = dealRequestControls(requestControls);
    const newMaps = dealControls.map(item => {
      return {
        type: item.type,
        id: item.controlId,
        defsource:
          _.get(
            _.find(filterRequestMap, i => i.id === item.controlId),
            'defsource',
          ) || '',
        pid: item.dataSource,
      };
    });

    const params = {
      requestmap: _.isEmpty(newMaps) ? '' : JSON.stringify(newMaps),
      responsemap: _.isEmpty(newResponseMap) ? '' : JSON.stringify(newResponseMap),
    };

    if (!_.isEmpty(params)) {
      onChange({ ...handleAdvancedSettingChange(data, params), hasAuth: _.get(basicInfo, 'hasAuth') });
    }
  };

  const handleSelect = (id?: string) => {
    if (id && id !== data.dataSource) {
      onChange({
        ...handleAdvancedSettingChange(data, {
          requestmap: '',
          responsemap: '',
          itemsource: '',
          itemtitle: '',
          itemdesc: '',
          authaccount: '',
        }),
        dataSource: id,
      });
    }
  };

  const isDelete = data.dataSource && !loading && !enabled;

  // 选择已集成的api
  const integrationApi = () => {
    dialogSelectIntegrationApi({
      projectId: globalSheetInfo.projectId,
      appId: globalSheetInfo.appId,
      onOk: id => handleSelect(id),
    });
  };

  // 集成api选择账号
  const renderApiAuth = ({ content, onChange }: { content?: string | undefined; onChange: (field: string) => void }) => {
    const dynamicValue = transferValue(content);
    return (
      <DropdownSelectFields
        data={{
          type: 2,
          advancedSetting: { defsource: JSON.stringify(dynamicValue) },
        }}
        dynamicValue={dynamicValue}
        placeholder={_l('选择当前表单字段')}
        value={content}
        controls={allControls.map(i => ({ ...i, relationControls: [] }))}
        globalSheetInfo={globalSheetInfo}
        onChange={(obj: { fieldId?: string | undefined; relateSheetControlId?: string | undefined }) => {
          const id = obj.relateSheetControlId ? `$${obj.fieldId}~${obj.relateSheetControlId}$` : `$${obj.fieldId}$`;
          onChange(id);
        }}
      />
    );
  };

  return (
    <Fragment>
      {fromOperationFlow ? (
        <SettingItem>
          <div className="settingItemTitle">{_l('选择封装业务流程')}</div>
          <Dropdown
            border
            className={cx({ error: isDelete })}
            data={flowList}
            value={isDelete ? undefined : data.dataSource || undefined}
            placeholder={isDelete ? <span className="Red">{_l('已删除')}</span> : _l('请选择封装业务流程')}
            onChange={value => handleSelect(value)}
          />
        </SettingItem>
      ) : (
        <SettingItem>
          <div className="settingItemTitle">{_l('调用已集成API')}</div>
          {loading ? (
            <LoadDiv className="mTop20 flexCenter" size="small" />
          ) : (
            <Fragment>
              <BasicInfo data={data} apiInfo={apiInfo} onClick={integrationApi} globalSheetInfo={globalSheetInfo} />
              {_.get(apiInfo, 'hasAuth') && (
                <AuthWrap>
                  <span className="authRequired">*</span>
                  <SelectAuthAccount
                    companyId={globalSheetInfo.projectId}
                    authId={authId}
                    authIdAccounts={authIdAccounts}
                    authIdKeywords={authIdKeywords}
                    fromType={2}
                    apiId={data.dataSource}
                    renderApiAuth={renderApiAuth}
                    onChange={(obj: string | { authIdAccounts?: unknown[] }) => {
                      if (_.isObject(obj)) {
                        onChange(
                          handleAdvancedSettingChange(data, {
                            authaccount: _.isEmpty(obj.authIdAccounts) ? '' : JSON.stringify(obj),
                          }),
                        );
                      } else {
                        onChange(handleAdvancedSettingChange(data, { authaccount: obj }));
                      }
                    }}
                  />
                </AuthWrap>
              )}
            </Fragment>
          )}
        </SettingItem>
      )}

      {/**输入参数 */}

      {requestControls.length > 0 && (
        <SettingItem>
          <div className="settingItemTitle">{_l('输入参数')}</div>
          <SearchParams requestControls={requestControls} {...(props as React.ComponentProps<typeof SearchParams>)} />
        </SettingItem>
      )}

      {/** 返回数据映射 */}
      {fromCustomFilter ? (
        <SearchMappingFilter originResponseControls={originResponseControls} {...(props as React.ComponentProps<typeof SearchMappingFilter>)} />
      ) : (
        <SearchMapping {...props} originResponseControls={originResponseControls} responseControls={responseControls} />
      )}
    </Fragment>
  );
}
