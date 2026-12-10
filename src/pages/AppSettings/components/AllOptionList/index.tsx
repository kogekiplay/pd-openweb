import { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import update from 'immutability-helper';
import { groupBy, head, isEmpty, keys, maxBy, sortBy } from 'lodash';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetAjax from 'src/api/worksheet';
import { OptionChip } from 'src/components/OptionChip';
import EditOptionList from 'src/pages/widgetConfig/widgetSetting/components/OptionList/EditOptionList';
import { getTranslateInfo } from 'src/utils/app';
import { isAppSandboxInProduction } from 'src/utils/domain/app/sandbox';
import { getOptions } from '../../../widgetConfig/util/setting';
import AppSettingHeader from '../AppSettingHeader';
import EmptyStatus from '../EmptyStatus';
import OperateList from './OperateList';

const MAX_HEIGHT = 530;
const LINE_HEIGHT = 30;
const ITEM_WIDTH = 243;
const MARGIN = 20;
// 标题高度和列表上下padding
const TITLE_AND_PADDING = 45 + 16;

const OptionListWrap = styled.div`
  position: relative;
  overflow: auto;
  flex: 1;
  &.emptyWrap {
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

const ListItem = styled.div`
  position: absolute;
  width: 243px;
  padding: 0 var(--space-3);
  transition: transform 0.25s;
  background-color: var(--color-background-primary);
  max-height: 550px;
  overflow: hidden;
  transition: all 0.25s;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-md);
  cursor: pointer;
  .operate {
    /* visibility: hidden; */
  }
  &:hover {
    box-shadow: var(--shadow-md);
    .operate {
      visibility: visible;
    }
  }
  .icon-trash {
    &:hover {
      color: var(--color-error) !important;
    }
  }

  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--color-border-primary);
    line-height: 24px;
    padding: 10px 0;
  }
  ul {
    padding: var(--space-2) 0;
    max-height: 485px;
  }

  li {
    display: flex;
    align-items: center;
    line-height: 30px;
    /* 彩色选项画成 24px 高的标签后，flex 行的高度由标签决定，靠 min-height 保住原来的行距 */
    min-height: 30px;

    &.more {
      position: absolute;
      width: 100%;
      bottom: 0;
      background-color: var(--color-background-primary);
      color: var(--color-text-secondary);
    }
  }
`;

const OptionItem = (props: ApiPayload) => {
  const { appId, collectionId, name, colorful, handleClick, pos, status, readonly, onClick = () => {} } = props;
  const options = getOptions({ options: props.options });

  const getPos = () => {
    if (!pos) return {};
    return { transform: `translate(${pos.left}px,${pos.top}px)` };
  };

  const translateInfo = getTranslateInfo(appId, null, collectionId);
  return (
    <ListItem style={{ ...getPos() }} status={status} onClick={readonly ? undefined : onClick}>
      <div className="title Bold">
        <div className="name ellipsis">
          {translateInfo.name || name}
          {` ( ${options.length} )`}
        </div>
        <div className={cx('operate', { Hidden: readonly })}>
          <Tooltip placement="bottom" title={_l('编辑')}>
            <Icon
              icon="edit"
              className="textTertiary hoverColorPrimary Font16 pointer"
              onClick={() => handleClick('edit')}
            />
          </Tooltip>
          <div className="InlineBlock" onClick={e => e.stopPropagation()}>
            <OperateList {...props} status={status} />
          </div>
        </div>
      </div>
      <ul>
        {options
          .filter(item => !item.isDeleted)
          .map(({ color, value }, index) => (
            <li key={index}>
              {colorful ? (
                <OptionChip color={color || ''} title={value || ''}>
                  {value}
                </OptionChip>
              ) : (
                <div className="name ellipsis flex">{value}</div>
              )}
            </li>
          ))}
        {options.length > 15 && <li className="more">{_l('更多 ...')}</li>}
      </ul>
    </ListItem>
  );
};

type OptionCollection = { collectionId: string; name: string } & Record<string, ApiPayload>;

export default function AllOptionList(props: ApiPayload) {
  const { projectId, appId } = props;
  const readonly = isAppSandboxInProduction(props.sandboxStatus);
  const $ref = useRef<HTMLDivElement>(null);
  const [{ createVisible }, setVisible] = useSetState({
    createVisible: false,
  });
  const [{ editIndex }, setIndex] = useSetState({ editIndex: -1 });
  const [loading, setLoading] = useState(false);
  const [posList, setPos] = useState([]);
  const [originalItems, setOriginalItems] = useState<OptionCollection[]>([]);
  const [items, setItems] = useState<OptionCollection[]>([]);
  const [searchValue, setSearchValue] = useState();
  const [currentTab, setCurrentTab] = useState(1);

  // 计算单个高度
  const computeHeight = (item: ApiPayload) => {
    return Math.min(MAX_HEIGHT + MARGIN, (getOptions(item) || []).length * LINE_HEIGHT + TITLE_AND_PADDING + MARGIN);
  };

  const waterfallList = (list: ApiPayload) => {
    const $dom = $ref.current;
    if (!$dom) return [];
    const wrapWidth = $dom.offsetWidth;
    const itemWidth = ITEM_WIDTH + MARGIN;
    const maxCol = wrapWidth / itemWidth;
    const firstLine = list.slice(0, maxCol);
    const others = list.slice(maxCol);

    let pos = firstLine.map((item: ApiPayload, index: number) => ({ top: 0, left: index * itemWidth, y: computeHeight(item) }));

    const findPrevItem = () => {
      const cols = groupBy(pos, 'left');
      return head(
        sortBy(
          keys(cols).map(key => maxBy(cols[key], 'y')),
          'y',
        ),
      );
    };

    others.forEach((item: ApiPayload) => {
      const { left, y } = findPrevItem();
      pos.push({ top: y, left, y: y + computeHeight(item) });
    });

    setPos(pos);
    return undefined;
  };

  useEffect(() => {
    getOptionList({ status: 1 });
  }, []);

  const getOptionList = ({ status }: { status?: number } = {}) => {
    setLoading(true);
    worksheetAjax
      .getCollectionsByAppId({ appId, status })
      .then(({ data = [] }) => {
        setOriginalItems(data);
        setItems(data);
        waterfallList(data);
        searchValue && handleSearch(searchValue, data);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleCreateOption = (item: ApiPayload) => {
    const nextList = items.concat(item);

    if (currentTab === 9) {
      setVisible({ createVisible: false });
      return;
    }

    setOriginalItems(nextList);
    setItems(nextList);
    waterfallList(nextList);
    setVisible({ createVisible: false });
  };

  const handleEdit = (data: ApiPayload) => {
    const nextData = { ...items[editIndex], ...data, collectionId: data.collectionId || items[editIndex]!.collectionId };
    const nextList = update(items, { [editIndex]: { $set: nextData } });
    setOriginalItems(nextList);
    setItems(nextList);
    waterfallList(nextList);
    setIndex({ editIndex: -1 });
  };

  const handleSearch = (value: string|undefined, data: OptionCollection[] = []) => {
    data = !_.isEmpty(data) ? data : originalItems;
    if (_.trim(value)) {
      const temp = _.filter(data, v => v.name.indexOf(_.trim(value)) > -1);
      setItems(temp);
      waterfallList(temp);
    } else {
      setItems(data);
      waterfallList(data);
    }
  };

  const renderContent = () => {
    if (loading) return <LoadDiv />;
    if (isEmpty(items)) {
      return (
        <EmptyStatus
          icon="dropdown"
          radiusSize={130}
          iconClassName="Font50"
          emptyTxt={_l('暂无选项集')}
          emptyTxtClassName="textTertiary Font17 mTop20"
        />
      );
    }

    return items.map((item, index) => (
      <OptionItem
        key={index}
        {...item}
        status={currentTab}
        index={index}
        projectId={projectId}
        appId={appId}
        readonly={readonly}
        pos={posList[index]}
        items={items}
        onClick={() => setIndex({ editIndex: index })}
        handleClick={(type: string) => {
          if (readonly) return;
          if (type === 'edit') {
            setIndex({ editIndex: index });
          }
        }}
        updateList={(data: ApiPayload) => {
          setOriginalItems(data);
          setItems(data);
          waterfallList(data);
        }}
      />
    ));
  };

  return (
    <div className="h100 flexColumn">
      <AppSettingHeader
        title={_l('选项集')}
        showSearch={true}
        addBtnName={readonly ? undefined : _l('新增选项集')}
        description={_l('将需要在不同工作表间共用的选项创建为选项集，维护选项的一致性')}
        handleSearch={value => {
          setSearchValue(value);
          handleSearch(value);
        }}
        handleAdd={() => setVisible({ createVisible: true })}
        link="https://help.mingdao.com/worksheet/option-set"
      />
      <div className="tabWrap mBottom15">
        {[
          { label: _l('启用'), value: 1 },
          { label: _l('停用'), value: 9 },
        ].map((item, index) => (
          <div
            key={index}
            className={cx('tabItem Hand', { active: item.value === currentTab })}
            onClick={() => {
              setCurrentTab(item.value);
              getOptionList({ status: item.value });
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
      <OptionListWrap className={cx('flex', { emptyWrap: isEmpty(items) })} ref={$ref}>
        {renderContent()}
      </OptionListWrap>
      {!readonly && createVisible && (
        <EditOptionList
          projectId={projectId}
          appId={appId}
          onOk={handleCreateOption}
          onCancel={() => setVisible({ createVisible: false })}
        />
      )}
      {!readonly && editIndex > -1 && (
        <EditOptionList
          {...items[editIndex]}
          appId={appId}
          projectId={projectId}
          onOk={handleEdit}
          onCancel={() => setIndex({ editIndex: -1 })}
        />
      )}
    </div>
  );
}
