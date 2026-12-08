import { Component, Fragment } from 'react';
import _ from 'lodash';
import { arrayOf, func, number, oneOf, shape } from 'prop-types';
import styled from 'styled-components';
import { Icon, RadioGroup, ScrollView } from 'ming-ui';
import { Button, FlexCenter, RevertButton, Text } from 'worksheet/styled';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import ConfigureHierarchyView from './configureHierarchyView';

const VIEW_TYPE_INFO: Record<string, { icon: string; color: string; title: string; detail: string }> = {
  1: {
    icon: 'kanban',
    color: 'var(--color-cyan)',
    title: _l('看板视图'),
    detail: _l(
      '选择一个字段，数据将按照此字段中的字段值分组显示在看板中。支持字段：单选、多选、等级、人员、部门、组织角色、关联表记录（单条）',
    ),
  },
  2: {
    icon: 'hierarchy',
    color: 'var(--color-error)',
    title: _l('层级'),
    detail: _l(
      '选择一组一对多关系的关联本表的“关联表”字段，数据将按照此字段的父级（单条）、子级（多条）关系来从左往右排列构成树状层级',
    ),
  },
  4: {
    icon: 'event',
    color: 'var(--color-success)',
    title: _l('日历视图'),
    detail: _l('选择一个日期类型的字段，数据将按照此字段中的日期显示在日历上。'),
  },
  5: {
    icon: 'gantt',
    color: 'var(--color-mingo)',
    title: _l('甘特图'),
    detail: _l('根据任务时间和任务之间建立的依赖关系全局显示任务安排。'),
  },
  7: {
    icon: 'person_three',
    color: 'var(--color-primary)',
    title: _l('资源视图'),
    detail: _l(
      '选择一个字段作为资源，数据将按照该资源的占用时间显示在时间轴上。支持的字段：选项、等级、人员、部门、组织角色、关联记录（单条、多条）',
    ),
  },
  8: {
    icon: 'location_map',
    color: 'var(--color-calendar)',
    title: _l('地图'),
    detail: _l('选择一个定位字段，前200条数据将按照此字段中的位置显示在地图中。'),
  },
};

const SelectFieldWrap = styled.div`
  width: 640px;
  margin: 10px auto;
  background-color: var(--color-background-primary);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  overflow: auto;
  max-height: 100%;
  .hintText {
    height: 100px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-tertiary);
  }
`;

const BoardTitleWrap = styled(FlexCenter)`
  align-items: end;
  padding: var(--space-5) 26px;
  border-bottom: 1px solid var(--color-border-secondary);
  h3 {
    margin-top: 0;
    margin-bottom: 6px;
    font-size: 17px;
  }
  p {
    margin: 0;
    color: var(--color-text-title);
  }
`;
const BoardTitle = styled.div`
  margin-left: var(--space-6);
`;

const DisplayFieldWrap = styled.div`
  padding: var(--space-5) var(--space-6);
  h5 {
    margin-top: 0;
    font-size: var(--font-md);
    margin-bottom: var(--space-5);
    margin-top: var(--space-2);
  }
  .empty {
    margin-top: var(--space-3);
    margin-bottom: var(--space-8);
    font-weight: normal;
    color: var(--color-text-secondary);
  }

  .Radio {
    margin-bottom: var(--space-3);
  }
  .selectFieldWrap {
    min-height: 50px;
  }
`;
const VerifyButton = styled(Button)`
  margin-top: var(--space-3);
`;

export default class SelectField extends Component<any, any> {
  declare removeEvent: (() => void) | undefined;

  static override propTypes = {
    fields: arrayOf(shape({ type: number })),
    viewType: oneOf([1, 2, 4, 5, 8]),
    handleSelect: func,
    toCustomWidget: func,
  };
  static defaultProps = {
    viewType: 1,
    handleSelect: _.noop,
    toCustomWidget: _.noop,
  };
  constructor(props: { fields?: { value?: unknown }[] }) {
    super(undefined);
    const { fields } = props;
    this.state = {
      checkedValue: _.get(fields, [0, 'value']),
    };
  }
  override componentDidMount() {
    this.removeEvent = this.bindEvent();
    this.computeHeight();
  }

  override componentDidUpdate() {
    this.computeHeight();
  }
  override componentWillUnmount() {
    this.removeEvent!();
  }
  // 绑定事件
  bindEvent = () => {
    document.addEventListener('readystatechange', this.computeHeight);
    return () => {
      document.removeEventListener('readystatechange', this.computeHeight);
    };
  };
  computeHeight = () => {
    const $title = document.querySelector('h5');
    const $content = document.querySelector('.RadioGroup');
    if (!$title) return;
    const { bottom } = $title.getBoundingClientRect();
    const innerHeight = window.innerHeight;
    const $scrollWrap = document.querySelector('.selectFieldWrap');

    if ($scrollWrap) {
      $($scrollWrap).height(Math.min(($content as HTMLElement).offsetHeight, innerHeight - bottom - 116));
    }
  };
  renderContent = () => {
    let { fields, viewType, handleSelect, toCustomWidget, sheetSwitchPermit, ...rest } = this.props;
    const { checkedValue } = this.state;
    const EditButton = viewType === 8 ? VerifyButton : RevertButton;

    if (![4, 5, 7].includes(viewType)) {
      fields = setSysWorkflowTimeControlFormat(fields, sheetSwitchPermit, 'value');
    }

    if ([1, 8].includes(viewType)) {
      return fields.length > 0 ? (
        <DisplayFieldWrap>
          <h5>{viewType === 1 ? _l('选择分组字段') : _l('选择字段')}</h5>
          <ScrollView className="selectFieldWrap">
            <RadioGroup
              data={fields}
              onChange={value => this.setState({ checkedValue: value })}
              checkedValue={checkedValue}
              vertical
            />
          </ScrollView>
          <VerifyButton onClick={() => handleSelect({ viewControl: checkedValue })}>{_l('确认')}</VerifyButton>
        </DisplayFieldWrap>
      ) : (
        <DisplayFieldWrap>
          <h5 className="empty">{_l('当前工作表中没有符合的字段，请先去添加一个')}</h5>
          <EditButton onClick={toCustomWidget}>{_l('编辑表单')}</EditButton>
        </DisplayFieldWrap>
      );
    } else if ([4, 5, 7].includes(viewType)) {
      return <DisplayFieldWrap>{this.props['context']}</DisplayFieldWrap>;
    }

    return <ConfigureHierarchyView fields={fields} handleSelect={handleSelect} {...rest} />;
  };
  override render() {
    const { isCharge, viewType } = this.props;
    const { title, detail, icon, color } = VIEW_TYPE_INFO[String(viewType) as keyof typeof VIEW_TYPE_INFO]!;
    return (
      <SelectFieldWrap>
        {isCharge ? (
          <Fragment>
            <BoardTitleWrap>
              <Icon style={{ color, fontSize: '56px' }} icon={icon} />
              <BoardTitle>
                <h3>{title}</h3>
                <Text color="var(--color-text-secondary)">{detail}</Text>
              </BoardTitle>
            </BoardTitleWrap>
            {this.renderContent()}
          </Fragment>
        ) : (
          <div className="hintText">{_l('视图配置错误,请联系管理员')}</div>
        )}
      </SelectFieldWrap>
    );
  }
}
