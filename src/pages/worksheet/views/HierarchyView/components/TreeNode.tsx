import { Component } from 'react';
import _ from 'lodash';
import CreateRecord from '../../components/createRecord';
import { getRelateDefaultValue } from '../util';
import SortableNode from './SortableNode';

type TreeRow = { rowId: string };
type TreeNodeProps = Record<string, any> & {
  handleAddRecord: (record: object) => void;
  view: Parameters<typeof getRelateDefaultValue>[1]['currentView'];
  controls: Parameters<typeof getRelateDefaultValue>[1]['worksheetControls'];
};

export default class TreeNode extends Component<TreeNodeProps, any> {
  static override propTypes = {};
  static defaultProps = {};

  override render() {
    const { data, treeData, depth, ...rest } = this.props;
    const { children = [], display, pathId = [], visible = false } = data;
    if (!display) return null;
    const nodeItem = treeData[data.rowId];
    if (!nodeItem) return null;
    return (
      <div className="nodeWrap">
        {nodeItem.type === 'textTitle' ? (
          <CreateRecord treeData={treeData} itemData={data} {...this.props} />
        ) : (
          <SortableNode {...this.props} />
        )}
        {visible && !_.isEmpty(children) && (
          <div className="childNodeWrap">
            {children.map((item: string | TreeRow | null, index: number) => {
              if (!item) return null;
              const itemData = treeData[typeof item === 'string' ? item : item.rowId];
              if (!itemData) return null;
              if (itemData.type === 'textTitle') {
                return (
                  <CreateRecord
                    key={item as string}
                    {...this.props}
                    index={index}
                    treeData={treeData}
                    itemData={itemData}
                    handleAddRecord={() => {
                      this.props.handleAddRecord({
                        value: getRelateDefaultValue(nodeItem, {
                          currentView: this.props.view,
                          worksheetControls: this.props.controls,
                        }),
                        ..._.pick(data, ['path', 'pathId']),
                      });
                    }}
                  />
                );
              }

              return (
                <TreeNode
                  key={(item as TreeRow).rowId}
                  depth={depth + 1}
                  pid={pathId.join('-')}
                  data={item}
                  treeData={treeData}
                  {...rest}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }
}
