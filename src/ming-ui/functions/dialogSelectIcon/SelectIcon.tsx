import { Component, createRef, Fragment } from 'react';
import { generate } from '@ant-design/colors';
import cx from 'classnames';
import _ from 'lodash';
import { bool, func, number, string } from 'prop-types';
import { Dialog, Icon, IconTabs, Input } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { hasStandaloneRootWrapper } from 'src/common/theme/standaloneRootHost';
import AppIconTile from 'src/components/AppIconTile';
import AppNavStyle from 'src/pages/PageHeader/AppPkgHeader/AppDetail/AppNavStyle';
import { MODERN_CURATED_COLORS, recommendAppVisual } from 'src/utils/domain/app/appIconRecommender';
import { APP_NAV_DARK, APP_NAV_GRAY, APP_NAV_WHITE } from 'src/utils/domain/app/color';
import { getThemeColors } from 'src/utils/project';
import dialogSelectColor from '../dialogSelectColor';
import './index.less';

const DEFAULT_COLOR = PLATFORM_PRIMARY;
const NAME_MAX_LENGTH = 100;

interface IconAppearance {
  name?: string | undefined;
  icon?: string | undefined;
  iconColor?: string | undefined;
  iconUrl?: string | undefined;
  lightColor?: string | undefined;
  navColor?: string | undefined;
}

interface SelectIconProps extends IconAppearance {
  projectId?: string | undefined;
  className?: string | undefined;
  index?: number | undefined;
  hideInput?: boolean | undefined;
  hideColor?: boolean | undefined;
  hideCustom?: boolean | undefined;
  showNavigationConfig?: boolean | undefined;
  app?: unknown;
  onChange?: ((value: IconAppearance) => void) | undefined;
  onModify?: ((value: IconAppearance) => void) | undefined;
  onClearIcon?: (() => void) | undefined;
  onCancel?: (() => void) | undefined;
  onChangeNavigationConfig?: ((value: unknown) => void) | undefined;
}

interface SelectIconState extends IconAppearance {
  icon: string;
  iconColor: string;
  customColors: string[];
  orgColorsExpanded: boolean;
  navColorExpanded: boolean;
}

export default class SelectIcon extends Component<SelectIconProps, SelectIconState> {
  private colorIndex: number;
  private readonly $nameRef = createRef<HTMLInputElement>();
  private readonly debouncedModifyName = _.debounce((value: string) => {
    this.callOnModify({ name: value || '' });
  }, 500);

  static override propTypes = {
    projectId: string,
    className: string,
    iconColor: string,
    icon: string,
    name: string,
    hideInput: bool,
    hideColor: bool,
    // 索引，用作按顺序选颜色,若不传则默认选择第一个颜色
    index: number,
    onChange: func,
    onModify: func,
    onClearIcon: func,
  };

  static defaultProps = {
    iconColor: DEFAULT_COLOR,
    index: 0,
    icon: 'custom_style',
    onChange: _.noop,
    onModify: _.noop,
  };

  constructor(props: SelectIconProps) {
    super(props);
    const { icon = 'custom_style', projectId = '', iconColor, navColor, index = 0, name } = props;
    const colorList = getThemeColors(projectId);
    const resolvedIconColor = iconColor || colorList[index % colorList.length] || DEFAULT_COLOR;
    const modernDesktop = hasStandaloneRootWrapper();
    const isCuratedColor = MODERN_CURATED_COLORS.some(
      item => item.color.toLocaleUpperCase() === resolvedIconColor.toLocaleUpperCase(),
    );
    const isInOrgColors = colorList.some(
      item => item.toLocaleUpperCase() === resolvedIconColor.toLocaleUpperCase(),
    );

    this.state = {
      name,
      icon,
      iconColor: resolvedIconColor,
      navColor,
      customColors: (localStorage.getItem('customColors') || '').split(',').filter(_ => _),
      orgColorsExpanded: !modernDesktop || (!isCuratedColor && isInOrgColors),
      navColorExpanded: !modernDesktop,
    };
    const navIdx = navColor ? this.getNavColorList(resolvedIconColor).indexOf(navColor) : 0;
    this.colorIndex = navIdx >= 0 ? navIdx : 0;
  }

  override componentDidMount() {
    if (this.$nameRef.current) {
      this.$nameRef.current.focus();
      this.$nameRef.current.select();
    }
  }

  override componentWillUnmount() {
    this.dataChange();
    // 取消防抖函数，避免内存泄漏
    this.debouncedModifyName?.cancel();
  }

  getNavColorList(iconColor: string) {
    const lightColor = generate(iconColor)[0] ?? iconColor;
    return [iconColor, lightColor, APP_NAV_WHITE, APP_NAV_GRAY, APP_NAV_DARK];
  }

  // 调用 onModify，始终传入当前 state 中的最新值，确保即使 onModify 是闭包也能拿到最新值
  callOnModify = (updateObj: IconAppearance = {}) => {
    this.props.onModify?.({
      ..._.pick(this.state, ['iconColor', 'navColor', 'lightColor', 'icon', 'iconUrl']),
      ...updateObj,
    });
  };

  dataChange = () => {
    const { current } = this.$nameRef;
    const { value = '' } = current || {};
    const { icon, iconColor, navColor } = this.state;

    if (value) {
      const lightColor = generate(iconColor)[0];
      this.props.onChange?.({ icon, iconColor, navColor, lightColor, name: value.trim().slice(0, NAME_MAX_LENGTH) });
    }
  };

  handleSelectColor = (color: string) => {
    const { navColor } = this.state;
    const currentColors = this.getNavColorList(color);

    this.handleClick({
      iconColor: color,
      navColor: navColor ? currentColors[this.colorIndex] : undefined,
      lightColor: currentColors[1],
    });
  };

  handleSelectRecommendedIcon = (iconKey: string) => {
    const host = md?.global?.FileStoreConfig?.pubHost || '';
    const iconUrl = host ? `${host.replace(/\/+$/, '')}/customIcon/${iconKey}.svg` : undefined;
    this.handleClick({
      icon: iconKey,
      ...(iconUrl ? { iconUrl } : {}),
    });
  };

  handleClick = (obj: Partial<SelectIconState>) => {
    this.setState(state => ({ ...state, ...obj }), () => {
      setTimeout(() => {
        this.callOnModify(obj);
      }, 200);
    });
  };

  renderCustomColor(iconColor: string) {
    const { customColors } = this.state;

    return (
      <div className="mTop8 mBottom8">
        <div className="textTertiary">{_l('自定义')}</div>
        <ul className="colorsWrap">
          <li className="noHover addIcon">
            <Icon
              icon="add"
              className="textDisabled Font20"
              onClick={() => {
                dialogSelectColor({
                  onSave: (color: string) => {
                    const colors = [color].concat(customColors).slice(0, 5);
                    this.setState({ customColors: colors });
                    localStorage.setItem('customColors', colors.join(','));
                    this.handleSelectColor(color);
                  },
                });
              }}
            />
          </li>
          {customColors.map((item, index: number) => (
            <Tooltip key={index} title={item} placement="bottom">
              <li
                className={cx({ noHover: item.toLocaleUpperCase() === iconColor.toLocaleUpperCase() })}
                style={{ backgroundColor: item }}
                onClick={() => this.handleSelectColor(item)}
              >
                {item.toLocaleUpperCase() === iconColor.toLocaleUpperCase() && (
                  <Icon icon="hr_ok" className="textWhite Font16" />
                )}
              </li>
            </Tooltip>
          ))}
        </ul>
      </div>
    );
  }

  renderNavigationColor(iconColor: string) {
    const { navColor, navColorExpanded } = this.state;
    const modernDesktop = hasStandaloneRootWrapper();
    const colors = this.getNavColorList(iconColor);
    const colorsText = [_l('主题色'), _l('浅主题色'), _l('白色'), _l('灰色'), _l('黑色')];

    return (
      <Fragment>
        {modernDesktop ? (
          <button
            type="button"
            className="sectionCollapseBtn mTop12"
            aria-expanded={navColorExpanded}
            onClick={() => this.setState({ navColorExpanded: !navColorExpanded })}
          >
            <span className="bold">{_l('导航色（经典/移动端兼容）')}</span>
            <Icon
              icon={navColorExpanded ? 'arrow-down-border' : 'arrow-right-border'}
              className="Font14 textTertiary mLeft4"
            />
          </button>
        ) : (
          <div className="mTop12 flexRow alignItemsCenter">
            <span className="bold">{_l('导航色')}</span>
            <Tooltip title={_l('导航色仅在浅色主题下生效')}>
              <Icon icon="info_outline" className="Font16 textTertiary mLeft4 Hand" />
            </Tooltip>
          </div>
        )}
        {navColorExpanded && (
          <div className={cx('colorsWrap', { disabled: window['themeMode'] === 'dark' })}>
            {colors.map((data, index) => (
              <Tooltip key={index} title={colorsText[index]} placement="bottom">
                <li
                  className="hasBorder noHover"
                  style={{ backgroundColor: data }}
                  onClick={() => {
                    this.colorIndex = index;
                    this.handleClick({ navColor: data, iconColor, lightColor: colors[1] });
                  }}
                >
                  {data === navColor && (
                    <Icon icon="hr_ok" className={cx('Font16', { textWhite: [0, 4].includes(index) })} />
                  )}
                </li>
              </Tooltip>
            ))}
          </div>
        )}
      </Fragment>
    );
  }

  renderRecommendedIcons() {
    const { name, icon, iconColor } = this.state;
    const trimmedName = (name || '').trim();
    if (!trimmedName) return null;

    const { candidateIcons } = recommendAppVisual(trimmedName);
    if (!candidateIcons.length) return null;

    return (
      <div className="recommendedIconsSection">
        <div className="recommendedIconsTitle">{_l('智能推荐')}</div>
        <div className="recommendedIconsRow">
          {candidateIcons.slice(0, 6).map(iconKey => (
            <button
              key={iconKey}
              type="button"
              className={cx('recommendedIconBtn', { active: icon === iconKey })}
              onClick={() => this.handleSelectRecommendedIcon(iconKey)}
            >
              <AppIconTile
                icon={iconKey}
                iconColor={iconColor}
                size={32}
                iconSize={18}
                radiusToken="md"
                variant="app"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  renderNavigateType() {
    const { onChangeNavigationConfig, app } = this.props;
    return (
      <Fragment>
        <div className="bold mTop20 mBottom12">{_l('导航方式')}</div>
        <AppNavStyle className="navTypeWrapper" type="pcNaviStyle" data={app} onChangeApp={onChangeNavigationConfig} />
      </Fragment>
    );
  }

  override render() {
    const { projectId, className, hideInput, hideColor, onClearIcon, onCancel, showNavigationConfig } = this.props;
    const colorList = getThemeColors(projectId ?? '');
    const { iconColor, navColor, name, orgColorsExpanded } = this.state;
    const dialogTitle = showNavigationConfig ? _l('应用名称和外观') : hideInput ? _l('修改图标') : _l('修改名称和图标');

    return (
      <Dialog
        dialogClasses="selectIconDialogContainer"
        visible
        width={hideColor ? 570 : 960}
        title={dialogTitle}
        onCancel={onCancel}
        buttonType="ghost"
        footer={null}
      >
        <div className={cx('selectIconWrap', className)}>
          {!hideInput && (
            <Input
              className="w100"
              manualRef={this.$nameRef}
              maxLength={NAME_MAX_LENGTH}
              value={name}
              onFocus={() => this.$nameRef.current?.select()}
              onChange={value => {
                this.setState({ name: value || '' });
                this.debouncedModifyName(value);
              }}
              onKeyDown={e => e.key === 'Enter' && onCancel?.()}
            />
          )}
          <div className={`flexRow ${hideInput ? 'mTop8' : 'mTop18'}`}>
            {!hideColor && (
              <div className="flexColumn mTop6 pRight60">
                <div className="bold">{_l('现代精选色板')}</div>
                <ul className="colorsWrap">
                  {MODERN_CURATED_COLORS.map(item => {
                    const isSelected = item.color.toLocaleUpperCase() === iconColor.toLocaleUpperCase();
                    return (
                      <Tooltip key={item.id} title={item.name} placement="bottom">
                        <li
                          className={cx({ noHover: isSelected })}
                          style={{ backgroundColor: item.color }}
                          onClick={() => this.handleSelectColor(item.color)}
                        >
                          {isSelected && <Icon icon="hr_ok" className="textWhite Font16" />}
                        </li>
                      </Tooltip>
                    );
                  })}
                </ul>
                {!!colorList.length && (
                  <Fragment>
                    <button
                      type="button"
                      className="sectionCollapseBtn mTop4"
                      aria-expanded={orgColorsExpanded}
                      onClick={() => this.setState({ orgColorsExpanded: !orgColorsExpanded })}
                    >
                      <span className="textSecondary">{_l('组织色板')}</span>
                      <Icon
                        icon={orgColorsExpanded ? 'arrow-down-border' : 'arrow-right-border'}
                        className="Font14 textTertiary mLeft4"
                      />
                    </button>
                    {orgColorsExpanded && (
                      <ul className="colorsWrap">
                        {colorList.map(item => (
                          <Tooltip key={item} placement="bottom">
                            <li
                              className={cx({ noHover: item.toLocaleUpperCase() === iconColor.toLocaleUpperCase() })}
                              style={{ backgroundColor: item }}
                              onClick={() => this.handleSelectColor(item)}
                            >
                              {item.toLocaleUpperCase() === iconColor.toLocaleUpperCase() && (
                                <Icon icon="hr_ok" className="textWhite Font16" />
                              )}
                            </li>
                          </Tooltip>
                        ))}
                      </ul>
                    )}
                  </Fragment>
                )}
                {this.renderCustomColor(iconColor)}
                {navColor && this.renderNavigationColor(iconColor)}
                {showNavigationConfig && this.renderNavigateType()}
              </div>
            )}

            <div className="flex relative minWidth0">
              {hasStandaloneRootWrapper() && this.renderRecommendedIcons()}
              <IconTabs
                handleClick={this.handleClick}
                {..._.pick(this.state, ['iconColor', 'icon', 'lightColor', 'navColor'])}
                {..._.pick(this.props, ['hideCustom', 'projectId'])}
                onClearIcon={
                  onClearIcon
                    ? () => {
                        this.setState({ icon: '' });
                        onClearIcon();
                      }
                    : null
                }
              />
            </div>
          </div>
        </div>
      </Dialog>
    );
  }
}
