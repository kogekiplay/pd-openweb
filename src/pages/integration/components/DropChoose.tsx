import { useEffect } from 'react';
import { useSetState } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getIconByType } from 'src/pages/widgetConfig/util';

const WrapChoose = styled.div`
  width: 260px;
  max-height: 300px;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
  .search {
    border-bottom: 1px solid var(--color-border-secondary);
    min-height: 35px;
    max-height: 35px;
    line-height: 35px;
    overflow: hidden;
    padding: 0 15px;
    input {
      border: none;
    }
  }
  ul {
    overflow: auto;
  }
  li {
    height: 36px;
    line-height: 36px;
    padding: 0 15px;
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .disabled {
    cursor: not-allowed;
    color: var(--color-text-tertiary);
  }
`;

export default function DropChoose(props: any) {
  const [{ keywords, list, visible }, setState] = useSetState({
    keywords: '',
    visible: false,
    list: [] as {
      disabled?: boolean;
      mdType?: number;
      dataType?: string;
      alias?: string;
      name?: string;
      [key: string]: any;
    }[],
  });
  useEffect(() => {
    setState({
      list: props.list || [],
    });
  }, [props]);
  useEffect(() => {
    setState({
      list: keywords
        ? props.list.filter(
            (o: any) => (o.alias || '').toLocaleLowerCase().indexOf((keywords || '').toLocaleLowerCase()) >= 0,
          )
        : props.list,
    });
  }, [keywords]);
  return (
    <Trigger
      popupVisible={visible}
      action={['click']}
      popup={() => {
        return (
          <WrapChoose className="WrapChoose flexColumn">
            <div className="search flexRow alignItemsCenter">
              <Icon icon="search" className="textTertiary Hand Font16 mRight5" />
              <input
                name="dropChoose"
                autoComplete="off"
                type="text"
                className="flex"
                placeholder={_l('搜索')}
                value={keywords}
                onChange={e => {
                  setState({
                    keywords: e.target.value,
                  });
                }}
              />
            </div>
            <ul className="flex">
              {list.length <= 0 ? (
                <div className="TxtCenter pTop45 pBottom50 textTertiary">{_l('暂无相关内容')}</div>
              ) : (
                list.map((o, index) => {
                  return (
                    <li
                      key={index}
                      onClick={() => {
                        if (o.disabled) {
                          return;
                        }

                        props.onChange(o);
                        setState({ visible: false, keywords: '' });
                      }}
                      className={`flexRow alignItemsCenter ${o.disabled ? 'disabled' : 'Hand'} flexRow`}
                    >
                      {o.mdType ? (
                        <Icon
                          icon={getIconByType(o.mdType, false)}
                          className={cx('Font16 textDisabled customIcon TxtMiddle')}
                        />
                      ) : (
                        !!o.dataType && <span className="textDisabled">{`[${o.dataType}]`}</span>
                      )}
                      <span
                        className={cx('textPrimary flex WordBreak overflow_ellipsis mLeft5', {
                          textDisabled: o.disabled,
                        })}
                      >
                        {o.alias || o.name}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          </WrapChoose>
        );
      }}
      getPopupContainer={() => document.body}
      onPopupVisibleChange={visible => {
        setState({ visible, keywords: '' });
      }}
      popupAlign={{
        points: ['cl', 'cr'],
        overflow: { adjustX: true, adjustY: true },
      }}
    >
      <Icon
        icon="task_add-02"
        className="mTop12 Hand Font24 TxtBottom InlineBlock"
        style={{ color: 'var(--color-border-primary)' }}
      />
    </Trigger>
  );
}
