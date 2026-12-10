import React, { useContext, useState } from 'react';
import { Drawer, Input } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Dialog, Icon, QiniuUpload, Radio, Slider, SortableList, Switch } from 'ming-ui';
import projectSettingApi from 'src/api/projectSetting';
import { AppearancePanelBridgeContext } from 'src/common/theme/appearancePanelSlot';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { upgradeVersionDialog } from 'src/components/upgradeVersion';
import { getRgbaByColor } from 'src/utils/controlCommon';
import BulletinSetting from './BulletinSetting';
import { themeColors } from './utils';

const SettingDrawer = styled(Drawer)`
  .ant-drawer-header {
    border-bottom: none;
    padding: var(--space-6);
  }
  .ant-drawer-header-title {
    flex-direction: row-reverse;
    .ant-drawer-title {
      font-size: var(--font-xl) !important;
      font-weight: bold !important;
    }
    .ant-drawer-close {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 44px;
      height: 44px;
      border-radius: var(--radius-sm);
      color: var(--color-text-secondary);
      &:hover {
        background: var(--color-background-hover);
      }
    }
  }
  .ant-drawer-content-wrapper {
    .ant-drawer-body {
      padding: 0 var(--space-6) var(--space-6);
    }
  }

  .sectionTitle {
    font-size: 15px;
    font-weight: bold;
    color: var(--color-text-primary);
  }
`;

const SettingItem = styled.div`
  padding: 18px 0;
  border-bottom: 1px solid var(--color-border-secondary);

  .settingHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    .titleText {
      font-size: var(--font-md);
      font-weight: bold;
      color: var(--color-text-title);
    }
    .descriptionText {
      margin-top: var(--space-1);
      font-size: var(--font-xs);
      color: var(--color-text-tertiary);
    }
  }
  .settingRadioGroup {
    display: flex;
    margin-top: var(--space-4);
    .ming.Radio {
      width: 200px;
    }
  }
  .logoBoxBorder {
    height: 40px;
    display: inline-block;
    position: relative;
    cursor: pointer;
    &:hover {
      .logoIconBox {
        display: block;
      }
    }
    .logoIconBox {
      display: none;
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      background: var(--color-background-overlay);
      color: var(--color-white);
      text-align: center;
      line-height: 40px;
      z-index: 2;
    }
    img {
      height: 100%;
    }
  }
  .logoHeightSet {
    display: flex;
    align-items: center;
    margin-top: var(--space-4);
    height: 36px;
    .contentText {
      font-size: var(--font-md);
      color: var(--color-text-title);
    }
  }
  .themeColorWrapper {
    margin-top: var(--space-5);
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    .colorItem {
      display: flex;
      align-items: center;
      width: 28px;
      height: 28px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      .insideBlock {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 8px;
        height: 20px;
        border-radius: var(--radius-sm);
        margin-left: var(--space-1);
        transition: width 0.2s ease;
        .icon-done {
          color: var(--color-white);
          font-size: var(--font-xl);
        }
      }
      &:hover {
        .insideBlock {
          width: 20px;
        }
      }
      &.isActive {
        .insideBlock {
          width: 20px;
        }
      }
    }
  }
`;

const AppearanceLinkCard = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-background-secondary);
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-md);

  p {
    flex: 1 1 200px;
    margin: 0;
    color: var(--color-text-secondary);
    font-size: var(--font-sm);
  }
`;

const SloganInput = styled(Input)`
  &.ant-input-affix-wrapper {
    transition: none !important;
    padding: 6px var(--space-3) !important;
    &:hover {
      border-color: var(--color-primary-focus) !important;
    }
  }
  &.ant-input-affix-wrapper-focused {
    box-shadow: none !important;
    border-color: var(--color-primary-focus) !important;
  }
`;

const HeightSlider = styled(Slider)`
  padding: 0;
  input {
    width: 50px;
    margin-left: 2px;
  }
`;

const SortItem = styled.div`
  z-index: 1000;
  background: var(--color-background-primary);
  display: flex;
  align-items: center;
  height: 48px;
  font-size: var(--font-md);
  font-weight: bold;
  border: 1px solid var(--color-border-tertiary);
  border-radius: var(--radius-sm);
  padding: 0 var(--space-3);
  cursor: pointer;
  &:hover {
    border-color: var(--color-primary);
  }
`;

const AdvancedThemeItem = styled.div`
  position: relative;
  cursor: pointer;
  img {
    width: 28px;
    height: 28px;
  }
  .themeMask {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    border-radius: var(--radius-sm);
    background: var(--color-background-overlay-light);
    display: flex;
    justify-content: center;
    align-items: center;

    i {
      color: var(--color-white);
      font-size: var(--font-xl);
    }
  }
`;

const collectRadios = [
  { value: 0, text: _l('显示当前组织') },
  { value: 1, text: _l('显示所有组织') },
];
const todoRadios = [
  { value: 0, text: _l('计数') },
  { value: 1, text: _l('列表') },
];
const modules = [
  { value: 0, text: _l('应用收藏') },
  { value: 1, text: _l('最近使用') },
  { value: 2, text: _l('记录收藏') },
  { value: 3, text: _l('图表收藏') },
];
const renderItem = ({ item }: { item: (typeof modules)[number] }) => {
  return (
    <SortItem>
      <Icon className="mRight8 Font14 textTertiary" icon="drag" />
      <span>{item.text}</span>
    </SortItem>
  );
};

type DashboardTheme = { themeKey: string; themeIcon?: string; [key: string]: any };
type DashboardSettingsProps = {
  currentProject?: any;
  platformSetting?: any;
  homeSetting?: { sortItems?: Array<{ moduleType: number }> } & Record<string, any>;
  updatePlatformSetting: (data: any, editingKey: any) => void;
  updateHomeSetting: (data: any, editingKey?: string) => void;
  onClose: () => void;
  onSetAdvancedTheme: (theme: DashboardTheme) => void;
  currentTheme: Partial<DashboardTheme>;
  advancedThemes: DashboardTheme[];
  hasProjectSetting?: boolean;
  hasBasicSettingAuth?: boolean;
};

export default function DashboardSetting(props: DashboardSettingsProps) {
  const {
    currentProject = {},
    platformSetting = {},
    homeSetting = {},
    updatePlatformSetting,
    updateHomeSetting,
    onClose,
    onSetAdvancedTheme,
    currentTheme,
    advancedThemes,
    hasProjectSetting,
    hasBasicSettingAuth,
  } = props as Omit<DashboardSettingsProps, 'updatePlatformSetting'> & { updatePlatformSetting: (data: any, editingKey?: string) => void };
  const { slogan, bulletinBoards, color, boardSwitch, logoSwitch, logo, logoHeight } = platformSetting;
  const { markedAppDisplay, displayCommonApp, rowCollect, todoDisplay, displayApp, displayChart, sortItems } =
    homeSetting;
  const appearanceBridge = useContext(AppearancePanelBridgeContext);
  const [bulletinSetVisible, setBulletinSetVisible] = useState(false);
  const [enableSlider, setEnableSlider] = useState(false);
  const [sortVisible, setSortVisible] = useState(false);
  const [sortModuleIds, setSortModuleIds] = useState(
    sortItems && sortItems.length ? sortItems.map(item => item.moduleType) : [0, 1, 2, 3],
  );

  const currentColor = _.isEmpty(currentTheme)
    ? !color || !_.includes(themeColors, color)
      ? PLATFORM_PRIMARY
      : color
    : currentTheme.themeKey;

  const updateLogo = (logoName: string | undefined) => {
    projectSettingApi.setLogo({ logoName, projectId: currentProject.projectId }).then(res => {
      if (res) {
        updatePlatformSetting({ logo: logoName, editingKey: 'logo' });
      }
    });
  };

  return (
    <React.Fragment>
      <SettingDrawer
        open
        mask={{ blur: false }}
        styles={{ mask: { backgroundColor: 'transparent' } }}
        size={480}
        title={_l('自定义工作台')}
        placement="right"
        afterOpenChange={(visible: boolean) => setEnableSlider(visible)}
        closeIcon={<Icon icon="close" className="Font24" />}
        onClose={onClose}
      >
        {hasProjectSetting && (
          <div className="mBottom32">
            <div className="sectionTitle">{_l('组织设置')}</div>
            <SettingItem>
              <div className="settingHeader">
                <div className="titleText">Logo</div>
                <Switch
                  size="small"
                  checked={logoSwitch}
                  onClick={() => updatePlatformSetting({ logoSwitch: !logoSwitch })}
                />
              </div>
              <div className="mTop8">
                <div className="logoBoxBorder">
                  <img
                    src={`${md.global.FileStoreConfig.pictureHost}/ProjectLogo/${
                      logo || 'emptylogo.png'
                    }?imageView2/2/h/200/q/90`}
                    alt="logo"
                  />
                  <div
                    className="logoIconBox"
                    onClick={() => {
                      if (!hasBasicSettingAuth) {
                        alert(_l('没有权限，无法上传'), 3);
                        return;
                      }

                      currentProject.licenseType === 0 &&
                        upgradeVersionDialog({
                          projectId: currentProject.projectId,
                          explainText: _l('请升级至付费版解锁开启'),
                          isFree: true,
                        });
                    }}
                  >
                    {currentProject.licenseType === 0 || !hasBasicSettingAuth ? (
                      <Icon icon="upload_pictures" className="Font15" />
                    ) : (
                      <QiniuUpload
                        className="w100"
                        options={{
                          multi_selection: false,
                          filters: {
                            mime_types: [{ title: 'image', extensions: 'jpg,jpeg,png,gif' }],
                          },
                          type: 4,
                          max_file_size: '0.5m',
                        }}
                        onUploaded={(up, file) => {
                          up.disableBrowse(false);
                          updateLogo(file.fileName);
                        }}
                        onAdd={up => {
                          up.disableBrowse();
                        }}
                        onError={(up, err, errTip) => {
                          up.disableBrowse(false);
                          if (!err.uploadErrorHandled) {
                            alert(errTip, 2);
                          }
                        }}
                      >
                        <Icon icon="upload_pictures" className="Font15" />
                      </QiniuUpload>
                    )}
                  </div>
                </div>
                <div className="textTertiary Font13 mTop10">{_l('建议尺寸 400*180 px，512 KB以内')}</div>
              </div>

              {logoSwitch && (
                <div className="logoHeightSet">
                  <div className="contentText mRight16">{_l('高度')}</div>
                  <div className="flex">
                    <HeightSlider
                      min={20}
                      max={80}
                      step={1}
                      disabled={!enableSlider}
                      value={logoHeight || 40}
                      liveUpdate={false}
                      onChange={(value: number | string) => {
                        updatePlatformSetting({ logoHeight: Number(value) });
                      }}
                    />
                  </div>
                  <div className="contentText mLeft8">px</div>
                </div>
              )}

              <div className="mTop16">
                <div className="settingHeader">
                  <div className="titleText Normal">{_l('标语')}</div>
                </div>
                <div className="mTop8">
                  <SloganInput
                    showCount={true}
                    maxLength={50}
                    defaultValue={slogan}
                    onBlur={(e: React.FocusEvent<HTMLInputElement>) => updatePlatformSetting({ slogan: e.target.value.trim() })}
                  />
                </div>
              </div>
            </SettingItem>

            <SettingItem>
              <div className="settingHeader">
                <div>
                  <div className="titleText">{_l('宣传栏')}</div>
                  <div className="descriptionText">{_l('可以在宣传栏中添加图片链接，展示组织重要信息')}</div>
                </div>
                <Switch
                  size="small"
                  checked={boardSwitch}
                  onClick={() => updatePlatformSetting({ boardSwitch: !boardSwitch })}
                />
              </div>
              <Button type="ghost" className="mTop16" onClick={() => setBulletinSetVisible(true)}>
                {_l('设置')}
              </Button>
            </SettingItem>

            {appearanceBridge ? (
              <SettingItem>
                <AppearanceLinkCard>
                  <p>{_l('界面主题与配色已统一由「外观偏好」管理（每套主题自带协调配色）')}</p>
                  <Button
                    type="ghost"
                    onClick={() => {
                      onClose();
                      appearanceBridge.open();
                    }}
                  >
                    {_l('打开外观偏好')}
                  </Button>
                </AppearanceLinkCard>
              </SettingItem>
            ) : (
              <SettingItem>
                <div className="settingHeader">
                  <div className="titleText">{_l('主题色')}</div>
                </div>
                <div className="themeColorWrapper">
                  {themeColors.map((item, i) => {
                    return (
                      <div
                        key={i}
                        className={cx('colorItem', { isActive: currentColor === item })}
                        style={{ backgroundColor: getRgbaByColor(item, '0.12') }}
                        onClick={() => {
                          updatePlatformSetting({ color: item, advancedSetting: {} });
                        }}
                      >
                        <div className="insideBlock" style={{ backgroundColor: item }}>
                          {currentColor === item && <Icon icon="done" />}
                        </div>
                      </div>
                    );
                  })}
                  {!window.platformENV.isOverseas &&
                    !window.platformENV.isLocal &&
                    advancedThemes.map((item, i) => (
                      <AdvancedThemeItem
                        key={i}
                        onClick={() => currentColor !== item.themeKey && onSetAdvancedTheme(item)}
                      >
                        <img src={item.themeIcon} />
                        {currentColor === item.themeKey && (
                          <div className="themeMask">
                            <Icon icon="done" />
                          </div>
                        )}
                      </AdvancedThemeItem>
                    ))}
                </div>
              </SettingItem>
            )}
          </div>
        )}

        <div className="flexRow alignItemsCenter">
          <div className="sectionTitle flex">{_l('个人设置')}</div>
          <Button type="ghost" onClick={() => setSortVisible(true)}>
            {_l('排序')}
          </Button>
        </div>
        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('流程待办')}</div>
          </div>
          <div className="settingRadioGroup">
            {todoRadios.map((item, i) => (
              <Radio
                key={i}
                {...item}
                size="small"
                checked={todoDisplay === item.value}
                onClick={() => updateHomeSetting({ todoDisplay: item.value })}
              />
            ))}
          </div>
        </SettingItem>
        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('应用收藏')}</div>
          </div>
          <div className="settingRadioGroup">
            {collectRadios.map((item, i) => (
              <Radio
                key={i}
                {...item}
                size="small"
                checked={markedAppDisplay === item.value}
                onClick={() => updateHomeSetting({ markedAppDisplay: item.value }, 'markedAppDisplay')}
              />
            ))}
          </div>
        </SettingItem>

        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('最近使用')}</div>
            <Switch
              size="small"
              checked={displayCommonApp}
              onClick={() => updateHomeSetting({ displayCommonApp: !displayCommonApp })}
            />
          </div>
        </SettingItem>
        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('记录收藏')}</div>
            <Switch size="small" checked={rowCollect} onClick={() => updateHomeSetting({ rowCollect: !rowCollect })} />
          </div>
        </SettingItem>
        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('图表收藏')}</div>
            <Switch
              size="small"
              checked={displayChart}
              onClick={() => updateHomeSetting({ displayChart: !displayChart })}
            />
          </div>
        </SettingItem>
        <SettingItem>
          <div className="settingHeader">
            <div className="titleText">{_l('应用')}</div>
            <Switch size="small" checked={displayApp} onClick={() => updateHomeSetting({ displayApp: !displayApp })} />
          </div>
        </SettingItem>
      </SettingDrawer>

      {bulletinSetVisible && (
        <BulletinSetting
          bulletinBoards={bulletinBoards}
          updatePlatformSetting={updatePlatformSetting}
          onClose={() => setBulletinSetVisible(false)}
        />
      )}

      {sortVisible && (
        <Dialog
          visible
          width={480}
          title={_l('排序')}
          onCancel={() => setSortVisible(false)}
          onOk={() => {
            const sortItems = sortModuleIds.map(item => ({ moduleType: item }));
            updateHomeSetting({ sortItems });
            setSortVisible(false);
          }}
        >
          <div className="flexColumn mTop16">
            <SortableList
              items={sortModuleIds.map(id => modules.filter(m => m.value === id)[0]!)}
              itemKey="value"
              renderItem={renderItem}
              itemClassName="mBottom16"
              onSortEnd={newItems => {
                const newSortIds = newItems.map(item => item.value);
                setSortModuleIds(newSortIds);
              }}
            />
          </div>
        </Dialog>
      )}
    </React.Fragment>
  );
}
