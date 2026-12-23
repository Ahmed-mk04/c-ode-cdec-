// Preview-only role choice; never use this as an authorization boundary.
export function isMockRulesAdmin(search, development) {
  return Boolean(development && new URLSearchParams(search).get('role') === 'admin');
}
