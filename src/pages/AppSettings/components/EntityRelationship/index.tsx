import { useEffect, useRef, useState } from 'react';
import { register } from '@antv/x6-react-shape';
import _ from 'lodash';
import moment from 'moment';
import { Button, Icon, LoadDiv } from 'ming-ui';
import { EditingBar } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import appManagementApi from 'src/api/appManagement';
import sheetAjax from 'src/api/worksheet';
import CreateNew from 'worksheet/common/WorkSheetLeft/CreateNew';
import { getTranslateInfo } from 'src/utils/app';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import AppSettingHeader from '../AppSettingHeader';
import CustomErNode from './component/CustomErNode';
import Search from './component/Search';
import { stylesheet_er } from './config';
import { createLabelOption, HIDE_FIELDS, isBothWayRelate, LINE_HEIGHT, NODE_WIDTH } from './utils';
import './index.less';

// x6 3.x 把原来的独立插件包（x6-plugin-export / x6-plugin-scroller 等）并进了核心包，
// 所以 Export / Scroller 现在从 '@antv/x6' 取。必须跟着走这个动态 import——
// 若改成静态 import，整个 x6（2.3MB）会被拽进主包，现有的懒加载就白做了。
const loadGraph = () => import('@antv/x6');
const loadLayout = () => import('@antv/layout');

register({
  shape: 'custom-er-node',
  width: NODE_WIDTH,
  effect: ['data'],
  component: CustomErNode,
  ports: {
    groups: {
      port1: {
        markup: [
          {
            tagName: 'rect',
            selector: 'portBody',
          },
        ],
        attrs: {
          strict: true,
          portBody: {
            width: NODE_WIDTH,
            height: 2,
            strokeWidth: 1,
            stroke: 'transparent',
            fill: 'transparent',
            magnet: false,
          },
        },
      },
    },
  },
});

function EntityRelationship(props) {
  const { appId } = props;

  const [worksheetList, setWorksheetList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createNewVisible, setCreateNewVisible] = useState(false);
  const [openList, setOpenList] = useState(false);
  const [percent, setPercent] = useState(1);
  const [current, setCurrent] = useState(undefined);
  const [filterWorksheet, setFilterWorksheet] = useState(undefined);
  const graphRef = useRef(null);
  const edgeRef = useRef(null);
  const allData = useRef(null);
  const layoutModuleRef = useRef(null);
  const controlShowAllMap = useRef({});
  const isShowAllControls = useRef(false);
  const layoutVersionRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    let mounted = true;

    async function loadComp() {
      const GraphModule = await loadGraph();
      const layoutModule = await loadLayout();

      const container = document.getElementById('relationshipWrap');
      if (!mounted || !container) return;

      layoutModuleRef.current = layoutModule;
      graphRef.current = new GraphModule.Graph({
        container,
        connecting: {
          highlight: true,
          router: {
            name: 'er',
            args: {
              offset: 25,
              direction: 'H',
            },
          },
          createEdge() {
            return new GraphModule.Shape.Edge({
              attrs: {
                line: {
                  stroke: 'var(--color-border-strong)',
                  strokeWidth: 2,
                },
              },
            });
          },
        },
        async: true,
        frozen: true,
        autoResize: true,
        panning: false,
        translating: { restrict: true },
        mousewheel: {
          enabled: true,
          factor: 1.1,
          modifiers: ['ctrl', 'meta'],
        },
        scaling: {
          min: 0.01,
          max: 5,
        },
        interacting: () => {
          return {
            nodeMovable: true,
            magnetConnectable: false,
            edgeMovable: false,
            edgeLabelMovable: false,
            arrowheadMovable: false,
            vertexMovable: false,
            vertexAddable: false,
            vertexDeletable: false,
          };
        },
      });
      graphRef.current.use(new GraphModule.Export());
      graphRef.current.use(new GraphModule.Scroller({ enabled: true, pannable: true, padding: 80 }));
      document.addEventListener('keydown', handleKeyDown);
      getData();
      graphRef.current.on('edge:click', ({ edge }) => {
        if (edgeRef.current) {
          cancelEdgeLight();
        }

        if (_.endsWith(edge.id, '-null')) {
          return;
        }

        edgeRef.current = edge.id;
        edge.updateAttrs({
          line: {
            stroke: 'var(--color-primary-light)',
            strokeWidth: 2,
          },
        });
        $('.searchCurrent') && $('.searchCurrent').removeClass('searchCurrent');
      });
      graphRef.current.on('blank:click', () => {
        $('.searchCurrent') && $('.searchCurrent').removeClass('searchCurrent');
        cancelEdgeLight();
      });
      graphRef.current.on('scale', ({ sx }) => {
        setPercent(sx.toFixed(2));
      });
    }

    loadComp();

    return () => {
      mounted = false;
      mountedRef.current = false;
      layoutVersionRef.current += 1;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const cancelEdgeLight = () => {
    if (!edgeRef.current) return;
    const edge = graphRef.current.getCellById(edgeRef.current);
    edge &&
      edge.updateAttrs({
        line: {
          stroke: 'var(--color-border-hover)',
          strokeWidth: 1,
        },
      });
  };

  const updateSource = ({ worksheetId, list, allControls }: { worksheetId?: string; [key: string]: any }) => {
    const index = _.findIndex(list, l => l.worksheetId === worksheetId);
    list[index].controls = allControls;

    allData.current = allData.current.map(l => ({
      ...l,
      controls: l.worksheetId === worksheetId ? allControls : l.controls,
    }));
    setWorksheetList(allData.current);
    onLayout(allData.current);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const keyCode = event.keyCode || event.which || event.charCode;
    const ctrlKey = event.ctrlKey || event.metaKey;

    if (ctrlKey && keyCode == 96) {
      event.preventDefault();
      onFitRect();
    }

    return false;
  };

  const getData = () => {
    if (!graphRef.current || !appId) return;
    setLoading(true);
    appManagementApi
      .getAppStructureForER({
        appId: appId,
      })
      .then(res => {
        setLoading(false);
        setWorksheetList(res);
        allData.current = res;
        res?.forEach(l => {
          controlShowAllMap.current[l.worksheetId] = false;
        });
        if (!res.length) return;
        onLayout(res).then(committed => {
          if (committed) {
            onFitRect({ maxScale: 1 });
          }
        });
      });
  };

  const onFilter = ({ worksheetId }: { worksheetId?: string; [key: string]: any }) => {
    const selected = allData.current.find(l => l.worksheetId === worksheetId);
    const filterList = allData.current.filter(
      l =>
        l.worksheetId === worksheetId ||
        selected.controls.find(m => m.dataSource === l.worksheetId) ||
        l.controls.find(m => m.dataSource === worksheetId),
    );
    setFilterWorksheet(selected);
    onLayout(filterList, { light: worksheetId }).then(committed => {
      if (committed && worksheetId) {
        onCenterCell(worksheetId);
      }
    });
  };

  const onCloseFilter = () => {
    const targetWorksheetId = filterWorksheet?.worksheetId;
    setFilterWorksheet(undefined);
    onLayout(allData.current).then(committed => {
      if (committed && targetWorksheetId) {
        onCenterCell(targetWorksheetId);
      }
    });
  };

  const onLayout = async (list, options = {}) => {
    if (!graphRef.current || !layoutModuleRef.current) return false;
    const layoutVersion = ++layoutVersionRef.current;
    const { light = undefined } = options;

    const data = list.map(l => ({
      ...l,
      start: 0,
      end: 0,
      index: 0,
    }));
    const nodes = [];
    const edges = [];
    data.forEach((item, dataIndex) => {
      item.controls
        .filter(l => [29, 34].includes(l.type) && l.dataSource !== item.worksheetId)
        .forEach(l => {
          let sourceIndex = _.findIndex(data, m => m.worksheetId === l.dataSource);
          if (sourceIndex < 0 || (isBothWayRelate(l, data[sourceIndex]) && dataIndex > sourceIndex)) return;

          data[dataIndex].start++;
          if (data[sourceIndex]) data[sourceIndex].end++;
        });
    });

    const sortData = data.sort((a, b) => !!(b.start + b.end) - !!(a.start + a.end));
    sortData.forEach((item, dataIndex) => {
      const controls: FormControl[] = item.controls.filter(l => !HIDE_FIELDS.includes(l.type));

      let items = _.fill(Array(item.start + item.end), 0).map((_l, index) => ({
        id: `${item.worksheetId}-${index}`,
        group: 'port1',
      }));

      const isShowAll = controlShowAllMap.current[item.worksheetId];
      // 计算要展示的字段数量
      const visibleControlsCount = isShowAll ? controls.length : Math.min(controls.length, 10);
      // 最终节点高度
      const nodeHeight = (visibleControlsCount + 1) * LINE_HEIGHT + 59;

      nodes.push({
        id: item.worksheetId,
        shape: 'custom-er-node',
        width: NODE_WIDTH,
        height: nodeHeight,
        data: {
          controls: isShowAll ? controls : controls.slice(0, 10),
          height: LINE_HEIGHT,
          item: item,
          list,
          appId,
          filter: light,
          count: item.controls.length,
          allControls: item.controls,
          hasMoreControls: controls.length > 10,
          updateSource,
          onFilter,
          showItemForAllControls,
        },
        ports: {
          groups: {
            port1: {
              position: {
                name: 'line',
                args: {
                  start: { x: 0, y: 0 },
                  end: { x: 0, y: nodeHeight },
                },
              },
            },
          },
          items: items,
        },
      });

      controls
        .filter(l => [29, 34].includes(l.type) && l.dataSource !== item.worksheetId)
        .forEach(l => {
          const targetWorksheetIndex = _.findIndex(sortData, m => m.worksheetId === l.dataSource);
          const isBothRelate = targetWorksheetIndex < 0 ? false : isBothWayRelate(l, sortData[targetWorksheetIndex]);

          if (targetWorksheetIndex < 0 || (isBothRelate && dataIndex > targetWorksheetIndex)) return;

          edges.push({
            id: `${l.controlId}-${l.dataSource}`,
            shape: 'edge',
            labels: createLabelOption(l, sortData[targetWorksheetIndex]),
            source: {
              cell: item.worksheetId,
              port: `${item.worksheetId}-${sortData[dataIndex].index}`,
            },
            target: {
              cell: l.dataSource,
              port: `${l.dataSource}-${sortData[targetWorksheetIndex].index}`,
            },
            attrs: {
              line: {
                stroke: 'var(--color-border-hover)',
                strokeWidth: 1,
                sourceMarker: isBothRelate ? 'block' : null,
                targetMarker: 'block',
              },
            },
            zIndex: 0,
            router: {
              name: 'er',
              args: {
                offset: 'center',
                direction: 'H',
                min: 25,
              },
            },
            connector: {
              name: 'rounded',
              args: {},
            },
          });
          sortData[dataIndex].index++;
          sortData[targetWorksheetIndex].index++;
        });
    });
    const normalData = sortData.filter(l => !l.start && !l.end);
    normalData.forEach((l, i) => {
      if ((i + 1) % 10 === 0 || !normalData[i + 1]) return;
      edges.push({
        id: `${l.worksheetId}-${normalData[i + 1].worksheetId}-null`,
        shape: 'edge',
        source: {
          cell: l.worksheetId,
        },
        target: {
          cell: normalData[i + 1].worksheetId,
        },
        attrs: {
          line: {
            stroke: 'transparent',
            strokeWidth: 1,
            sourceMarker: null,
            targetMarker: null,
          },
        },
        zIndex: 0,
        router: {
          name: 'er',
          args: {
            offset: 'center',
            direction: 'H',
            min: 25,
          },
        },
        connector: {
          name: 'rounded',
          args: {},
        },
      });
    });

    /* 【@antv/layout 0.3 -> 2.0 的接口换了三处】
       1) `layout(data)` 同步返回 model 的用法没了 —— 现在是 `execute(data)` 返回 Promise，
          结果留在实例内部，要用 forEachNode 取。所以 onLayout 跟着变成 async
          （7 个调用点都不取返回值，改成异步是安全的）。
       2) 拿到的 GraphNode 只有 id/x/y/size，原始节点在 `_original` 上 ——
          x6 的 fromJSON 需要 shape/width/height/data 那一整套，必须从 _original 铺回来。
       3) 节点尺寸原先是 dagre 自己从 node.width/height 读的，2.0 要显式给 nodeSize。
       `type: 'dagre'` 这个字段也没用了（类本身就是 dagre）。 */
    const dagreLayout = new layoutModuleRef.current.DagreLayout({
      rankdir: 'LR',
      align: 'UL',
      ranksep: 65,
      nodeSize: node => [node.width, node.height],
      /* 【这条不加，图会塌成一列】边用的是 x6 的形状
         `source: { cell, port }` / `target: { cell, port }`，而 2.0 要的是 ID。
         0.3 能容忍这种写法，2.0 读不到 —— 于是一条边都不成立，
         所有节点落在同一层、x 全相同，再经下面按 x 分列的逻辑就叠成了一根竖条。
         **它不报错、图照样画出来**，只是全错，所以必须实测坐标而不是看截图。 */
      edge: e => ({ id: e.id, source: e.source?.cell ?? e.source, target: e.target?.cell ?? e.target }),
    });

    await dagreLayout.execute({ nodes, edges });

    if (!mountedRef.current || layoutVersion !== layoutVersionRef.current || !graphRef.current) {
      return false;
    }

    const laidOut = [];
    dagreLayout.forEachNode(node => laidOut.push({ ...node._original, x: node.x, y: node.y }));

    const positionX = {};
    const newNodes = laidOut.map(l => {
      const y = positionX[l.x] !== undefined ? positionX[l.x] + 20 : 0;

      positionX[l.x] = positionX[l.x] !== undefined ? positionX[l.x] + l.height + 20 : l.height;

      return {
        ...l,
        y,
      };
    });

    // 边不再从 layout 的返回值取：dagre 不改边，而 x6 需要的是原始那套
    // router/connector 配置，直接用入参更忠实。
    graphRef.current.fromJSON({ nodes: newNodes, edges });
    return true;
  };

  const onCreate = async (_type, param) => {
    const { name, remark } = param;
    const res = await appManagementApi.addWorkSheet({
      appId,
      appSectionId: props.data.sections[0].appSectionId,
      name,
      remark,
      icon: 'table',
      type: 0,
    });
    const newWorksheetInfo = await sheetAjax.getWorksheetInfo({
      getRules: true,
      getTemplate: true,
      worksheetId: res.workSheetId,
    });

    const controls: FormControl[] = _.get(newWorksheetInfo, 'template.controls')
      .filter(c => controlState(c).visible)
      .filter(l => l.controlId.length === 24);
    let info = {
      worksheetName: newWorksheetInfo.name,
      worksheetId: res.workSheetId,
      controls: controls,
    };
    let list = allData.current.concat(info);
    setWorksheetList(list);
    allData.current = list;
    setCreateNewVisible(false);
    const committed = await onLayout(list);
    if (committed) {
      onCenterCell(res.workSheetId);
    }
  };

  const setGraphZoom = (type: boolean) => {
    //type false sub   true add
    const lastZoom = graphRef.current.zoom();

    graphRef.current.zoomTo(type ? lastZoom + 0.1 : lastZoom - 0.1, {
      minScale: 0.1,
      scaleGrid: 0.05,
      maxScale: 5,
    });
  };

  const onFitRect = ({ maxScale } = {}) => {
    if (!graphRef.current) return;
    const rectWidth = $('#relationshipWrap').width();
    const rectHeight = $('#relationshipWrap').height();
    graphRef.current.zoomToFit({
      rect: {
        x: 0,
        y: 0,
        width: rectWidth,
        height: rectHeight,
      },
      padding: {
        left: 10,
        right: 10,
        top: 10,
        bottom: 160,
      },
      ...(maxScale ? { maxScale } : {}),
    });
  };

  const onRestore = () => {
    graphRef.current.zoomTo(1);
    graphRef.current.centerContent();
  };

  const onExport = () => {
    const { name } = props.data;
    const erFileName = `${name}-${_l('关系图')}-${moment().format('YYYY-MM-DD-HH_mm_ss')}.png`;

    if (!graphRef.current) return;

    const rawZoom = graphRef.current.zoom ? graphRef.current.zoom() : 1;
    // 保留两位小数并做下限保护（防止除 0）
    const currentZoom = Math.max(0.01, Number(rawZoom.toFixed(2)));
    const bbox = graphRef.current.getContentBBox();
    // 计算原始尺寸
    const unzoomedWidth = bbox.width / (currentZoom || 1);
    const unzoomedHeight = bbox.height / (currentZoom || 1);

    const scale = 1.5;
    const exportWidth = Math.round(unzoomedWidth * scale);
    const exportHeight = Math.round(unzoomedHeight * scale);

    graphRef.current.exportPNG(erFileName, {
      width: exportWidth,
      height: exportHeight,
      padding: 40,
      backgroundColor: getComputedStyle(document.body).getPropertyValue('--color-background-tertiary').trim(),
      stylesheet: stylesheet_er,
    });
  };

  const onCenterCell = (worksheetId: string) => {
    if (!graphRef.current) return;
    const cell = graphRef.current.getCellById(worksheetId);

    if (cell) {
      graphRef.current.centerCell(cell);
    }
  };

  const onClickSearch = id => {
    if (current) {
      $('.searchCurrent').removeClass('searchCurrent');
    }

    setCurrent(id);
    $(`#customErNode-${id}`).addClass('searchCurrent');
    graphRef.current.zoomTo(1);
    onCenterCell(id);
  };

  const renderEmpty = () => {
    return (
      <div className="emptyWrap">
        <span className="mBottom20 iconBox bgTertiary">
          <Icon icon="circle_three" className="textDisabled" />
        </span>
        <div className="mBottom24 textTertiary Font17">{_l('暂未添加工作表')}</div>
        <Button onClick={() => setCreateNewVisible(true)}>{_l('新建工作表')}</Button>
      </div>
    );
  };

  const showItemForAllControls = (worksheetId: string) => {
    controlShowAllMap.current[worksheetId] = !controlShowAllMap.current[worksheetId];
    onLayout(allData.current);
  };

  const showAllItemsForAllControls = () => {
    const nextValue = !isShowAllControls.current;
    isShowAllControls.current = nextValue;

    allData.current.forEach(l => {
      controlShowAllMap.current[l.worksheetId] = nextValue;
    });

    onLayout(allData.current);
  };

  return (
    <div className="w100 h100 relative">
      {loading && (
        <div className="LoadBox">
          <LoadDiv />
        </div>
      )}
      <div id="relationshipWrap" className="relationshipWrap">
        {!loading && !worksheetList.length && renderEmpty()}
      </div>
      {!filterWorksheet && (
        <AppSettingHeader
          warpClassName="topButtons"
          addBtnName={_l('工作表')}
          extraElement={
            <Search
              warpClassName="topButtons"
              openList={openList}
              appId={appId}
              list={worksheetList}
              onClick={onClickSearch}
              onClickAway={() => setOpenList(false)}
              setOpenList={setOpenList}
            />
          }
          handleAdd={() => setCreateNewVisible(true)}
        />
      )}

      <div className="quickActions-relationship">
        <span className="Font13 textPrimary percent">{`${Math.round(percent * 100)}%`}</span>
        <Icon
          icon="minus"
          className="textSecondary Font19 Hand hoverColorPrimary mRight20"
          onClick={() => setGraphZoom(false)}
        />
        <Icon
          icon="add1"
          className="textSecondary Font19 Hand mRight20 hoverColorPrimary "
          onClick={() => setGraphZoom(true)}
        />
        <Tooltip title={_l('适合画布(cmd+0)')}>
          <Icon
            icon="full_screen"
            className="textSecondary Font20 Hand mRight20 hoverColorPrimary"
            onClick={() => onFitRect()}
          />
        </Tooltip>
        <Tooltip title={_l('等比显示')}>
          <Icon
            icon="enlarge"
            className="textSecondary restore Hand Font20 hoverColorPrimary mRight20"
            onClick={onRestore}
          />
        </Tooltip>
        <Tooltip title={_l('显示全部字段')}>
          <Icon
            icon="expand_all"
            className="textSecondary restore Hand Font20 hoverColorPrimary"
            onClick={showAllItemsForAllControls}
          />
        </Tooltip>
        <span className="splintLint"></span>
        <Tooltip title={_l('导出为图片')}>
          <Icon icon="download" className="textSecondary Font16 Hand hoverColorPrimary" onClick={onExport} />
        </Tooltip>
      </div>

      {createNewVisible && (
        <CreateNew
          hideHeader={true}
          type={'worksheet'}
          onCreate={onCreate}
          onCancel={() => setCreateNewVisible(false)}
        />
      )}

      {!!filterWorksheet && (
        <EditingBar
          isBlack
          visible={!!filterWorksheet}
          title={
            <div className="valignWrapper">
              {_l(
                '当前焦点：%0',
                getTranslateInfo(appId, null, filterWorksheet.worksheetId).name || filterWorksheet.worksheetName,
              )}
              <Tooltip
                color="var(--color-background-card)"
                title={
                  <div className="textPrimary">
                    {_l(
                      '仅显示%0的关联关系，退出后可显示所有工作表',
                      getTranslateInfo(appId, null, filterWorksheet.worksheetId).name || filterWorksheet.worksheetName,
                    )}
                  </div>
                }
              >
                <Icon icon="info_outline" className="textWhite Font16 mLeft6" />
              </Tooltip>
            </div>
          }
          cancelText={null}
          defaultTop={-72}
          visibleTop={20}
          updateText={_l('退出')}
          onUpdate={onCloseFilter}
        />
      )}
    </div>
  );
}

export default EntityRelationship;
