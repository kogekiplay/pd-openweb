/**
 * 子表整行拖拽排序管理器（无 React 依赖，直接操作 DOM）。
 *
 * 表格由多个 react-window VariableSizeGrid 拼成，"一整行"并非单个 DOM 节点，
 * 因此通过按行数据快照渲染 position:fixed 幽灵行浮层实现整行悬浮跟随与插入线定位。
 */

const START_THRESHOLD = 4; // 超过该位移才判定为拖拽（区分点击）
const EDGE = 40; // 距离表格上/下边缘多少 px 内触发自动滚动
const SCROLL_STEP = 14; // 每帧自动滚动步长

export type RowDragPosition = 'before' | 'after';

export interface RowDragTarget {
  targetId: string;
  position: RowDragPosition;
  boundaryY: number;
}

export interface RowDragOptions {
  container: HTMLElement;
  rowid: string;
  scrollViewport?: HTMLElement | null | undefined;
  onDragBegin?: (() => void) | undefined;
  onReorder?: ((fromRowId: string, toRowId: string, position: RowDragPosition) => void) | undefined;
}

export interface ViewModeSortQueue<T> {
  enqueue: (
    previousRows: T[],
    orderedRows: T[],
    submit: (rowsToSave: T[], done: (err: unknown) => void) => void,
    onRollback: (rollbackRows: T[]) => void,
    owner?: object,
  ) => void;
  detachUi: (owner?: object) => void;
  isIdle: () => boolean;
  reset: () => void;
}

/**
 * 查看态拖拽排序的严格串行提交器（single in-flight + latest-coalescing queue）：
 * - 同一时刻最多 1 个排序保存请求在途；
 * - 在途期间再次拖拽只合并更新最新待提交顺序，不并发发出第二条请求；
 * - 卸载组件时仅调用 detachUi() 解绑界面回滚回调，不丢弃队列中尚未发出的最新顺序；
 * - 队列排空且无在途请求时触发 onIdle，供模块级 registry 自动回收防泄漏。
 */
export function createViewModeSortQueue<T>(onIdle?: () => void): ViewModeSortQueue<T> {
  let generation = 0;
  let inFlight = false;
  let confirmedRows: T[] | null = null;
  let pendingTargetRows: T[] | null = null;
  let pendingSubmit: ((rowsToSave: T[], done: (err: unknown) => void) => void) | null = null;
  let pendingOnRollback: ((rollbackRows: T[]) => void) | null = null;
  let rollbackOwner: object | undefined;

  const notifyIfIdle = () => {
    if (!inFlight && !pendingTargetRows) {
      pendingSubmit = null;
      pendingOnRollback = null;
      rollbackOwner = undefined;
      onIdle?.();
    }
  };

  const flush = (expectedGen: number) => {
    if (inFlight || !pendingTargetRows || !pendingSubmit) {
      return;
    }

    const targetRows = pendingTargetRows.slice();
    const submitFn = pendingSubmit;
    pendingTargetRows = null;
    inFlight = true;
    let settled = false;

    submitFn(targetRows, (err: unknown) => {
      if (settled || expectedGen !== generation) {
        return;
      }
      settled = true;
      inFlight = false;

      if (!err) {
        confirmedRows = targetRows.slice();
        if (pendingTargetRows) {
          flush(expectedGen);
        } else {
          notifyIfIdle();
        }
        return;
      }

      if (pendingTargetRows) {
        flush(expectedGen);
        return;
      }

      const activeRollback = pendingOnRollback;
      const rollbackSnapshot = confirmedRows ? confirmedRows.slice() : null;
      notifyIfIdle();
      if (rollbackSnapshot && activeRollback) {
        activeRollback(rollbackSnapshot);
      }
    });
  };

  return {
    enqueue(previousRows, orderedRows, submit, onRollback, owner) {
      if (!inFlight) {
        confirmedRows = previousRows.slice();
      }
      pendingTargetRows = orderedRows.slice();
      pendingSubmit = submit;
      pendingOnRollback = onRollback;
      rollbackOwner = owner;
      flush(generation);
    },
    detachUi(owner) {
      if (!owner || owner === rollbackOwner) {
        pendingOnRollback = null;
        rollbackOwner = undefined;
      }
    },
    isIdle() {
      return !inFlight && !pendingTargetRows;
    },
    reset() {
      generation += 1;
      inFlight = false;
      confirmedRows = null;
      pendingTargetRows = null;
      pendingSubmit = null;
      pendingOnRollback = null;
      rollbackOwner = undefined;
      onIdle?.();
    },
  };
}

const viewModeSortQueueRegistry = new Map<string, ViewModeSortQueue<unknown>>();

export function getViewModeSortQueue<T>(key: string): ViewModeSortQueue<T> {
  const existing = viewModeSortQueueRegistry.get(key) as ViewModeSortQueue<T> | undefined;
  if (existing) {
    return existing;
  }

  const queue = createViewModeSortQueue<T>(() => {
    if (viewModeSortQueueRegistry.get(key) === (queue as unknown as ViewModeSortQueue<unknown>)) {
      viewModeSortQueueRegistry.delete(key);
    }
  });
  viewModeSortQueueRegistry.set(key, queue as unknown as ViewModeSortQueue<unknown>);
  return queue;
}

export function getActiveViewModeSortQueueCount(): number {
  return viewModeSortQueueRegistry.size;
}

export function reorderRowsById<T extends { rowid?: string | undefined }>(
  rows: T[],
  fromRowId: string,
  toRowId: string,
  position: RowDragPosition = 'before',
): T[] {
  if (!fromRowId || !toRowId || fromRowId === toRowId) {
    return rows;
  }

  const next = rows.slice();
  const fromIndex = next.findIndex(r => r.rowid === fromRowId);
  const toIndex = next.findIndex(r => r.rowid === toRowId);

  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
    return rows;
  }

  const [movedRow] = next.splice(fromIndex, 1);
  if (!movedRow) return rows;

  let targetIndex = next.findIndex(r => r.rowid === toRowId);
  if (position === 'after') {
    targetIndex += 1;
  }
  next.splice(targetIndex, 0, movedRow);
  return next;
}

export function canEnableChildTableDragAndInsert(params: {
  layoutDirection: string;
  isMobile: boolean;
  isBatchEditing: boolean;
  isTreeTableView: boolean;
  hasSort: boolean;
  hasFilters: boolean;
  keywords?: string | undefined;
  allowDrag: boolean;
  useUserPermission: boolean;
  disabled: boolean;
  allowadd: boolean;
  allowedit: boolean;
  disabledNew: boolean;
  allowAddByLine: boolean;
  isExceed: boolean;
  totalRowCount: number;
  visibleRealRowCount: number;
  maxRowCount?: number | undefined;
}): { canDragRow: boolean; canInsertRow: boolean } {
  const maxRowCount = params.maxRowCount ?? 200;
  const dragInsertBaseEnabled =
    params.layoutDirection === 'horizontal' &&
    !params.isMobile &&
    !params.isBatchEditing &&
    !params.isTreeTableView &&
    !params.hasSort &&
    !params.hasFilters &&
    !params.keywords;
  const allowReorder =
    params.allowDrag && !params.useUserPermission && !params.disabled && (params.allowadd || params.allowedit);

  return {
    canDragRow:
      dragInsertBaseEnabled &&
      allowReorder &&
      params.totalRowCount <= maxRowCount &&
      params.visibleRealRowCount > 1,
    canInsertRow:
      dragInsertBaseEnabled &&
      allowReorder &&
      !params.disabledNew &&
      params.allowAddByLine &&
      !params.isExceed &&
      params.totalRowCount <= maxRowCount,
  };
}

// 递归把源节点的计算样式内联到克隆节点，使幽灵行脱离原表格 DOM 上下文后仍保持外观
function copyComputedStyle(src: Element, dest: Element): void {
  const cs = window.getComputedStyle(src);
  let cssText = '';

  for (let i = 0; i < cs.length; i++) {
    const prop = cs[i];
    if (prop) {
      cssText += `${prop}:${cs.getPropertyValue(prop)};`;
    }
  }

  if (dest instanceof HTMLElement) {
    dest.style.cssText = cssText;
    dest.style.transition = 'none';
    dest.style.animation = 'none';
    dest.style.pointerEvents = 'none';
  }

  const srcChildren = src.children;
  const destChildren = dest.children;

  for (let i = 0; i < srcChildren.length && i < destChildren.length; i++) {
    const srcChild = srcChildren[i];
    const destChild = destChildren[i];
    if (srcChild && destChild) {
      copyComputedStyle(srcChild, destChild);
    }
  }
}

export default class RowDragManager {
  dragging = false;
  started = false;
  ghost: HTMLDivElement | null = null;
  grip: HTMLDivElement | null = null;
  indicator: HTMLDivElement | null = null;
  raf: number | null = null;
  opts: RowDragOptions | null = null;
  target: RowDragTarget | null = null;
  startX = 0;
  startY = 0;
  lastX = 0;
  lastY = 0;
  grabOffsetY = 0;
  ghostLeft = 0;
  ghostHeight = 0;
  dir = 0; // 拖拽纵向方向：1 向下 / -1 向上 / 0 尚未确定（回退中点判定）

  constructor() {
    this._onPreMove = this._onPreMove.bind(this);
    this._onPreUp = this._onPreUp.bind(this);
    this._onMove = this._onMove.bind(this);
    this._onUp = this._onUp.bind(this);
    this._loop = this._loop.bind(this);
  }

  start(e: MouseEvent, opts: RowDragOptions): void {
    if (e.button !== 0 || this.dragging) {
      return;
    }

    // 先提交正在编辑的单元格，避免拖拽重排虚拟复用单元格时丢失在途输入
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

    this.opts = opts;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.started = false;
    document.addEventListener('mousemove', this._onPreMove, true);
    document.addEventListener('mouseup', this._onPreUp, true);
    e.preventDefault();
    e.stopPropagation();
  }

  _onPreMove(e: MouseEvent): void {
    if (Math.abs(e.clientX - this.startX) + Math.abs(e.clientY - this.startY) < START_THRESHOLD) {
      return;
    }

    document.removeEventListener('mousemove', this._onPreMove, true);
    document.removeEventListener('mouseup', this._onPreUp, true);
    this._begin(e);
  }

  _onPreUp(): void {
    document.removeEventListener('mousemove', this._onPreMove, true);
    document.removeEventListener('mouseup', this._onPreUp, true);
  }

  _begin(e: MouseEvent): void {
    const built = this._buildGhost();

    if (!built) {
      return;
    }

    this.dragging = true;
    this.started = true;
    this.dir = 0;
    this.grabOffsetY = e.clientY - built.minTop;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (this.ghost) {
      document.body.appendChild(this.ghost);
    }
    this._createGrip();
    this._createIndicator();
    document.documentElement.classList.add('childTableRowDragging');
    if (this.opts && typeof this.opts.onDragBegin === 'function') {
      this.opts.onDragBegin();
    }
    document.addEventListener('mousemove', this._onMove, true);
    document.addEventListener('mouseup', this._onUp, true);
    this._positionGhost(e.clientY);
    this._dimSource();
    this.raf = requestAnimationFrame(this._loop);
  }

  _buildGhost(): { minTop: number } | null {
    if (!this.opts) return null;
    const { container, rowid } = this.opts;

    if (!container) {
      return null;
    }

    const rowCells = Array.from(container.querySelectorAll<HTMLElement>(`.cell[class~="row-id-${rowid}"]`));
    rowCells.forEach(cell => {
      cell.classList.remove('hover');
      cell.classList.remove('row-head-hover');
    });
    const cells = rowCells.filter(node => !node.classList.contains('placeholder'));

    if (!cells.length) {
      return null;
    }

    const containerRect = container.getBoundingClientRect();
    const rects = cells.map(n => n.getBoundingClientRect());
    const minTop = Math.min(...rects.map(r => r.top));
    const bottom = Math.max(...rects.map(r => r.bottom));
    const width = containerRect.width;
    const sampleCell = cells.find(c => !c.classList.contains('col-0')) || cells[0];
    const borderColor =
      (sampleCell && window.getComputedStyle(sampleCell).borderBottomColor) || 'var(--color-border-secondary)';
    const bgPrimary =
      window.getComputedStyle(document.documentElement).getPropertyValue('--color-background-primary').trim() ||
      'var(--color-background-primary)';

    const ghost = document.createElement('div');
    ghost.className = 'childTableRowDragGhost';
    ghost.style.cssText =
      `position:fixed;left:${containerRect.left}px;top:${minTop}px;` +
      `width:${width}px;height:${bottom - minTop}px;` +
      'pointer-events:none;z-index:100000;overflow:hidden;box-sizing:border-box;' +
      `border:1px solid ${borderColor};border-radius:var(--radius-sm);` +
      'box-shadow:var(--shadow-lg);' +
      `background:${bgPrimary};opacity:0.96;`;

    cells.forEach((node, i) => {
      const clone = node.cloneNode(true) as HTMLElement;
      const nodeStyle = window.getComputedStyle(node);
      const nodeBg = nodeStyle.backgroundColor;
      copyComputedStyle(node, clone);
      const r = rects[i];
      if (!r) return;
      clone.style.position = 'absolute';
      clone.style.boxSizing = 'border-box';
      clone.style.left = `${r.left - containerRect.left}px`;
      clone.style.top = `${r.top - minTop}px`;
      clone.style.width = `${r.width}px`;
      clone.style.height = `${r.height}px`;
      clone.style.margin = '0';
      clone.style.backgroundColor = !nodeBg || nodeBg === 'transparent' || nodeBg === 'rgba(0, 0, 0, 0)' ? bgPrimary : nodeBg;
      clone.style.borderTop = 'none';
      clone.style.borderBottom = 'none';
      clone.style.borderLeft = 'none';
      clone.style.borderRight = node.classList.contains('col-0') ? 'none' : `1px solid ${borderColor}`;
      ghost.appendChild(clone);
    });

    this.ghost = ghost;
    this.ghostLeft = containerRect.left;
    this.ghostHeight = bottom - minTop;
    return { minTop };
  }

  _createGrip(): void {
    const grip = document.createElement('div');
    grip.className = 'childTableDragFloat dragging';
    grip.innerHTML = '<i class="icon icon-drag"></i>';
    this.grip = grip;
    document.body.appendChild(grip);
  }

  _createIndicator(): void {
    const indicator = document.createElement('div');
    indicator.className = 'childTableRowDragIndicator';
    indicator.style.cssText =
      'position:fixed;height:2px;pointer-events:none;z-index:100001;display:none;' +
      'background:var(--color-primary);border-radius:var(--radius-pill);';
    this.indicator = indicator;
    document.body.appendChild(indicator);
  }

  _positionGhost(clientY: number): void {
    const top = clientY - this.grabOffsetY;
    if (this.ghost) {
      this.ghost.style.top = `${top}px`;
      this.ghost.style.left = `${this.ghostLeft}px`;
    }
    if (this.grip) {
      this.grip.style.left = `${this.ghostLeft - 22}px`;
      this.grip.style.top = `${top + this.ghostHeight / 2 - 10}px`;
      this.grip.style.display = 'flex';
    }
  }

  _onMove(e: MouseEvent): void {
    const dy = e.clientY - this.lastY;
    if (dy >= 2) {
      this.dir = 1;
    } else if (dy <= -2) {
      this.dir = -1;
    }
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this._positionGhost(e.clientY);
    e.preventDefault();
  }

  _loop(): void {
    if (!this.dragging) {
      return;
    }

    this._autoScroll();
    this._dimSource();
    this._updateTarget();
    this.raf = requestAnimationFrame(this._loop);
  }

  _autoScroll(): void {
    if (!this.opts) return;
    const { scrollViewport, container } = this.opts;

    if (!scrollViewport) {
      return;
    }

    const rect = container.getBoundingClientRect();

    if (this.lastY < rect.top + EDGE) {
      scrollViewport.scrollTop -= SCROLL_STEP;
    } else if (this.lastY > rect.bottom - EDGE) {
      scrollViewport.scrollTop += SCROLL_STEP;
    }
  }

  _dimSource(): void {
    if (!this.opts) return;
    const { container, rowid } = this.opts;
    const cells = container.querySelectorAll(`.cell[class~="row-id-${rowid}"]`);

    for (let i = 0; i < cells.length; i++) {
      cells[i]?.classList.add('childTableRowDragSource');
    }
  }

  _clearDimSource(): void {
    if (!this.opts) return;
    const { container } = this.opts;
    const cells = container.querySelectorAll('.childTableRowDragSource');

    for (let i = 0; i < cells.length; i++) {
      cells[i]?.classList.remove('childTableRowDragSource');
    }
  }

  _findTarget(x: number, y: number): RowDragTarget | null {
    if (!this.opts) return null;
    const { container, rowid } = this.opts;
    const el = document.elementFromPoint(x, y);

    if (!el) {
      return null;
    }

    const cell = el.closest('.cell');

    if (!cell || !container.contains(cell)) {
      return null;
    }

    if (cell.classList.contains('placeholder') || cell.classList.contains('emptyRow')) {
      return null;
    }

    if (/\brow-head\b|\brow-foot\b/.test(cell.className)) {
      return null;
    }

    const match = cell.className.match(/\brow-id-([^\s]+)/);

    if (!match) {
      return null;
    }

    const targetId = match[1];

    if (!targetId || targetId === 'undefined' || targetId === rowid || targetId.indexOf('empty') === 0) {
      return null;
    }

    const rect = cell.getBoundingClientRect();
    let isBefore: boolean;
    if (this.dir > 0) {
      isBefore = false;
    } else if (this.dir < 0) {
      isBefore = true;
    } else {
      isBefore = y < rect.top + rect.height / 2;
    }
    return {
      targetId,
      position: isBefore ? 'before' : 'after',
      boundaryY: isBefore ? rect.top : rect.bottom,
    };
  }

  _updateTarget(): void {
    const target = this._findTarget(this.lastX, this.lastY);
    this.target = target;
    if (!this.indicator || !this.opts) {
      return;
    }

    if (!target) {
      this.indicator.style.display = 'none';
      return;
    }

    const rect = this.opts.container.getBoundingClientRect();
    this.indicator.style.display = 'block';
    this.indicator.style.left = `${rect.left}px`;
    this.indicator.style.width = `${rect.width}px`;
    this.indicator.style.top = `${target.boundaryY - 1}px`;
  }

  _onUp(): void {
    const target = this.target;
    const opts = this.opts;
    this._cleanup();
    if (target && opts && typeof opts.onReorder === 'function') {
      opts.onReorder(opts.rowid, target.targetId, target.position);
    }
  }

  _cleanup(): void {
    this.dragging = false;
    this.started = false;
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }

    document.removeEventListener('mousemove', this._onMove, true);
    document.removeEventListener('mouseup', this._onUp, true);
    document.removeEventListener('mousemove', this._onPreMove, true);
    document.removeEventListener('mouseup', this._onPreUp, true);
    document.documentElement.classList.remove('childTableRowDragging');
    if (this.opts && this.opts.container) {
      this._clearDimSource();
    }

    if (this.grip && this.grip.parentNode) {
      this.grip.parentNode.removeChild(this.grip);
    }

    if (this.ghost && this.ghost.parentNode) {
      this.ghost.parentNode.removeChild(this.ghost);
    }

    if (this.indicator && this.indicator.parentNode) {
      this.indicator.parentNode.removeChild(this.indicator);
    }

    this.ghost = null;
    this.grip = null;
    this.indicator = null;
    this.target = null;
  }

  destroy(): void {
    if (this.dragging || this.ghost || this.grip || this.indicator) {
      this._cleanup();
    }

    document.removeEventListener('mousemove', this._onPreMove, true);
    document.removeEventListener('mouseup', this._onPreUp, true);
  }
}
