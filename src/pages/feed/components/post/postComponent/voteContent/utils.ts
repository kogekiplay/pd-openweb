const SIGNED_QUERY_PATTERN =
  /(?:^|&)(?:e|token|sign|signature|ossaccesskeyid|expires|x-amz-signature|x-cos-signature|x-oss-signature)=/i;

/**
 * Normalize a vote option image URL for attachment preview.
 * - Unauthenticated URLs with processing query strings (e.g. ?imageView2/...) strip the query string (matching upstream).
 * - Signed URLs preserve query parameters so access does not fail.
 */
export function getVoteFileUrl(file: string): string;
export function getVoteFileUrl<T>(file: T): T;
export function getVoteFileUrl(file: unknown): unknown {
  if (typeof file !== 'string') return file;
  const queryIndex = file.indexOf('?');
  if (queryIndex === -1) return file;
  const query = file.slice(queryIndex + 1);
  if (SIGNED_QUERY_PATTERN.test(query)) {
    return file;
  }
  return file.slice(0, queryIndex);
}

/**
 * Extract the file extension from a vote image URL pathname, ignoring query string and hash.
 */
export function getVoteFileExt(file: unknown): string | undefined {
  if (typeof file !== 'string' || !file) return undefined;
  const withoutHash = file.split('#')[0] ?? '';
  const pathname = withoutHash.split('?')[0] ?? '';
  const match = pathname.match(/\.([a-zA-Z0-9]+)$/);
  return match?.[1];
}

export function getVotePreviewArgs(file: string): { file: string; ext?: string | undefined } {
  const normalizedUrl = getVoteFileUrl(file);
  const ext = getVoteFileExt(file);
  return ext ? { file: normalizedUrl, ext } : { file: normalizedUrl };
}
