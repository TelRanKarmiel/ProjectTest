export interface IdempotentMessage {
  idempotencyKey: string;
}

export function isDuplicateProcessing(
  seenKeys: Set<string>,
  key: string,
): boolean {
  if (seenKeys.has(key)) return true;
  seenKeys.add(key);
  return false;
}

