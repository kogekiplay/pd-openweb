import { Component } from 'react';
import _, { isEmpty } from 'lodash';
import { arrayOf, func, shape, string } from 'prop-types';
import { SortableList } from 'ming-ui';
import { canEditApp } from 'src/pages/worksheet/redux/actions/util.js';
import AddAppItem from './AddAppItem';
import MyAppItem from './MyAppItem';

const SORT_TYPE: Record<string, number> = {
  star: 1,
  project: 2,
  personal: 3,
  external: 4,
  expire: 4,
  group: 6,
  owned: 8,
};

interface SortableApp {
  id: string;
  pcDisplay?: boolean | number | undefined;
  permissionType?: number | undefined;
}

interface SortableAppProps {
  items: SortableApp[];
  type: string;
  projectId?: string | undefined;
  groupId?: string | undefined;
  groupType?: number | undefined;
  allowCreate?: boolean | undefined;
  keywords?: string | undefined;
  createAppFromEmpty?: unknown;
  myPermissions?: unknown[] | undefined;
  onAppSorted: (sort: { appIds: string[]; projectId?: string | undefined; sortType?: number | undefined; groupId?: string | undefined }) => void;
}

interface SortableAppState {
  sortedIds: string[];
  canDrag: boolean;
}

export default class SortableComponent extends Component<SortableAppProps, SortableAppState> {
  static override propTypes = {
    items: arrayOf(
      shape({
        icon: string,
        iconColor: string,
        name: string,
        projectId: string,
      }),
    ),
    onAppSorted: func,
    type: string,
    projectId: string,
  };

  static defaultProps = {
    onAppSorted: _.noop,
  };

  constructor(props: SortableAppProps) {
    super(props);
    this.state = {
      sortedIds: props.items.map(item => item.id),
      canDrag: true,
    };
  }

  override componentDidUpdate(prevProps: SortableAppProps) {
    if (prevProps.items.length !== this.props.items.length) {
      this.setState({ sortedIds: this.props.items.map(item => item.id) });
    }
  }

  onSortEnd = (newItems: SortableApp[]) => {
    const { type, projectId, groupId } = this.props;
    const sortedAppIds = newItems.map(item => item.id);
    this.setState({ sortedIds: sortedAppIds });

    this.props.onAppSorted({ appIds: sortedAppIds, projectId, sortType: SORT_TYPE[type], groupId });
  };

  override render() {
    const {
      items,
      allowCreate,
      keywords,
      groupId,
      groupType,
      type,
      projectId,
      createAppFromEmpty,
      myPermissions = [],
    } = this.props;
    const { sortedIds, canDrag } = this.state;

    const renderContent = () => {
      if (allowCreate && !keywords) {
        return (
          <AddAppItem
            groupId={groupId}
            groupType={groupType}
            type={type}
            projectId={projectId}
            createAppFromEmpty={createAppFromEmpty}
            myPermissions={myPermissions}
          />
        );
      }

      if (isEmpty(items)) return <span />;
      return null;
    };

    return (
      <div className="sortableAppItemList myAppGroupDetail">
        <SortableList
          items={sortedIds
            .map(id => _.find(items, { id }))
            .concat(items.filter(item => !_.includes(sortedIds, item.id)))
            .filter((o): o is SortableApp => (o && (!o.pcDisplay || canEditApp(o.permissionType!))) as boolean)}
          renderItem={({ item }) => (
            <MyAppItem
              {...this.props}
              {...item}
              isExternalApp={projectId === 'external'}
              canDrag={canDrag}
              onChangeCanDrag={(value: boolean) => this.setState({ canDrag: value })}
            />
          )}
          itemKey="id"
          helperClass="sortableItemHelperClass"
          onSortEnd={this.onSortEnd}
          canDrag={canDrag}
        />
        {renderContent()}
      </div>
    );
  }
}
