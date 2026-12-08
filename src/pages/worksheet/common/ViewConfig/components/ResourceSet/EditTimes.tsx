import { useEffect } from 'react';
import { useSetState } from 'react-use';
import { TimePicker } from 'antd';
import localeEn from 'antd/es/date-picker/locale/en_US';
import localeJaJp from 'antd/es/date-picker/locale/ja_JP';
import localeZhCn from 'antd/es/date-picker/locale/zh_CN';
import localeZhTw from 'antd/es/date-picker/locale/zh_TW';
import cx from 'classnames';
import dayjs from 'dayjs';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';

const locales = { 'zh-Hans': localeZhCn, 'zh-Hant': localeZhTw, en: localeEn, ja: localeJaJp };
const locale = locales[md.global.Account.lang as keyof typeof locales] || localeEn;

const Wrap = styled.div`
  .add {
    line-height: 36px;
    padding: 0 var(--space-4);
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm);
    color: var(--color-primary-text);
    &:hover {
      background: var(--color-background-hover);
    }
    &.disable {
      cursor: not-allowed;
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .timeCon {
    .delete {
      opacity: 0;
    }

    &:hover {
      .delete {
        opacity: 1;
        color: var(--color-text-secondary);
        &:hover {
          color: var(--color-error-text);
        }
      }
    }
  }
  .rangePicker.ant-picker {
    height: 36px;
    line-height: 36px;
  }
`;

export default function (props: { showtime?: string | undefined; addTxt?: string | undefined; [key: string]: any }) {
  const { onClose, onChange } = props;
  const [{ showtime }, setState] = useSetState({
    showtime: [] as string[],
  });

  useEffect(() => {
    setState({
      showtime: (props.showtime || '').split('|'),
    });
  }, [props]);

  return (
    <Dialog
      visible
      title={<span className="Bold">{_l('设置工作时间')}</span>}
      width={480}
      onCancel={onClose}
      className="subListSortDialog"
      onOk={() => {
        onChange(showtime.filter(o => o).join('|'));
        onClose();
      }}
    >
      <Wrap className="flexColumn h100">
        {showtime.map((o, n) => {
          return (
            <div key={n} className="flexRow timeCon alignItemsCenter">
              <TimePicker.RangePicker
                className={cx('rangePicker w100 borderAll3 flex', { mTop12: n !== 0 })}
                format="HH:mm"
                value={(o ? o.split('-').map(item => dayjs(item, 'HH:mm')) : []) as [dayjs.Dayjs, dayjs.Dayjs]}
                hourStep={1}
                minuteStep={
                  /* antd 5 把类型收紧到 1..59，但 60 是刻意的：rc-picker 内部是
                     for (i = 0; i <= 59; i += step)，step=60 只产出 0，即「分钟只给整点」。
                     改成 59 或 30 都不等价，所以保留数值、只放宽类型。 */
                  60 as any
                }
                classNames={{ popup: { root: `filterDateRangeInputPopup_${n}` } }}
                onClick={() => {
                  const $arrow = $(`.filterDateRangeInputPopup_${n} .ant-picker-range-arrow`);

                  if ($arrow) {
                    setTimeout(() => {
                      const $arrows = $(`.filterDateRangeInputPopup_${n} .ant-picker-range-arrow`);
                      const arrowLeft = $arrows.css('left');
                      $(`.filterDateRangeInputPopup_${n} .ant-picker-panel-container`).css({
                        marginLeft: arrowLeft,
                      });
                    }, 200);
                  }
                }}
                onChange={(data, timeString) => {
                  if (data && data[0] && data[1] && dayjs(data[1]).diff(dayjs(data[0])) <= 0) {
                    alert(_l('结束时间不能早于或等于开始时间'), 3);
                    return;
                  }

                  setState({
                    showtime: showtime.map((a, i) => {
                      return i === n ? `${timeString[0]}-${timeString[1]}` : a;
                    }),
                  });
                }}
                locale={locale}
                showNow={true}
                allowClear={false}
              />
              <span
                className={cx('delete Hand InlineBlock mTop6 Bold TxtCenter mLeft10')}
                onClick={() => {
                  setState({
                    showtime: showtime.filter((_o, i) => i !== n),
                  });
                }}
              >
                <Icon icon="trash" className="Font16" />
              </span>
            </div>
          );
        })}
        <div className="">
          <span
            className={cx('add Hand InlineBlock mTop12 Bold TxtCenter')}
            onClick={() => {
              setState({
                showtime: showtime.concat(''),
              });
            }}
          >
            <Icon icon="plus" className="Font16 mRight5" />
            {props.addTxt || _l('时间段')}
          </span>
        </div>
      </Wrap>
    </Dialog>
  );
}
