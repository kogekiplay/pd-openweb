import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import React, { useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import datasourceApi from '../../../api/datasource';
import homeAppApi from 'src/api/homeApp';
import { isValidName } from '../../constant';

const NewItem = styled.div`
  padding: 5px var(--space-3);
  color: var(--color-primary);
  cursor: pointer;
`;

type TableOption = { label?: ReactNode; value?: string | undefined; disabled?: boolean | undefined; workSheetName?: string | undefined };
type Props = {
  className?: string | undefined;
  value?: SelectProps['value'];
  options?: TableOption[] | null | undefined;
  onChangeOptions: (options: TableOption[]) => void;
  onChangeTable?: SelectProps['onChange'];
  projectId?: string | undefined;
  datasourceId?: string | undefined;
  dbName?: string | null | undefined;
  schema?: string | null | undefined;
  isSameDbObj?: boolean | undefined;
  isMultiple?: boolean | undefined;
  sourceTables?: (string | undefined)[] | undefined;
  suffixIcon?: ReactNode;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  addedTableIds?: (string | undefined)[] | undefined;
  allowCreate?: boolean | undefined;
  createText?: string | undefined;
  onAdd?: (() => void) | undefined;
  isAppType?: boolean | undefined;
  needCheckPgSql?: boolean | undefined;
};

export default function SelectTables(props: Props) {
  const {
    className,
    value,
    options,
    onChangeOptions,
    onChangeTable,
    projectId,
    datasourceId,
    dbName,
    schema,
    isSameDbObj, //同源同数据库（有schema情况--同源同数据库同schema）
    isMultiple, //是否是多选
    sourceTables,
    disabled,
    addedTableIds, //多选模式-已选择的表ids'
    allowCreate,
    createText,
    onAdd,
    isAppType,
    needCheckPgSql = false,
  } = props;
  const [fetchState, setFetchState] = useSetState({
    pageNo: 0,
    loading: false,
    noMore: false,
    searchPageNo: 0,
    searchNoMore: false,
    tableName: '',
  });
  const [searchOptions, setSearchOptions] = useState<TableOption[]>([]);

  useEffect(() => {
    if (isAppType) {
      homeAppApi.getWorksheetsByAppId({ appId: datasourceId }).then(res => {
        if (res) {
          const sheetOptionList = res
            .filter(o => o.type === 0) //只能是工作表
            .map(item => {
              const isSameTable = isSameDbObj && sourceTables!.includes(item.workSheetId);
              const isValidTable = isValidName(item.workSheetName!);
              return {
                label:
                  isSameTable || !isValidTable ? (
                    <div className="flexRow alignItemsCenter">
                      <span className="textTertiary">{item.workSheetName}</span>
                      <Tooltip title={isSameTable ? _l('不可选与数据源相同的表') : _l('名称包含特殊字符，无法同步')}>
                        <Icon icon="info" className="textDisabled mLeft24 pointer" />
                      </Tooltip>
                    </div>
                  ) : (
                    item.workSheetName
                  ),
                value: item.workSheetId,
                disabled: isSameTable || !isValidTable,
                workSheetName: item.workSheetName,
              };
            });
          onChangeOptions(sheetOptionList);
        }
      });
    }
  }, [datasourceId]);

  useEffect(() => {
    fetchTables(0);
  }, [dbName, schema]);

  useEffect(() => {
    fetchState.tableName && fetchTables(0);
  }, [fetchState.tableName]);

  const fetchTables = (pageNo: number) => {
    if (!dbName || isAppType) {
      return;
    }

    setFetchState(fetchState.tableName ? { loading: true, searchPageNo: pageNo } : { loading: true, pageNo });
    datasourceApi
      .getTablePages({
        projectId,
        datasourceId,
        dbName,
        schema,
        pageSize: 50,
        pageNo,
        tableName: fetchState.tableName,
      })
      .then(res => {
        if (res.content) {
          const tableOptionList = res.content.map((item: string) => {
            const isValidTable = isValidName(item);
            const isSameTable = isSameDbObj && sourceTables!.includes(item);
            const pgSqlValid = !needCheckPgSql || !/[\u4E00-\u9FFF\u3400-\u4DFF]+/.test(item);

            return {
              label:
                isSameTable || !isValidTable || !pgSqlValid ? (
                  <div className="flexRow alignItemsCenter">
                    <span className="textTertiary">{item}</span>
                    <Tooltip
                      title={
                        isSameTable
                          ? _l('不可选与数据源相同的表')
                          : !pgSqlValid
                            ? _l('名称包含中文，无法同步')
                            : _l('名称包含特殊字符，无法同步')
                      }
                    >
                      <Icon icon="info" className="textDisabled mLeft24 pointer" />
                    </Tooltip>
                  </div>
                ) : (
                  item
                ),
              value: item,
              disabled: !isValidTable || (isMultiple ? addedTableIds!.indexOf(item) !== -1 : isSameTable) || !pgSqlValid,
            };
          });

          if (fetchState.tableName) {
            setFetchState({ loading: false, searchNoMore: res.content.length < 50 });
            setSearchOptions(pageNo > 0 ? searchOptions.concat(tableOptionList) : tableOptionList);
          } else {
            setFetchState({ loading: false, noMore: res.content.length < 50 });
            setSearchOptions([]);
            onChangeOptions(pageNo > 0 ? options!.concat(tableOptionList) : tableOptionList);
          }
        }
      });
  };

  return (
    <Select
      listHeight={240}
      allowClear={true}
      showSearch={{ filterOption: (inputValue, option) => {
        return (
          ((isAppType ? options! : searchOptions).find(item => item.value === option!.value) || {})[
            isAppType ? 'workSheetName' : 'value'
          ] || ''
        )
          .toLowerCase()
          .includes(inputValue.toLowerCase());
      }, onSearch: !isAppType
          ? _.debounce(value => {
              setFetchState({ tableName: value });
            }, 500)
          : _.noop }}
      labelInValue={true}
      placeholder={_l('请选择')}
      notFoundContent={fetchState.loading ? <div></div> : _l('暂无数据')}
      className={className!}
      mode={(isMultiple && 'multiple') as NonNullable<SelectProps['mode']>}
      options={(fetchState.tableName && !isAppType ? searchOptions : options) as NonNullable<SelectProps['options']>}
      disabled={disabled!}
      value={value}
      onChange={onChangeTable!}
      onBlur={() => {
        setFetchState({ tableName: '' });
        setSearchOptions([]);
      }}
      popupRender={menu => (
        <React.Fragment>
          {allowCreate && (
            <NewItem onClick={onAdd}>
              <Icon icon="add1" className="mRight6" />
              <span className="">{createText || _l('新建')}</span>
            </NewItem>
          )}
          {menu}
          {fetchState.loading && <LoadDiv size="small" />}
        </React.Fragment>
      )}
      onPopupScroll={e => {
        const target = e.target as HTMLElement;
        if (target && target.scrollTop + target.offsetHeight === target.scrollHeight) {
          // 滚动到底部实现分页加载逻辑
          if (!fetchState.loading && (fetchState.tableName ? !fetchState.searchNoMore : !fetchState.noMore)) {
            fetchTables((fetchState.tableName ? fetchState.searchPageNo : fetchState.pageNo) + 1);
          }
        }
      }}
    />
  );
}
