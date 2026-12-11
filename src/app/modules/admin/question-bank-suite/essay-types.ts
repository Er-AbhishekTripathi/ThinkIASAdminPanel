export const ESSAY_TYPES = [
  'Philosophical',
  'Social Issues',
  'Polity & Governance',
  'Economy',
  'Environment',
  'International Relations',
  'Science & Technology',
  'Abstract'
] as const;

export type EssayType = (typeof ESSAY_TYPES)[number];

export function isEssayName(value?: string): boolean {
  const name = String(value || '').trim().toLowerCase();
  return name === 'essay' || name.includes('essay');
}

export function withoutEssayNames(values: string[]): string[] {
  return values.filter(value => !isEssayName(value));
}
