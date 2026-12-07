interface ApplyRole { name: string; roleId?: string; [key: string]: any }
interface ApplyActionProps { roles: ApplyRole[]; children?: import('react').ReactNode; [key: string]: any }
interface ApplyActionState { popupVisible: boolean; keyWords: string; roles: ApplyRole[] }
import { PureComponent } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Icon, Menu, MenuItem } from 'ming-ui';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';

const Wrap = styled.div`
  .search {
    .conSearch {
      width: auto;
      background: var(--color-background-primary);
      border-bottom: 1px solid var(--color-border-primary);
      border-radius: 0;
    }
  }
  .conListD {
    max-height: 300px;
    overflow: auto;
  }
`;
const builtinPlacements = {
  topLeft: {
    points: ['bl', 'tl'],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
  },
};
export default class ApplyAction extends PureComponent<ApplyActionProps, ApplyActionState> {
  constructor(props: ApplyActionProps) {
    super(props);
    this.state = {
      popupVisible: false,
      keyWords: '',
      roles: [],
    };
  }

  override componentDidMount() {
    this.setState({
      roles: this.props.roles,
    });
  }

  override componentDidUpdate(prevProps: ApplyActionProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(prevProps.roles, this.props.roles)) {
        this.setState({
          roles: this.props.roles,
        });
      }
    }
  }

  renderPopup() {
    const { onChange, placeholder } = this.props;
    const { keyWords, roles } = this.state;
    return (
      <Wrap>
        <Menu style={{ position: 'static' }}>
          <div className="search InlineBlock w100">
            <SearchInput
              className="conSearch"
              placeholder={placeholder || _l('搜索角色名称')}
              value={keyWords}
              onChange={keyWords => {
                this.setState({
                  roles: this.props.roles.filter(
                    o => o.name.toLocaleLowerCase().indexOf(keyWords.toLocaleLowerCase()) >= 0,
                  ),
                });
              }}
            />
          </div>
          <div className="conListD">
            {roles.length <= 0 && <p className="textSecondary mTop20 TxtCenter">{_l('暂无相关数据')}</p>}
            {_.map(roles, role => {
              return (
                <MenuItem
                  key={role.roleId}
                  onClick={() => {
                    onChange(role);
                    this.setState({
                      popupVisible: false,
                    });
                  }}
                >
                  {role.name}
                </MenuItem>
              );
            })}
          </div>
        </Menu>
      </Wrap>
    );
  }

  override render() {
    const { getPopupContainer } = this.props;
    const triggerProps = {
      popupClassName: 'Normal',
      action: ['click'],
      popup: this.renderPopup(),
      builtinPlacements,
      popupPlacement: 'bottomLeft',
      popupVisible: this.state.popupVisible,
      onPopupVisibleChange: (visible: boolean) => {
        this.setState({
          popupVisible: visible,
        });
      },
      popupAlign: {
        offset: [0, 5],
        overflow: {
          adjustX: 1,
          adjustY: 1,
        },
      },
      getPopupContainer,
    };

    return (
      <Trigger {...(triggerProps as unknown as import('react').ComponentProps<typeof Trigger>)}>
        <span
          className="colorPrimary hoverColorPrimaryDark Hand"
          onClick={() => {
            if (!this.state.popupVisible) {
              this.setState({
                popupVisible: true,
              });
            }
          }}
        >
          {this.props.children || (
            <span className="">
              <span className="TxtMiddle InlineBlock ellipsis" style={{ maxWidth: 130 }}>
                {_l('同意')}
              </span>
              <Icon icon="arrow-down" className="font8 TxtMiddle" />
            </span>
          )}
        </span>
      </Trigger>
    );
  }
}
