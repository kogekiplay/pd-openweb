import { Fragment, useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

const MessageBox = styled.div`
  height: 36px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-sm);
  align-items: center;
  padding: 0 var(--space-3);
  .icon-trash:hover {
    color: var(--color-error) !important;
  }
`;

type ButtonDescriptor = {
  key?: string | undefined;
  nameKey?: string | undefined;
  descKey?: string | undefined;
  title: string;
  placeholder?: string | undefined;
  namePlaceholder?: string | undefined;
  descPlaceholder?: string | undefined;
};
type ButtonNames = Record<string, string | undefined>;
type Props = {
  buttons?: ButtonDescriptor[] | undefined;
  data: Record<string, unknown>;
  updateSource: (patch: ButtonNames) => void;
};

export default ({ buttons = [], data, updateSource }: Props) => {
  const [visible, setVisible] = useState(false);
  const [cacheData, setCacheData] = useState<ButtonNames>({});
  const buttonNames = buttons.map(o => data[o.key!]).filter(o => o);

  const generateData = (isEmpty = false) => {
    const obj: ButtonNames = {};

    buttons.forEach(o => {
      const nameKey = o.nameKey || o.key;
      const descKey = o.descKey;

      obj[nameKey!] = isEmpty ? '' : (data[nameKey!] as string | undefined);

      if (descKey) {
        obj[descKey] = isEmpty ? '' : (data[descKey] as string | undefined);
      }
    });

    return obj;
  };

  return (
    <Fragment>
      <div className="Font13 bold mTop25">{_l('按钮名称')}</div>

      <MessageBox className="mTop10 flexRow">
        <div className="flex mRight20 ellipsis Font12">
          {!buttonNames.length ? (
            <span>{_l('系统默认')}</span>
          ) : (
            <span className="bold">{_l('自定义（%0）', buttonNames.join('、'))}</span>
          )}
        </div>

        {!!buttonNames.length && (
          <Tooltip title={_l('清空')}>
            <span className="mRight15">
              <Icon
                type="trash"
                className="textSecondary Font14 pointer"
                onClick={() => updateSource(generateData(true))}
              />
            </span>
          </Tooltip>
        )}

        <Tooltip title={_l('编辑')}>
          <span>
            <Icon
              type="edit"
              className="textSecondary hoverColorPrimary Font14 pointer"
              onClick={() => {
                setCacheData(generateData());
                setVisible(true);
              }}
            />
          </span>
        </Tooltip>
      </MessageBox>

      {visible && (
        <Dialog
          className="workflowDialogBox workflowSettings"
          style={{ overflow: 'initial' }}
          overlayClosable={false}
          type="scroll"
          visible
          title={_l('按钮名称')}
          onCancel={() => setVisible(false)}
          width={580}
          onOk={() => {
            updateSource(cacheData);
            setVisible(false);
          }}
        >
          {buttons.map((o, i) => (
            <Fragment key={i}>
              <div className={cx('Font13 textSecondary bold', { mTop20: i !== 0 })}>{o.title}</div>
              <div className="mTop10 Font13 textSecondary">{_l('名称')}</div>
              <div className="flexRow">
                <input
                  name="buttonName1"
                  autoComplete="off"
                  type="text"
                  className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10 mTop10"
                  placeholder={o.namePlaceholder || o.placeholder}
                  defaultValue={cacheData[(o.nameKey || o.key)!]}
                  onChange={evt => setCacheData({ ...cacheData, [(o.nameKey || o.key)!]: evt.currentTarget.value })}
                  onBlur={evt =>
                    setCacheData({
                      ...cacheData,
                      [(o.nameKey || o.key)!]: evt.currentTarget.value.trim(),
                    })
                  }
                />
              </div>

              {!!o.descKey && (
                <Fragment>
                  <div className="mTop10 Font13 textSecondary">{_l('说明')}</div>
                  <div className="flexRow">
                    <input
                      name="buttonName2"
                      autoComplete="off"
                      type="text"
                      className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10 mTop10"
                      placeholder={o.descPlaceholder || _l('请输入按钮说明')}
                      defaultValue={cacheData[o.descKey!]}
                      onChange={evt => setCacheData({ ...cacheData, [o.descKey!]: evt.currentTarget.value })}
                      onBlur={evt =>
                        setCacheData({
                          ...cacheData,
                          [o.descKey!]: evt.currentTarget.value.trim(),
                        })
                      }
                    />
                  </div>
                </Fragment>
              )}
            </Fragment>
          ))}
        </Dialog>
      )}
    </Fragment>
  );
};
