import _ from 'lodash';
import { Icon } from 'ming-ui';
import { CommonDisplay } from '../../styled';

export default function Attachment(props: { data: { hint?: string } }) {
  return (
    <CommonDisplay>
      <div className="intro">
        <Icon icon="ic_attachment_black" />
        <span>{_.get(props, 'data.hint') || _l('添加附件')}</span>
      </div>
    </CommonDisplay>
  );
}
