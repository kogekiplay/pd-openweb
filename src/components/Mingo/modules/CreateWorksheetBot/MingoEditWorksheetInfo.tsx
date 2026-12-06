import { Fragment, useEffect, useState } from 'react';
import { useMeasure } from 'react-use';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import { isEmpty } from 'lodash';
import styled from 'styled-components';
import { Icon, Input, SvgIcon } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';
import { MINGO_TASK_STATUS } from 'src/components/Mingo/ChatBot/enum';
import { emitter } from 'src/utils/common';

const Con = styled.div`
  padding: var(--space-3);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-primary);
  background: var(--color-primary-transparent);
  margin-bottom: 10px;
  .label {
    font-size: var(--font-sm);
    color: var(--color-text-secondary);
    margin-bottom: 5px;
    font-weight: bold;
  }
  .content:not(:last-child) {
    margin-bottom: 10px;
  }
  .generate-worksheet-controls {
    margin: 6px 0;
    background: var(--color-mingo);
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: var(--space-3);
    border-radius: var(--radius-pill);
    color: var(--color-white);
    font-size: var(--font-sm);
    font-weight: bold;
    cursor: pointer;
  }
  .icon-select-trigger {
    height: 36px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    background: var(--color-background-input);
    padding: 0 10px;
  }
  &:not(.is-editing) {
    padding: 9px;
    background: var(--color-primary-transparent);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    .iconCon {
      width: 46px;
      height: 46px;
      border-radius: var(--radius-md);
      background: var(--color-background-tertiary);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .worksheetName {
      font-size: 15px;
      color: var(--color-text-title);
      margin-left: 13px;
    }
  }
`;

const IconSelector = styled.div`
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  .title {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
  }
  .iconList {
    margin-top: 10px;
    .iconItem {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-text-secondary);
      &:hover {
        background: var(--color-background-hover);
      }
      &.active {
        color: var(--color-mingo);
        background: var(--color-mingo-transparent);
      }
    }
  }
`;

function checkIsEditing(taskStatus: number | undefined) {
  return (
    taskStatus === MINGO_TASK_STATUS.CREATE_WORKSHEET_ASSIGNMENT_BEGIN_CREATE_WORKSHEET ||
    taskStatus === MINGO_TASK_STATUS.CREATE_WORKSHEET_ASSIGNMENT_CREATE_WORKSHEET_SUCCESS
  );
}

export default function MingoEditWorksheetInfo({
  taskStatus,
  icons,
  onBeginGenerateWidgets = () => {},
  appId,
  worksheetId,
  ...rest
}: {
  appId?: string | undefined;
  worksheetId?: string;
  taskStatus?: number | undefined;
  icons: ReadonlyArray<{ icon?: string | undefined; fileName: string }>;
  worksheetName?: string | undefined;
  iconName?: string | undefined;
  onBeginGenerateWidgets?: () => void;
  [key: string]: unknown;
}) {
  const [worksheetName, setWorksheetName] = useState(rest.worksheetName);
  const [selectedIconName, setSelectedIconName] = useState(rest.iconName);
  const [isEditing, setIsEditing] = useState(checkIsEditing(taskStatus));
  const [popupVisible, setPopupVisible] = useState(false);
  const [ref, { width }] = useMeasure();
  useEffect(() => {
    setIsEditing(checkIsEditing(taskStatus));
  }, [taskStatus]);
  return (
    <Con className={cx(isEditing && 'is-editing')} ref={ref}>
      {isEditing && (
        <Fragment>
          <div className="label">{_l('名称')}</div>
          <div className="content">
            <Input
              className="w100 Font14"
              value={worksheetName}
              onChange={value => {
                setWorksheetName(value);
              }}
              onBlur={() => {
                //
              }}
            />
          </div>
          <div className="label">{_l('图标')}</div>
          <div className="content">
            <Trigger
              action={['click']}
              popupVisible={popupVisible}
              onPopupVisibleChange={setPopupVisible}
              autoDestroy
              popup={
                <IconSelector style={{ width: width }}>
                  <div className="title">{_l('AI推荐')}</div>
                  <div className="iconList t-flex t-flex-row t-flex-wrap">
                    {icons.map(icon => (
                      <div
                        className={cx('iconItem', { active: selectedIconName === icon.fileName })}
                        key={icon.icon}
                        onClick={e => {
                          setSelectedIconName(icon.fileName);
                          setPopupVisible(false);
                          e.stopPropagation();
                        }}
                      >
                        <SvgIcon
                          url={`https://fp1.mingdaoyun.cn/customIcon/${icon.fileName}.svg`}
                          size={22}
                          fill={selectedIconName === icon.fileName ? 'var(--color-mingo)' : 'var(--color-text-secondary)'}
                        />
                      </div>
                    ))}
                  </div>
                </IconSelector>
              }
              popupAlign={{
                points: ['tl', 'bl'],
                offset: [0, 2],
              }}
            >
              <div className="icon-select-trigger">
                <SvgIcon
                  url={`https://fp1.mingdaoyun.cn/customIcon/${selectedIconName}.svg`}
                  fill={selectedIconName ? 'var(--color-mingo)' : 'var(--color-text-secondary)'}
                  size={22}
                />
                <Icon icon="arrow-down-border" className="textTertiary Font15" />
              </div>
            </Trigger>
          </div>
          <div
            className="generate-worksheet-controls"
            onClick={() => {
              if (checkIsEditing(taskStatus)) {
                onBeginGenerateWidgets();
              } else {
                if (isEmpty(worksheetName)) {
                  alert(_l('请输入名称'), 3);
                  return;
                }

                appManagementAjax
                  .editWorkSheetInfoForApp({
                    worksheetId,
                    appId,
                    worksheetName,
                    icon: selectedIconName,
                    sourceType: 1,
                  })
                  .then(() => {
                    alert(_l('保存成功'));
                    setIsEditing(false);
                    emitter.emit('UPDATE_WORKSHEET_NAME', { worksheetId, worksheetName });
                  })
                  .catch(() => {});
              }
            }}
          >
            {checkIsEditing(taskStatus) ? _l('下一步，生成表单字段') : _l('确定')}
          </div>
        </Fragment>
      )}
      {!isEditing && (
        <Fragment>
          <div className="t-flex t-flex-row t-items-center t-space-between">
            <div className="iconCon">
              <SvgIcon
                url={`https://fp1.mingdaoyun.cn/customIcon/${selectedIconName}.svg`}
                fill={'var(--color-mingo)'}
                size={22}
              />
            </div>
            <span className="worksheetName">{worksheetName}</span>
          </div>
          <Icon icon="edit" className="textTertiary Font15 Hand" onClick={() => setIsEditing(true)} />
        </Fragment>
      )}
    </Con>
  );
}
