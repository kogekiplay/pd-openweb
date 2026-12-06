import type { ComponentProps } from 'react';
import UploadFiles from 'src/components/UploadFiles';
import LinkContent from './linkContent';
import MedalContent from './medalContent';
import VoteContent from './voteContent';

/**
 * 获取相应类型动态附加的信息
 */
type PostItem = {
  postType: string | number;
  MedalPost?: ComponentProps<typeof MedalContent>['medal'];
  VoteID?: unknown;
  linkUrl?: string | undefined;
  linkTitle?: string | undefined;
  attachments?: ComponentProps<typeof UploadFiles>['attachmentData'];
  [key: string]: unknown;
};

function getSpecificComponent(postItem: PostItem, isReshare?: boolean) {
  let component;
  const postType = parseInt(postItem.postType as string, 10);

  if (isReshare && postType !== 1 && postType !== 2 && postType !== 3 && postType !== 8 && postType !== 9) {
    return false;
  }

  switch (postType) {
    case 0: // medal
      if (postItem.MedalPost) {
        component = <MedalContent medal={postItem.MedalPost} />;
      }

      break;
    case 1: // link
      component = <LinkContent linkItem={postItem as ComponentProps<typeof LinkContent>['linkItem']} />;
      break;
    case 2: // pic
    case 3: // doc
    case 9: // pic and doc
      component = (
        <div className="mTop10">
          <UploadFiles isUpload={false} attachmentData={postItem.attachments!} />
        </div>
      );
      break;
    case 7: // vote
      if (postItem.VoteID) {
        component = <VoteContent voteItem={postItem} />;
      }

      break;
  }

  return component || false;
}

export default getSpecificComponent;
