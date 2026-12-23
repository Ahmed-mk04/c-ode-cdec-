export const PROJECTOR_PAGES = [
  '/projector/live-ranking',
  '/projector/phase-one-leader',
  '/projector/championship',
];

export function demoEnabled(search, development) {
  return development && new URLSearchParams(search).get('demo') === '1';
}

export function loginRedirect(path, demo) {
  const params = new URLSearchParams();
  if (PROJECTOR_PAGES.includes(path)) params.set('next', path);
  if (demo) params.set('demo', '1');
  const query = params.toString();
  return `/projector/login${query ? `?${query}` : ''}`;
}

export function loginDestination(search, development) {
  const params = new URLSearchParams(search);
  const next = params.get('next');
  const path = PROJECTOR_PAGES.includes(next) ? next : PROJECTOR_PAGES[0];
  return `${path}${demoEnabled(search, development) ? '?demo=1' : ''}`;
}
