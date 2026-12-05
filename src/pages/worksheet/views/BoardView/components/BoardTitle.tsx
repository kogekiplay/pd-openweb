import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, UserHead } from 'ming-ui';
import { FlexCenter } from 'worksheet/styled';
import { getOptionChipStyle } from 'src/utils/optionColor';
import { CAN_AS_BOARD_OPTION } from '../config';

const BoardTitleWrap = styled(FlexCenter)`
  border-radius: var(--radius-pill);
  padding: 0 18px;
  line-height: 28px;
  margin: var(--space-2) 0;
  font-weight: 500;

  .boardTitle {
    border-radius: var(--radius-pill);
    line-height: 28px;
    padding: 0 var(--space-3);
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .avatarWrap {
    display: flex;
    align-items: center;
    img {
      vertical-align: baseline;
    }
    span {
      margin-left: var(--space-1);
    }
  }
  /* 【颜色不在这里定】选项色是用户自己选的业务数据，底色和字色都由
     getOptionChipStyle 按当前主题算（浅底 + 同色深字），写成内联样式。
     原来这里是「实心原色底 + 黑或白字」，实测 20 色色板里 7 色不达标，
     最差的白字压黄底只有 1.42；而且其中 5 色黑白两种字色都够不着 4.5 ——
     只要底是原色就无解，不是翻字色能救的。 */
  .relationSheetType {
    color: var(--color-primary-text);
    background-color: var(--color-background-hover);
    cursor: pointer;
    font-size: 15px;
    &:hover {
      color: var(--color-link-hover);
    }
    .icon {
      margin-right: 5px;
    }
  }
  .gradeType {
    font-size: 15px;
    color: var(--color-text-title);
  }
  .noGroupTitle {
    color: var(--color-text-secondary);
    font-size: 15px;
  }
`;
const RecordCount = styled.div`
  box-sizing: border-box;
  padding: 0 6px;
  margin-left: var(--space-2);
  line-height: 24px;
  min-width: 24px;
  border-radius: var(--radius-pill);
  text-align: center;
  /* tertiary 对白底刚好 4.54，压在这块 5% 灰底上掉到 3.91、不够 4.5。
     这里是条数，不是弱化的辅助说明，降一档到 secondary。 */
  color: var(--color-text-secondary);
  background-color: var(--color-background-hover);
`;

export default class BoardTitle extends Component<any, any> {
  static override propTypes = {};
  static defaultProps = {};

  renderBoardTitle = () => {
    const {
      type,
      name,
      selectControl: { advancedSetting = {} } = {},
      color,
      keyType,
      enumDefault2,
      noGroup,
      appId,
      projectId,
    } = this.props;

    if (noGroup) return <div className="noGroupTitle WordBreak">{name}</div>;
    if (_.includes(CAN_AS_BOARD_OPTION, type)) {
      const isColorful = enumDefault2 === 1 && color;
      return (
        <div
          className={cx('boardTitle optionType', { haveColor: isColorful })}
          style={isColorful ? getOptionChipStyle(color) : { backgroundColor: 'transparent' }}
        >
          {name}
        </div>
      );
    }

    if (type === 26) {
      const { accountId, avatar: userHead, fullname } = JSON.parse(name) || {};
      return (
        <div className="avatarWrap overflow_ellipsis">
          <UserHead className="mRight5" user={{ userHead, accountId }} size={24} appId={appId} projectId={projectId} />
          <span className="Font14 Bold overflow_ellipsis">{fullname}</span>
        </div>
      );
    }

    if (type === 27) {
      return <div className="relationSheetType boardTitle">{(JSON.parse(name) || {}).departmentName}</div>;
    }

    if (type === 48) {
      return <div className="relationSheetType boardTitle">{(JSON.parse(name) || {}).organizeName}</div>;
    }

    if (_.includes([28], type)) {
      const itemnames = JSON.parse(advancedSetting.itemnames || '[]');
      const currentName =
        _.get(
          _.find(itemnames, i => i.key === keyType),
          'value',
        ) || name;
      return <div className="gradeType">{currentName}</div>;
    }

    return (
      <div className="relationSheetType boardTitle">
        <Icon icon="link-worksheet" />
        {name || _l('未命名')}
      </div>
    );
  };
  override render() {
    const { count } = this.props;
    return (
      <BoardTitleWrap className="boardTitleWrap">
        {this.renderBoardTitle()}
        {!!count && <RecordCount className="recordCount">{count}</RecordCount>}
      </BoardTitleWrap>
    );
  }
}
