import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { Score } from 'ming-ui';
import Store from 'src/redux/configureStore';
import { htmlEncodeReg } from 'src/utils/common';
import { returnCustonValue } from './utils';

// 更新阶段视图下的任务列表自定义数据自动更新
interface StageControl {
  type?: number | undefined;
  value?: string | undefined;
  controlName?: string | undefined;
  unit?: string | undefined;
  enumDefault?: number | undefined;
}

const ratingRoots = new WeakMap<HTMLElement, Root>();

export default (taskId: string, controls: StageControl[]) => {
  const { viewType, folderId } = Store.getState().task.taskConfig;

  if (viewType === 2 && folderId) {
    const $li = $('.singleTaskStage[data-taskid=' + taskId + ']');
    let content = '';

    controls.forEach(item => {
      item.value = returnCustonValue(item);

      if (item.type === 28 && item.value === '0') {
        item.value = '';
      }

      if (item.value) {
        content += '<div class="listStageCustomItem">';

        if (item.type !== 28) {
          content += `
          <div class="listStageCustomItemDesc Font12">
            <span class="listStageCustomItemColor">${item.controlName}：</span>
            ${htmlEncodeReg(item.value)}${item.type === 6 || item.type === 8 ? item.unit : ''}
          </div>
        `;
        } else {
          content += `
          <div class="flexRow Font12">
            <span class="mRight10">
              <span class="listStageCustomItemColor">
                <span class="overflow_ellipsis">${item.controlName}</span>：
              </span>
              ${item.enumDefault !== 1 ? item.value + '/10' : ''}
            </span>
            <span class="listStageCustomItemStar flex" data-type="score" data-enum="${item.enumDefault}" data-score="${
              item.value
            }"></span>
          </div>
        `;
        }

        content += '</div>';
      }
    });

    if ($li.find('.listStageCustomBox').length) {
      $li.find<HTMLElement>('.listStageCustomItemStar').each((_index, host) => {
        ratingRoots.get(host)?.unmount();
        ratingRoots.delete(host);
      });
      $li.find('.listStageCustomBox').html(content);
    } else {
      $li.find('.listStageDate').after(`<div class="listStageCustomBox">${content}</div>`);
    }

    $li.find<HTMLElement>('.listStageCustomItemStar').each((_index, host) => {
      const type = $(host).data('enum');
      const score = $(host).data('score');
      let foregroundColor = 'var(--color-error)';

      if (score === 6 || type === 1) {
        foregroundColor = 'var(--color-yellow-dark)';
      } else if (score > 6) {
        foregroundColor = 'var(--color-success)';
      }

      const root = createRoot(host);
      ratingRoots.set(host, root);

      root.render(
        <Score
          type={type === 1 ? 'star' : 'line'}
          score={score}
          foregroundColor={foregroundColor}
          backgroundColor={type === 1 ? 'var(--color-text-tertiary)' : 'var(--color-border-secondary)'}
          disabled
          count={type === 1 ? 5 : 10}
        />,
      );
    });
  }
};
