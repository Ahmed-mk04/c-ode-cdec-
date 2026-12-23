# The C-ODE Protocol

The shared `/rules` route renders the approved Protocol page. In the Vite
development server it uses fictional publication metadata and is **not an
official publication**. `/rules?role=admin` enables mock editing and `/rules`
or `/rules?role=team` shows the participant view. The query parameter is not
authentication or authorization. `/preview/rules` remains a development
compatibility route; `/preview/admin/rules` redirects to the shared Admin view.

Use the same browser origin for both roles: `http://localhost:3000/rules` and
`http://localhost:3000/rules?role=admin` when running on port 3000. In development,
Rules visits to `127.0.0.1` redirect to `localhost` only when the former has no
saved Rules data. Existing `127.0.0.1` data is never moved or overwritten: the
page remains on that host and warns that both roles must use it. Different ports,
devices and browsers remain isolated until a backend is available.

`ProtocolPage` is a read-only view accepting a structured document:

- Document: `id`, `title`, `status`, `version`, `revisionId`,
  `supersedesVersion`, `publishedAt`, `sections`. Immutable revision storage
  and history retrieval are future backend responsibilities.
- Section: `id`, `status`, `number`, `file`, `title`, `description`, `icon`,
  optional `visual`, `visualContent` and explicit `visualStatus`, optional
  published `critical`, ordered `regulations`, and `configuration`. Display
  numbers are derived from the published section order, not fixed indexes.
- Regulations and configuration values have identifiers and explicit
  publication statuses. Only `published` documents, sections, regulations,
  configuration, critical directives, and visuals are rendered in the normal
  contestant view. Missing status fails closed.
- Optional `sourceKey` references an authoritative settings snapshot passed
  separately to `ProtocolPage` as `settings`: each keyed setting has a
  publication `status` and `value`. A referenced rule or configuration appears
  only when both it and its setting are published. A rule's `{value}` token
  is filled from the approved setting rather than duplicating its value in the
  written regulation. Competition duration, match duration, scoring,
  tournament format, submission limits, and tie-breaker configuration have
  reference slots in the preview; all remain unresolved.

`rulesData.js` selects published information. The shared development Rules page
saves Admin drafts and explicitly publishes a mock document using
`mockRulesStore.js`; Team views display only the published snapshot. This
browser-local storage is not shared
across devices and is not an authorization boundary. Production `/rules`
fails closed until a backend supplies an authorized published document.
There is no backend, rules enforcement or scoring integration.

Pending values are shown only in the development preview and are never
presented as confirmed rules. The scoring illustration is deliberately
unscaled; future published configuration values can be displayed through the
document model without inventing a curve or timing policy.
