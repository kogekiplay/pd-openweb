import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import AvatorInfo from 'src/pages/Personal/personalInfo/modules/AvatorInfo.jsx';
import 'src/pages/Personal/personalInfo/modules/index.less';

const Wrap = styled.div`
  p,
  h5 {
    margin: 0;
  }
  padding: var(--space-5);
  width: 640px;
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-primary);
  box-shadow: var(--shadow-md);
  border-radius: var(--radius-sm);
  position: absolute;
  z-index: 10;
  left: 60px;
  top: 100px;
  .title {
    font-weight: 400;
    margin-top: var(--space-6);
  }
  .upload,
  .logo {
    width: 58px;
    height: 58px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: 50%;
    margin-top: var(--space-2);
    display: inline-block;
    line-height: 56px;
    text-align: center;
    cursor: pointer;
  }
  input,
  textarea {
    border: 1px solid var(--color-border-primary);
    padding: var(--space-2) 58px var(--space-2) 15px;
    border-radius: var(--radius-sm);
    width: 100%;
    &:focus {
      border: 1px solid var(--color-primary);
    }
  }
  textarea {
    height: 72px;
    resize: none;
  }
  .btn {
    margin-top: var(--space-8);
    padding: var(--space-2) var(--space-8);
    background: var(--color-primary-solid);
    color: var(--color-on-primary);
    line-height: 1em;
    border-radius: var(--radius-sm);
    &:hover {
      background: var(--color-primary-dark);
    }
  }
  .num {
    position: absolute;
    right: 8px;
    bottom: 10px;
    color: var(--color-text-tertiary);
    pointer-events: none;
  }
`;

const WrapAvatorInfo = styled.div`
  .reviewBox {
    margin-left: 40px;
  }
`;

// 连接名称最多 50 字符，连接说明最多 1000 字符
const CONNECT_NAME_MAX_LENGTH = 50;
const CONNECT_EXPLAIN_MAX_LENGTH = 1000;

type Description = { iconName?: string | undefined; name?: string | undefined; explain?: string | undefined };
function ConnectDesDia(props: { data?: Description | undefined; onOk: (data: Description) => void }) {
  const [{ iconName, name, explain }, setState] = useSetState({
    iconName: _.get(props, ['data', 'iconName']),
    name: _.get(props, ['data', 'name']),
    explain: _.get(props, ['data', 'explain']),
    uploadLoading: false,
  });

  //编辑详细资料
  const handleUploadImg = () => {
    Dialog.confirm({
      width: 980,
      title: 'Logo',
      showFooter: false,
      dialogClasses: 'uploadAvatorDialogId_container',
      description: _l('支持.png、.jpg图片格式，不小于80*80px'),
      children: (
        <WrapAvatorInfo>
          <AvatorInfo
            editAvatar={(res: { url: string }) => {
              setState({ iconName: res.url });
            }}
            from="integration"
            label={_l('点击这里上传图片')}
            avatar={(iconName || ' ').split('imageView2')[0]}
            closeDialog={() => {
              $('.uploadAvatorDialogId_container').parent().remove();
            }}
            defaultType
            cropRadius={100}
          />
        </WrapAvatorInfo>
      ),
    });
  };

  return (
    <Wrap className="">
      <h5 className="textPrimary Font17 Bold">{_l('基础信息设置')}</h5>
      <p className="title pTop3">Logo</p>
      {iconName ? (
        <img src={iconName} alt="" className="logo InlineBlock mTop8" onClick={handleUploadImg} />
      ) : (
        <span className="upload" onClick={handleUploadImg}>
          <Icon icon="add" className="textSecondary Font28 TxtMiddle" />
        </span>
      )}
      <p className="txt textTertiary mTop6">{_l('支持.png、.jpg图片格式，不小于80*80px')}</p>
      <p className="title">{_l('连接名称')}</p>
      <div className="Relative">
        <input
          name="connectDesDialog1"
          autoComplete="off"
          type="text"
          value={name}
          className="Block mTop8"
          onChange={e => {
            let str = e.target.value;

            if (e.target.value.trim().length > CONNECT_NAME_MAX_LENGTH) {
              str = e.target.value.trim().slice(0, CONNECT_NAME_MAX_LENGTH);
            }

            setState({ name: str });
          }}
          placeholder={_l('例如：订单查询、物流查询')}
        />
        <span className="num">
          {(name || '').length}/{CONNECT_NAME_MAX_LENGTH}
        </span>
      </div>
      <p className="title">{_l('说明')}</p>
      <div className="Relative">
        <textarea
          name="connectDesDialog2"
          autoComplete="off"
          {...({ type: "text" } as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          value={explain}
          className="Block mTop8"
          onChange={e => {
            let str = e.target.value;

            if (e.target.value.trim().length > CONNECT_EXPLAIN_MAX_LENGTH) {
              str = e.target.value.trim().slice(0, CONNECT_EXPLAIN_MAX_LENGTH);
            }

            setState({ explain: str });
          }}
        />
        <span className="num">
          {(explain || '').length}/{CONNECT_EXPLAIN_MAX_LENGTH}
        </span>
      </div>
      <div
        className="btn Bold Right"
        onClick={e => {
          e.stopPropagation();
          props.onOk({
            iconName,
            name: !name!.trim() ? _l('未命名连接') : name,
            explain,
          });
        }}
      >
        {_l('保存')}
      </div>
    </Wrap>
  );
}

export default ClickAway.wrap(ConnectDesDia);
