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

export type FeatureKey = 'prelims' | 'mains' | 'essay' | 'qualifying' | 'optional';

export function isQualifyingName(value?: string): boolean {
  const text = String(value || '').trim().toLowerCase();
  return /paper\s*a/.test(text) || /paper\s*b/.test(text) || text.includes('qualifying') || text.includes('compulsory');
}

export function liveTestSubjectFor(feature: FeatureKey): string {
  switch (feature) {
    case 'essay': return 'Essay Paper';
    case 'prelims': return 'Prelims GS';
    case 'qualifying': return 'Compulsory Paper';
    case 'optional': return 'Optional Paper';
    default: return 'GS Paper I';
  }
}

export function contentSectionFor(feature: FeatureKey): 'pre' | 'mains' | 'essay' | 'qualifying' | 'optional' {
  return feature === 'prelims' ? 'pre' : feature;
}
