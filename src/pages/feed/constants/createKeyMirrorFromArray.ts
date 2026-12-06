export default function <Key extends string>(arr: Key[]) {
  const obj = {} as Record<Key, Key>;

  if (!arr) {
    return obj;
  }

  for (let i = arr.length - 1; i >= 0; i--) {
    obj[arr[i]!] = arr[i]!;
  }

  return obj;
}
