import type { ComponentProps, ReactNode } from 'react';
import styled from 'styled-components';
import CreateNode from './CreateNode';

type NodeWrapProps = Omit<ComponentProps<typeof CreateNode>, 'children' | 'nodeId' | 'item'> & {
  children: ReactNode[];
  nodeId?: string;
  item: { id: string };
};

const Box = styled.div`
  min-width: 333px;
  border-radius: var(--radius-xl);
  padding: 0 var(--space-3);
  background: var(--color-border-secondary);
  .workflowBranch {
    background: var(--color-border-secondary) !important;
    > .flexColumn {
      .clearLeftBorder::before,
      .clearLeftBorder::after,
      .clearRightBorder::before,
      .clearRightBorder::after {
        background: var(--color-border-secondary) !important;
      }
    }
  }
  .workflowBranchBtn,
  .icon-custom_add_circle {
    background: var(--color-border-secondary) !important;
  }
  .Menu.List {
    margin-top: -6px !important;
  }
`;

const Title = styled.div`
  max-width: 261px;
  height: 40px;
  background: var(--color-background-primary);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-pill);
  padding: 0 var(--space-5);
  position: relative;
  border: 1px solid var(--color-border-primary);
  transform: translateY(-20px);
  margin-bottom: -20px;
`;

const EmptyContent = styled.div`
  width: 261px;
  height: 152px;
  .workflowLineBtn {
    width: auto !important;
    .icon-custom_add_circle {
      color: var(--color-primary) !important;
      &:hover {
        color: var(--color-link-hover) !important;
      }
    }
  }
`;

export default (props: NodeWrapProps) => {
  const isEmpty = !props.children.filter(o => o).length;

  return (
    <div className="flexColumn">
      <section className="workflowBox pTop50 pBottom10">
        <Box className="flexColumn">
          <Title className="flexRow alignItemsCenter">
            <div className="Font14 bold ellipsis TxtCenter">{_l('数据处理')}</div>
          </Title>
          {!isEmpty || props.nodeId === props.item.id ? (
            <div className="flexColumn">
              <div className="workflowBox pTop0">
                <CreateNode {...props} />
              </div>
            </div>
          ) : (
            <EmptyContent className="flexColumn alignItemsCenter justifyContentCenter">
              <CreateNode {...props} className="pTop0" />
              <div className="bold">{_l('处理步骤')}</div>
            </EmptyContent>
          )}

          {props.children}
        </Box>
      </section>
    </div>
  );
};
