import { decodeApiRequestMap } from '../../../core/searchTypes';
import type { ApiResponseMapping, ApiUpdateProps } from '../../../core/searchTypes';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Select } from 'antd';
import type { SelectProps } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { upgradeVersionDialog } from 'src/components/upgradeVersion';
import { pathCompletion } from 'src/utils/common';
import type { FormControl } from 'src/utils/controlTypes';
import { checkValueByFilterRegex } from '../../../core/formUtils';
import {
  clearValue,
  dealAuthAccount,
  getParamsByConfigs,
  getShowValue,
  handleUpdateApi,
} from '../../../core/searchUtils';
import './index.less';

const SearchBtn = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  max-width: ${props => props.maxWidth || '320px'};
  width: 100%;
  height: 36px;
  border: 1px solid ${props => props?.buttonStyle?.bordercolor || 'var(--color-border-primary)'};
  border-radius: var(--radius-sm);
  padding: 0 var(--space-4);
  background: ${props => props?.buttonStyle?.background || 'var(--color-background-primary)'};
  color: var(--color-text-primary);
  font-size: var(--font-sm);
  &:hover {
    background: ${props => props?.buttonStyle?.background || 'var(--color-background-hover)'};
  }
  .successIcon {
    color: var(--color-success);
    font-size: var(--font-xl);
    vertical-align: text-bottom;
  }
`;

type SearchWidgetProps = FormControl & {
  defaultSelectProps?: SelectProps | undefined;
  disabled?: boolean | undefined;
  dropdownClassName?: string | undefined;
  onVisibleChange?: ((visible: boolean) => void) | undefined;
  formData?: FormControl[] | null | undefined;
  worksheetId?: string | undefined;
  projectId?: string | undefined;
  recordId?: string | undefined;
  isCell?: boolean | undefined;
  onChange: ApiUpdateProps['onChange'];
};

type SearchResultRow = Record<string, unknown>;
type ResultMapping = ApiResponseMapping & { id: string };

const Search = (props: SearchWidgetProps) => {
  const {
    advancedSetting = {},
    defaultSelectProps = {},
    type,
    enumDefault,
    disabled,
    dropdownClassName,
    value,
    onVisibleChange = () => {},
    hint = '',
    formData,
    dataSource,
    worksheetId,
    controlId,
    projectId,
    appId,
    enumDefault2,
    recordId,
    onChange,
    isCell,
  } = props;
  const {
    requestmap,
    itemsource,
    itemtitle,
    itemdesc,
    authaccount,
    responsemap,
    clicksearch,
    searchfirst,
    filterregex,
  } = advancedSetting;
  const min = advancedSetting.min || '0';

  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [open, setOpen] = useState(false);
  const [keywords, setKeywords] = useState('');
  const [data, setData] = useState<SearchResultRow | null>(null);

  const boxRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<React.ComponentRef<typeof Select>>(null);
  const postListRef = useRef<ApiResult | null>(null);
  const keywordsRef = useRef(keywords);

  const updateKeywords = useCallback((value: string) => {
    keywordsRef.current = value;
    setKeywords(value);
  }, []);

  useEffect(() => {
    keywordsRef.current = keywords;
  }, [keywords]);

  const realTimeSearch = _.debounce(() => handleSearch(), 500);

  const handleSearch = () => {
    setData(null);

    const requestMap = decodeApiRequestMap(requestmap || '[]');
    if (!dataSource) return alert(_l('模版为空或已删除'), 3);
    if (type === 50 && (!itemsource || !itemtitle)) return alert(_l('下拉框的必填映射项未配置(选项列表，选项名)'), 3);

    // 有配置api和请求参数
    if (postListRef.current) {
      postListRef.current.abort();
    }

    setLoading(true);
    setOpen(true);
    const paramsData = getParamsByConfigs(recordId, requestMap, formData as FormControl[] | undefined, keywordsRef.current);

    let params = {
      // 【原先是字面量之后 params.formId = ... 补上去的】搬进来是为了让形状完整：
      // 条件不成立时这个键同样不会出现，发出去的负载逐字节一致。
      ...(window.isPublicWorksheet ? { formId: window.publicWorksheetShareId } : {}),
      data: !requestMap.length || _.isEmpty(paramsData) ? '' : paramsData,
      projectId,
      workSheetId: worksheetId,
      controlId,
      apkId: appId,
      apiTemplateId: dataSource,
      authId: dealAuthAccount(authaccount, formData as FormControl[] | undefined),
      actionType: enumDefault2 === 1 ? 13 : 8,
      pushUniqueId: md.global.Config.pushUniqueId,
    };

    postListRef.current = worksheetAjax.excuteApiQuery(params);

    postListRef.current.then(res => {
      if (res.code === 20008) {
        setIsSuccess(false);
        setLoading(false);
        setData(null);
        upgradeVersionDialog({
          projectId,
          okText: _l('立即充值'),
          hint: _l('信用点不足，请联系管理员充值'),
          explainText: <div></div>,
          onOk: () => {
            location.href = pathCompletion(`/admin/valueaddservice/${projectId}`);
          },
        });
        return;
      }

      if (res.message) {
        alert(res.message, 3);
        setIsSuccess(false);
        setLoading(false);
        setData(null);
        return;
      }

      setIsSuccess(true);
      setLoading(false);
      setData(res.apiQueryData || {});

      // 按钮直接更新
      if (type === 49) {
        handleUpdate(res.apiQueryData);
      }
    });
  };

  const handleUpdate = (itemData = {}) => {
    handleUpdateApi(props as ApiUpdateProps, itemData, true, () => {
      setData(null);
      setOpen(false);
      updateKeywords('');
    });
  };

  const handleSelect = (item: { key: React.Key }) => {
    const responseMap: ResultMapping[] = safeParse(responsemap || '[]');
    let rowData: Record<string, string> = {};

    const newValue = getOptions().filter((_i, idx) => `${idx}` === item.key);
    responseMap.map(i => {
      if (!i.subid && _.isUndefined(data![i.cid!])) {
        rowData[i.cid!] = clearValue((newValue[0] || {})[i.id]);
      }
    });

    handleUpdate({ ...data, ...rowData });
  };

  const getOptions = useCallback((): SearchResultRow[] => {
    return safeParse((data || {})[itemsource!] || '[]');
  }, [itemsource, data]);

  const getMappingItem = (i: string | undefined) => {
    const responseMap: (ResultMapping & { pid?: string })[] = safeParse(responsemap || '[]');
    const curMap = _.find(responseMap, re => re.id === i && !re.pid && !re.subid);
    return (curMap ? _.find(formData, c => c.controlId === curMap.cid) : '') as FormControl | undefined;
  };

  const renderList = (item: SearchResultRow) => {
    const itemDesc: string[] = safeParse(itemdesc || '[]');
    const itemDescValues = itemDesc
      .map(i => {
        const mappingItem = getMappingItem(i);
        return getShowValue(mappingItem, item[i]);
      })
      .filter(i => i);

    const titleValue = getShowValue(getMappingItem(itemtitle), item[itemtitle!]);
    return (
      <React.Fragment>
        <div className={cx('itemTitleBox ellipsis', { Bold: itemDesc.length > 0 })}>{titleValue || _l('无标题')}</div>
        {itemDescValues.length ? (
          <span className={cx('Font12 textSecondary LineHeight16')} style={{ whiteSpace: 'normal' }}>
            {itemDescValues.join(' | ')}
          </span>
        ) : null}
      </React.Fragment>
    );
  };

  const getSuffixIcon = () => {
    const canClick = _.get(keywords, 'length') >= parseInt(min);

    if (enumDefault === 2) {
      if (clicksearch === '1') {
        return <Icon icon="search Font14" />;
      }

      return (
        <div
          className={cx('searchIconBox', { disabled: disabled || !canClick })}
          onMouseDown={e => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={e => {
            e.stopPropagation();
            if (_.get(keywordsRef.current, 'length') < parseInt(min)) return alert(_l('最少输入%0个关键字', min), 3);
            handleSearch();
          }}
        >
          <Icon icon="search" className="pointer Font18" />
        </div>
      );
    }

    return <Icon icon="arrow-down-border Font14" />;
  };

  useEffect(() => {
    if (_.get(defaultSelectProps, 'open')) {
      if (enumDefault !== 2 || searchfirst === '1') {
        handleSearch();
      }

      if (boxRef.current) {
        setTimeout(() => {
          try {
            boxRef.current!.querySelector<HTMLElement>('.ant-select-input')!.focus();
          } catch (err) {
            console.log(err);
          }
        }, 100);
      }
    }
  }, [defaultSelectProps.open]);

  if (type === 49) {
    return (
      <SearchBtn
        buttonStyle={JSON.parse(advancedSetting['cardstyle'] || '{}')}
        onClick={() => {
          if (loading) return;
          handleSearch();
        }}
        maxWidth={hint.length <= 2 ? '120px' : '320px'}
      >
        {loading ? (
          <LoadDiv size="small" />
        ) : (
          <span className="TxtCenter flex overflow_ellipsis">
            {isSuccess && <Icon icon="done" className="successIcon" />}
            <span className="Bold"> {hint || _l('查询')}</span>
          </span>
        )}
      </SearchBtn>
    );
  }

  let optionData = getOptions();
  const suffixIcon = getSuffixIcon();
  // 按钮搜索下拉框
  const isSelectBtn = enumDefault === 2 && clicksearch !== '1';
  let selectProps: SelectProps = {};
  // antd 6 里搜索相关的配置要放进 showSearch 对象，顶层的 onSearch / filterOption 已弃用。
  // rc-select 的 useSearchConfig 是「顶层先铺、对象后盖」，而这里的对象原先只有 searchValue，
  // 所以挪进对象与原先放在顶层逐项等价。
  let searchConfig: Exclude<SelectProps['showSearch'], boolean | undefined> = {};

  // 下拉框
  if (enumDefault === 1) {
    searchConfig = {
      onSearch: (keywords: string) => updateKeywords(keywords),
      filterOption: (inputValue, option) => {
        return `${option!.label}`.indexOf(inputValue) > -1;
      },
    };
    selectProps = {
      onOpenChange: open => {
        updateKeywords('');
        open ? handleSearch() : searchRef.current!.blur();
        onVisibleChange(open);
      },
    };
  }

  // 搜索下拉框
  if (enumDefault === 2) {
    searchConfig = {
      onSearch: (keywords: string) => {
        updateKeywords(keywords);
        // 实时搜索
        if (clicksearch === '1') {
          if (keywords.length < parseInt(min)) return;
          if (filterregex && checkValueByFilterRegex(props, keywords, formData as FormControl[] | undefined)) return;
          realTimeSearch();
        }
      },
      filterOption: false,
    };
    selectProps = {
      onInputKeyDown: e => {
        // 按钮回车搜索
        if (e.keyCode === 13 && clicksearch !== '1') {
          handleSearch();
        }
      },
      onOpenChange: open => {
        // 预加载
        if (searchfirst === '1' && open) {
          handleSearch();
        }
      },
    };
  }

  return (
    <div ref={boxRef}>
      <Select
        ref={searchRef}
        open={open}
        getPopupContainer={() => (isCell ? document.body : boxRef.current!)}
        classNames={{ popup: { root: dropdownClassName! } }}
        className={cx('w100 customAntSelect', { customApiSelect: isSelectBtn, customSelectIcon: enumDefault === 2 })}
        disabled={disabled!}
        allowClear={value}
        listHeight={320}
        optionLabelProp="label"
        value={value}
        placeholder={hint || _l('请选择')}
        showSearch={{ searchValue: keywords, ...searchConfig }}
        suffixIcon={suffixIcon}
        {...{ ...defaultSelectProps, ...selectProps }}
        notFoundContent={
          // 搜索框不打开时
          loading ? (
            <LoadDiv className="flexCenter" size="small" />
          ) : data ? (
            <span className="textTertiary">{_l('没有返回结果')}</span>
          ) : null
        }
        onSelect={(_value, option) => handleSelect(option as typeof option & { key: React.Key })}
        onChange={(_value, option) => {
          // keywords判断是为了直接点击删除
          if (_.get(option, 'label') || !keywords.length) {
            onChange(_.get(option, 'label'));
            searchRef.current && searchRef.current.blur();
          }
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setData(null);
          setOpen(false);
          updateKeywords('');
          onVisibleChange(false);
        }}
      >
        {optionData.map((item, index: number) => {
          const label = getShowValue(getMappingItem(itemtitle), item[itemtitle!]);
          return (
            <Select.Option key={index} value={index} label={label}>
              {renderList(item)}
            </Select.Option>
          );
        })}
      </Select>
    </div>
  );
};

export default Search;
