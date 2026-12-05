import type { ReactElement } from 'react';
import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import '../WorksheetRecordLogValue.less';

interface Props {
  text: string;
  onSelect: () => void;
  children: ReactElement;
}

function TriggerSelect(props: Props) {
  const { text, onSelect, children } = props;
  const [visible, setVisible] = useState(false);

  return (
    <Trigger
      popupVisible={visible}
      onPopupVisibleChange={visible => {
        setVisible(visible);
      }}
      action={['click']}
      popupAlign={{ points: ['tl', 'bl'] }}
      popup={
        <span
          onClick={() => {
            onSelect();
            setVisible(false);
          }}
          className="triggerSelectPopup"
        >
          {text}
        </span>
      }
    >
      {children}
    </Trigger>
  );
}

export default TriggerSelect;
