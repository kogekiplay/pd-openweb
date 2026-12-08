import React, { useState } from 'react';
import { Input as AntdInput, Popover } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Dialog, Icon, Input, LoadDiv, QiniuUpload, SortableList } from 'ming-ui';
import RegExpValidator from 'src/utils/expression';
import suggestImg from './image/suggest.png';
import { coverUrls } from './utils';
import './style.less';

const BulletinDialog = styled(Dialog)`
  .mui-dialog-header {
    display: none;
  }
  .mui-dialog-body {
    display: flex;
    padding: 0 !important;
  }
  .leftWrapper {
    width: 320px;
    border-right: 1px solid var(--color-border-secondary);
    display: flex;
    flex-direction: column;
    .title {
      padding: var(--space-4) var(--space-6);
      line-height: 26px;
    }
    .listContent {
      flex: 1;
      overflow: auto;
      padding-bottom: var(--space-8);
      .addBtn {
        margin-top: var(--space-8);
        margin-left: 36px;
        &.disabled {
          background: var(--color-background-secondary) !important;
          color: var(--color-text-tertiary) !important;
          border-color: var(--color-border-secondary) !important;
        }
      }
    }
  }
  .rightWrapper {
    flex: 1;
    padding: var(--space-6);
    .image {
      width: 100%;
      height: 140px;
      border-radius: var(--radius-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      background-size: cover !important;

      .customBtnWrapper {
        position: absolute;
        top: 4px;
        right: 4px;

        .uploadBtn {
          background-color: var(--color-background-overlay);
          padding: 6px var(--space-2);
          border-radius: var(--radius-sm);
          color: var(--color-white);
          font-size: var(--font-md);
          cursor: pointer;
          &:hover {
            background-color: var(--color-background-overlay-light);
          }
        }
      }
    }
    .picList {
      display: flex;
      flex-wrap: nowrap;
      gap: var(--space-2);
      padding: 14px 0;
      .picItem {
        flex: 1;
        height: 40px;
        border-radius: var(--radius-sm);
        background-size: cover !important;
        position: relative;
        cursor: pointer;
        &.isActive {
          box-shadow: var(--color-primary) 0px 0px 0px 2px;
        }
        .activeMaskWrapper {
          position: absolute;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: var(--color-background-overlay);
          .icon-done {
            color: var(--color-white);
            font-size: 40px;
            text-shadow: 0px 0px 4px var(--color-background-overlay);
          }
        }
      }
    }
    .linkInput {
      width: 100%;
      margin: var(--space-2) 0 var(--space-5);
      &:hover {
        border-color: var(--color-primary) !important;
      }
    }
    .saveBtn {
      &.disabled {
        background: var(--color-primary-light) !important;
        color: var(--color-white);
      }
    }
  }
`;

const ItemWrapper = styled.div`
  z-index: 10000;
  .bulletinItem {
    display: flex;
    align-items: center;
    padding: var(--space-2) var(--space-4) var(--space-2) 36px;
    border: 2px solid transparent;
    cursor: pointer;

    .icon-drag {
      margin-left: -26px;
    }
    .picWrapper {
      width: 90px;
      min-width: 90px;
      height: 56px;
      border-radius: var(--radius-sm);
      background-size: cover !important;
    }
    .delIcon {
      display: none;
      cursor: pointer;
      color: var(--color-text-disabled);
      font-size: var(--font-lg);
      &:hover {
        color: var(--color-error);
      }
    }

    &:hover {
      border-color: var(--color-border-secondary);
      .delIcon {
        display: block;
      }
    }
    &.isActive {
      border-color: var(--color-primary);
      .delIcon {
        display: block;
      }
    }
  }
`;

const TitleInput = styled(AntdInput)`
  &.ant-input-affix-wrapper {
    transition: none !important;
    border-color: var(--color-border-tertiary) !important;
    border-radius: var(--radius-sm) !important;
    padding: 6px var(--space-3) !important;
    &:hover {
      border-color: var(--color-primary) !important;
    }
  }
  &.ant-input-affix-wrapper-focused {
    box-shadow: none !important;
    border-color: var(--color-primary) !important;
  }
`;

type Bulletin = { url: string; key: string | undefined; link: string; title: string; bucket?: number | undefined };
type BulletinProps = {
  bulletinBoards?: Bulletin[] | undefined;
  onClose(): void;
  updatePlatformSetting(setting: { bulletinBoards: Bulletin[] }, completion?: string | (() => void)): void;
};

export default function BulletinSetting(props: BulletinProps) {
  const { bulletinBoards = [], onClose, updatePlatformSetting } = props;
  const [bulletins, setBulletins] = useState<Bulletin[]>(
    !bulletinBoards.length
      ? [
          {
            url: `${md.global.FileStoreConfig.pictureHost}/${coverUrls[0]}`,
            key: coverUrls[0],
            link: '',
            title: '',
            bucket: 4,
          },
        ]
      : bulletinBoards,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [editStatus, setEditStatus] = useState({ editing: false, saved: false });
  const [flag, setFlag] = useState(+new Date());

  const onChangeData = (obj: Partial<Bulletin>) => {
    setActiveIndex(activeIndex => {
      setBulletins(bulletins => {
        const newBulletins = bulletins.map((item, i) => {
          return i === activeIndex ? { ...item, ...obj } : item;
        });
        setEditStatus({ editing: true, saved: false });
        return newBulletins;
      });
      return activeIndex;
    });
  };

  const onSwitchItem = (index: number) => {
    if (index === activeIndex) return;
    if (editStatus.editing) {
      alert(_l('请先保存正在编辑的内容'), 3);
      return;
    }

    setActiveIndex(index);
    setEditStatus({ editing: false, saved: false });
  };

  const onDelete = (currentIndex: number | undefined) => {
    const isAdded = bulletins.length > bulletinBoards.length && currentIndex === bulletins.length - 1;

    const deleteItem = (isUpdate?: boolean | undefined) => {
      const newBulletins = bulletins.filter((_, index: number) => index !== currentIndex);
      setActiveIndex(0);
      setBulletins(newBulletins);
      setEditStatus({ editing: false, saved: false });
      isUpdate &&
        updatePlatformSetting({ bulletinBoards: newBulletins }, () => {
          alert(_l('删除成功'));
        });
    };

    if (isAdded) {
      deleteItem();
    } else {
      if (editStatus.editing) {
        alert(_l('请先保存正在编辑的内容'), 3);
        return;
      }

      Dialog.confirm({
        title: _l('删除此项'),
        buttonType: 'danger',
        description: _l('删除后无法恢复'),
        onOk: () => deleteItem(true),
      });
    }
  };

  const onAdd = () => {
    const picKey = coverUrls[_.random(0, 7)];
    const newBulletins = bulletins.concat({
      key: picKey,
      url: `${md.global.FileStoreConfig.pictureHost}/${picKey}`,
      title: '',
      link: '',
      bucket: 4,
    });
    setBulletins(newBulletins);
    setActiveIndex(newBulletins.length - 1);
    setEditStatus({ editing: true, saved: false });
  };

  const onSave = () => {
    if (bulletins.filter(item => item.link.trim() && !RegExpValidator.isURL(item.link.trim())).length) {
      alert(_l('链接格式不正确'), 3);
      return;
    }

    updatePlatformSetting(
      { bulletinBoards: bulletins.map(item => ({ ...item, link: item.link.trim(), title: item.title.trim() })) },
      () => {
        alert(_l('保存成功'));
        setEditStatus({ editing: false, saved: true });
      },
    );
  };

  const renderItem = ({ item, index, dragging }: { index?: number; [key: string]: any }) => {
    const { title, url } = item;

    return (
      <ItemWrapper>
        <div
          className={cx('bulletinItem', { isActive: index === activeIndex && !dragging })}
          onClick={() => onSwitchItem(index!)}
        >
          <Icon className="mRight10 Font16 Hand textTertiary dragIcon" icon="drag" />
          <div className="picWrapper" style={{ background: `url(${url}) no-repeat center` }}></div>
          {title && (
            <div className="mLeft16 Font14 overflow_ellipsis" title={title}>
              {title}
            </div>
          )}
          <div className="flex"></div>
          {bulletins.length > 1 && (
            <Icon
              icon="trash"
              className="delIcon"
              onClick={e => {
                e.stopPropagation();
                onDelete(index);
              }}
            />
          )}
        </div>
      </ItemWrapper>
    );
  };

  return (
    <BulletinDialog visible={true} width={1000} type="fixed" showFooter={false} onCancel={onClose}>
      <div className="leftWrapper">
        <div className="title">
          <span className="Font17 bold">{_l('宣传栏')}</span>
          <span className="Font12 bold textTertiary mLeft10">{`${bulletins.length} / 10`}</span>
        </div>
        <div className="listContent">
          <SortableList
            flag={flag}
            items={bulletins}
            renderItem={renderItem}
            itemKey="id"
            helperClass="bulletinHelperClass"
            onSortEnd={(newItems, newIndex) => {
              if (editStatus.editing) {
                alert(_l('请先保存正在编辑的内容'), 3);
                setFlag(+new Date());
                return;
              }

              setActiveIndex(newIndex);
              setBulletins(newItems);
              updatePlatformSetting({ bulletinBoards: newItems });
            }}
          />
          {bulletins.length < 10 && (
            <Button
              type="ghost"
              className={cx('addBtn', { disabled: editStatus.editing })}
              disabled={editStatus.editing}
              onClick={onAdd}
            >
              {_l('添加')}
            </Button>
          )}
        </div>
      </div>
      <div className="rightWrapper">
        <div className="bold mBottom8">{_l('图片')}</div>
        <div className="textTertiary mBottom15">
          <span>
            {_l('支持 jpg、jpeg、png、gif格式，2MB以内')} <span></span>
          </span>
          <Popover
            classNames={{ root: 'suggestWrapper' }}
            placement="bottom"
            align={{
              overflow: { adjustX: true, adjustY: true },
            }}
            content={
              <React.Fragment>
                <div className="title">{_l('设计建议')}</div>
                <div className="description">
                  {_l(
                    '建议尺寸为 1600x480px，支持 jpg、jpeg、png、gif，2MB以内。图片在浏览器窗口尺寸变化时可能会被裁切，建议将重要信息放在中间安全区域内',
                  )}
                </div>
                <img src={suggestImg} />
              </React.Fragment>
            }
          >
            <span className="colorPrimary mLeft4 pointer bold">{_l('设计建议')}</span>
          </Popover>
        </div>
        <div
          className="image"
          style={{
            background: uploadLoading
              ? 'var(--color-background-secondary)'
              : `url(${bulletins[activeIndex]!.url}) no-repeat center`,
          }}
        >
          <div className="customBtnWrapper">
            <QiniuUpload
              options={{
                multi_selection: false,
                filters: {
                  mime_types: [{ title: 'image', extensions: 'jpg,jpeg,png,gif' }],
                },
                type: 4,
                max_file_size: '2m',
              }}
              onUploaded={(up, file) => {
                up.disableBrowse(false);

                onChangeData({ key: file.key, url: file.serverName! + file.key! });
                setUploadLoading(false);
              }}
              onAdd={up => {
                setUploadLoading(true);
                up.disableBrowse();
              }}
              onError={(up, err, errTip) => {
                setUploadLoading(false);
                up.disableBrowse(false);
                if (!err.uploadErrorHandled) {
                  alert(errTip, 2);
                }
              }}
            >
              <div className="uploadBtn">{_l('自定义')}</div>
            </QiniuUpload>
          </div>
          {uploadLoading && (
            <React.Fragment>
              <LoadDiv />
              <span className="mTop12 textTertiary">{_l('正在上传')}</span>
            </React.Fragment>
          )}
        </div>
        <div className="picList">
          {coverUrls.map((item, index) => {
            const isActive = item === bulletins[activeIndex]!.key;
            const url = `${md.global.FileStoreConfig.pictureHost}/${item}`;
            return (
              <div
                key={index}
                className={cx('picItem', { isActive })}
                style={{ background: `url(${url}) no-repeat center` }}
                onClick={() => onChangeData({ url, key: item })}
              >
                {isActive && (
                  <div className="activeMaskWrapper">
                    <Icon icon="done" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="bold mTop4">{_l('链接')}</div>
        <Input
          className="linkInput"
          placeholder={_l('例如：') + location.origin}
          value={bulletins[activeIndex]!.link}
          onChange={value => onChangeData({ link: value })}
        />
        <div className="bold">{_l('标题')}</div>
        <div className="mTop8 mBottom20">
          <TitleInput
            showCount={true}
            maxLength={64}
            value={bulletins[activeIndex]!.title}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChangeData({ title: e.target.value })}
          />
        </div>

        {(editStatus.editing || editStatus.saved) && (
          <Button
            type="primary"
            className={cx('saveBtn', { disabled: editStatus.saved })}
            disabled={editStatus.saved}
            onClick={onSave}
          >
            {editStatus.saved ? _l('已保存') : _l('保存')}
          </Button>
        )}
      </div>
    </BulletinDialog>
  );
}
