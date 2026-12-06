import { useState } from 'react';
import { Button, ConfigProvider, Modal } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { EditWidgetContent, Header } from '../../../styled';
import Preview from './Preview';
import Setting from './Setting';

const Wrap = styled.div`
  height: 100%;
  display: flex;
`;

type ViewWidget = {
  viewId?: string | undefined;
  config?: { name?: string; objectId?: string; _workSheetName?: string; _viewName?: string };
};
type ViewProps<T extends ViewWidget> = {
  widget: T;
  onEdit: (widget: T) => void;
  onClose: () => void;
  [key: string]: unknown;
};

export default function View<T extends ViewWidget>(props: ViewProps<T>) {
  const { widget, onEdit, onClose } = props;

  const [setting, setSetting] = useState(widget);
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    const { viewId, config = {} } = setting;

    if (_.isEmpty(viewId)) {
      alert(_l('请选择视图'), 3);
      return;
    }

    if (_.isEmpty(config.name)) {
      config.name = `${config._workSheetName} (${config._viewName})`;
    }

    if (_.isEmpty(config.objectId)) {
      config.objectId = uuidv4();
    }

    delete config._workSheetName;
    delete config._viewName;
    onEdit(setting);
  };

  return (
    (<Modal
      styles={{ mask: { zIndex: 999 } }}
      wrapClassName="customPageViewWrap"
      className="editWidgetDialogWrap"
      open
      transitionName=""
      maskTransitionName=""
      width="100%"
      footer={null}
      centered={true}
      onCancel={onClose}
    >
      <Header>
        <div className="typeName">{_l('视图')}</div>
        <div className="flexRow valignWrapper">
          <ConfigProvider button={{ autoInsertSpace: false }}>
            <Button block className="save" shape="round" type="primary" onClick={handleSave}>
              {_l('保存')}
            </Button>
          </ConfigProvider>
          <Tooltip title={_l('关闭')} placement="bottom">
            <Icon icon="close" className="Font24 pointer mLeft16 textTertiary" onClick={onClose} />
          </Tooltip>
        </div>
      </Header>
      <EditWidgetContent>
        <Wrap>
          <Preview {...props} loading={loading} setting={setting} />
          <Setting
            {...props}
            setting={setting}
            setSetting={(data: Partial<T>) => {
              setSetting({
                ...setting,
                ...data,
              });
            }}
            setLoading={setLoading}
          />
        </Wrap>
      </EditWidgetContent>
    </Modal>)
  );
}
