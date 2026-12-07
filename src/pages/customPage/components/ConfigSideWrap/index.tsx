import { Fragment } from 'react';
import { generate } from '@ant-design/colors';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import SideWrap from 'src/pages/customPage/components/SideWrap';
import store from 'src/redux/configureStore';
import BgConfig from './BgConfig';
import ChartColorConfig from './ChartColorConfig';
import { defaultConfig } from './defaultConfig';
import PageConfig from './PageConfig';
import UrlparamsConfig from './UrlparamsConfig';

const SideWrapper = styled(SideWrap)`
  &.sideAbsolute {
    position: absolute;
    header {
      padding: 0 var(--space-6) 0 var(--space-6);
      box-shadow: none;
    }
    .mask {
      background-color: transparent !important;
    }
    .sideContentWrap {
      position: absolute;
    }
    .sideContent {
      margin-top: var(--space-5);
      padding-bottom: 30px;
    }
  }
  .sideContentWrap {
    width: 560px;
  }
  header {
    box-shadow: none;
  }
`;

const Wrap = styled.div`
  .colorWrap,
  .addColor,
  .defaultColor {
    position: relative;
    cursor: pointer;
    margin-right: 10px;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-tertiary);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .colorWrap.active {
    border-color: var(--color-border-tertiary);
    &::after {
      content: '';
      position: absolute;
      top: -3px;
      left: -3px;
      width: 32px;
      height: 32px;
      border: 1px solid var(--color-border-tertiary);
      border-radius: var(--radius-sm);
    }
  }
  .themeColorWrap::before {
    content: '';
    position: absolute;
    width: 0;
    height: 0;
    border-style: solid;
    border-width: 12px 12px 0 0;
    border-color: var(--color-white) transparent transparent transparent;
    border-radius: var(--radius-sm) 0 0 0;
    top: 1px;
    left: 1px;
  }
  .defaultColor {
    position: relative;
    &.active {
      border-color: var(--color-primary);
      &::after {
        background-color: var(--color-primary);
      }
    }
    &::after {
      content: '';
      position: absolute;
      top: 0;
      left: 50%;
      width: 1px;
      height: 100%;
      background-color: var(--color-background-secondary);
      transform: rotateZ(-45deg);
    }
  }
  .colorSpacingLine {
    width: 1px;
    height: 22px;
    margin: 0 10px;
    background-color: var(--color-border-tertiary);
  }
  .line {
    width: 100%;
    height: 1px;
    background-color: var(--color-border-tertiary);
  }
  .selectChartColor {
    padding: var(--space-2);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    .colorBlock {
      width: 24px;
      height: 24px;
    }
    .colorName {
      width: 200px;
      margin-left: 7px;
    }
  }
  .label {
    width: 70px;
    margin-right: var(--space-5);
    font-weight: 600;
  }
  .icon-trash:hover {
    color: var(--color-error) !important;
  }
  .typeSelect {
    font-size: var(--font-sm);
    border-radius: var(--radius-sm);
    width: max-content;
    padding: 3px;
    background-color: var(--color-background-secondary);
    > div {
      height: 25px;
      line-height: 25px;
      padding: 0 15px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .active {
      color: var(--color-primary-text) !important;
      border-radius: var(--radius-sm);
      font-weight: bold;
      background-color: var(--color-background-card);
    }
  }
  .pageSelect {
    &.ant-select:not(.ant-select-disabled):hover,
    &.ant-select-focused:not(.ant-select-disabled).ant-select-single:not(.ant-select-customize-input).ant-select,
    &.ant-select-focused:not(.ant-select-disabled).ant-select-single:not(.ant-select-customize-input) .ant-select {
      --ant-select-border-color: var(--color-primary) !important;
    }
    &.ant-select,
    & .ant-select {
      --ant-select-border-radius: var(--radius-sm) !important;
      box-shadow: none !important;
    }
    &.selectTitleSelect {
      .ant-select-content,
      .ant-select-selection-item,
      .ant-select-content-value {
        height: 42px;
        line-height: 40px;
      }
    }
    .ant-select-content,
    .ant-select-selection-item,
    .ant-select-content-value {
      height: 32px;
      line-height: 30px;
    }
    .ant-select-suffix {
      width: auto;
      height: auto;
      top: 40%;
    }
    &.ant-select-single.ant-select-show-arrow .ant-select-selection-item,
    &.ant-select-single.ant-select-show-arrow .ant-select-content-value,
    .ant-select-single.ant-select-show-arrow .ant-select-placeholder {
      opacity: 1;
      font-size: var(--font-sm);
    }
    &.ant-select-single.ant-select-open .ant-select-selection-item,
    &.ant-select-single.ant-select-open .ant-select-content-value {
      color: inherit;
    }
  }

  .pageInput {
    &.ant-input-affix-wrapper {
      padding: 0 0 0 11px;
      .ant-input {
        height: 30px;
      }
    }
    &.ant-input-affix-wrapper:hover,
    &:hover {
      border-color: var(--color-primary) !important;
    }
    &.ant-input-affix-wrapper,
    &.ant-input-affix-wrapper-focused,
    & {
      border-radius: var(--radius-sm) !important;
      box-shadow: none !important;
    }
    .ant-input-suffix {
      width: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      border-left: 1px solid var(--color-border-primary);
    }
    .icon-expand_less,
    .icon-expand_more {
      line-height: 10px;
    }
    &.ant-picker-range .ant-picker-input > input {
      font-size: var(--font-sm);
    }
  }

  .countInput {
    .disabled {
      color: var(--color-border-primary);
    }
    .ant-input-suffix {
      width: 38px !important;
    }
  }
`;

export { defaultConfig };

type PageConfig = Partial<typeof defaultConfig> & { autoLinkage?: boolean | undefined };
type ConfigPatch = { config?: PageConfig; linkageFiltersGroup?: object; urlParams?: string[]; adjustScreen?: boolean } & ImageSetup;
type ImageSetup = { imageUrl?: string | undefined; previewUrl?: string | undefined };
export default (props: {
  config?: PageConfig | undefined;
  urlParams?: string[] | undefined;
  imageUrl?: string | undefined;
  previewUrl?: string | undefined;
  className?: string | undefined;
  adjustScreen?: boolean | undefined;
  onClose: () => void;
  updatePageInfo: (changes: ConfigPatch) => void;
  updateModified?: ((modified: boolean) => void) | undefined;
}) => {
  const { adjustScreen, className, urlParams = [] } = props;
  const { imageUrl, previewUrl, onClose, updatePageInfo, updateModified = _.noop } = props;
  const { appPkg } = store.getState();
  const { iconColor } = appPkg;
  // FastColor treats undefined and '' as the same uninitialized color.
  const lightColor = generate(iconColor === undefined ? '' : iconColor)[0];
  const config = props.config || defaultConfig;

  const handleChangeConfig = (data: Partial<PageConfig>) => {
    updateModified(true);
    const params: { config: PageConfig; linkageFiltersGroup?: object } = {
      config: {
        ...config,
        ...data,
      },
    };

    if (data.autoLinkage === false) {
      params.linkageFiltersGroup = {};
    }

    updatePageInfo(params);
  };

  const handleChangeImage = (imageData: ImageSetup, styleData: Partial<PageConfig> = {}) => {
    const isRemoveImage = !imageData.imageUrl && !imageData.previewUrl;
    updateModified(true);
    updatePageInfo({
      ...imageData,
      config: {
        ...config,
        ...styleData,
        ...(isRemoveImage ? { bgStyleValue: '' } : {}),
      },
    });
  };

  const themeColors = [
    {
      color: iconColor,
      title: _l('主题深色'),
      value: 'iconColor',
      className: 'themeColorWrap',
    },
    {
      color: lightColor,
      title: _l('主题浅色'),
      value: 'lightColor',
      className: 'themeColorWrap',
    },
  ];

  return (
    <SideWrapper
      isMask={true}
      className={cx('white', className)}
      headerText={
        <Fragment>
          <span className="Font17">{_l('页面配置')}</span>
        </Fragment>
      }
      onClose={() => {
        updatePageInfo({
          urlParams: _.uniq(urlParams.filter(value => value)),
        });
        onClose();
      }}
    >
      <Wrap>
        <BgConfig
          appPkg={appPkg}
          themeColors={themeColors}
          config={config}
          imageUrl={imageUrl}
          previewUrl={previewUrl}
          handleChangeConfig={handleChangeConfig}
          handleChangeImage={handleChangeImage}
        />
        <div className="line mTop20 mBottom20" />
        <ChartColorConfig
          appPkg={appPkg}
          themeColors={themeColors}
          config={config}
          handleChangeConfig={handleChangeConfig}
        />
        <div className="line mTop20 mBottom20" />
        <UrlparamsConfig urlParams={urlParams} updatePageInfo={updatePageInfo} />
        <div className="line mTop20 mBottom20" />
        <PageConfig
          appPkg={appPkg}
          adjustScreen={adjustScreen!}
          config={config as React.ComponentProps<typeof PageConfig>['config']}
          updatePageInfo={updatePageInfo}
          handleChangeConfig={handleChangeConfig}
        />
      </Wrap>
    </SideWrapper>
  );
};
