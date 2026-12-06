import Emotion from 'src/components/emotion/emotion';
import { tagConvert, toLink } from '../../../utils/messageText';

/** Preserve the native error from tagConvert when a message has no content. */
export const messageContentParser = (message: string | undefined) => {
  return Emotion.parse(toLink(tagConvert(message!)).replace(/\n/g, '<br>').replace(/\s{2}/g, ' &nbsp;'));
};
