import React, { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import filterXSS from 'xss';
import { LoadDiv } from 'ming-ui';
import fixedDataAjax from 'src/api/fixedData.js';
import RegisterController from 'src/api/register';
import CompanyDrop from 'src/pages/AuthService/components/companyDrop';
import type { CompanyExtraData } from 'src/pages/AuthService/components/companyDrop';
import { ActionResult } from 'src/pages/AuthService/config.js';
import { registerSuc } from 'src/pages/AuthService/util.js';
import RegExpValidator from 'src/utils/expression';
import { setPssId } from 'src/utils/pssId';
import SelectCountry from './SelectCountry';
import { Wrap, WrapConDp } from './style';

type AuthWarning = import('../../../components/Inputs/Password').AuthWarning;

interface ExtraField {
  id: string;
  name: string;
  type: number;
  required: number;
  options?: { id: string; name: string }[];
}

interface CompanyInfo {
  companyName?: string | undefined;
  code?: string;
  extraDatas?: CompanyExtraData;
}

function normalizeExtraField(field: ExtraField, value: CompanyExtraData[string]) {
  if (field.type === 3) {
    return Array.isArray(value) ? value.filter(id => field.options?.some(option => option.id === id)) : [];
  }
  return typeof value === 'string' ? value : '';
}

interface CreateCompanyProps {
  updateCompany?: (company: CompanyInfo) => void;
  onChange?: (update: { lineLoading?: boolean; step?: string }) => void;
  company?: CompanyInfo;
  lineLoading?: boolean;
  projectId?: string | string[];
  email?: string;
  emailOrTel?: string;
  TPParams?: { unionId?: string; state?: string; tpType?: string | number };
}

export default function (props: CreateCompanyProps) {
  const { updateCompany = () => {}, onChange = () => {} } = props;
  const [{ warnList, focusDiv, loading, extraList, geoCountryRegionCode }, setState] = useSetState({
    warnList: [] as AuthWarning[],
    focusDiv: '',
    loading: true,
    extraList: [] as ExtraField[],
    geoCountryRegionCode: _.get(md, 'global.Config.DefaultRegion') || 'CN',
  });
  const companyNameRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const companyName = _.get(props, 'company.companyName');

  useEffect(() => {
    fixedDataAjax.loadExtraDatas({ langType: getCurrentLangCode() }).then(res => {
      setState({
        loading: false,
        extraList: res,
      });
    });
  }, [setState]);

  useEffect(() => {
    if (companyNameRef.current) companyNameRef.current.value = companyName!;
  }, [companyName]);

  // 提交企业网络信息
  const submitCompanyInfo = () => {
    if (submittingRef.current || props.lineLoading) return;

    submittingRef.current = true;
    const resetSubmitting = () => {
      submittingRef.current = false;
    };

    const finishSubmit = () => {
      resetSubmitting();
      onChange({ lineLoading: false });
    };

    const handleValidation = (res: boolean) => {
      if (!res) {
        resetSubmitting();
        return;
      }

      onChange({ lineLoading: true });
      let { TPParams = {}, email = '', emailOrTel = '', company = {} } = props;
      email = emailOrTel && RegExpValidator.isEmail(emailOrTel) ? emailOrTel : email;
      const { companyName, code } = company;
      const extraDatas = JSON.stringify(
        extraList.map(o => {
          const value = normalizeExtraField(o, company.extraDatas?.[o.id]);
          return {
            id: o.id,
            value: Array.isArray(value) && value.length === 0 ? '' : value,
          };
        }),
      );
      RegisterController.createCompany({
        companyName: filterXSS(companyName!),
        code,
        email,
        unionId: TPParams.unionId,
        state: TPParams.state,
        tpType: TPParams.tpType,
        regFrom: window.localStorage.getItem('RegFrom'),
        referrer: window.localStorage.getItem('Referrer'),
        extraDatas,
        geoCountryRegionCode: geoCountryRegionCode,
      })
        .then(data => {
          window.localStorage.removeItem('RegFrom');
          window.localStorage.removeItem('Referrer');

          if (data.actionResult == ActionResult.success) {
            setPssId(data.sessionId);
            const projectId =
              data.projectId ||
              _.get(data, 'project.projectId') ||
              _.get(data, 'company.projectId') ||
              _.get(data, 'userCard.user.projectId');

            registerSuc({ ...props, projectId: projectId || props.projectId }, 'enterpriseRegister.createSuccess');
          } else {
            finishSubmit();

            if (data.actionResult == ActionResult.userInfoNotFound) {
              alert(_l('账号不存在'), 3);
            } else if (data.actionResult == ActionResult.userFromError) {
              alert(_l('账号来源类型受限'), 3);
            } else {
              alert(_l('操作失败'), 3);
            }
          }
        })
        .catch(finishSubmit);
    };

    validateCompanyInfoRequiredField().then(handleValidation, resetSubmitting);
  };

  // 企业网络基本信息 字段验证
  const validateCompanyInfoRequiredField = async () => {
    // 【删掉了 setState({ warnTxt: '', tipDom: null })】这两个键不在 state 里，
    // 全文也没有任何地方从 state 读它们（只作为 warnList 元素的字段出现），
    // 是旧的"单条警告"状态形状留下的死代码。函数末尾的 setState({ warnList })
    // 才是真正清空/重设警告的地方，行为不受影响。
    const { company = {} } = props;
    const { companyName, extraDatas = {} } = company;
    // 企业网络名称
    let isRight = true;
    let warnList = [];

    if (!companyName) {
      warnList.push({ tipDom: 'companyName', warnTxt: _l('请填写组织名称') });
      isRight = false;
    }

    if (companyName) {
      await fixedDataAjax.checkSensitive({ content: companyName }).then(res => {
        if (res) {
          warnList.push({ tipDom: 'companyName', warnTxt: _l('输入内容包含敏感词，请重新填写') });
          isRight = false;
        }
      });
    }

    if (!geoCountryRegionCode) {
      warnList.push({ tipDom: 'geoCountryRegionCode', warnTxt: _l('请选择国家和地区') });
      isRight = false;
    }

    extraList
      .filter(o => o.required === 1)
      .forEach(o => {
        if (normalizeExtraField(o, extraDatas[o.id]).length === 0) {
          warnList.push({
            tipDom: o.id,
            warnTxt: o.type === 3 ? _l('请选择%0', o.name) : _l('请输入%0', o.name),
          });
          isRight = false;
        }
      });

    setState({ warnList });
    return isRight;
  };

  const renderCon = () => {
    const { company = {} } = props;
    const { companyName, extraDatas = {} } = company;

    const renderClassName = (key: string, value: CompanyExtraData[string]) => {
      const warn = warnList.find(o => o.tipDom === key + '');
      return {
        hasValue: !!value?.length || focusDiv === key + '',
        errorDiv: warn,
        warnDiv: warn && warn.noErr,
        errorDivCu: !!focusDiv && focusDiv === key + '',
      };
    };

    const onVisibleChange = (show: boolean, key: string, value: CompanyExtraData[string]) => {
      if (show) {
        setState({ focusDiv: key });
      } else {
        if (!value?.length) {
          setState({ focusDiv: '' });
        }
      }
    };

    return (
      <React.Fragment>
        <Wrap className="messageBox createOrgForm">
          <div className={cx('mesDiv', renderClassName('companyName', companyName))}>
            <input
              name="containerCreate1"
              type="text"
              maxLength={'60' as unknown as number}
              className="companyName"
              autoComplete="off"
              autoFocus
              ref={companyNameRef}
              onBlur={() => setState({ focusDiv: '' })}
              onFocus={() => setState({ focusDiv: 'companyName' })}
              onChange={e => {
                setState({ warnList: _.filter(warnList, it => it.tipDom !== 'companyName') });
                updateCompany({ companyName: e.target.value });
              }}
            />
            <div className="title" onClick={() => setState({ focusDiv: 'companyName' })}>
              {_l('组织名称')}
            </div>
          </div>
          <div
            className={cx(
              'mesDiv mesDivDrop mesDivDrop_geoCountryRegionCode',
              renderClassName('geoCountryRegionCode', geoCountryRegionCode),
            )}
          >
            <WrapConDp>
              <SelectCountry
                geoCountryRegionCode={geoCountryRegionCode}
                onChange={geoCountryRegionCode => {
                  setState({
                    geoCountryRegionCode,
                    focusDiv: '',
                    warnList: warnList.filter(it => it.tipDom !== 'geoCountryRegionCode'),
                  });
                }}
                onVisibleChange={show => onVisibleChange(show, 'geoCountryRegionCode', geoCountryRegionCode)}
              />
            </WrapConDp>
            <div className="title" onClick={() => setState({ focusDiv: 'geoCountryRegionCode' })}>
              {_l('国家和地区')}
            </div>
          </div>
          {extraList.map((o, index) => {
            const value = extraDatas[o.id];
            //id：自定义，字符串不重复
            //name：前端显示字段名称
            //required：1代表必填；0代表可不填。注意：后端不会进行校验，前端要校验
            //type：1 为文本；2为数值；3为选项
            // （multiple：1代表可多选；0代表单选）
            if (o.type === 3) {
              return (
                <div
                  key={index}
                  className={cx(`mesDiv mesDivDrop mesDivDrop_${o.id}`, renderClassName(o.id, extraDatas[o.id]))}
                >
                  <CompanyDrop
                    extraDatas={extraDatas || {}}
                    extraList={extraList || []}
                    updateCompany={(data: CompanyInfo) => {
                      updateCompany(data);
                      setState({ focusDiv: '', warnList: warnList.filter(it => it.tipDom !== o.id) });
                    }}
                    updateState={(data: { focusDiv?: string; warnList?: AuthWarning[] }) => setState({ ...data })}
                    info={o}
                    warnList={warnList}
                    onVisibleChange={(show: boolean) => onVisibleChange(show, o.id, extraDatas[o.id])}
                  />
                  <div className="title" onClick={() => setState({ focusDiv: o.id })}>
                    {o.name}
                  </div>
                </div>
              );
            } else {
              return (
                <div key={index} className={cx('mesDiv', renderClassName(o.id, extraDatas[o.id]))}>
                  <input
                    name="containerCreate2"
                    type="text"
                    className={o.id}
                    autoComplete="off"
                    onBlur={e => {
                      let value = e.target.value;
                      setState({ focusDiv: '' });
                      updateCompany({ extraDatas: { ...extraDatas, [o.id]: value.trim() } });
                    }}
                    onFocus={() => setState({ focusDiv: o.id })}
                    onChange={e => {
                      let value = e.target.value;

                      if (o.type === 2) {
                        //数值类型
                        value = e.target.value.replace(/[^\d]/g, '');
                      }

                      setState({ focusDiv: '', warnList: warnList.filter(it => it.tipDom !== o.id) });
                      updateCompany({ extraDatas: { ...extraDatas, [o.id]: value } });
                    }}
                    value={typeof value === 'string' ? value : ''}
                    placeholder={typeof value === 'string' ? value : ''}
                  />
                  <div className="title" onClick={() => setState({ focusDiv: o.id })}>
                    {o.name}
                  </div>
                </div>
              );
            }
          })}
        </Wrap>
      </React.Fragment>
    );
  };

  if (loading) return <LoadDiv />;
  return (
    <React.Fragment>
      <div className="titleHeader">
        {!location.href.match(/enterpriseRegister(\.htm)?\?type=create/i) && (
          <span className="mTop40 Font15 InlineBlock Hand backspaceT" onClick={() => onChange({ step: 'createOrAdd' })}>
            <span className="Font16 backspace textSecondary"></span> {_l('返回')}
          </span>
        )}
        <div className="title mTop24">{_l('创建组织')}</div>
        <p className="mTop15 textSecondary Font15">{_l('您当前账号默认成为组织的管理员')}</p>
      </div>
      {renderCon()}
      <span
        className={cx('btnForRegister createOrgBtn', { Hand: !props.lineLoading, disabled: props.lineLoading })}
        aria-disabled={props.lineLoading}
        onClick={() => {
          if (props.lineLoading) return;
          submitCompanyInfo();
        }}
      >
        {props.lineLoading ? _l('创建...') : _l('创建')}
      </span>
    </React.Fragment>
  );
}
