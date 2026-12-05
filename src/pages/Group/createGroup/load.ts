export default function createGroup(options: Parameters<typeof import('./index').default>[0]) {
  return import('./index').then(({ default: createGroup }) => createGroup(options));
}
