import { useState } from 'react';
import { useSetState } from 'react-use';
import { Button, ConfigProvider, Modal } from 'antd';
import update from 'immutability-helper';
import _ from 'lodash';
import styled from 'styled-components';
import { v4 as uuidv4 } from 'uuid';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { dealUserId } from 'src/pages/widgetConfig/util/data.js';
import { getThemeColors } from 'src/utils/project';
import { EditWidgetContent, Header } from '../../../styled';
import SideWrap from '../../SideWrap';
import BtnGroupSetting from './btnGroupSetting';
import BtnList from './btnList';
import BtnSetting from './btnSetting';
import ButtonDisplay from './ButtonDisplay';
import { GET_DEFAULT_BUTTON_LIST } from './config';

const BtnWrap = styled.div`
  background-color: var(--color-background-tertiary);
  height: 100%;
  display: flex;

  .btnGroup {
    display: flex;
    flex-direction: column;
    flex: 1;
    justify-content: space-between;
    padding: 10px var(--space-6);
    overflow: auto;
  }
`;
const DefaultItem = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  background-color: var(--color-background-card);
  margin-top: 15px;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  &:hover {
    box-shadow: var(--shadow-lg);
  }
  .btnWrap {
    margin: var(--space-2) 10px;
  }
`;

export default function Btn(props: any) {
  const { apk, projectId, widget, onEdit, onClose } = props;

  const { button } = widget;

  const [btnSetting, setSetting] = useSetState(button);
  const { buttonList, config } = btnSetting;

  const [activeIndex, setIndex] = useState(0);
  const [errorBtns, setErrorBtns] = useState<number[]>([]);

  const [visible, setVisible] = useState(_.isEmpty(button));

  const setBtnSetting = (config: any) => {
    setSetting(update(btnSetting, { buttonList: { [activeIndex]: { $apply: (item: any) => ({ ...item, ...config }) } } }));
  };

  const addBtn = () => {
    const COLORS = getThemeColors(projectId);
    const lastButton = buttonList[buttonList.length - 1] || {};
    const colorIndex = COLORS.indexOf(lastButton.color);
    const defaultColor = PLATFORM_PRIMARY;
    const color = colorIndex === -1 ? defaultColor : COLORS[colorIndex + 1] || COLORS[0];
    const { btnType } = btnSetting.config || {};
    const data: { name: string; color: string | undefined; id: string; config?: any } = { name: _l('我是按钮'), color, id: uuidv4() };

    if (btnType === 2) {
      const icon = 'custom_actions';
      const iconUrl = `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`;
      data.config = {
        icon,
        iconUrl,
        isNewBtn: true,
      };
    }

    setIndex(buttonList.length);
    setSetting(update(btnSetting, { buttonList: { $push: [data] } }));
  };

  const handleDel = () => {
    if (buttonList.length <= 1) {
      alert(_l('仅剩一个按钮了，无法删除'), 3);
      return;
    }

    setSetting(update(btnSetting, { buttonList: { $splice: [[activeIndex, 1]] } }));
    setIndex(Math.max(activeIndex - 1, 0));
  };

  const handleCopy = () => {
    const data = _.cloneDeep(buttonList[activeIndex]);
    const config = _.get(data, 'config') || {};
    data.id = uuidv4();
    data.btnId = null;
    data.filterId = null;
    if (config.isFilter) {
      data.config = { ...config, isFilter: undefined };
    }

    setSetting(update(btnSetting, { buttonList: { $splice: [[activeIndex + 1, 0, data]] } }));
  };

  const handleSave = () => {
    // 验证业务流程是否有必填项
    const { buttonList } = btnSetting;
    const emptyParamBtns: number[] = [];
    buttonList.forEach((btn: any, index: number) => {
      const { inputs } = btn.config || {};
      const requiredInput = _.find(inputs, { required: true });

      if (requiredInput && _.isEmpty(requiredInput.value)) {
        emptyParamBtns.push(index);
      }
    });
    if (emptyParamBtns.length) {
      setErrorBtns(emptyParamBtns);
      alert(_l('业务流程有必填参数，请完善'), 3);
    } else {
      // 替换 inputs values
      buttonList.forEach((btn: any) => {
        const { inputsIsEdit, inputs } = btn.config || {};

        if (inputsIsEdit) {
          inputs.forEach((input: any) => {
            if ([26, 27, 48].includes(input.type)) {
              const { advancedSetting } = dealUserId({
                ...input,
                advancedSetting: {
                  defsource: JSON.stringify(input.value),
                  enumDefault: _.includes([26, 27, 48], input.type) ? 1 : input.advancedSetting.enumDefault,
                },
              });
              input.value = JSON.parse(advancedSetting!.defsource!);
            }
          });
          delete btn.config.inputsIsEdit;
        }
      });
      onEdit({ button: btnSetting });
    }
  };

  return visible ? (
    <SideWrap headerText={_l('选择按钮样式')} onClose={onClose} className="btnSideContentWrap">
      {GET_DEFAULT_BUTTON_LIST().map((item, i) => (
        <DefaultItem
          key={i}
          className="defaultItem"
          onClick={() => {
            item.buttonList.forEach((btn: { name: string; color: string; id?: string }) => {
              btn.id = uuidv4();
            });
            setSetting(item);
            setVisible(false);
          }}
        >
          <ButtonDisplay displayMode="" {...item} />
        </DefaultItem>
      ))}
    </SideWrap>
  ) : (
    <Modal
      styles={{ mask: { zIndex: 999 } }}
      wrapClassName="customPageButtonWrap"
      className="editWidgetDialogWrap"
      open
      transitionName=""
      maskTransitionName=""
      width="100%"
      footer={null}
      centered={true}
      onCancel={onClose}
      closeIcon={<Icon icon="close Font24 hoverColorPrimary" />}
    >
      <Header>
        <div className="typeName">{_l('按钮')}</div>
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
        <BtnWrap>
          <div className="btnGroup">
            <BtnGroupSetting {...props} {...btnSetting} setSetting={setSetting} addBtn={addBtn} />
            <BtnList
              {...props}
              {...btnSetting}
              themeColor={apk.iconColor}
              customPageConfig={props.config}
              errorBtns={errorBtns}
              activeIndex={activeIndex}
              onClick={({ index }: { index?: number; [key: string]: any }) => setIndex(index!)}
            />
          </div>
          <BtnSetting
            {...props}
            activeIndex={activeIndex}
            btnSetting={buttonList[activeIndex]}
            widgetBtnSetting={btnSetting}
            btnConfig={config}
            setBtnSetting={setBtnSetting}
            setSetting={setSetting}
            onDel={handleDel}
            onCopy={handleCopy}
          />
        </BtnWrap>
      </EditWidgetContent>
    </Modal>
  );
}
