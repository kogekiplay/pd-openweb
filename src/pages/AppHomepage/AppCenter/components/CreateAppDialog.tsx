import { useMemo, useState } from 'react';
import { generate } from '@ant-design/colors';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon, Input, LoadDiv, Textarea } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import AppIconTile from 'src/components/AppIconTile';
import { generateAppOrWorksheetDescription } from 'src/utils/app';
import { MODERN_CURATED_COLORS, recommendAppVisual } from 'src/utils/domain/app/appIconRecommender';
import { getThemeColors } from 'src/utils/project';

const Wrapper = styled.div`
  input,
  textarea {
    &::placeholder {
      color: var(--color-text-tertiary);
    }
  }
  .ming.Textarea {
    padding: 5px var(--space-3);
    line-height: 24px;
  }
  .nameRow {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .iconPreviewTrigger {
    position: relative;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
    border-radius: var(--radius-lg);
    flex-shrink: 0;
    transition: transform 0.15s ease;
    &:hover {
      transform: translateY(-1px);
    }
    &:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
  }
  .iconPreviewBadge {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-primary);
    color: var(--color-text-secondary);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .quickPickerPanel {
    margin-top: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-background-secondary);
    border: 1px solid var(--color-border-secondary);
  }
  .quickPickerHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-2);
    font-size: var(--font-xs);
    color: var(--color-text-secondary);
  }
  .resetRecommendBtn {
    border: none;
    background: transparent;
    padding: 2px var(--space-2);
    border-radius: var(--radius-sm);
    font-size: var(--font-xs);
    color: var(--color-primary-text);
    cursor: pointer;
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .candidateIconsRow {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
  .candidateIconBtn {
    padding: 2px;
    border: 2px solid transparent;
    border-radius: var(--radius-md);
    background: transparent;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: border-color 0.15s ease;
    &:hover {
      border-color: var(--color-border-strong);
    }
    &.selected {
      border-color: var(--color-primary);
    }
  }
  .curatedColorsRow {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .curatedColorSwatch {
    width: 24px;
    height: 24px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-overlay-ink-12);
    cursor: pointer;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.15s ease;
    &:hover {
      transform: scale(1.08);
    }
    &.selected {
      box-shadow:
        0 0 0 2px var(--color-background-primary),
        0 0 0 4px var(--color-primary);
    }
  }
  .withdraw,
  .active {
    padding: 2px 5px;
    border-radius: var(--radius-sm);
  }
  .withdraw:hover {
    background: var(--color-background-hover);
  }
  .active {
    cursor: pointer;
    color: var(--color-mingo-light);
    &:hover {
      background: var(--color-mingo-transparent-light);
    }
  }
  .error {
    .ming.Textarea {
      border-color: var(--color-error) !important;
    }
    .TxtRight {
      color: var(--color-error-text);
    }
  }
`;

const remarkMaxLength = 150;

type Props = { projectId?: string | undefined; onSave: (data: AppCreation) => void; onCancel: () => void };
type AppCreation = { name: string; shortdesc: string | undefined; icon: string; iconColor: string; navColor: string; lightColor: string };

const CreateAppDialog = (props: Props) => {
  const { projectId, onSave, onCancel } = props;
  const [appInfo, setAppInfo] = useState<{
    name?: string;
    shortdesc?: string;
    sourceAi?: boolean | undefined;
    lastShortdesc?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [manualIcon, setManualIcon] = useState<string | null>(null);
  const [manualColor, setManualColor] = useState<string | null>(null);

  const allowedColors = useMemo(() => getThemeColors(projectId!), [projectId]);
  const recommended = useMemo(
    () =>
      recommendAppVisual(appInfo.name || '', {
        description: appInfo.shortdesc!,
        allowedColors,
      }),
    [appInfo.name, appInfo.shortdesc, allowedColors],
  );

  const activeIcon = manualIcon ?? recommended.icon;
  const activeColor = manualColor ?? recommended.iconColor;
  const activeLightColor = manualColor ? generate(manualColor)[0] || manualColor : recommended.lightColor;
  const activeNavColor = activeLightColor;
  const hasManualOverride = manualIcon !== null || manualColor !== null;

  const handleSubmit = () => {
    if (loading || submitting) {
      return;
    }

    if (_.get(appInfo, 'shortdesc.length', 0) > remarkMaxLength) {
      alert(_l('描述文字超出上限'), 2);
      return;
    }

    setSubmitting(true);
    onSave({
      name: (appInfo.name || '').trim() || _l('未命名应用'),
      shortdesc: appInfo.shortdesc,
      icon: activeIcon,
      iconColor: activeColor,
      navColor: activeNavColor,
      lightColor: activeLightColor,
    });
  };

  const handleCreateAi = () => {
    setLoading(true);
    setAppInfo(values => ({ ...values, shortdesc: '' }));
    generateAppOrWorksheetDescription({
      name: appInfo.name,
      description: appInfo.shortdesc!,
      data: appInfo,
      isApp: true,
    })
      .then(res => {
        const { isSuccess, content, errorMsg } = res.data || {};

        if (isSuccess) {
          setAppInfo(values => ({ ...values, sourceAi: true, shortdesc: content.value }));
        } else {
          alert(errorMsg, 3);
        }

        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  const renderState = () => {
    if (loading) {
      return (
        <div className="flexRow alignItemsCenter">
          <LoadDiv className="mRight5" size="small" />
          {_l('AI 生成中...')}
        </div>
      );
    }

    if (appInfo.shortdesc && appInfo.sourceAi && !loading) {
      return (
        <div
          className="flexRow alignItemsCenter textTertiary withdraw pointer"
          onClick={() => {
            setAppInfo(values => ({ ...values, sourceAi: undefined, shortdesc: appInfo.lastShortdesc || '' }));
          }}
        >
          <Icon icon="back" className="Font17 mRight2" />
          {_l('撤销')}
        </div>
      );
    }

    if (!appInfo.name) return null;
    return (
      <div
        className={cx('flexRow alignItemsCenter', { active: appInfo.name, textTertiary: !appInfo.name })}
        onClick={appInfo.name ? handleCreateAi : undefined}
      >
        <span className="mRight4 bold">{_l('AI 生成')}</span>
        <Icon icon="auto_awesome" />
      </div>
    );
  };

  const isError = _.get(appInfo, 'shortdesc.length', 0) > remarkMaxLength;

  return (
    <Dialog
      visible
      title={_l('从空白创建应用')}
      okText={_l('创建')}
      width={540}
      onOk={handleSubmit}
      onCancel={onCancel}
    >
      <Wrapper>
        <div className="mBottom20">
          <div className="mBottom10">
            <span>{_l('名称')}</span>
          </div>
          <div className="nameRow">
            <Tooltip title={_l('点击微调图标与配色')} placement="bottom">
              <button
                type="button"
                className="iconPreviewTrigger"
                aria-label={_l('点击微调图标与配色')}
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen(open => !open)}
              >
                <AppIconTile
                  icon={activeIcon}
                  iconColor={activeColor}
                  size={52}
                  iconSize={28}
                  radiusToken="lg"
                  variant="app"
                >
                  <span className="iconPreviewBadge" aria-hidden="true">
                    <Icon icon="edit" className="Font12" />
                  </span>
                </AppIconTile>
              </button>
            </Tooltip>
            <div className="flex minWidth0">
              <Input
                autoFocus={true}
                className="w100"
                placeholder={_l('输入应用名称，回车即创建')}
                value={appInfo.name}
                onChange={(name: string) => setAppInfo(values => ({ ...values, name }))}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />
            </div>
          </div>
          {pickerOpen && (
            <div className="quickPickerPanel">
              <div className="quickPickerHeader">
                <span>{_l('推荐图标')}</span>
                {hasManualOverride && (
                  <button
                    type="button"
                    className="resetRecommendBtn"
                    onClick={() => {
                      setManualIcon(null);
                      setManualColor(null);
                    }}
                  >
                    {_l('重置自动推荐')}
                  </button>
                )}
              </div>
              <div className="candidateIconsRow">
                {recommended.candidateIcons.slice(0, 6).map(iconKey => (
                  <button
                    key={iconKey}
                    type="button"
                    className={cx('candidateIconBtn', { selected: activeIcon === iconKey })}
                    onClick={() => setManualIcon(iconKey)}
                  >
                    <AppIconTile
                      icon={iconKey}
                      iconColor={activeColor}
                      size={36}
                      iconSize={20}
                      radiusToken="md"
                      variant="app"
                    />
                  </button>
                ))}
              </div>
              <div className="quickPickerHeader">
                <span>{_l('现代精选配色')}</span>
              </div>
              <div className="curatedColorsRow">
                {MODERN_CURATED_COLORS.map(item => {
                  const isSelected = activeColor.toLowerCase() === item.color.toLowerCase();
                  return (
                    <Tooltip key={item.id} title={item.name} placement="bottom">
                      <button
                        type="button"
                        className={cx('curatedColorSwatch', { selected: isSelected })}
                        style={{ backgroundColor: item.color }}
                        aria-label={item.name}
                        onClick={() => setManualColor(item.color)}
                      >
                        {isSelected && <Icon icon="hr_ok" className="Font14 textWhite" />}
                      </button>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="mBottom10 flexRow alignItemsCenter justifyContentBetween">
            <div className="flexRow alignItemsCenter">
              <span>{_l('描述')}</span>
              <Tooltip
                title={_l(
                  '用于概括应用的主要用途和业务定位，便于 AI 正确理解并运用表中的信息。该描述不会直接展示给普通用户。',
                )}
              >
                <Icon icon="info_outline" className="textTertiary Font15 pointer mLeft5" />
              </Tooltip>
            </div>
            {!md.global.SysSettings.hideAIBasicFun && renderState()}
          </div>
          <div className={cx('w100', { error: isError })}>
            <Textarea
              className="w100"
              minHeight={36}
              maxHeight={36 * 2}
              disabled={loading}
              placeholder={loading ? _l('AI 生成中...') : _l('例如: 跟进销售线索的客户管理系统')}
              value={appInfo.shortdesc}
              onChange={shortdesc =>
                setAppInfo(values => ({ ...values, sourceAi: undefined, shortdesc, lastShortdesc: shortdesc }))
              }
            />
            <div className="TxtRight">{isError ? `${appInfo.shortdesc?.length ?? 0} / ${remarkMaxLength}` : ''}</div>
          </div>
        </div>
      </Wrapper>
    </Dialog>
  );
};

export default CreateAppDialog;
