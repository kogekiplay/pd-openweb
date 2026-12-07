import { useRef } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { CityPicker, Icon } from 'ming-ui';

type SelectedArea = { id: string; name: string };

const AreaCon = styled.div`
  position: relative;
  display: flex;
  flex-wrap: wrap;
  .addBtn {
    position: relative;
    display: inline-block;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    text-align: center;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-tertiary);
    &::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
  }
  .rightArrow {
    position: absolute;
    right: 0;
    line-height: 26px;
    font-size: var(--font-lg);
    color: var(--color-text-placeholder);
  }
`;
const AreaItem = styled.span`
  max-width: ${props => (props.isMultiple ? '100%' : 'calc(100% - 20px)')};
  display: inline-block;
  height: 28px;
  background: var(--color-background-secondary);
  border-radius: var(--radius-pill);
  margin: 0 var(--space-2) 10px 0;
  padding-right: var(--space-3);
  line-height: 28px;
  overflow: hidden;
  .userAvatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
  .userName {
    display: inline-block;
    width: calc(100% - 42px);
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
    margin: 0 18px 0 var(--space-2);
    vertical-align: middle;
  }
  .icon-close {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -8px;
    }
  }
`;

export default function Areas(props: { values?: SelectedArea[]; onChange?: (changes: { values: SelectedArea[] }) => void; [prop: string]: any }) {
  const { values = [], control, isMultiple, onChange = () => {}, projectId } = props;
  const { chooserange = 'CN', commcountries } = control.advancedSetting;
  const tempArea = useRef<any>(undefined);

  const deleteCurrentArea = (item: SelectedArea) => {
    onChange({ values: values.filter(v => v.id !== item.id) });
  };

  return (
    <div className="controlWrapper">
      <div className="Font14 bold mBottom15 controlName">{control.controlName}</div>
      <AreaCon>
        {values.map(item => (
          <AreaItem key={item.id} isMultiple={isMultiple}>
            <span className="userName 12">{item.name}</span>
            <Icon icon="close" onClick={() => deleteCurrentArea(item)} />
          </AreaItem>
        ))}
        {((!isMultiple && _.isEmpty(values)) || isMultiple) && (
          <CityPicker
            level={control.enumDefault2}
            chooserange={chooserange}
            commcountries={commcountries}
            showConfirmBtn={true}
            projectId={projectId}
            callback={(area: SelectedArea[]) => {
              if (_.last(area)) {
                tempArea.current = {
                  name: area.map(c => c.name).join('/'),
                  id: _.last(area)!.id,
                };
              }
            }}
            onClear={() => {
              tempArea.current = null;
              onChange({ values: [] });
            }}
            handleClose={() => {
              if (tempArea.current) {
                onChange({ values: isMultiple ? _.uniqBy([...values, tempArea.current], 'id') : [tempArea.current] });
              }
            }}
          >
            <span className="addBtn">
              <Icon icon="add" />
            </span>
          </CityPicker>
        )}
        {!isMultiple && !_.isEmpty(values) && (
          <CityPicker
            level={control.enumDefault2}
            chooserange={chooserange}
            commcountries={commcountries}
            showConfirmBtn={true}
            projectId={projectId}
            callback={(area: SelectedArea[]) => {
              if (_.last(area)) {
                tempArea.current = {
                  name: area.map(c => c.name).join('/'),
                  id: _.last(area)!.id,
                };
              }
            }}
            onClear={() => {
              tempArea.current = {};
              onChange({ values: [] });
            }}
            handleClose={() => {
              if (tempArea.current) {
                onChange({ values: isMultiple ? _.uniqBy([...values, tempArea.current], 'id') : [tempArea.current] });
              }
            }}
          >
            <Icon icon="arrow-right-border" className="rightArrow" />
          </CityPicker>
        )}
      </AreaCon>
    </div>
  );
}
