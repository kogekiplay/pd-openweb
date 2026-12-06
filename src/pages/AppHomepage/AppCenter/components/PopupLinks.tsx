import _ from 'lodash';
import { arrayOf, bool, shape } from 'prop-types';
import styled from 'styled-components';

const Con = styled.div`
  width: 220px;
  padding: var(--space-2) 0;
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  border-radius: var(--radius-sm);
`;
const Title = styled.div`
  padding: 0 26px;
  margin: 5px 0;
  color: var(--color-text-tertiary);
`;

const Item = styled.a`
  cursor: pointer;
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 26px;
  color: var(--color-text-secondary) !important;
  .icon {
    font-size: var(--font-2xl);
    margin-right: 13px;
  }
  &:hover {
    background: var(--color-background-hover);
  }
`;

interface PopupLink {
  type?: string | undefined;
  title?: string | undefined;
  name?: string | undefined;
  text?: string | undefined;
  href?: string | undefined;
  icon?: string | undefined;
  color?: string | undefined;
  openInNew?: boolean | undefined;
  onClick?: (() => void) | undefined;
}

export default function PopupLinks(props: { openInNew?: boolean; items: PopupLink[] }) {
  const { openInNew, items } = props;
  return (
    <Con>
      {items.map((item, i) =>
        item.type === 'title' ? (
          <Title key={`title_${i}`}>{item.title}</Title>
        ) : (
          <Item
            key={i}
            href={item.href || ''}
            onClick={
              item.onClick
                ? (e: import('react').MouseEvent<HTMLAnchorElement>) => {
                    e.preventDefault();
                    item.onClick!();
                  }
                : _.noop
            }
            {...(openInNew || item.openInNew ? { target: '_blank' } : {})}
          >
            {item.icon && <i className={`icon icon-${item.icon}`} style={{ color: item.color }}></i>}
            <span className="ellipsis">{item.name || item.text}</span>
          </Item>
        ),
      )}
    </Con>
  );
}

PopupLinks.propTypes = {
  openInNew: bool,
  items: arrayOf(shape({})),
};
