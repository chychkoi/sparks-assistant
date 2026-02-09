import { FILENAME_MAX_LENGTH } from '../constants/index.js';

function normalize(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/-+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

export function buildFileName(
  firstName: string,
  lastName: string,
  company?: string,
  role?: string,
): string {
  const first = normalize(firstName);
  const last = normalize(lastName);

  if (!first || !last) {
    return 'Resume';
  }

  const base = `${first}_${last}`;

  if (!company && !role) {
    return truncate(`${base}_Resume`);
  }

  const parts = [base];
  if (company) parts.push(normalize(company));
  if (role) parts.push(normalize(role));

  const result = parts.join('_');
  return truncate(result) || `${base}_Resume`;
}

function truncate(name: string): string {
  if (name.length <= FILENAME_MAX_LENGTH) return name;
  return name.substring(0, FILENAME_MAX_LENGTH).replace(/_$/, '');
}
