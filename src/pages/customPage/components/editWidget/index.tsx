import { lazy, Suspense } from 'react';
import { connect } from 'react-redux';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import type { RootState } from 'src/redux/types';
import { componentCountLimit, getEnumType } from '../../util';

const TYPE_TO_COMPONENTS = {
  embedUrl: lazy(() => import('./EmbedUrl')),
  analysis: lazy(() => import('./analysis')),
  button: lazy(() => import('./button')),
  view: lazy(() => import('./view')),
  richText: lazy(() => import('./richText')),
  filter: lazy(() => import('./filter')),
  carousel: lazy(() => import('./carousel')),
};
const componentLookup: Partial<Record<string, (typeof TYPE_TO_COMPONENTS)[keyof typeof TYPE_TO_COMPONENTS]>> =
  TYPE_TO_COMPONENTS;

type WidgetChange = { sectionId?: string | undefined; tabId?: string | undefined; [key: string]: unknown };
type Props = {
  components: RootState['customPage']['components'];
  widget: import('src/pages/customPage/redux/types').AppWidget & { needUpdate?: boolean | undefined };
  onClose: () => void;
  mode?: string | undefined;
  activeContainerInfo?: RootState['customPage']['activeContainerInfo'];
  addWidget: (data: WidgetChange) => void;
  updateWidget: (data: WidgetChange) => void;
};

function EditWidget(props: Props) {
  const { components, widget, onClose, mode, activeContainerInfo = {}, addWidget, updateWidget } = props;
  const type = getEnumType(widget.type);
  const Comp = componentLookup[String(type)];

  const handleEdit = (obj: WidgetChange) => {
    if (mode === 'add') {
      if (!componentCountLimit(components)) return;
      if (activeContainerInfo.sectionId) {
        obj.sectionId = activeContainerInfo.sectionId;
        obj.tabId = activeContainerInfo.tabId;
      }

      addWidget({
        type,
        ...obj,
      });
    } else {
      updateWidget({ widget, needUpdate: !widget.needUpdate, ...obj });
    }

    onClose();
  };

  const handleUpdate = (obj: WidgetChange) => {
    updateWidget({ widget, ...obj });
  };

  if (!Comp) return null;

  return (
    <Suspense fallback={null}>
      <Comp {...props} onEdit={handleEdit} onUpdate={handleUpdate} updateWidget={updateWidget} />
    </Suspense>
  );
}

export default ErrorBoundary.wrap(
  connect(({ appPkg, customPage }: RootState) => ({
    appPkg: appPkg,
    projectId: appPkg.projectId,
    components: customPage.components,
    config: customPage.config,
    activeContainerInfo: customPage.activeContainerInfo,
  }))(EditWidget),
);
