export function normalizeCode(input: string) {
  return input.trim().replace(/[\s-]/g, '').toUpperCase();
}

export function displayCode(code: string) {
  return code.match(/.{1,4}/g)?.join('-') ?? '';
}

export function validGroupId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}

export function validateHousehold(input: string, joining: boolean) {
  if (joining) {
    return /^[0-9A-F]{16}$/.test(normalizeCode(input))
      ? '' : 'Enter the 16-character invite code from a household member.';
  }
  if (!input.trim()) return 'Enter a household name.';
  if (Array.from(input.trim()).length > 60) return 'Use 60 characters or fewer.';
  return '';
}
