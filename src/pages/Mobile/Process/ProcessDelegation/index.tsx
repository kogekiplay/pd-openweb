import { useCallback, useEffect, useState } from 'react';
import { Popup } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import delegationApi from 'src/pages/workflow/api/delegation';
import retryableComponent from 'src/utils/retryableComponent';
import './index.less';

const DelegationConfigModal = retryableComponent(() => import('./DelegationConfigModal'));
const TodoEntrustList = retryableComponent(() => import('./TodoEntrustList'));

interface DelegationEntry {
  id: string;
  companyId: string;
  startDate: string;
  endDate: string;
  trustee: { accountId: string };
}
interface ProcessDelegationProps {
  topTab?: { id?: string | undefined } | undefined;
  className?: string | undefined;
}

export default function ProcessDelegation(props: ProcessDelegationProps) {
  const { topTab = {}, className } = props;
  const isWaitingApproval = topTab.id === 'waitingApproval';
  const [cardListVisible, setCardListVisible] = useState(false);
  const [delegationList, setDelegationList] = useState<DelegationEntry[]>([]);
  const [configVisible, setConfigVisible] = useState(false);

  const getList = useCallback(() => {
    delegationApi.getList().then(res => res && setDelegationList(res));
  }, []);

  useEffect(() => {
    getList();
  }, [getList]);

  const handleClickDelegation = () => {
    !_.isEmpty(delegationList) ? setCardListVisible(true) : setConfigVisible(true);
  };

  const finishDelegation = (item: DelegationEntry) => {
    const params = {
      id: item.id,
      status: 0,
      companyId: item.companyId,
      startDate: item.startDate,
      endDate: item.endDate,
      trustee: item.trustee.accountId,
    };
    delegationApi.update(params).then(res => {
      if (res) {
        setDelegationList(current => current.filter(it => it.id !== res.id));
        alert(_l('结束委托成功'));
      }
    });
  };

  return (
    <div
      className={cx(`processDelegation ${className}`, {
        bottom124: !window.isMingDaoApp && isWaitingApproval,
        bottom160: window.isMingDaoApp && isWaitingApproval,
      })}
    >
      <div className="flexRow alignItemsCenter justifyContentCenter" onClick={handleClickDelegation}>
        <Icon className="Font24 textTertiary" icon="lift" />
        {!_.isEmpty(delegationList) && <div className="redDot"></div>}
      </div>

      {cardListVisible && (
        <Popup
          className="delegationCardList mobileModal minFull topRadius"
          position="bottom"
          visible={cardListVisible}
          onClose={() => setCardListVisible(!cardListVisible)}
        >
          <div className="flexColumn h100 pLeft16 pRight16 bgSecondary">
            <div className="pTop10 pBottom10 TxtRight">
              <Icon
                icon="cancel"
                className="Font22 textTertiary"
                style={{
                  minWidth: 36,
                  minHeight: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '-6px -6px -6px 0',
                }}
                onClick={() => {
                  setCardListVisible(false);
                }}
              />
            </div>
            <div className="flex minHeight0">
              <TodoEntrustList
                delegationList={delegationList}
                setDelegationList={setDelegationList}
                onClose={() => setCardListVisible(false)}
                getList={getList}
                finishDelegation={finishDelegation}
              />
            </div>
          </div>
        </Popup>
      )}

      {configVisible && <DelegationConfigModal
        configVisible={configVisible}
        onCancel={() => setConfigVisible(false)}
        getList={getList}
        delegationList={delegationList}
      />}
    </div>
  );
}
