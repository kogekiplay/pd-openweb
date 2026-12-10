import { Component } from 'react';
import PropTypes from 'prop-types';
import { Button, Icon, Tabs } from 'ming-ui';
import { useGlobalStore } from 'src/common/GlobalStore';
import { navigateTo } from 'src/router/navigateTo';
import { toEditWidgetPage } from '../../pages/widgetConfig/util';
import './index.less';

/**
 * 控件配置地址
 * /worksheet/field/edit
 * ?projectId={projectId} 网络 id
 * &sourceName={sourceName} 工作表名称
 * &appId={appId}
 * &sourceId={sourceId} 工作表 id
 * &fromURL={fromURL} 返回 url
 * &templateId={templateId} 模板 id
 */

export default function WorksheetConfigHeader(props: HeaderProps) {
  const {
    store: { mingoCreateWorksheetAction },
  } = useGlobalStore();
  return <WorksheetConfigHeaderComponent {...props} mingoCreateWorksheetAction={mingoCreateWorksheetAction} />;
}

interface HeaderProps {
  appId?: string | undefined;
  worksheetId?: string | undefined;
  showSaveButton?: boolean | undefined;
  saveLoading?: boolean | undefined;
  statusText?: string | undefined;
  worksheetName?: string | undefined;
  onBack?: ((options: { redirectfn?: (() => void) | undefined; desp?: string | undefined }) => void) | undefined;
  onSave?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
}

class WorksheetConfigHeaderComponent extends Component<any, any> {
  declare editPageUrl: string;

  static override propTypes = {
    appId: PropTypes.string,
    worksheetId: PropTypes.string,
    showSaveButton: PropTypes.bool,
    saveLoading: PropTypes.bool,
    statusText: PropTypes.string,
    worksheetName: PropTypes.string,
    onBack: PropTypes.func,
    onSave: PropTypes.func,
  };

  static defaultProps = {
    onBack: () => {},
  };

  constructor(props: HeaderProps & { mingoCreateWorksheetAction?: unknown }) {
    super(props);
    if (location.href.includes('field/edit')) {
      // 编辑页的参数较多需要保存下来,以便后续切换页面
      this.editPageUrl = location.href;
    }
  }

  currentModuleName = location.pathname.replace(/.*\/worksheet/, '/worksheet').split('/')[2];

  handleRedirect(modulename: string) {
    const { worksheetId, onBack } = this.props;
    const sheetConfigNavInfoStr = localStorage.getItem('sheetConfigNavInfo');
    const sheetConfigNavInfo = sheetConfigNavInfoStr ? safeParse(sheetConfigNavInfoStr) || {} : {};
    const { extensionNav, settingNav } = sheetConfigNavInfo[worksheetId] || {};
    const urlSet: Record<string, string> = {
      form: `/worksheet/form/edit/${worksheetId}${extensionNav ? '/' + extensionNav : ''}`,
      formSet: `/worksheet/formSet/edit/${worksheetId}${settingNav ? '/' + settingNav : ''}`,
    };

    if (modulename === this.currentModuleName) {
      return;
    }

    if (this.currentModuleName === 'field') {
      onBack({
        redirectfn: () => {
          navigateTo(urlSet[modulename] || '');
        },
        desp: _l('当前表单有尚未保存的修改，是否需要保存表单设计并继续？'),
      });
    } else {
      onBack({
        redirectfn: () => {
          if (modulename === 'field') {
            if (this.editPageUrl) {
              navigateTo(this.editPageUrl);
            } else {
              toEditWidgetPage({ sourceId: worksheetId }, false);
            }
          } else {
            navigateTo(urlSet[modulename] || '');
          }
        },
      });
    }
  }

  override render() {
    const { showSaveButton, saveLoading, worksheetName, onBack, onSave, onClose, mingoCreateWorksheetAction } =
      this.props;
    return (
      <div className="worksheetConfigHeader">
        <div className="customHeadBox flexRow">
          <span className="goback pointer" onClick={onBack}>
            <Icon icon="backspace" className="Font24" />
          </span>
          <div className="editDetailWrap">
            <div onClick={onBack} className="flexCenter configPageName">
              <span className="overflow_ellipsis pointer InlineBlock" style={{ maxWidth: '360px' }}>
                {worksheetName}
              </span>
            </div>
          </div>
          {!mingoCreateWorksheetAction && (
            <Tabs
              className="tabs"
              active={this.currentModuleName}
              tabs={[
                { value: 'field', text: _l('编辑表单') },
                { value: 'formSet', text: _l('更多设置') },
                { value: 'form', text: _l('扩展功能') },
              ]}
              onChange={(tab: { value: string }) => {
                this.handleRedirect(tab.value);
              }}
            />
          )}
          <Button type="secondary" className="closeConfigPage" onClick={onClose}>
            {_l('关闭')}
          </Button>
          {showSaveButton && (
            <Button onClick={onSave} className="btn-loading saveConfigPage" loading={saveLoading}>
              {_l('保存')}
            </Button>
          )}
        </div>
      </div>
    );
  }
}
