import type { ReactNode } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import { useRef, useState } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import CustomFields from 'src/components/Form';
import type { getSubmitDataAction } from 'src/components/Form/store/actions';
import type { EntranceRef } from 'src/components/Form/store/entranceTypes';

export type PortalFormRef = EntranceRef & {
  getSubmitData?(): ReturnType<typeof getSubmitDataAction> | undefined;
};

const UserInfoDialogWrap = styled.div`
  display: flex;
  width: 100%;
  .customFieldsContainer {
    width: 100%;
    padding-top: 26px;
    flex: 1;
  }
  .customFormErrorMessage {
  }
`;

export type PortalUserField = FormControl & { alias?: string | undefined };
type Props = {
  show?: boolean | undefined;
  setShow: (show: boolean) => void;
  title?: ReactNode;
  classNames?: string | undefined;
  currentData?: PortalUserField[] | undefined;
  appId?: string | undefined;
  exAccountId?: string | undefined;
  onOk: (data: (FormControl & { controlId: string })[], ids: string[]) => void;
};

export default function UserInfoDialog(props: Props) {
  const { setShow, show, title, classNames, currentData = [], appId } = props;
  const customwidget = useRef<PortalFormRef | null>(null);
  const [ids, setIds] = useState<string[]>([]);

  return (
    <Dialog
      title={title || _l('修改用户信息')}
      okText={_l('保存')}
      cancelText={_l('取消')}
      className={cx('userInfoDialog', classNames)}
      headerClass="userInfoDialogTitle"
      bodyClass="userInfoDialogCon"
      width={800}
      onCancel={() => {
        setShow(false);
      }}
      onOk={() => {
        const submitData = customwidget.current?.getSubmitData?.();
        if (!submitData || submitData.hasError) return;
        const { data = [] } = submitData;

        if (data.find(o => o.type === 29 && safeParse(o.value, 'array').length > 5)) {
          alert(_l('最多只能关联 5 条记录'), 3);
          return;
        }

        props.onOk(data as (FormControl & { controlId: string })[], ids);
        setShow(false);
      }}
      visible={show}
      updateTrigger="fasle"
    >
      <UserInfoDialogWrap>
        <CustomFields
          disableRules
          appId={appId}
          ref={customwidget}
          data={currentData
            .map(o => {
              return { ...o, size: 12 }; //全部按整行显示
            })
            .filter(o => !['avatar', 'roleid', 'status'].includes(o.alias!))}
          onChange={(_data: FormControl[], ids: string[]) => {
            setIds(ids);
          }}
        />
      </UserInfoDialogWrap>
    </Dialog>
  );
}
