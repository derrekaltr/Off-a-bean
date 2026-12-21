# ALTR Universal UI/UX & Interaction Design Protocol

**Protocol version:** 1.0
**Date:** 2026-12-20
**Status:** Canonical source. This file in `ALTR-Conductor-Supervisor:docs/design/` is the single versioned source of truth. Copies checked into other ALTR repos are pinned to a version; see `ROLLOUT.md` for per-repo status.
**Owner:** ALTR / Derrek Brown
**Scope:** All authorized ALTR frontend projects, present and future.

## Changelog

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-20 | Initial standard, from `ALTR_Conductor_Universal_UI_UX_Protocol_v1.md` (owner handoff doc, sections 2–5 and 7). |

## Priority order

1. User authorization, security, correctness, truthfulness, accessibility and data integrity.
2. Product requirements and approved design system, including explicit constraints.
3. Universal usability and interaction rules below.
4. Optional motion, brand expression and aesthetic polish.

If these conflict, choose the higher priority. Never sacrifice usability for animation. If the requirements prevent a meaningful accessibility or safety improvement, identify the conflict and obtain a decision rather than silently ignoring it.

**Rule levels:** **MUST** = enforce where applicable; **SHOULD** = preferred by default with a reasonable exception; **MAY** = optional, never a deficiency merely because absent.

## 1. Mandatory baseline (all frontend changes)

### U01 — Design for the actual job
- Establish user, goal, device/input, task priority, expected repeat frequency and current state. Make the primary next action obvious; for advanced tools, preserve expert controls and keyboard paths.
- Keep hierarchy intentional: page purpose, primary action, related content, secondary actions. Do not add filler badges, redundant headings, fabricated metrics, or explanatory copy that repeats labels.
- Prefer familiar, predictable patterns over novelty. Do not hide essential operations just to simplify the screen.
- Use honest labels, error messages, status indicators and permissions. No deceptive success, dark patterns, fake urgency, forced extra steps, or fake feature functionality.

### U02 — Design system and readability
- Read the existing project design system and component library first; use its semantic tokens for color, type, spacing, radii, elevation, borders, and motion. Extend them rather than create arbitrary local styles.
- Keep visual hierarchy, alignment, spacing, grouping, meaningful icons, label lengths and responsive layouts consistent with the brand.
- If no system exists, propose one using the existing identity. If unbranded, establish only the minimum tokens needed for the feature; do not impose a universal brand.
- Avoid unnecessary card grids, gradient-heavy decoration, excessive glass/blur, tiny type, inaccessible contrast, overcrowded dashboards and decorative icons that compete with meaningful ones.
- Support long names, localized text, realistic data, zoom/reflow, phone-sized viewports and intended desktop sizes. Avoid horizontal page scrolling except intentional, accessible data views such as wide tables.
- Preserve supported light/dark or other themes. Do not add a new theme merely to comply.

### U03 — Accessibility
- For web, target WCAG 2.2 AA for the changed functionality, with extra reduced-motion protections as ALTR policy. For native apps, follow platform accessibility guidance.
- Semantic controls, accessible names, labels, headings, keyboard operation, visible focus, logical tab order, appropriate live status announcements, and error association. Maintain focus across updates. Never use color, motion, icons or sound alone to convey critical state.
- Normal text contrast at least 4.5:1 and large text at least 3:1, subject to WCAG definitions/exceptions; ensure relevant control boundaries and state indicators satisfy applicable non-text contrast requirements.
- Respect OS/browser reduced-motion preference. Disable non-essential elastic motion, pulses, blur/scale reveals, parallax, shared-element movement and other motion that may cause discomfort. Prefer instant changes or gentle non-moving opacity where suitable. Keep meaning, focus, feedback and controls identical.
- Ensure controls work without reliance on hover; don't interfere with assistive technology. Never introduce keyboard traps except correctly scoped true modal focus containment (which must allow closing).
- Accessible names and state should represent the actual control, not duplicate/decorative transition layers.

### U04 — Complete interaction states
Every changed interactive control and async view must account for relevant idle/default, hover and focus (where applicable), pressed, disabled, loading/pending, success, error, empty/no results, offline/stale, permission-denied, and retry states. Avoid a loading skeleton that permanently hides the real error or empty state.

- Prevent double-submission appropriately; preserve input and allow recovery.
- Keep status messages legible long enough to perceive and available to assistive technology as appropriate.
- Confirm destructive or material irreversible operations when warranted; use undo for reversible actions where appropriate.
- Never show success for a save, payment, deployment, deletion, permission update, device command, or other authoritative mutation until its actual result is known.

### U05 — Visual verification
If a change affects visible UX or interaction, inspect the rendered result rather than infer quality from code alone. Use the existing dev server, supported browser/preview or native simulator, and existing visual testing tools. Check the changed flow with representative inputs, relevant viewport(s), and applicable theme(s); verify both success and failure. Capture sanitized evidence if tools permit. If rendering is blocked, mark the task **visual verification blocked**, describe the blocker and identify what remains unverified. Never invent test results.

## 2. Interaction patterns

### M01 — Confirmation that feels responsive
- On acknowledged input, give immediate visual feedback (pressed state, pending state, inline indicator). Show an explicit success state only on confirmation from the authoritative system.
- For occasional saves or meaningful milestones, a one-shot subtle pulse or checkmark transition is a SHOULD, not a condition of success. Reserve it for the actual success event, not every render. A stable Saved label or equivalent is essential.
- Skip pulse for frequently repeated toggles, auto-save ticks, live updates, bulk actions, and reduced-motion users.
- Don't turn the button green before the server responds: show pending while processing, then the confirmed status; on failure restore controls and present a clear retry action.

### M02 — Maintain spatial continuity
- When a selected object becomes its own expanded detail/card view, prefer a shared-element/layout transition if the existing stack supports it reliably. Preserve the user's mental link between origin and destination.
- Keep identity, route, scroll position and accessible focus intentional. Render the destination correctly even if the source no longer exists or a user navigates back, cancels, changes selection quickly or enables reduced motion.
- Use immediate navigation or a simple short transition when shared geometry is expensive, unstable, or misleading. Do not force shared-element motion into unrelated page navigation.

### M03 — Icon state changes
- When one icon genuinely represents a change of state (copy/copied, play/pause, favorite/unfavorite), optionally crossfade within a fixed-size icon slot. Avoid destabilizing layout.
- Mild scale and very brief blur are optional, never necessary. Use opacity or instant swaps on low-power devices, dense lists, rapid updates and reduced-motion users. Use visible text and accessible state for important changes.
- No continuous looping, bouncing or fading of a status icon that needs to remain legible; do not add duplicate accessible controls.

### M04 — Elastic boundary feedback
- Use native scrolling and platform conventions by default; preserve keyboard scrolling, touch, accessibility, browser gestures and scroll chaining as appropriate.
- A small bounded elastic response can suit a custom mobile drag surface or carousel when it clarifies the end of range. Spring back on release; don't change actual data position beyond bounds.
- Do not implement global custom scroll physics, desktop table bounce, pull-to-refresh interference, or simulated rubber banding when the platform already provides it. Disable for reduced motion. Provide non-drag alternatives for drag-dependent operations.

### M05 — Reveal with a meaningful boundary
- Masked reveals (e.g. fixed-container clipping for images or an expanding media card) MAY help when they reinforce hierarchy or direction. Prefer simple CSS/platform primitives supported by the existing stack.
- Do not mask critical text, form fields, focus rings, controls, live data or important error messages; don't delay readable content until animation completes or conceal it without JS.
- Keep layout reserved before content appears, avoid unintended cumulative layout shifts, and use a static/immediate reduced-motion fallback.
- Suitable on editorial and onboarding imagery (GoSip, mèl); less suitable for Overwatch incident dashboards.

### UX01 — Stage focus correctly
- If the user must complete a modal task, isolate it visually with a restrained backdrop so inactive content stops competing. Use a real accessible modal dialog with background inertness, appropriate focus placement and trapping, Escape dismissal when appropriate, explicit dismiss action, and focus restoration to the invoker/logical successor.
- Never obscure critical warnings within the foreground; avoid performance-heavy background blur or nested modal stacks. Choose a drawer, inline editor, or non-modal popover when users need to compare information or continue working. Do not turn non-modal panels into fake modals by dimming everything.

### UX02 — Animation frequency rule
- The more repeated, time-sensitive, or keyboard-driven the action, the faster and quieter its feedback should be.
- Searches, filtering, tabbing, command-palette navigation, data updates, cell selection and rapid keyboard movements should be instant or near-instant; no animated delay per item or row.
- Limit detail motion to actual user-triggered state changes; prevent animations from retriggering due to rerenders or polling.
- Use richer motion for infrequent, optional transitions or onboarding only when it conveys information or supports brand storytelling. Avoid motion that blocks input; transitions must be interruptible.

### UX03 — Fitts's Law / reachability
- Make important actions easy to hit, sufficiently spaced and located near the relevant task. Use appropriate primary buttons instead of tiny distant icons. Place adjacent destructive and routine actions carefully to prevent mis-taps.
- Target at least 44 × 44 CSS px hit areas for touch-friendly primary controls as an ALTR default, even when the icon itself is smaller; use platform-native target conventions.
- On web, WCAG 2.2 AA criterion 2.5.8: at least 24 × 24 CSS px or satisfaction of its spacing/other defined exceptions. Dense expert desktop tables may use those legitimate exceptions; accessibility remains required.
- Do not enlarge every desktop control or remove density without regard to workflow. Keep keyboard access and adequate hit areas at every supported size.

### UX04 — Hick's Law / manageable choices
- Reduce needless choices, prioritize the most relevant next action, group related controls, provide sensible defaults, and use progressive disclosure for advanced options where helpful.
- No universal three-item limit. Keep discoverability, necessary informed consent, critical settings and expert paths. Favor search, grouping and filters in large selections instead of hiding functions.
- For high-risk operations, ensure meaningful confirmation and clarity even if it adds a decision.

### UX05 — Doherty Threshold / perceived performance
- Respond with visible acknowledgement promptly (~400 ms is a UX guideline for acknowledgement, not a guarantee every request completes in that time).
- Prefer immediate pressed/selected/pending state; aim for local acknowledgement on the next available paint, with a target of under 100 ms for simple controls on representative hardware. Seek web field INP at or below 200 ms at the 75th percentile; distinguish this from network completion, animation duration, and one-off local measurements.
- If work won't finish promptly, show pending state, not fake completion. Use determinate progress only when real; otherwise use an honest indeterminate indicator, status text or skeleton. Avoid short-loading flicker when appropriate without hiding pending feedback.
- Optimistic UI is acceptable for reversible, low-risk interactions with rollback, server reconciliation, error message, sensible handling of rapid successive actions, and stale response protection.
- No optimistic confirmation for payment, irreversible actions, account/security/permission changes, or operational commands requiring acknowledgment. Make pending state and status explicit.
- Profile expensive rendering, layout, main-thread work and animation on appropriate devices; keep font/media/layout performance in mind. Never use animation to cover a real performance bottleneck.

## 3. Motion tokens — proposed defaults, not rigid laws

Reuse existing tokens if equivalent. If missing, choose a small semantic scale; adapt to platform, interaction and measured performance.

| Token | Starting value | Use |
|---|---:|---|
| motion.instant | 0 ms | Repeated navigation, keyboard highlight, reduced-motion fallback |
| motion.quick | 80–150 ms | Pressed/hover/selection feedback, small icon transition |
| motion.standard | 150–220 ms | Infrequent dialog, menu, tab content transition where beneficial |
| motion.emphasis | 220–320 ms | Shared-element transition, purposeful single confirmation pulse or reveal |
| motion.spring | short, damped, bounded | Optional spatial or gesture feedback; no repeated overshoot |

- Prefer transform/opacity when appropriate; avoid repeated layout recalculation, large animated filters or expensive shadows. Do not use `transition: all` indiscriminately.
- Use short ease-out for entrances, restrained ease-in for exits where needed, and consistent interruption behavior. Define settling duration/limits for spring motion; use native primitives where possible.
- Preserve hit area and input responsiveness during motion. A success pulse should not shift the rest of the layout; do not animate measured elements blindly.
- Reduced motion: remove non-essential motion while preserving state and interactions. Implement in the design-system primitives and test directly.
- Do not add an animation package just to implement effects already feasible in the existing stack. Ask before adding unnecessary dependencies or making extensive migrations.

## 4. Product profiles

Profiles describe intent; each repository owns its visual personality and accessibility needs. No global choice of dark mode, fonts, icons, gradients or layout.

| Project | Profile | Priorities | Motion stance |
|---|---|---|---|
| ALTR Overwatch (Nova dashboard) | Operations / command center | dense readable metrics, fast commands, clear status, accurate data, triage | restrained; no constant decorative animation; truthful alerts |
| PhoneFlow hosting (iphone-remote) | Agency / device operations | device state, efficient bulk management, speed, error recovery | restrained; meaningful device success/pending and stable panels |
| ALTR Management / Services / Media | Business operations | clear client and project data, accessible forms, predictable workflow | mostly low-motion; limited confirmations |
| RESIDUE | Intelligence / analytical workspace | legible dense data, traceable evidence, stable navigation, privacy | precise, minimal, purposeful transitions; no distracting backgrounds |
| GoSip | Consumer membership / coffee experience | clear credit balance, redemption, familiar mobile touch patterns | moderate; tasteful brand and onboarding effects; confirmed redemptions only |
| mèl / Off a Bean | Brand / editorial consumer surfaces | imagery, identity, clear paths to products or offers | more expressive in non-critical areas; never delay core actions |

## 5. Trigger scope and token efficiency

- **No UI impact:** do not load this protocol or run visual tests for ordinary backend, schema, infrastructure, docs-only, or pure test refactors. If backend work changes user-visible errors, latency, state contracts, authentication, permissions or workflow, review that relevant UX behavior without full unrelated screenshot audits.
- **Small UI patch:** read this protocol plus relevant project guidance, inspect the changed component and target state. Use focused tests and preview.
- **New screen/component or flow:** review applicability of all MUSTs, the project design system and relevant motion patterns; exercise representative states and viewport(s).
- **Cross-project design system / critical flow:** plan broader verification and regression tests; inspect design-token consumers, input modes, themes and affected products.
- Read changed paths/diffs first; prefer deterministic tests before expensive visual/model reviews. Reuse current verified evidence when the UI did not change. No repeated essay-length compliance reporting.

See `UI_UX_QA.md` for the acceptance checklist, severity levels and report format. Record meaningful deviations in the repo's `docs/design/EXCEPTIONS.md` (create on first exception): project, rule ID, reason, alternative, impact/risk, decision owner, review/expiry date.
