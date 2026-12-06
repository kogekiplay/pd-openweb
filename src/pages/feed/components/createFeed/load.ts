type EditorOptions = import('./index').CreateFeedOptions;
type CreateFeedOptions = Omit<EditorOptions, 'defaultPostType' | 'showType' | 'selectGroupOptions'> & {
  defaultPostType?: EditorOptions['defaultPostType'];
  showType?: EditorOptions['showType'] | number | undefined;
  selectGroupOptions?: EditorOptions['selectGroupOptions'] & { defaultValueAllowChange?: boolean | undefined };
};

export default function createFeed(options?: CreateFeedOptions) {
  return import('./index').then(({ default: createFeed }) => createFeed(options as EditorOptions | undefined));
}
