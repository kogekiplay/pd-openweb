import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { Drawer } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import type { FormControl } from 'src/utils/controlTypes';
import { UPGRADE_DETAIL_TYPE_LIST } from '../../../../config';
import UpgradeItemWrap from '../UpgradeItemWrap';

const TabWrap = styled.div`
  background: var(--color-background-disabled);
  padding: 3px 2px;
  width: max-content;
  border-radius: var(--radius-sm);
  margin-bottom: 10px;
  .tabItem {
    padding: 2px 15px;
    font-size: 15px;
    font-weight: bold;
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
    &.active {
      color: var(--color-link-hover);
      background: var(--color-background-primary);
      border: 1px solid var(--color-background-secondary);
    }
  }
`;

export default class UpgradeDetail extends Component<any, any> {
  declare props: Readonly<
    { worksheetDetailData?: ApiPayload; currentWorksheet?: ApiPayload } & Record<string, ApiPayload>
  >;

  constructor(props: UpgradeDetail['props']) {
    super(props);
    this.state = {
      expandTypeList: UPGRADE_DETAIL_TYPE_LIST.map(item => item.type),
      tabType: 'fields',
    };
  }

  override componentDidMount() {
    const { worksheetDetailData, currentWorksheet } = this.props;

    if (!_.isEmpty(worksheetDetailData)) {
      this.setState({
        ...worksheetDetailData[currentWorksheet.id],
      });
    }
  }

  override componentDidUpdate(prevProps: UpgradeDetail['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(prevProps.worksheetDetailData, this.props.worksheetDetailData)) {
        const { worksheetDetailData, currentWorksheet } = this.props;

        if (!_.isEmpty(worksheetDetailData)) {
          this.setState({ ...worksheetDetailData[currentWorksheet.id] });
        }
      }
    }
  }

  override render() {
    const { visible, modelType, onClose = () => {} } = this.props;
    const { data = {}, tabType } = this.state;
    const { controls = [], views = [] }: { controls: FormControl[]; [key: string]: any } = data;

    return (
      <Drawer
        title={_l('更新详情')}
        placement="right"
        onClose={onClose}
        open={visible}
        closable={false}
        mask={{ closable: false }}
        styles={{ header: {} }}
        size={520}
        extra={<Icon icon="close" className="Font20 Hand textTertiary" onClick={onClose} />}
      >
        <TabWrap className="flexRow">
          {[
            { tabType: 'fields', tabName: _l('字段') },
            { tabType: 'view', tabName: _l('视图') },
          ].map(item => (
            <div
              key={item.tabType}
              className={cx('tabItem Hand', { active: tabType === item.tabType })}
              onClick={() => this.setState({ tabType: item.tabType })}
            >
              {item.tabName}
            </div>
          ))}
        </TabWrap>
        {tabType === 'fields' && (
          <UpgradeItemWrap
            modelType={modelType}
            isWorksheetDetail={true}
            titleClassName="Font14"
            item={{}}
            itemList={controls}
            isExpand={true}
          />
        )}
        {tabType === 'view' && (
          <UpgradeItemWrap
            modelType={modelType}
            isWorksheetDetail={true}
            titleClassName="Font14"
            item={{}}
            itemList={views}
            isExpand={true}
          />
        )}
      </Drawer>
    );
  }
}
