import { Input } from 'antd';
import _ from 'lodash';
import { getTranslateInfo } from 'src/utils/app';
import { LANG_DATA_TYPE } from '../config';
import EditInput from './EditInput';

interface TranslationEntry {
  id?: string | undefined;
  correlationId?: string | undefined;
  data?: { name?: string | undefined } | undefined;
}

interface TranslationProps {
  app: { id: string };
  translateData?: TranslationEntry[] | undefined;
  comparisonLangId?: string | undefined;
  comparisonLangData?: Parameters<typeof getTranslateInfo>[3];
  selectNode: { key: string; originalTitle?: string | undefined };
  onEditAppLang: (entry: TranslationEntry & { parentId: string; type: number }) => void;
}

export default function Workflow(props: TranslationProps) {
  const { app, translateData, comparisonLangId, comparisonLangData, selectNode, onEditAppLang } = props;
  const data = _.find(translateData, { correlationId: selectNode.key }) || {};
  const translateInfo = data.data || {};

  const handleSave = (info: { name: string | undefined }) => {
    onEditAppLang({
      id: data.id,
      parentId: app.id,
      correlationId: selectNode.key,
      type: LANG_DATA_TYPE.workflow,
      data: {
        ...translateInfo,
        ...info,
      },
    });
  };

  const name = comparisonLangId
    ? getTranslateInfo(app.id, null, selectNode.key, comparisonLangData).name
    : selectNode.originalTitle;

  return (
    <div className="pAll20">
      <div className="Font14 bold mBottom20">{translateInfo.name || selectNode.originalTitle}</div>
      <div className="flexRow alignItemsCenter nodeItem">
        <div className="Font13 mRight20 label">{_l('工作流名称')}</div>
        <Input className="flex mRight20" value={name} disabled={true} />
        <EditInput
          className="flex"
          disabled={!name}
          value={translateInfo.name}
          onChange={value => handleSave({ name: value })}
        />
      </div>
    </div>
  );
}
