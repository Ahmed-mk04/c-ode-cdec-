# The C-ODE Protocol

The standalone `/preview/rules` route is available only in the Vite development
server. It uses fictional publication metadata and is **not an official
publication**. Its publication selector and pending-configuration labels are
development-only.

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

`rulesData.js` selects published information; `mockRulesData.js` is a
development-only mock. A future authorized backend must deliver only published
content. Client-side filtering is not a security boundary. No editor, backend,
rules enforcement, scoring calculation, or live synchronization is implemented.

Pending values are shown only in the development preview and are never
presented as confirmed rules. The scoring illustration is deliberately
unscaled; future published configuration values can be displayed through the
document model without inventing a curve or timing policy.
