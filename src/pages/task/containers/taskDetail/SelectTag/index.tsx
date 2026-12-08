import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import tagAjax from 'src/api/tag';
import ajaxRequest from 'src/api/taskCenter';

const DropWrap = styled.ul`
  li {
    display: flex;
    align-items: center;
    height: 28px;
    padding: var(--space-2);
    &:hover {
      background: var(--color-primary-focus-outer);
    }
    .point {
      width: 10px;
      height: 10px;
      border-radius: var(--radius-circle);
      display: inline-block;
      margin-right: 6px;
    }
  }
`;

const EmptyDrop = styled.div`
  padding: 6px var(--space-3);
`;

const Tag = styled.div`
  font-size: var(--font-xs);
  background-color: var(--color-background-disabled);
  padding: 0 10px;
  border-radius: var(--radius-pill);
  max-width: 360px;
  height: 22px;
  display: flex;
  align-items: center;
  .removeIcon {
    margin-left: var(--space-2);
  }
  .point {
    width: 10px;
    height: 10px;
    margin-right: 6px;
    border-radius: 50%;
  }
`;

const SelectWrap = styled(Select)`
  /* v5 的 .ant-select-selection-overflow 在 v6 没有了，多个胶囊直接是
     .ant-select-content 的 flex 子元素（多选时 flex-wrap: wrap）。 */
  .ant-select-content {
    gap: 6px;
  }
`;

function SelectTag(props: any) {
  const {
    taskID,
    batchTask = false,
    focus = false,
    defaultValue = [],
    addTaskTag = () => {},
    dispatch = () => {},
    removeTasksTag = () => {},
    closeAddTags = () => {},
    ...base
  } = props;

  const selectRef = useRef<{ focus(): void }>(null);
  const [searchValue, setSearchValue] = useState<string | undefined>(undefined);
  const [tagList, setTagList] = useState<{ tagID: string; tagName: string; color?: string }[]>([]);
  const [value, setValue] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setValue(defaultValue.map((l: any) => l.tagID));

    return () => {
      debounceSearch.cancel();
    };
  }, [defaultValue]);

  useEffect(() => {
    if (focus && selectRef.current) {
      selectRef.current.focus();
      closeAddTags();
    }
  }, [focus]);

  const getTags = useCallback(
    (keywords?: any) => {
      setLoading(true);
      ajaxRequest
        .getTagsByTaskID({ taskID: batchTask ? '' : taskID, keywords: keywords || searchValue })
        .then(({ data }) => {
          setTagList(data);
          setLoading(false);
        });
    },
    [taskID],
  );

  const debounceSearch = useMemo(() => _.debounce(keywords => getTags(keywords), 500), [getTags]);

  const onSearch = (value: any) => {
    const trimmedValue = value.trim();

    setSearchValue(trimmedValue);
    debounceSearch(trimmedValue);
  };

  const addCallback = (item: any) => {
    (item.tagID || batchTask) && getTags();
    !item.tagID && setSearchValue(undefined);
  };

  const handleChange = (item: { tagID?: string; tagName?: string } = {}, type = 'add') => {
    const isAdd = type === 'add';

    if (isAdd) {
      batchTask
        ? tagAjax
            .addTaskTag2({
              taskIds: taskID,
              tagName: item.tagID ? item.tagName : searchValue!.trim(),
              tagID: item.tagID,
            })
            .then(res => {
              addCallback(item);
              setValue(value.concat(res.id));
            })
        : dispatch(
            addTaskTag(taskID, item.tagID || 'createNewTagsID', item.tagID ? item.tagName : searchValue!.trim(), () =>
              addCallback(item),
            ),
          );
    } else {
      batchTask
        ? tagAjax.removeTasksTag({ sourceIds: taskID, tagId: item.tagID }).then(() => {
            getTags();
            setValue(value.filter(l => l !== item.tagID));
          })
        : dispatch(removeTasksTag(taskID, item.tagID, () => getTags()));
    }
  };

  const dropdownRender = () => {
    if (!tagList.length && !searchValue) return null;

    return (
      <DropWrap className="taskTagList">
        {searchValue && (
          <EmptyDrop className="colorPrimary Font13 Hand" onClick={() => handleChange()}>
            {_l('创建标签')}“{searchValue}”
          </EmptyDrop>
        )}
        {tagList
          .filter(l => _.includes(_.toLower(l.tagName), _.toLower(searchValue)) && !_.includes(value, l.tagID))
          .map(item => (
            <li key={`taskTagList-${item.tagID}`} onClick={() => handleChange(item, 'add')}>
              {item.color && <span className="point" style={{ background: item.color }}></span>}
              <span className="text overflow_ellipsis">{item.tagName}</span>
            </li>
          ))}
      </DropWrap>
    );
  };

  const tagRender = (tag: any) => {
    const item = _.find(defaultValue.concat(tagList), l => l.tagID === tag.value);

    if (!item) return null;

    return (
      <Tag>
        {item.color && <span className="point" style={{ background: item.color }}></span>}
        <span className="ellipsis">{item.tagName}</span>
        <Icon
          icon="clear"
          className="removeIcon textTertiary Hand"
          onClick={e => {
            e.preventDefault();
            e.stopPropagation();
            handleChange(item, 'remove');
          }}
        />
      </Tag>
    );
  };

  return (
    <SelectWrap
      {...base}
      ref={selectRef}
      mode="tags"
      className=""
      classNames={{ popup: { root: cx({ hide: !searchValue && !tagList.length }) } }}
      loading={loading}
      variant="borderless"
      labelInValue
      placeholder={_l('+添加标签')}
      disabled={false}
      value={value}
      // tags 模式恒开搜索，传对象同样是开，所以并进来等价
      showSearch={{ searchValue, onSearch }}
      style={{ width: '100%' }}
      fieldNames={{ label: 'tagName', value: 'tagID' }}
      tokenSeparators={[',']}
      options={[]}
      tagRender={tagRender}
      popupRender={() => dropdownRender()}
      onFocus={() => getTags()}
    />
  );
}

export default SelectTag;
