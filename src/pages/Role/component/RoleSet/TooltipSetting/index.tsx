import { PureComponent } from 'react';
import { Drawer } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import worksheetApi from 'src/api/worksheet';
import { getCustomWidgetUri } from 'src/pages/worksheet/constants/common';
import ControlSet from './controlSet';
import OptionSet from './optionSet';
import SheetSet from './sheetSet';

const Wrap = styled.div`
  padding: var(--space-6) 40px;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  .headerCon {
    font-weight: 600;
    font-size: 17px;
    margin-bottom: var(--space-3);
  }
  .tabCon {
    border-bottom: 1px solid var(--color-border-primary);
    li {
      display: inline-block;
      padding: 13px;
      border-bottom: 3px solid transparent;
      font-weight: 600;
      &.cur {
        color: var(--color-primary-text);
        border-bottom: 3px solid var(--color-primary);
      }
    }
  }
  .setCon {
    overflow: auto;
  }
  .pointer {
    color: var(--color-text-disabled);
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

const tabList = [_l('记录范围'), _l('操作'), _l('字段')];
export default class Con extends PureComponent<{
  sheet: ApiPayload;
  isForPortal?: boolean | undefined;
  showRoleSet?: boolean | undefined;
  onClose: () => void;
  projectId: string;
  appId: string;
  [key: string]: unknown;
}, { showFieldSettingDialog: boolean; tab: number; extendAttrList: ApiPayload[] }> {
  constructor(props: Con['props']) {
    super(props);
    this.state = {
      showFieldSettingDialog: false,
      tab: 0,
      extendAttrList: [],
    };
  }

  override componentDidMount() {
    const { sheet, isForPortal } = this.props;
    worksheetApi.getExtendAttrOptionalControl({ worksheetId: sheet.sheetId, isPortal: isForPortal }).then(res => {
      this.setState({
        extendAttrList: res,
      });
    });
  }

  renderContent = () => {
    switch (this.state.tab) {
      case 0:
        return <SheetSet {...this.props} extendAttrList={this.state.extendAttrList} />;
      case 1:
        return <OptionSet {...this.props} />;
      case 2:
        return <ControlSet {...this.props} />;
    }
    return undefined;
  };

  override render() {
    const { showRoleSet, onClose, sheet, projectId, appId } = this.props;
    const { iconUrl, sheetName, sheetId } = sheet;
    const { tab = 0 } = this.state;
    return (
      <Drawer
        size={880}
        onClose={() => onClose()}
        mask={true}
        placement="right"
        open={showRoleSet}
        styles={{ body: { padding: 0 } }}
        closable={false}
      >
        <Wrap className="roleSettingWrap flexColumn">
          <div className="">
            <div className="headerCon flexRow">
              <div className="flex flexRow alignItemsCenter">
                {iconUrl && <SvgIcon url={sheet.iconUrl} fill={'var(--color-text-secondary)'} size={24} />}
                <span className="overflow_ellipsis TxtLeft mLeft5">{sheetName}</span>{' '}
                <Icon
                  className="Font16 pointer mLeft8 Hand"
                  icon="launch"
                  onClick={() => {
                    getCustomWidgetUri({
                      sourceName: sheetName,
                      templateId: '',
                      sourceId: sheetId,
                      projectId,
                      appconfig: {
                        appId,
                        appSectionId: '',
                      },
                    });
                  }}
                />
              </div>
              <Icon
                icon="close"
                className="Right LineHeight25 textTertiary Hand Font22 hoverColorPrimary"
                onClick={onClose}
              />
            </div>
            <ul className="tabCon TxtLeft">
              {tabList.map((o, i) => {
                return (
                  <li
                    key={i}
                    className={cx('Hand Font15 mRight24', { cur: i === tab })}
                    onClick={() => {
                      this.setState({
                        tab: i,
                      });
                    }}
                  >
                    {o}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="setCon flex">{this.renderContent()}</div>
        </Wrap>
      </Drawer>
    );
  }
}
