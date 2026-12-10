import { Fragment } from 'react';
import { Checkbox, Collapse, Input, Switch } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import { isNumberControl } from 'statistics/common/controlUtils';
import { Count, Location } from './Count';
import PreinstallStyle from './PreinstallStyle';
import SubLineCount from './SubLineCount';
import TitleStyle from './TitleStyle';

type PivotAxis = { controlId: string; controlName: string; subTotal?: boolean };

export default function pivotTableCountPanelGenerator(props: ApiPayload) {
  const { currentReport, onChangeStyle, changeCurrentReport, themeColor, customPageConfig, ...collapseProps } = props;
  const { style, pivotTable = {}, yaxisList = [], displaySetup } = currentReport;

  const handleChangeLineSummary = (data: { rename?: string; location?: number }, isRequest = true) => {
    changeCurrentReport(
      {
        pivotTable: {
          ...pivotTable,
          lineSummary: {
            ...pivotTable.lineSummary,
            ...data,
          },
        },
      },
      isRequest,
    );
  };

  const handleChangeColumnSummary = (data: { rename?: string; location?: number }, isRequest = true) => {
    changeCurrentReport(
      {
        pivotTable: {
          ...pivotTable,
          columnSummary: {
            ...pivotTable.columnSummary,
            ...data,
          },
        },
      },
      isRequest,
    );
  };

  const renderPreinstallStyle = () => {
    return (
      <Collapse.Panel key="preinstallStyle" header={_l('表')} {...collapseProps}>
        <PreinstallStyle style={style} customPageConfig={customPageConfig} onChangeStyle={onChangeStyle} />
      </Collapse.Panel>
    );
  };

  const renderCell = () => {
    return (
      <Collapse.Panel key="cell" header={_l('单元格')} {...collapseProps}>
        <TitleStyle
          type="cell"
          style={style}
          themeColor={themeColor}
          customPageConfig={customPageConfig}
          onChangeStyle={onChangeStyle}
          currentReport={currentReport}
          changeCurrentReport={changeCurrentReport}
        />
      </Collapse.Panel>
    );
  };

  const renderLineTitleStyle = () => {
    return (
      <Collapse.Panel key="lineTitleStyle" header={_l('行标题')} {...collapseProps}>
        <TitleStyle
          type="line"
          style={style}
          pivotTable={pivotTable}
          themeColor={themeColor}
          customPageConfig={customPageConfig}
          onChangeStyle={onChangeStyle}
        />
      </Collapse.Panel>
    );
  };

  const renderColumnTitleStyle = () => {
    return (
      <Collapse.Panel key="columnTitleStyle" header={_l('列标题')} {...collapseProps}>
        <TitleStyle
          type="column"
          style={style}
          themeColor={themeColor}
          customPageConfig={customPageConfig}
          onChangeStyle={onChangeStyle}
        />
      </Collapse.Panel>
    );
  };

  const renderSubLineCount = () => {
    const { lines } = pivotTable;
    const switchChecked = !!lines.slice(1, lines.length).filter((n: PivotAxis) => n.subTotal).length;

    if (lines.length <= 1 || !displaySetup.mergeCell) {
      return null;
    }

    return (
      <Collapse.Panel
        key="subLineCount"
        header={_l('行小计')}
        className={cx({ collapsible: !switchChecked })}
        {...collapseProps}
        extra={
          <Switch
            size="small"
            checked={switchChecked}
            onClick={(_checked, event) => {
              event.stopPropagation();
            }}
            onChange={checked => {
              const param: { pivotTable: { lines?: PivotAxis[]; openSubTotal?: boolean }; yaxisList?: PivotAxis[] } = {
                pivotTable: {
                  ...currentReport.pivotTable,
                },
              };
              const newLines = lines.map((n: PivotAxis, index: number) => {
                return index ? { ...n, subTotal: checked } : n;
              });

              if (!newLines.filter((n: PivotAxis) => n.subTotal).length) {
                param.yaxisList = yaxisList.map((n: PivotAxis) => {
                  return {
                    ...n,
                    showPercent: 0,
                  };
                });
              }

              param.pivotTable.lines = newLines;
              changeCurrentReport(param, true);
            }}
          />
        }
      >
        <SubLineCount currentReport={currentReport} onChangeCurrentReport={changeCurrentReport} />
      </Collapse.Panel>
    );
  };

  const renderPivotTableLineCount = () => {
    const { yaxisList } = currentReport;
    const { showLineTotal, lineSummary = {} } = pivotTable;
    const { controlList = [], rename } = lineSummary;
    return (
      <Collapse.Panel
        key="lineCount"
        header={_l('行总计')}
        className={cx({ collapsible: !showLineTotal })}
        {...collapseProps}
        extra={
          <Switch
            size="small"
            checked={showLineTotal}
            onClick={(_checked, event) => {
              event.stopPropagation();
            }}
            onChange={checked => {
              changeCurrentReport(
                {
                  pivotTable: {
                    ...pivotTable,
                    showLineTotal: checked,
                  },
                },
                true,
              );
            }}
          />
        }
      >
        <Fragment>
          <div className="mBottom16">
            <div className="mBottom8">{_l('名称')}</div>
            <Input
              defaultValue={rename || _l('行汇总')}
              className="chartInput w100"
              onChange={event => {
                handleChangeLineSummary(
                  {
                    rename: event.target.value.slice(0, 20),
                  },
                  false,
                );
              }}
            />
          </div>
          <Location summary={lineSummary} locationType="line" onChangeSummary={handleChangeLineSummary} />
          {yaxisList
            .filter((item: { controlType: unknown; normType: number; }) => (isNumberControl(item.controlType) ? true : item.normType !== 7))
            .map((item: PivotAxis) => (
              <Count
                key={item.controlId}
                yAxis={item}
                isCollectMode={true}
                isCalculateMode={true}
                extra={
                  <Checkbox
                    className="mLeft0 mBottom15"
                    checked={!!_.find(controlList, { controlId: item.controlId })}
                    onChange={event => {
                      const id = item.controlId;

                      if (event.target.checked) {
                        const data = {
                          controlId: id,
                          name: '',
                          sum: 0,
                          type: 1,
                        };
                        changeCurrentReport(
                          {
                            pivotTable: {
                              ...pivotTable,
                              lineSummary: {
                                ...lineSummary,
                                controlList: controlList.concat(data),
                              },
                            },
                          },
                          true,
                        );
                      } else {
                        changeCurrentReport(
                          {
                            pivotTable: {
                              ...pivotTable,
                              lineSummary: {
                                ...lineSummary,
                                controlList: controlList.filter((item: { controlId?: ApiPayload }) => item.controlId !== id),
                              },
                            },
                          },
                          true,
                        );
                      }
                    }}
                  >
                    {item.controlName}
                  </Checkbox>
                }
                summary={_.find(controlList, { controlId: item.controlId }) || { type: 1 }}
                onChangeSummary={(data: ApiPayload, isRequest = true) => {
                  const id = item.controlId;
                  const newControlList = controlList.map((item: { controlId?: ApiPayload }) => {
                    if (id === item.controlId) {
                      return {
                        ...item,
                        ...data,
                      };
                    } else {
                      return item;
                    }
                  });
                  changeCurrentReport(
                    {
                      pivotTable: {
                        ...pivotTable,
                        lineSummary: {
                          ...lineSummary,
                          controlList: newControlList,
                        },
                      },
                    },
                    isRequest,
                  );
                }}
              />
            ))}
        </Fragment>
      </Collapse.Panel>
    );
  };

  const renderPivotTableColumnCount = () => {
    const { yaxisList } = currentReport;
    const { showColumnTotal, columnSummary = {} } = pivotTable;
    const { controlList = [], rename } = columnSummary;

    const onChangeCountVisible = (id: ApiPayload, checked: boolean, data: { number: boolean; percent: boolean } | undefined) => {
      if (checked) {
        const control = {
          controlId: id,
          name: '',
          sum: 0,
          type: 1,
          ...data,
        };
        changeCurrentReport(
          {
            pivotTable: {
              ...pivotTable,
              columnSummary: {
                ...columnSummary,
                controlList: controlList.concat(control),
              },
            },
          },
          true,
        );
      } else {
        // 原先写成 this.props.changeCurrentReport：这是函数不是类组件，取消勾选时直接 TypeError、勾掉没效果
        changeCurrentReport(
          {
            pivotTable: {
              ...pivotTable,
              columnSummary: {
                ...columnSummary,
                controlList: controlList.filter((item: { controlId?: ApiPayload }) => item.controlId !== id),
              },
            },
          },
          true,
        );
      }
    };

    const onChangeSummary = (id: ApiPayload, data: ApiPayload, isRequest = true) => {
      const newControlList = controlList
        .map((item: { controlId?: ApiPayload }) => {
          if (id === item.controlId) {
            return {
              ...item,
              ...data,
            };
          } else {
            return item;
          }
        })
        .filter((item: { number?: ApiPayload; percent?: ApiPayload }) => item.number || item.percent);

      changeCurrentReport(
        {
          pivotTable: {
            ...pivotTable,
            columnSummary: {
              ...columnSummary,
              controlList: newControlList,
            },
            showColumnTotal: newControlList.length ? true : false,
          },
        },
        isRequest,
      );
    };

    const renderExtra = (item: { controlId?: ApiPayload; controlName?: ApiPayload }) => {
      const control = _.find(controlList, { controlId: item.controlId });
      return (
        <Fragment>
          <div className="mBottom5 bold">{item.controlName}</div>
          <div className="flexRow valignWrapper mBottom15">
            <Checkbox
              className="flex"
              checked={control ? control.number : false}
              onChange={event => {
                const { checked } = event.target;
                const id = item.controlId;

                if (control) {
                  onChangeSummary(id, { number: checked });
                } else {
                  onChangeCountVisible(id, checked, checked ? { number: true, percent: false } : undefined);
                }
              }}
            >
              {_l('数值')}
            </Checkbox>
            <Checkbox
              className="flex"
              checked={control ? control.percent : false}
              onChange={event => {
                const { checked } = event.target;
                const id = item.controlId;

                if (control) {
                  onChangeSummary(id, { percent: checked });
                } else {
                  onChangeCountVisible(id, checked, checked ? { number: false, percent: true } : undefined);
                }
              }}
            >
              {_l('百分比')}
            </Checkbox>
          </div>
        </Fragment>
      );
    };

    const countYaxisList = yaxisList.filter((item: { controlType: unknown; normType: number; }) => (isNumberControl(item.controlType) ? true : item.normType !== 7));

    return (
      <Collapse.Panel
        key="columnCount"
        header={_l('列总计')}
        className={cx({ collapsible: !showColumnTotal })}
        extra={
          <Switch
            size="small"
            checked={showColumnTotal}
            onClick={(_checked, event) => {
              event.stopPropagation();
            }}
            onChange={checked => {
              const data = {
                ...pivotTable,
                showColumnTotal: checked,
              };

              if (checked) {
                data.columnSummary = {
                  ...columnSummary,
                  controlList: countYaxisList.map((item: { controlId?: ApiPayload }) => {
                    return {
                      controlId: item.controlId,
                      name: '',
                      sum: 0,
                      type: 1,
                      number: true,
                      percent: false,
                    };
                  }),
                };
              }

              changeCurrentReport(
                {
                  pivotTable: data,
                },
                true,
              );
            }}
          />
        }
      >
        <Fragment>
          <div className="mBottom16">
            <div className="mBottom8">{_l('名称')}</div>
            <Input
              defaultValue={rename || _l('列汇总')}
              className="chartInput w100"
              onChange={event => {
                handleChangeColumnSummary(
                  {
                    rename: event.target.value.slice(0, 20),
                  },
                  false,
                );
              }}
            />
          </div>
          <Location summary={columnSummary} locationType="column" onChangeSummary={handleChangeColumnSummary} />
          {countYaxisList.map((item: PivotAxis) => (
            <Count
              key={item.controlId}
              yAxis={item}
              isCollectMode={true}
              isCalculateMode={true}
              extra={renderExtra(item)}
              summary={_.find(controlList, { controlId: item.controlId }) || { type: 1 }}
              onChangeSummary={(data: ApiPayload, isRequest: ApiPayload) => {
                onChangeSummary(item.controlId, data, isRequest);
              }}
            />
          ))}
        </Fragment>
      </Collapse.Panel>
    );
  };

  return (
    <Fragment>
      {renderPreinstallStyle()}
      {renderCell()}
      {renderLineTitleStyle()}
      {renderColumnTitleStyle()}
      {renderSubLineCount()}
      {renderPivotTableLineCount()}
      {renderPivotTableColumnCount()}
    </Fragment>
  );
}
