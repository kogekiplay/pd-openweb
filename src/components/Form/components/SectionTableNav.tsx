import { useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import type { Transition } from 'motion/react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { SPRING_DEFAULT } from 'src/utils/spring';
import { renderTabs } from './renderSectionTabs';
import retryableComponent from 'src/utils/retryableComponent';

type MotionSpanProps = { initial: { marginLeft: number }; animate: { marginLeft: number }; transition: Transition };
const MotionSpan = retryableComponent<MotionSpanProps>(
  () => import('motion/react').then(({ motion }) => ({ default: motion.span })),
  { placeholder: ({ animate }) => <span style={{ marginLeft: animate.marginLeft }} /> },
);

const Con = styled.div`
  display: flex;
  height: 56px;
`;
const TabCon = styled.div`
  height: 56px;
  display: flex;
  flex: 1;
  overflow: hidden;
`;
const ScrollBtn = styled.div`
  width: 36px;
  line-height: 56px;
  padding-left: 10px;
`;
const SplitBtn = styled.div`
  padding-left: 10px;
  height: 56px;
  span {
    display: inline-block;
    line-height: 1em;
    margin: 18px 0;
  }
`;

type SectionTableNavProps = Omit<Parameters<typeof renderTabs>[0], 'widgetStyle' | 'controls'> & {
  widgetStyle?: object | undefined;
  controls?: import('src/utils/controlTypes').FormControl[] | undefined;
  version?: number | undefined;
  style?: import('react').CSSProperties | undefined;
  sideVisible?: boolean | undefined;
  formWidth?: number | undefined;
  showSplitIcon?: boolean | undefined;
  isSplit?: boolean | undefined;
  setSplit?: ((split: boolean) => void) | undefined;
  children?: import('react').ReactNode;
};

export default function SectionTableNav(props: SectionTableNavProps) {
  const { style = {}, sideVisible, formWidth, showSplitIcon, isSplit, setSplit } = props;
  const tabConRef = useRef<HTMLDivElement>(null);
  const [clientWidth = 0, setClientWidth] = useState<number | undefined>();
  const [scrollWidth = 0, setScrollWidth] = useState<number | undefined>();
  const [scrollBtnVisible, setScrollBtnVisible] = useState<boolean | undefined>();
  const [scrollLeft, setScrollLeft] = useState(0);

  function scroll(type: string) {
    let newScrollLeft;
    const stepWidth = clientWidth / 2;

    if (type === 'prev') {
      newScrollLeft = scrollLeft - stepWidth < 0 ? 0 : scrollLeft - stepWidth;
    } else {
      newScrollLeft =
        scrollLeft + stepWidth > scrollWidth - clientWidth ? scrollWidth - clientWidth : scrollLeft + stepWidth;
    }

    setScrollLeft(newScrollLeft);
  }

  useEffect(() => {
    // setScrollWidth(tabConRef.current.scrollWidth);
    // children 的静态类型是 Element（没有 offsetWidth）；这里装的都是真实 HTML 元素
    const newScrollWidth = _.sum([...tabConRef.current!.children].map(a => (a as HTMLElement).offsetWidth));

    if (newScrollWidth) {
      setScrollWidth(newScrollWidth);
      if (tabConRef.current!.clientWidth < newScrollWidth) {
        setClientWidth(tabConRef.current!.clientWidth - 36);
        setScrollBtnVisible(true);
      } else {
        setClientWidth(tabConRef.current!.clientWidth);
        setScrollBtnVisible(false);
      }
    }
  });
  useEffect(() => {
    setScrollLeft(0);
  }, [sideVisible, formWidth]);

  return (
    <Con style={style}>
      <TabCon ref={tabConRef}>
        {/*
          这个空 span 靠 marginLeft 把后面的 tab 推走，实现横向滚动。
          保留原来的不对称：initial 是 +scrollLeft，动画目标是 -scrollLeft
          （react-motion 的 defaultStyle 只在挂载时生效，挂载时 scrollLeft 为 0，
          所以两者实际都是 0；不去"修正"它，迁移不改行为）。
        */}
        <MotionSpan
          initial={{ marginLeft: scrollLeft }}
          animate={{ marginLeft: -1 * scrollLeft }}
          transition={SPRING_DEFAULT}
        />
        {renderTabs(props as Parameters<typeof renderTabs>[0])}
      </TabCon>
      {scrollBtnVisible && (
        <ScrollBtn>
          <Icon
            icon="arrow-left-tip"
            className={`${scrollLeft === 0 ? 'textDisabled' : 'textSecondary Hand'} Font13`}
            onClick={() => scroll('prev')}
          />
          <Icon
            icon="arrow-right-tip"
            className={`${
              scrollLeft === scrollWidth - clientWidth ? 'textDisabled' : 'textSecondary Hand'
            } Font13`}
            onClick={() => scroll('next')}
          />
        </ScrollBtn>
      )}
      {showSplitIcon && (
        <SplitBtn>
          <Tooltip title={isSplit ? _l('取消分栏') : _l('分栏显示')}>
            <span>
              <Icon
                icon={isSplit ? 'call_to_action_off' : 'call_to_action_on'}
                className="Font20 textTertiary Hand hoverColorPrimary"
                onClick={() => setSplit!(!isSplit)}
              />
            </span>
          </Tooltip>
        </SplitBtn>
      )}
    </Con>
  );
}

SectionTableNav.propTypes = {
  style: PropTypes.shape({}),
  showSplitIcon: PropTypes.bool,
  isSplit: PropTypes.bool,
  setSplit: PropTypes.func,
  controls: PropTypes.arrayOf(PropTypes.shape({})),
  activeControlId: PropTypes.string,
  onClick: PropTypes.func,
};
