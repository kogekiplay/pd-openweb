import type { ComponentProps } from 'react';
import Concatenate from '../components/ConcatenateSelect';

export default function ConcatenateSetting(props: ComponentProps<typeof Concatenate>) {
  return <Concatenate {...props} />;
}
