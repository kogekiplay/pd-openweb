import { Component } from 'react';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import Menu from 'ming-ui/components/Menu';
import MenuItem from 'ming-ui/components/MenuItem';
import './ProjectSelect.less';

export interface ProjectSelectState {
  isSlideDown: boolean;
}

interface ProjectSelectProps {
  value?: string | undefined;
  onChange: (projectId: string) => void;
}

export default class ProjectSelect extends Component<ProjectSelectProps, ProjectSelectState> {
  static override propTypes = {
    value: PropTypes.string,
    onChange: PropTypes.func,
  };
  constructor(props: ProjectSelectProps) {
    super(props);
    this.state = {
      isSlideDown: false,
    };
  }
  getLabelByValue(value: string) {
    const project = md.global.Account.projects.filter(project => project.projectId === value)[0];
    return project ? project.companyName : '';
  }
  renderProjects() {
    const { onChange } = this.props;
    return md.global.Account.projects.map((project, index: number) => (
      <MenuItem
        key={index}
        onClick={() => {
          onChange(project.projectId);
          this.setState({ isSlideDown: false });
        }}
      >
        {project.companyName}
      </MenuItem>
    ));
  }
  override render() {
    const { value, onChange } = this.props;
    const { isSlideDown } = this.state;
    return (
      <div className="projectSelect pointer">
        <div
          className="selectedLabel"
          onClick={() => {
            this.setState({ isSlideDown: !isSlideDown });
          }}
        >
          <span className="text ellipsis">{value ? this.getLabelByValue(value) : _l('个人')}</span>
          <Icon icon="arrow-down-border" />
        </div>
        {isSlideDown && (
          <Menu
            onClickAway={() => {
              this.setState({ isSlideDown: false });
            }}
          >
            {this.renderProjects()}
            <MenuItem
              onClick={() => {
                this.setState({ isSlideDown: false });
                onChange('');
              }}
            >
              {_l('个人')}
            </MenuItem>
          </Menu>
        )}
      </div>
    );
  }
}
