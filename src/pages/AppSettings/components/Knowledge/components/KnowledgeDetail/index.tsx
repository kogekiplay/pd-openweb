import { memo, useState } from 'react';
import { KnowledgeDetailViewMode } from '../../core/config';
import ChunkPreview from './components/ChunkPreview';
import KnowledgeWorksheet from './components/KnowledgeWorksheet';

const KnowledgeDetail = (props: { appId: string; projectId: string; knowledgeId: string; backToList: () => void }) => {
  const { appId, projectId, knowledgeId, backToList } = props;

  const [viewMode, setViewMode] = useState(KnowledgeDetailViewMode.WORKSHEET);
  const [knowledgeDetail, setKnowledgeDetail] = useState({});
  const [knowledgeCollection, setKnowledgeCollection] = useState({});

  const handleOpenChunkPreview = (knowledgeDetail: object, worksheet: object) => {
    setViewMode(KnowledgeDetailViewMode.CHUNK_PREVIEW);
    setKnowledgeDetail(knowledgeDetail);
    setKnowledgeCollection(worksheet);
  };

  const handleBackToList = () => {
    setViewMode(KnowledgeDetailViewMode.WORKSHEET);
  };

  const renderContent = () => {
    switch (viewMode) {
      case KnowledgeDetailViewMode.WORKSHEET:
        return (
          <KnowledgeWorksheet
            appId={appId}
            projectId={projectId}
            knowledgeId={knowledgeId}
            backToList={backToList}
            openChunkPreview={handleOpenChunkPreview}
          />
        );
      case KnowledgeDetailViewMode.CHUNK_PREVIEW:
        return (
          <ChunkPreview
            knowledgeDetail={knowledgeDetail}
            knowledgeCollection={knowledgeCollection}
            backToList={handleBackToList}
          />
        );
    }
    return undefined;
  };

  return renderContent();
};

export default memo(KnowledgeDetail);
