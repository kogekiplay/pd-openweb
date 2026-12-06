import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import { defaultDoubleConfirm } from './config';

const Wrap = styled.div`
  .line {
    border-top: 1px solid var(--color-border-secondary);
    margin: var(--space-6) 0;
  }
  input {
    background: var(--color-background-input);
    color: var(--color-text-primary);
    border: 1px solid var(--color-border-primary);
  }
  .btnTxt {
    input {
      flex: 1;
    }
    span {
      width: 80px;
    }
  }
  .icon-ic_toggle_off {
    color: var(--color-text-disabled);
  }
  .icon-ic_toggle_on {
    color: var(--color-success);
  }
  .bold400 {
    font-weight: 400;
  }
  .remarkWrap {
    background: var(--color-background-secondary);
    border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    line-height: 36px;
    padding: 0 var(--space-3);
  }
  .borderTop {
    border-top: 1px solid var(--color-border-secondary);
    margin-top: var(--space-6);
    padding-top: var(--space-6);
  }
`;

type DoubleConfirm = typeof defaultDoubleConfirm & { confirmContent: string };

export default function DoubleConfirmationDialog(props: {
  doubleConfirm?: Partial<DoubleConfirm>;
  onCancel: () => void;
  visible: boolean;
  onChange: (settings: DoubleConfirm) => void;
}) {
  const { onCancel, visible, onChange } = props;
  const [{ doubleConfirm }, setState] = useSetState<{ doubleConfirm: Partial<DoubleConfirm> }>({
    doubleConfirm: _.isEmpty(props.doubleConfirm) ? defaultDoubleConfirm : props.doubleConfirm!,
  });
  return (
    <Dialog
      title={_l('确认层设置')}
      okText={_l('保存')}
      cancelText={_l('取消')}
      className="doubleConfirmDialog"
      width="560px"
      onCancel={onCancel}
      onOk={() => {
        const { confirmMsg = '', sureName = '', cancelName = '', confirmContent = '' } = doubleConfirm;
        onChange({
          confirmMsg: confirmMsg.trim() || _.get(props, 'doubleConfirm.confirmMsg') || defaultDoubleConfirm.confirmMsg,
          sureName: sureName.trim() || _.get(props, 'doubleConfirm.sureName') || defaultDoubleConfirm.sureName,
          cancelName: cancelName.trim() || _.get(props, 'doubleConfirm.cancelName') || defaultDoubleConfirm.cancelName,
          confirmContent: confirmContent.trim(),
        });
      }}
      visible={visible}
    >
      <Wrap>
        <h5 className="Bold Font14">{_l('提示信息')}</h5>
        <p className="Bold mTop30">{_l('标题')}</p>
        <input
          name="submitFormSettingDoubleConfirmDialog1"
          autoComplete="off"
          className="mTop10"
          value={_.get(doubleConfirm, 'confirmMsg')}
          onChange={event => {
            setState({
              doubleConfirm: {
                ...doubleConfirm,
                confirmMsg: event.target.value,
              },
            });
          }}
        />
        <p className="mTop24 bold">{_l('详细内容')}</p>
        <input
          name="submitFormSettingDoubleConfirmDialog2"
          autoComplete="off"
          className="mTop10"
          value={doubleConfirm.confirmContent}
          onChange={event => {
            setState({
              doubleConfirm: {
                ...doubleConfirm,
                confirmContent: event.target.value,
              },
            });
          }}
        />
        <h5 className="Bold Font14 borderTop ">{_l('按钮文案')}</h5>
        <div className="flexRow btnTxt alignItemsCenter mTop10">
          <span className="bold400">{_l('确认按钮')}</span>
          <input
            name="submitFormSettingDoubleConfirmDialog3"
            autoComplete="off"
            value={_.get(doubleConfirm, 'sureName')}
            onChange={event => {
              setState({
                doubleConfirm: {
                  ...doubleConfirm,
                  sureName: event.target.value,
                },
              });
            }}
          />
        </div>
        <div className="flexRow btnTxt alignItemsCenter mTop10">
          <span className="bold400">{_l('取消按钮')}</span>
          <input
            name="submitFormSettingDoubleConfirmDialog4"
            autoComplete="off"
            value={_.get(doubleConfirm, 'cancelName')}
            onChange={event => {
              setState({
                doubleConfirm: {
                  ...doubleConfirm,
                  cancelName: event.target.value,
                },
              });
            }}
          />
        </div>
      </Wrap>
    </Dialog>
  );
}
