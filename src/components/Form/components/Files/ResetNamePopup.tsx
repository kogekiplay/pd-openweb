import { useEffect, useRef, useState } from 'react';
import { Button, Input } from 'antd';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';

const ResetNameWrap = styled.div`
  width: 230px;
  border-radius: var(--radius-sm);
  .btns {
    justify-content: flex-end;
  }
`;

export default (props: {
  originalFileName?: string | undefined;
  isEdit?: boolean | undefined;
  setIsEdit?: ((value: boolean) => void) | undefined;
  onSave?: ((value: string) => void) | undefined;
  children: React.ReactElement;
}) => {
  const { originalFileName, isEdit, setIsEdit, onSave } = props;
  const [fileName, setFileName] = useState(originalFileName);
  const ref = useRef<React.ComponentRef<typeof Input.TextArea>>(null);

  const handleFocus = () => {
    setTimeout(() => {
      ref && ref.current && ref.current.resizableTextArea!.textArea!.select();
    }, 0);
  };

  useEffect(() => {
    if (isEdit) {
      setFileName(originalFileName);
    }
  }, [isEdit]);

  return (
    <Trigger
      action={['click']}
      popup={
        <ResetNameWrap className="card pAll10">
          <Input.TextArea
            ref={ref}
            autoFocus
            onFocus={handleFocus}
            value={fileName}
            rows={4}
            style={{ resize: 'none' }}
            onChange={event => {
              setFileName(event.target.value.trim());
            }}
          />
          <div className="flexRow alignItemsCenter mTop10 btns">
            <Button type="text" onClick={() => setIsEdit && setIsEdit(false)}>
              {_l('取消')}
            </Button>
            <Button
              type="primary"
              onClick={() => {
                if (_.isEmpty(fileName)) {
                  alert(_l('名称不能为空'), 2);
                  return;
                }

                onSave && onSave(fileName!);
                setIsEdit && setIsEdit(false);
              }}
            >
              {_l('保存')}
            </Button>
          </div>
        </ResetNameWrap>
      }
      popupVisible={isEdit!}
      onPopupVisibleChange={visible => setIsEdit && setIsEdit(visible)}
      popupAlign={{
        points: ['tc', 'bc'],
        offset: [0, 10],
        overflow: { adjustX: true, adjustY: true },
      }}
      autoDestroy={true}
    >
      {props.children}
    </Trigger>
  );
};
