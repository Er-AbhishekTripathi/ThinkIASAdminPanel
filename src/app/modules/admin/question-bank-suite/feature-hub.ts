import { FeatureKey } from './essay-types';

export interface FeatureHubCard {
  key: string;
  title: string;
  hint: string;
  icon: string;
  link: string[];
}

export function featureLabel(feature: FeatureKey): string {
  switch (feature) {
    case 'essay': return 'Essay';
    case 'qualifying': return 'Qualifying';
    case 'optional': return 'Optional';
    case 'prelims': return 'Prelims';
    default: return 'Mains';
  }
}

export function featureBase(feature: FeatureKey): string[] {
  switch (feature) {
    case 'essay': return ['/question-bank-suite', 'mains', 'essay'];
    case 'qualifying': return ['/question-bank-suite', 'mains', 'qualifying'];
    case 'optional': return ['/question-bank-suite', 'mains', 'optional'];
    case 'prelims': return ['/question-bank-suite', 'prelims'];
    default: return ['/question-bank-suite', 'mains-mentorship'];
  }
}

export function featureFromUrl(url: string): FeatureKey | null {
  const path = (url || '').split('?')[0];
  if (path.includes('/mains/essay')) return 'essay';
  if (path.includes('/mains/qualifying')) return 'qualifying';
  if (path.includes('/mains/optional')) return 'optional';
  if (path.includes('/question-bank-suite/prelims')) return 'prelims';
  if (path.includes('/question-bank-suite/mains-mentorship') || path.includes('/question-bank-suite/mains')) return 'mains';
  return null;
}

export function featureBranchHomePath(section?: string, feature?: string): string {
  if (feature === 'prelims' || section === 'pre') return '/question-bank-suite/prelims/tests';
  switch (section) {
    case 'essay': return '/question-bank-suite/mains/essay/tests';
    case 'qualifying': return '/question-bank-suite/mains/qualifying/tests';
    case 'optional': return '/question-bank-suite/mains/optional/tests';
    default: return '/question-bank-suite/mains-mentorship';
  }
}

export function featureHubCards(feature: FeatureKey): FeatureHubCard[] {
  const label = featureLabel(feature);
  const base = featureBase(feature);
  if (feature === 'mains') {
    return [
      { key: 'answer-writing', title: 'Answer Writing', hint: `Manage ${label} answer exercises`, icon: 'description', link: [...base, 'mentorship-answer-writing'] },
      { key: 'study-materials', title: 'Study Materials', hint: `Manage ${label} study resources`, icon: 'library_books', link: [...base, 'mentorship-study-materials'] },
      { key: 'mentorship-sessions', title: 'Mentorship Sessions', hint: `Schedule ${label} mentorship sessions`, icon: 'groups', link: [...base, 'mentorship-sessions'] },
      { key: 'live-test', title: 'Live Test', hint: `Manage live ${label} tests`, icon: 'live_tv', link: [...base, 'mentorship-live-test'] }
    ];
  }
  return [
    { key: 'main-test', title: 'Main Test', hint: `Create and manage ${label} tests`, icon: 'quiz', link: [...base, 'main-test'] },
    { key: 'answer-writing', title: 'Answer Writing', hint: `Manage ${label} answer exercises`, icon: 'description', link: [...base, 'answer-writing'] },
    { key: 'study-materials', title: 'Study Materials', hint: `Manage ${label} study resources`, icon: 'library_books', link: [...base, 'study-materials'] },
    { key: 'mentorship-sessions', title: 'Mentorship Sessions', hint: `Schedule ${label} mentorship sessions`, icon: 'groups', link: [...base, 'mentorship-sessions'] },
    { key: 'live-test', title: 'Live Test', hint: `Manage live ${label} tests`, icon: 'live_tv', link: [...base, 'live-test'] }
  ];
}

export function isFeatureCardActive(url: string, card: FeatureHubCard): boolean {
  const path = (url || '').split('?')[0];
  if (card.key === 'main-test') {
    if (path.includes('/mains-mentorship')) {
      return !path.includes('mentorship-answer-writing') &&
        !path.includes('mentorship-study-materials') &&
        !path.includes('mentorship-sessions') &&
        !path.includes('mentorship-live-test');
    }
    return /\/(tests|main-test)(\/|$)/.test(path) && !path.includes('/test-series');
  }
  const last = card.link[card.link.length - 1];
  return path.includes(`/${last}`);
}
