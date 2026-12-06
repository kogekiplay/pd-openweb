import _ from 'lodash';
import styled from 'styled-components';
import { getTranslateInfo } from 'src/utils/app';
import retryableComponent from 'src/utils/retryableComponent';

const CarouselPreview = retryableComponent(() => import('src/pages/customPage/components/editWidget/carousel/Carousel'));
const Image = retryableComponent(() => import('src/pages/customPage/components/editWidget/Image'));
const RichText = retryableComponent(async () => ({
  default: (await import('src/pages/customPage/components/editWidget/richText')).EditRichText,
}));
const Subsection = retryableComponent(() => import('src/pages/customPage/components/editWidget/subsection'));
const ButtonList = retryableComponent(async () => ({
  default: (await import('src/pages/customPage/components/WidgetContent/ButtonList')).ButtonList,
}));
const StateChartContent = retryableComponent(async () => ({
  default: (await import('./ChartContent')).StateChartContent,
}));
const Filter = retryableComponent(() => import('./FilterContent'));
const PreviewContent = retryableComponent(() => import('./PreviewContent'));
const TabsContent = retryableComponent(() => import('./TabsContent'));
const ViewContent = retryableComponent(() => import('./ViewContent'));

const WidgetContent = styled.div`
  flex: 1;
  box-sizing: border-box;
  padding: var(--space-2) 10px;
  height: 100%;
  &.button {
    display: flex;
  }
  &.mobileEmbedUrl,
  &.mobileView,
  &.mobileFilter,
  &.mobileCarousel,
  &.mobileRichText,
  &.mobileSubsection {
    padding: 0 !important;
  }
  &.mobileFilter {
    display: flex;
    justify-content: center;
    background-color: transparent;
  }
  &.mobileButton {
    padding: var(--space-2) 6px !important;
  }
  &.mobileTabs,
  &.mobileCard,
  &.mobileImage {
    padding: 0;
    box-shadow: none;
    background-color: transparent !important;
  }
  &.mobileAnalysis .name,
  &.mobileFilter .name {
    color: var(--widget-title-color);
  }
  &.mobileAnalysis .numberChart {
    border-radius: var(--radius-xl);
  }
  img {
    max-width: 100%;
  }
  .mdEditorContent {
    overflow: initial !important;
  }
`;

const fistLetterUpper = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

type WidgetDisplayProps = {
  ids: { appId: string; worksheetId: string; groupId?: string };
  widget: import('src/pages/customPage/redux/types').AppWidget & {
    name?: string | undefined;
    param?: unknown[] | undefined;
    componentConfig?: object | undefined;
  };
  apk: { appId: string; projectId: string; iconColor?: string };
  pageComponents: import('src/pages/customPage/redux/types').AppWidget[];
  pageConfig: object;
  componentType: string | undefined;
  updateComponents?: ((components: import('src/pages/customPage/redux/types').AppWidget[]) => void) | undefined;
};

function WidgetDisplay(props: WidgetDisplayProps) {
  const { ids, widget, apk, pageComponents, pageConfig, componentType } = props;
  const { value, name, button, param = [], config = {} } = widget;

  const renderContent = () => {
    if (componentType === 'embedUrl') {
      return (
        <PreviewContent
          value={value}
          param={param}
          config={config}
          info={{
            ...ids,
            projectId: apk.projectId,
            itemId: ids.worksheetId,
          }}
        />
      );
    }

    if (componentType === 'richText') {
      const translateInfo = getTranslateInfo(ids.appId, null, widget.id);
      return <RichText editable={false} widget={widget} value={value ? translateInfo.description || value : ''} />;
    }

    if (componentType === 'button')
      return (
        <ButtonList
          themeColor={apk.iconColor!}
          customPageConfig={pageConfig}
          editable={false}
          widget={widget}
          button={button}
          ids={ids}
          info={{
            ...ids,
            projectId: apk.projectId,
            itemId: ids.worksheetId,
          }}
          layoutType="mobile"
          addRecord={() => {}}
        />
      );
    if (componentType === 'analysis') {
      return (
        <StateChartContent
          widget={widget}
          reportId={value}
          pageId={ids.worksheetId}
          name={name}
          pageComponents={pageComponents.filter(p => p.type === 1)}
          pageConfig={pageConfig}
          appId={apk.appId}
          themeColor={apk.iconColor!}
          projectId={apk.projectId}
        />
      );
    }

    if (componentType === 'view') {
      return <ViewContent appId={ids.appId} setting={widget} />;
    }

    if (componentType === 'filter') {
      return <Filter ids={ids} apk={apk} widget={widget} />;
    }

    if (componentType === 'carousel') {
      const { config, componentConfig } = widget;
      return <CarouselPreview config={config} componentConfig={componentConfig} />;
    }

    if (['tabs', 'card'].includes(componentType!)) {
      return (
        <TabsContent
          widget={widget}
          layoutType="mobile"
          isMobile={true}
          ids={ids}
          apk={apk}
          themeColor={apk.iconColor!}
          editable={false}
          components={pageComponents}
          customPageConfig={pageConfig}
          updateComponents={props.updateComponents}
        />
      );
    }

    if (componentType === 'image') {
      return <Image themeColor={apk.iconColor!} widget={widget as import('react').ComponentProps<typeof Image>['widget']} editable={false} customPageConfig={pageConfig} />;
    }

    if (componentType === 'subsection') {
      return <Subsection widget={widget} />;
    }
    return undefined;
  };

  return (
    <WidgetContent
      className={`mobile${fistLetterUpper(componentType!)} ${componentType}-${['tabs', 'card'].includes(componentType!) ? _.get(widget, 'config.objectId') : widget.id} flexColumn`}
    >
      {renderContent()}
    </WidgetContent>
  );
}

export default WidgetDisplay;
