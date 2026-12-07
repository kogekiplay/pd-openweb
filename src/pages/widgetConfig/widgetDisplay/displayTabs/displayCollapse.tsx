import { useEffect, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { enumWidgetType } from '../../util';
import { getPathById } from '../../util/widgets';
import RightDragPointer from '../components/RightDragPointer';
import displayTypes from '../displayTypes';
import { DragHeaderItem } from './tabHeader';

type DisplayWidget = Parameters<NonNullable<import('react').ComponentProps<typeof DragHeaderItem>['handleClick']>>[0];

const CollapseWrap = styled.div`
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  box-sizing: border-box;
  background: var(--color-background-primary);
  display: flex;
  flex-direction: column;
  margin-top: var(--space-3);
  #collapseHeaderContent {
    display: flex;
    align-items: center;
    overflow-y: hidden;
  }
  #widgetSection {
    border-top: 3px solid var(--color-border-secondary);
    margin-top: -3px;
  }
`;

export default function DisplayCollapse(props: { tabWidgets?: DisplayWidget[]; widgets?: import('react').ComponentProps<typeof DragHeaderItem>['widgets']; activeWidget?: any; setActiveWidget(item: DisplayWidget): void; [prop: string]: any }) {
  const { tabWidgets = [], widgets = [], activeWidget = {}, setActiveWidget } = props;
  const [selectItem, setSelectItem] = useState(tabWidgets[0]!);
  const Component = (displayTypes as Record<string, import('react').ComponentType<any>>)[enumWidgetType[((selectItem || {}) as DisplayWidget).type!]!]!;

  useEffect(() => {
    if (
      _.find(tabWidgets, t => t.controlId === activeWidget.controlId) &&
      (_.get as unknown as (value: string | undefined) => unknown)(selectItem.controlId) !== activeWidget.controlId
    ) {
      setSelectItem(activeWidget);
    }
  }, [activeWidget]);

  useEffect(() => {
    if (!_.find(tabWidgets, t => t.controlId === selectItem.controlId)) {
      setSelectItem(tabWidgets[0]!);
    }
  }, [tabWidgets]);

  const handleClick = (item: DisplayWidget) => {
    setSelectItem(item);
    setActiveWidget(item);
  };

  return (
    <CollapseWrap className="tabItemWrap">
      <div id="collapseHeaderContent">
        {tabWidgets.map(data => {
          const row = _.head(getPathById(widgets, data.controlId));
          const isActive = activeWidget.controlId === data.controlId;
          const isOpen = selectItem.controlId === data.controlId;
          return (
            <DragHeaderItem
              {...(props as import('react').ComponentProps<typeof DragHeaderItem>)}
              id={`header-${data.controlId}`}
              key={data.controlId}
              data={data}
              path={[row, 0]}
              isActive={isActive}
              isOpen={isOpen}
              handleClick={handleClick}
            />
          );
        })}
        <RightDragPointer rowIndex={widgets.length} />
      </div>
      {!_.isEmpty(selectItem) ? (
        <Component
          {...props}
          isTab={true}
          data={_.find(tabWidgets, t => t.controlId === selectItem.controlId)}
          path={[_.head(getPathById(widgets, selectItem.controlId)), 0]}
        />
      ) : null}
    </CollapseWrap>
  );
}
