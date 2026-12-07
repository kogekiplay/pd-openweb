import React, { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Button, Skeleton, Support, Switch } from 'ming-ui';
import ShareUrl from 'worksheet/components/ShareUrl';
import { checkCertification } from 'src/components/checkCertification';
import type { RootState } from 'src/redux/types';
import { VISIBLE_TYPE } from '../enum';
import * as actions from '../PublicWorksheetConfig/redux/actions';
import { getDisabledControls, isDisplayPromptText, renderLimitInfo } from '../utils';
import ConfigPanel from './ConfigPanel';
import PublicWorksheetConfigForm from './PublicWorksheetConfigForm';

type WorksheetControl = { controlId: string; type?: number; sectionId?: string } & Record<string, ApiPayload>;
type PublicWorksheetConfigProps = {
  worksheetId?: string | undefined;
  projectId?: string | undefined;
  originalControls: WorksheetControl[];
  hidedControlIds: ApiPayload[];
} & Record<string, ApiPayload>;

function PublicWorksheetConfig(props: ApiPayload) {
  const {
    worksheetId,
    worksheetInfo,
    shareUrl,
    loadPublicWorksheet,
    updateWorksheetVisibleType,
    clear,
    refreshShareUrl,
    worksheetSettings,
    originalControls,
    hidedControlIds,
    hideControl,
    projectId,
  } = props as PublicWorksheetConfigProps;
  const [formVisible, setFormVisible] = useState(/detail/.test(location.hash));
  const enabled = worksheetInfo.visibleType === VISIBLE_TYPE.PUBLIC;

  function updateFormVisible(value: boolean) {
    setFormVisible(value);
  }

  function onSwitchChange() {
    const newVisibleType = worksheetInfo.visibleType === VISIBLE_TYPE.PUBLIC ? VISIBLE_TYPE.CLOSE : VISIBLE_TYPE.PUBLIC;
    newVisibleType === VISIBLE_TYPE.PUBLIC
      ? checkCertification({
          projectId,
          authType: 2,
          checkSuccess: () => updateWorksheetVisibleType(newVisibleType, () => updateFormVisible(true)),
        })
      : updateWorksheetVisibleType(newVisibleType);
  }

  const onHideControl = (controlId: string) => {
    const disabledControlIds = getDisabledControls(originalControls, worksheetSettings);
    const needHidedControlIds = hidedControlIds.concat(disabledControlIds);
    const curControl = originalControls.filter(item => item.controlId === controlId)[0] || ({} as WorksheetControl);
    let sectionList: WorksheetControl[] = [];

    if (curControl.type === 52) {
      sectionList = originalControls.filter(
        item => item.sectionId === controlId && !_.find(needHidedControlIds, h => h.controlId === item.controlId),
      );
      const updateControls = sectionList.concat(curControl);
      hideControl(updateControls.map(item => item.controlId));
    } else {
      if (curControl.sectionId) {
        const tabControl =
          originalControls.filter(item => item.controlId === curControl.sectionId)[0] || ({} as WorksheetControl);
        const showTabSectionList = originalControls.filter(
          item => item.sectionId === tabControl.controlId && !_.find(needHidedControlIds, id => id === item.controlId),
        );
        let needHideIds = [controlId];

        if (showTabSectionList.length === 1 && showTabSectionList[0]!.controlId === controlId) {
          //取消勾选标签页内最后一个字段，则取消勾选标签页
          needHideIds = [controlId, tabControl.controlId];
        }

        hideControl(needHideIds);
      } else {
        hideControl(controlId);
      }
    }
  };

  useEffect(() => {
    if (/detail/.test(location.hash)) {
      location.hash = '';
    }

    loadPublicWorksheet({ worksheetId });
    return () => {
      clear();
    };
  }, []);
  if (_.isEmpty(worksheetInfo)) {
    return (
      <div className="publicWorksheetEnablePanel">
        <div style={{ padding: 10 }}>
          <Skeleton
            style={{ flex: 1 }}
            direction="column"
            widths={['40%', '60%', '80%']}
            active
            itemStyle={{ marginBottom: '10px' }}
          />
        </div>
      </div>
    );
  }

  if (formVisible) {
    return (
      <div className="publicWorksheetConfigCon flexRow">
        <ConfigPanel
          onCloseConfig={() => updateFormVisible(false)}
          enabled={enabled}
          onSwitchChange={onSwitchChange}
          onHideControl={onHideControl}
          projectId={projectId}
        />
        <PublicWorksheetConfigForm onHideControl={onHideControl} />
      </div>
    );
  }

  return (
    /* 原先是 class=，React 不认、整个丢掉，这个面板一直没有 index.less 里那套
       padding/背景/圆角，连嵌套在它下面的 h1/.description/.status 规则也一并失效。 */
    <div className="publicWorksheetEnablePanel">
      <div className="flexRow alignCenter">
        <h1 className="flex">{_l('公开表单')}</h1>
        <Switch className="publishSwitch" checked={enabled} onClick={onSwitchChange} />
        <span className="status">{enabled ? _l('启用') : _l('关闭')}</span>
      </div>

      <div className="description">
        {_l('启用后，将表单公开发布给应用外的用户填写，为你的工作表收集数据')}
        <Support type={3} href="https://help.mingdao.com/worksheet/public-form" text={_l('帮助')} />
      </div>

      {enabled && (
        <React.Fragment>
          {isDisplayPromptText(worksheetSettings) && (
            <div className="promptText mTop16">{renderLimitInfo(worksheetSettings)}</div>
          )}
          <ShareUrl
            copyShowText
            theme="light"
            className="mainShareUrl mTop16 mBottom20"
            url={shareUrl}
            refreshShareUrl={refreshShareUrl}
            customBtns={[
              {
                tip: _l('打开'),
                icon: 'launch',
                onClick: () => {
                  window.open(`${shareUrl}${window.isMDClient ? '?isMDClient=true' : ''}`);
                },
              },
            ]}
          />
          <Button onClick={() => updateFormVisible(true)}>{_l('表单设置')}</Button>
        </React.Fragment>
      )}
    </div>
  );
}

PublicWorksheetConfig.propTypes = {
  worksheetInfo: PropTypes.shape({}),
  worksheetId: PropTypes.string,
  shareUrl: PropTypes.string,
  clear: PropTypes.func,
  loadPublicWorksheet: PropTypes.func,
  updateWorksheetVisibleType: PropTypes.func,
};

const mapStateToProps = (state: RootState) => ({
  ..._.pick(state.publicWorksheet, [
    'shareUrl',
    'worksheetInfo',
    'worksheetSettings',
    'originalControls',
    'hidedControlIds',
  ]),
});
const mapDispatchToProps = (dispatch: Parameters<typeof bindActionCreators>[1]) =>
  bindActionCreators(actions, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(PublicWorksheetConfig);
