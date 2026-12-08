import cx from 'classnames';
import styled from 'styled-components';
import { Skeleton } from 'ming-ui';

const UpgradeContentWrap = styled.div`
  display: flex;
  height: 100%;
  .unusualSkeletonWrap {
    width: 240px;
    height: 100%;
    background-color: var(--color-background-primary);
  }
  .unusualContent {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    flex: 1;
    margin: 15px;
    background-color: var(--color-background-primary);
    box-shadow: var(--shadow-sm);
    .imgWrap {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 110px;
      height: 110px;
      line-height: 110px;
      border-radius: 50%;
      text-align: center;
      background-color: var(--color-background-secondary);
    }
  }
`;
const MobileWrap = styled.div`
  display: flex;
  height: 100%;
  flex-direction: column;
  justify-content: center;
  align-items: center;
`;
const IconWrap = styled.div`
  display: flex;
  width: 130px;
  height: 130px;
  justify-content: center;
  align-items: center;
  background: var(--color-background-secondary);
  border-radius: 50%;
`;

const STATUS_INFO: Record<number, { text: string; color: string; icon?: string; desc?: string }> = {
  4: {
    text: _l('应用正在升级中...'),
    color: 'var(--color-success-text)',
  },
  10: {
    text: _l('应用正在升级中...'),
    color: 'var(--color-warning)',
  },
  11: {
    text: _l('应用正在还原中...'),
    color: 'var(--color-warning)',
  },
  12: {
    text: _l('应用迁移中...'),
    color: 'var(--color-error)',
    icon: 'icon-setting',
    desc: _l('该应用正在迁移数据库，暂停访问'),
  },
};

export default function UpgradeContent({ appPkg, showLeftSkeleton = true, isMobile }: { appPkg: { currentPcNaviStyle?: number | undefined; appStatus?: number | undefined }; showLeftSkeleton?: boolean | undefined; isMobile?: boolean | undefined }) {
  const { currentPcNaviStyle, appStatus } = appPkg;
  const status = STATUS_INFO[appStatus!]!;
  const icon = status.icon || 'icon-unarchive';

  if (isMobile) {
    return (
      <MobileWrap>
        <IconWrap>
          <i className={cx('Font48', icon)} style={{ color: status.color }} />
        </IconWrap>
        <div className="textPrimary Font17 mTop20">{status.text}</div>
        {!!status.desc && <div className="textTertiary mTop10">{status.desc}</div>}
      </MobileWrap>
    );
  }

  return (
    <UpgradeContentWrap>
      {showLeftSkeleton && currentPcNaviStyle !== 1 && (
        <div className="unusualSkeletonWrap">
          <Skeleton active={false} />
        </div>
      )}
      <div className="unusualContent">
        <div className="imgWrap mBottom14">
          <i className={cx('Font56', icon)} style={{ color: status.color }} />
        </div>
        <div className="Font17 bold">{status.text}</div>
        {!!status.desc && (
          <div className="Font13 textTertiary mTop10">{status.desc}</div>
        )}
      </div>
    </UpgradeContentWrap>
  );
}
