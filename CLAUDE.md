
## ALTR frontend design standard
When work creates or changes user-visible UI, styling, layout, navigation,
controls, accessibility, interaction, animation, frontend performance or user
flows, read docs/design/UI_UX_PROTOCOL.md and the relevant project design
system (docs/design/DESIGN_SYSTEM.md) before implementing. Follow applicable
MUST rules, use SHOULD rules when they improve the task, and add MAY patterns
only for a clear UX reason. Favor clear, accessible, honest, responsive,
brand-consistent experiences. Prefer existing components and motion tokens.
Preserve user intent and existing functionality; never add motion or redesign
unrelated screens just to satisfy this standard. Verify the rendered changed
flow, keyboard, relevant viewports, failure and reduced-motion states as
applicable, and report unverified items. Use docs/design/UI_UX_QA.md for the
applicable checks. For backend-only work with no visible UX impact, skip the
full design protocol. If a referenced document is missing, report it; do not
silently invent rules.
