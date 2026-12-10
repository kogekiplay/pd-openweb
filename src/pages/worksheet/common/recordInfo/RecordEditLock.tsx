import { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import { FunctionWrap, MobileConfirmPopup } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { browserIsMobile } from 'src/utils/common';

const EDIT_LOCK_STATUS = {
  UNLOCK: 1, //未锁定
  LOCKED: 2, //其他用户已锁定
  OUT_LOGIN: 3, //未登录
  UN_OPEN: 4, //未开启编辑锁
  CURRENT_USER_LOCK: 5, //当前用户锁定
  ROW_NO_EXIST: 6, //记录不存在
  ROW_NO_PERMISSION: 7, //记录无权限
  ROW_READ_ONLY: 8, //记录只读
};

/** 表单高级设置里的 roweditlock，safeParse 出来的值都是后端存的字符串；关掉编辑锁时是 {}，所以全部可选 */
interface RowEditLock {
  /** 编辑保护超时（分钟） */
  expiretime?: string;
  /** 超时前多久开始倒计时提醒（分钟），'0' 表示不提醒 */
  countdown?: string;
  /** 超时后的动作，'2' = 只能重新获取最新记录 */
  expiredaction?: string;
}

/**
 * CheckRowEditLock / GetRowEditLock 的返回。
 * 这两处都带 ajaxOptions.sync，接口【直接返回结果对象】而不是 Promise ——
 * 所以 lockData 的类型是它本身，不要写成 Promise<LockData>。
 */
interface LockData {
  /** 见 EDIT_LOCK_STATUS */
  status: number;
  /** 锁定者账号信息，只用于渲染提示 */
  lockAccount?: { [key: string]: any };
  /** 他人提交记录的时间；晚于本次 timeoutTime 说明当前编辑已失效 */
  submitTime?: string;
}

/** _.throttle 的返回值：可调用 + cancel/flush。显式写出来是为了切断 checkAndLock ↔ resetLockTimers 的类型推断环 */
type ThrottledCheck = ((getRowUpdateTime?: boolean) => boolean | undefined) & {
  cancel: () => void;
  flush: () => boolean | undefined;
};

/** 两个超时弹层共用的入参（onClose 由 FunctionWrap 注入，不在调用方手里） */
interface LockDialogProps {
  rowEditLock: RowEditLock;
  onRefreshRecord: () => void;
  checkAndLock: ThrottledCheck;
  clearThrottle: () => void;
  updateTimeoutTime: (time: number | null) => void;
  deadline: number;
  isCurrent: () => boolean;
  onTimeoutLoadError: () => void;
}

type DesktopDialogComponent = typeof import('ming-ui/components/Dialog').default;
const loadDesktopDialog = () => import(/* webpackChunkName: "conditional-dialog" */ 'ming-ui/components/Dialog');

interface RecordEditLockOptions {
  worksheetId: string;
  recordId: string;
  rowEditLock?: RowEditLock;
  updateLockedUser?: (user: LockData['lockAccount'] | null) => void;
  onLockCallBack?: () => void;
  onRefreshRecord?: () => void;
}

export default class RecordEditLock {
  declare worksheetId: string;
  declare recordId: string;
  declare rowEditLock: RowEditLock;
  declare updateLockedUser: NonNullable<RecordEditLockOptions['updateLockedUser']>;
  declare onLockCallBack: () => void;
  declare onRefreshRecord: () => void;
  declare lockStatusInterval: ReturnType<typeof setInterval> | null;
  declare toastTimer: ReturnType<typeof setTimeout> | null;
  declare lockTimer: ReturnType<typeof setTimeout> | null;
  /** 本次编辑开始计时的时刻；null 表示没有在计时 */
  declare timeoutTime: number | null;
  /** 构造函数里 getEditLockStatus() 必定赋值，所以不是可选 */
  declare lockData: LockData;
  private pollGeneration = 0;
  private dialogGeneration = 0;

  constructor({
    worksheetId,
    recordId,
    rowEditLock,
    updateLockedUser = () => {},
    onLockCallBack = () => {},
    onRefreshRecord = () => {},
  }: RecordEditLockOptions) {
    this.worksheetId = worksheetId;
    this.recordId = recordId;
    this.rowEditLock = rowEditLock || {};
    this.updateLockedUser = updateLockedUser;
    this.onLockCallBack = onLockCallBack;
    this.onRefreshRecord = onRefreshRecord;

    this.lockStatusInterval = null;
    this.toastTimer = null;
    this.lockTimer = null;
    this.timeoutTime = null;

    this.getEditLockStatus();
  }

  //获取锁状态
  getEditLockStatus() {
    const { worksheetId, recordId } = this;
    // sync 调用【同步返回结果对象】，但 src/api/* 的包装函数统一声明成 ApiResult（见 types/global.d.ts）
    this.lockData = worksheetAjax.checkRowEditLock(
      { worksheetId, rowId: recordId },
      { ajaxOptions: { sync: true } },
    ) as unknown as LockData;

    if (this.lockData.status === EDIT_LOCK_STATUS.LOCKED) {
      this.pollGetLockStatus();
    } else {
      this.stopPolling();
    }
  }

  // 轮询获取锁定状态
  pollGetLockStatus() {
    if (this.lockStatusInterval !== null) return;

    const { worksheetId, recordId } = this;
    const generation = ++this.pollGeneration;

    this.lockStatusInterval = setInterval(() => {
      worksheetAjax.checkRowEditLock({ worksheetId, rowId: recordId }).then(
        (res: LockData) => {
          if (generation === this.pollGeneration && res.status === EDIT_LOCK_STATUS.UNLOCK) {
            this.stopPolling();
            this.updateLockedUser(null);
          }
        },
        () => {},
      );
    }, 10 * 1000);
  }

  private stopPolling() {
    this.pollGeneration += 1;
    if (this.lockStatusInterval !== null) clearInterval(this.lockStatusInterval);
    this.lockStatusInterval = null;
  }

  // locked 省略时表示"记录已被修改"，传 true 表示"正在被其他人编辑"
  updateTimeoutDialog = (locked?: boolean) => {
    //更新超时弹层的description文本
    const descDom = document.getElementById('timeoutDesc');

    if (descDom) {
      descDom.innerText = locked
        ? _l('正在被其他人编辑，无法继续编辑。点击获取最新记录')
        : _l('记录已被修改，无法继续编辑。点击获取最新记录');
      descDom.setAttribute('style', 'color: var(--color-error) !important');
    }

    //disabled按钮
    const continueBtn = document.querySelector<HTMLButtonElement>('.editTimeoutConfirmClass [data-id="confirmBtn"]');

    if (continueBtn) {
      continueBtn.disabled = true;
      continueBtn.classList.add(browserIsMobile() ? 'adm-button-disabled' : 'Button--disabled');
    }
  };

  //检查锁状态并且占用锁
  checkAndLock: ThrottledCheck = _.throttle(
    (getRowUpdateTime = false) => {
      const { worksheetId, recordId } = this;

      const res = worksheetAjax.getRowEditLock(
        { worksheetId, rowId: recordId, getRowUpdateTime },
        { ajaxOptions: { sync: true } },
      ) as unknown as LockData;

      this.lockData = res;

      if (res.submitTime && moment(res.submitTime).isAfter(moment(this.timeoutTime))) {
        this.updateTimeoutDialog();
        return false;
      }

      if (res.status === EDIT_LOCK_STATUS.LOCKED) {
        if (getRowUpdateTime) {
          this.updateTimeoutDialog(true);
        } else {
          alert(_l('有其他用户正在编辑，请稍后再试'), 3);
          this.pollGetLockStatus();
          this.updateLockedUser(res.lockAccount);
          this.onLockCallBack();
        }

        return false;
      }

      if ([EDIT_LOCK_STATUS.UNLOCK, EDIT_LOCK_STATUS.CURRENT_USER_LOCK].includes(res.status)) {
        this.resetLockTimers();
      }

      return true;
    },
    60 * 1000,
    { trailing: false },
  );

  //占锁计时
  // 显式标 void：不标的话 TS 要从函数体推断，而函数体又用到 checkAndLock，
  // 与 checkAndLock 的类型互相依赖成环。
  resetLockTimers(): void {
    this.destroy();

    const { expiretime, countdown } = this.rowEditLock;
    // 包一层 String 而不是 `|| '0'`：字段缺失时 parseInt 得到 NaN，
    // setTimeout 当 0 处理立刻触发 —— 这是改造前的行为，别顺手"修好"它。
    const timeOutMs = parseInt(String(expiretime)) * 60 * 1000;
    const countDownMs = parseInt(String(countdown)) * 60 * 1000;
    const deadline = Date.now() + (timeOutMs || 0);
    const generation = this.dialogGeneration;
    const { worksheetId, recordId } = this;
    // Desktop RecordInfo can reuse its host while the next record is still loading.
    // Its DOM identity changes before the old lock instance is destroyed.
    const recordHost = browserIsMobile()
      ? undefined
      : Array.from(document.querySelectorAll('.recordInfoCon[data-record-id]'))
        .reverse()
        .find(element => element.getAttribute('data-record-id') === recordId);
    const isCurrent = () =>
      this.dialogGeneration === generation && this.worksheetId === worksheetId && this.recordId === recordId &&
      (!recordHost || (recordHost.isConnected && recordHost.getAttribute('data-record-id') === recordId));

    let retryDelay = 0;
    const dialogProps: LockDialogProps = {
      rowEditLock: this.rowEditLock,
      onRefreshRecord: this.onRefreshRecord,
      checkAndLock: this.checkAndLock,
      clearThrottle: () => this.checkAndLock.cancel(),
      updateTimeoutTime: time => (this.timeoutTime = time),
      deadline,
      isCurrent,
      onTimeoutLoadError: () => {
        if (!isCurrent()) return;
        if (retryDelay === 0) alert(_l('加载失败，正在重试'), 2);
        retryDelay = Math.min(retryDelay ? retryDelay * 2 : 1_000, 30_000);
        this.lockTimer = setTimeout(() => { void openTimeoutDialog(dialogProps); }, retryDelay);
      },
    };
    const scheduleTimeout = () => {
      if (!isCurrent()) return;
      this.lockTimer = setTimeout(() => {
        void openTimeoutDialog(dialogProps);
      }, Math.max(0, deadline - Date.now()));
    };

    if (countdown !== '0') {
      //启用了倒计时提醒
      const toastStartTime = timeOutMs - countDownMs;
      this.toastTimer = setTimeout(() => {
        void openCountdownDialog({
          ...dialogProps,
          onAbortCountdown: scheduleTimeout,
        });
      }, toastStartTime);
    } else {
      scheduleTimeout();
    }
  }

  cancelEditLock() {
    const { worksheetId, recordId } = this;
    // Invalidate pending UI immediately, without changing the server unlock/polling sequence.
    const generation = ++this.dialogGeneration;

    if ([EDIT_LOCK_STATUS.CURRENT_USER_LOCK, EDIT_LOCK_STATUS.UNLOCK].includes(this.lockData?.status)) {
      worksheetAjax.cancelRowEditLock({ worksheetId, rowId: recordId }).then((res: boolean) => {
        if (res && generation === this.dialogGeneration) {
          // 清除 throttle
          this.checkAndLock.cancel();
          this.destroy();
        }
      });
    }
  }

  destroy() {
    this.dialogGeneration += 1;
    this.stopPolling();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.lockTimer) clearTimeout(this.lockTimer);
    this.toastTimer = null;
    this.lockTimer = null;
  }
}

const CountDownDialog = (
  props: LockDialogProps & {
    onClose: () => void;
    onAbortCountdown: () => void;
    DesktopDialog?: DesktopDialogComponent;
  },
) => {
  const { onClose, onAbortCountdown, deadline, isCurrent, DesktopDialog } = props;
  const getRemaining = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const [remainingSeconds, setRemainingSeconds] = useState(getRemaining);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isCurrent()) {
      onClose();
      return undefined;
    }
    countdownRef.current = setInterval(() => {
      const next = getRemaining();
      if (next === 0 || !isCurrent()) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = null;
        onClose();
        if (isCurrent()) void openTimeoutDialog(props, DesktopDialog);
        return;
      }
      setRemainingSeconds(next);
    }, 1000);

    // 组件卸载时清理定时器
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  if (!isCurrent()) return null;

  const title = (
    <span>
      {remainingSeconds > 60
        ? _l('距离编辑保护超时还有%0分%1秒', Math.floor(remainingSeconds / 60), remainingSeconds % 60)
        : _l('距离编辑保护超时还有%0秒', remainingSeconds)}
    </span>
  );

  return DesktopDialog ? (
    <DesktopDialog
      visible={true}
      closable={false}
      title={title}
      description={_l('继续编辑字段可以延长超时时间')}
      okText={_l('知道了')}
      showCancel={false}
      onOk={() => {
        onAbortCountdown();
        onClose();
      }}
    />
  ) : (
    <MobileConfirmPopup
      visible={true}
      title={title}
      subDesc={<div className="Font15 mTop20 textPrimary">{_l('继续编辑字段可以延长超时时间')}</div>}
      confirmText={_l('知道了')}
      removeCancelBtn={true}
      onConfirm={() => {
        onAbortCountdown();
        onClose();
      }}
    />
  );
};

const openCountdownDialog = async (props: LockDialogProps & { onAbortCountdown: () => void }) => {
  if (!props.isCurrent()) return;
  if (browserIsMobile()) {
    FunctionWrap(CountDownDialog, props);
    return;
  }
  try {
    const { default: DesktopDialog } = await loadDesktopDialog();
    if (!props.isCurrent()) return;
    if (Date.now() >= props.deadline) {
      void openTimeoutDialog(props, DesktopDialog);
    } else {
      FunctionWrap(CountDownDialog, { ...props, DesktopDialog });
    }
  } catch {
    props.onAbortCountdown();
  }
};

const TimeOutDialog = (props: LockDialogProps & { onClose: () => void; DesktopDialog?: DesktopDialogComponent }) => {
  const { onClose, rowEditLock, onRefreshRecord, checkAndLock, clearThrottle, updateTimeoutTime, DesktopDialog } = props;
  const { expiredaction, expiretime } = rowEditLock;

  useEffect(() => {
    if (!props.isCurrent()) {
      onClose();
      return undefined;
    }
    clearThrottle();
    updateTimeoutTime(props.deadline);

    return () => updateTimeoutTime(null);
  }, []);

  if (!props.isCurrent()) return null;

  const onOk = () => {
    if (!props.isCurrent()) {
      onClose();
      return;
    }
    if (expiredaction === '2') {
      onClose();
      onRefreshRecord();
    } else {
      checkAndLock(true) && onClose();
    }
  };

  const description = (
    <div
      className={cx({ Red: expiredaction === '2', 'Font15 mTop20 textPrimary': browserIsMobile() })}
      id="timeoutDesc"
    >
      {expiredaction === '2'
        ? _l('编辑已超时，无法继续编辑。点击获取最新记录')
        : _l('您已超过%0分钟未编辑，本次编辑超时', expiretime ?? '')}
    </div>
  );

  return DesktopDialog ? (
    <DesktopDialog
      className="editTimeoutConfirmClass"
      visible={true}
      closable={false}
      title={_l('编辑超时')}
      description={description}
      okText={expiredaction === '2' ? _l('获取最新记录') : _l('继续编辑')}
      onOk={onOk}
      showCancel={expiredaction !== '2'}
      cancelText={_l('获取最新记录')}
      onCancel={() => {
        onClose();
        if (props.isCurrent()) onRefreshRecord();
      }}
    />
  ) : (
    <MobileConfirmPopup
      className="editTimeoutConfirmClass"
      visible={true}
      title={_l('编辑超时')}
      subDesc={description}
      confirmText={expiredaction === '2' ? _l('获取最新记录') : _l('继续编辑')}
      removeCancelBtn={expiredaction === '2'}
      onConfirm={onOk}
      cancelText={_l('获取最新记录')}
      onCancel={() => {
        onClose();
        if (props.isCurrent()) onRefreshRecord();
      }}
    />
  );
};

const openTimeoutDialog = async (props: LockDialogProps, loaded?: DesktopDialogComponent) => {
  if (!props.isCurrent()) return;
  if (!loaded && browserIsMobile()) {
    FunctionWrap(TimeOutDialog, props);
    return;
  }
  try {
    const DesktopDialog = loaded ?? (await loadDesktopDialog()).default;
    if (props.isCurrent()) FunctionWrap(TimeOutDialog, { ...props, DesktopDialog });
  } catch {
    props.onTimeoutLoadError();
  }
};
