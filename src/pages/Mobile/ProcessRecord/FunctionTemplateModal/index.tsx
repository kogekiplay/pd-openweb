import { Component, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Popup } from 'antd-mobile';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import instanceAJAX from 'src/pages/workflow/apiV2/instance';

const Wrap = styled.div`
  .searchWrap {
    padding: 7px 15px;
    border-radius: var(--radius-pill);
    background-color: var(--color-background-secondary);
    position: relative;
    margin: 10px;
    input {
      width: 100%;
      border: none;
      padding-left: 10px;
      padding-right: var(--space-8);
      background-color: var(--color-background-secondary);
    }
    .icon-close {
      position: absolute;
      right: 4px;
      min-width: 36px;
      min-height: 36px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  }
  .opinionsWrap {
    overflow-y: auto;
    padding: 0 10px;
    .opinionItem {
      font-size: 17px;
      padding: var(--space-3) 0;
      border-bottom: 1px solid var(--color-border-secondary);
    }
    .opinionDeleteBtn {
      min-width: 36px;
      min-height: 36px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: -8px -8px -8px 0;
      flex-shrink: 0;
    }
  }
`;

type Opinion = { opinion: string };
interface ModalProps {
  visible: boolean;
  instanceId: string;
  opinionList?: Opinion[] | undefined;
  opinions?: { value: string }[] | undefined;
  inputType?: number | undefined;
  updateOpinionList: (list: Opinion[]) => void;
  onSelect: (opinion: string) => void;
  onClose: () => void;
  onCustom: () => void;
}

class ModalWrap extends Component<ModalProps, { searchValue: string; opinionList: Opinion[] }> {
  constructor(props: ModalProps) {
    super(props);
    this.state = {
      searchValue: '',
      opinionList: props.opinionList || [],
    };
  }
  renderInput() {
    const { searchValue } = this.state;
    return (
      <div className="searchWrap valignWrapper">
        <Icon icon="search" className="textTertiary Font20 pointer" />
        <input
          name="processRecordFunctionTemplateModal"
          autoComplete="off"
          value={searchValue}
          type="text"
          placeholder={_l('搜索')}
          onChange={e => {
            this.setState({
              searchValue: e.target.value,
            });
          }}
        />
        {searchValue && (
          <Icon
            icon="close"
            className="textSecondary Font20 pointer"
            onClick={() => {
              this.setState({
                searchValue: '',
              });
            }}
          />
        )}
      </div>
    );
  }

  deleteOpinion = (opinion: string) => {
    const { instanceId, updateOpinionList } = this.props;
    const { opinionList } = this.state;

    instanceAJAX.removeOperation({ id: instanceId, opinion }).then(res => {
      if (res) {
        const list = opinionList.filter(item => item.opinion !== opinion);

        this.setState({ opinionList: list });
        updateOpinionList(list);
        alert(_l('删除成功'));
      }
    });
  };

  override render() {
    const { visible, onSelect, onClose, onCustom, opinions = [], inputType } = this.props;
    const { searchValue, opinionList } = this.state;

    return (
      <Popup visible={visible} onClose={onClose} className="mobileModal full">
        <Wrap className="flexColumn leftAlign h100">
          {this.renderInput()}
          <div className="flex opinionsWrap">
            {inputType === 2 && (
              <div
                className="opinionItem colorPrimary"
                onClick={() => {
                  onSelect('');
                  onClose();
                }}
              >
                {_l('清除选择')}
              </div>
            )}

            {opinions
              .filter(data => data.value.toLocaleLowerCase().includes(searchValue.toLocaleLowerCase()))
              .map((data, index: number) => (
                <Fragment key={index}>
                  {index === 0 && <div className="opinionItem bold Font14">{_l('选择预设')}</div>}
                  <div
                    className="opinionItem textPrimary"
                    onClick={() => {
                      onSelect(data.value);
                      onClose();
                    }}
                  >
                    {data.value}
                  </div>
                </Fragment>
              ))}

            {opinionList
              .filter(data => data.opinion.toLocaleLowerCase().includes(searchValue.toLocaleLowerCase()))
              .map((data, index: number) => (
                <Fragment key={index}>
                  {index === 0 && <div className="opinionItem bold Font14">{_l('上次输入')}</div>}
                  <div
                    className="opinionItem textPrimary flexRow alignItemsCenter justifyContentBetween"
                    onClick={() => {
                      onSelect(data.opinion);
                      onClose();
                    }}
                  >
                    <div>{data.opinion}</div>
                    <Icon
                      icon="delete2"
                      className="opinionDeleteBtn Font20 textSecondary"
                      onClick={e => {
                        e.stopPropagation();
                        this.deleteOpinion(data.opinion);
                      }}
                    />
                  </div>
                </Fragment>
              ))}
          </div>
          {inputType === 1 && (
            <div className="btnsWrapper valignWrapper flexRow pAll10">
              <Button
                color="primary"
                className="flex Font12 bold"
                onClick={() => {
                  onClose();
                  onCustom();
                }}
              >
                {_l('手动输入')}
              </Button>
            </div>
          )}
        </Wrap>
      </Popup>
    );
  }
}

export default function functionTemplateModal(props: Omit<ModalProps, 'onClose' | 'visible'>) {
  const div = document.createElement('div');

  document.body.appendChild(div);

  const root = createRoot(div);

  function destory() {
    root.unmount();
    document.body.removeChild(div);
  }

  root.render(<ModalWrap visible {...props} onClose={destory} />);
}
