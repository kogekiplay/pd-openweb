import { Component } from 'react';
import PropTypes from 'prop-types';

export default class KcNewFolder extends Component<any, any> {
  declare input: HTMLInputElement | null | undefined;

  static override propTypes = {
    isList: PropTypes.bool,
    addNewFolder: PropTypes.func,
    onHideAddNewFolder: PropTypes.func,
    setRef: PropTypes.func,
  };
  constructor(props: object) {
    super(props);
    this.state = {
      folderName: '',
    };
  }
  override componentDidMount() {
    if (this.input) {
      this.input.focus();
    }
  }

  handleNewFolder = () => {
    const { addNewFolder, onHideAddNewFolder } = this.props;
    const { folderName } = this.state;
    addNewFolder(folderName, (err: { validName?: string } | null | undefined) => {
      if (!err) {
        onHideAddNewFolder();
      } else if (err.validName) {
        this.setState(
          {
            folderName: err.validName,
          },
          () => {
            if (this.input) {
              this.input.focus();
            }
          },
        );
      } else {
        onHideAddNewFolder();
      }
    });
  };

  handleKeyDownInFolder = (evt: import('react').KeyboardEvent<HTMLInputElement>) => {
    if (evt.keyCode == 13) {
      this.handleNewFolder();
      evt.preventDefault();
      evt.stopPropagation();
    }
  };
  override render() {
    const { isList, setRef } = this.props;
    const { folderName } = this.state;
    return isList ? (
      <li key="new" ref={setRef} className="flexRow addNewFolder">
        <span className="noSelectPoint" />
        <span className="type fileIcon-folder" />
        <input
          name="kcNewFolder1"
          autoComplete="off"
          ref={input => { this.input = input; }}
          type="text"
          className="addFolderName flex"
          value={folderName}
          placeholder={_l('请输入文件夹名称')}
          onChange={evt => {
            this.setState({ folderName: evt.target.value });
          }}
          onBlur={this.handleNewFolder}
          onKeyDown={this.handleKeyDownInFolder}
        />
      </li>
    ) : (
      <li key="new" ref={setRef} className="thumbnailItem addNewFolder">
        <div className="thumbnailImg">
          <span className="type fileIcon-folder" />
        </div>
        <input
          name="kcNewFolder2"
          autoComplete="off"
          ref={input => { this.input = input; }}
          type="text"
          className="addFolderName thumbnailName"
          value={folderName}
          placeholder={_l('请输入文件夹名称')}
          onChange={evt => {
            this.setState({ folderName: evt.target.value });
          }}
          onBlur={this.handleNewFolder}
          onKeyDown={this.handleKeyDownInFolder}
        />
      </li>
    );
  }
}
