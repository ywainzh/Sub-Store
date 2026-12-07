export const isValidResourceName = (name: unknown): name is string =>
  typeof name === 'string' && name.trim().length > 0;

export const hasValidResourceName = (
  item: unknown,
): item is Record<string, any> & { name: string } =>
  typeof item === 'object' &&
  item !== null &&
  isValidResourceName((item as { name?: unknown }).name);
