import { Component } from 'react';
import _ from 'lodash';
import { bool, func, string } from 'prop-types';
import { compareProps } from '../../util';
import Editor from './EditorDiaLogContent';
import './index.less';

export default class AppIntro extends Component<any, any> {
  declare props: Readonly<
    {
      isEditing: boolean;
      onSave: (data: ApiPayload) => void;
      title?: React.ReactNode;
      renderLeftContent?: () => React.ReactNode;
    } & Record<string, ApiPayload>
  >;
  declare state: Readonly<{ isEditing: boolean } & Record<string, ApiPayload>>;

  static override propTypes = {
    isEditing: bool,
    description: string,
    onSave: func,
    onCancel: func,
  };
  static defaultProps = {
    description: '',
    onSave: _.noop,
    onCancel: _.noop,
    isEditing: false,
  };

  constructor(props: AppIntro['props']) {
    super(props);
    this.state = {
      isEditing: props.isEditing,
    };
  }

  override componentDidUpdate(prevProps: AppIntro['props']) {
    if (prevProps.isEditing !== this.props.isEditing) {
      this.setState({
        isEditing: this.props.isEditing,
      });
    }
  }

  override shouldComponentUpdate(nextProps: AppIntro['props'], nextState: AppIntro['state']) {
    const props = this.props || {};
    const state = this.state || {};
    return (
      compareProps(props, nextProps, ['description', 'isEditing']) ||
      nextState.isEditing !== (state as AppIntro['state']).isEditing
    );
  }

  handleSave = (val: string) => {
    this.props.onSave({
      description: val,
    });
    // this.setState({ isEditing: false });
  };

  override render() {
    const {
      description: summary,
      resume,
      remark,
      permissionType,
      onCancel,
      changeSetting,
      cacheKey,
      changeEditState = _.noop,
      minHeight,
      maxHeight,
      data,
    } = this.props;
    const { isEditing } = this.state;
    return (
      <Editor
        data={data}
        className="appIntroDescriptionEditor"
        summary={summary}
        resume={resume}
        remark={remark}
        showRemark={this.props['showRemark']}
        isEditing={isEditing}
        permissionType={permissionType}
        changeEditState={(isEditing: boolean) => {
          if (cacheKey === 'appMultilingual') return;
          this.setState({ isEditing });
          changeEditState(isEditing);
        }}
        onSave={this.props.onSave}
        changeSetting={changeSetting}
        onCancel={() => {
          // this.setState({ isEditing: false });
          onCancel && onCancel();
        }}
        cacheKey={cacheKey}
        title={this.props.title}
        renderLeftContent={this.props.renderLeftContent}
        minHeight={minHeight}
        maxHeight={maxHeight}
      />
    );
  }
}
