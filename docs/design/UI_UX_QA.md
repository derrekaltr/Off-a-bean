# ALTR UI/UX QA checklist

**Protocol version:** 1.0 (see `UI_UX_PROTOCOL.md`)

For every changed UI flow, report Pass / Fail / N/A / Blocked; choose only applicable checks. N/A requires no long explanations unless ambiguous. New violations of mandatory rules are release blockers (existing unrelated violations go into a backlog, not a forced redesign).

- [ ] Primary task is understandable, controls and copy useful and aligned to project brand.
- [ ] Existing functionality, states, navigation/back behavior, and permissions preserved.
- [ ] Status feedback appears promptly; pending, server success, errors and retries are truthful; rapid clicks do not produce unintended duplicates.
- [ ] Main controls have usable hit areas and spacing; actions prioritized without hiding necessities.
- [ ] Keyboard/assistive technology basics, contrast, semantic labels, focus, and status accessible.
- [ ] True modal focus containment, inert background, Escape/dismissal, return focus checked if applicable.
- [ ] Motion is purposeful, brief, interruptible and not excessive for frequent interactions; reduced-motion preference works.
- [ ] Rendered page(s) checked at representative desktop/mobile widths and supported themes where relevant; no inadvertent clipping, overflow, overlap, or focus obscuring. Include narrow/zoom and long-text cases where pertinent.
- [ ] Realistic empty/loading/error/permission states and representative data checked, not just a pristine mock.
- [ ] Performance tested proportionately; regression investigated; measured lab versus field metric explicitly labeled.
- [ ] Optional patterns missing are not failures. Existing out-of-scope debt identified separately; meaningful exceptions documented.
- [ ] Screenshot/trace evidence sanitized or withheld if it contains client data, credentials or personal information; never upload them to external tools without authorization.

## Suggested technical checks (choose existing tools first)

- Existing typecheck, lint, unit and integration tests. Prefer native accessible components and established libraries.
- Browser interaction tests (for example, Playwright if already configured): keyboard navigation and modal focus; touch viewport; slow/failing request; duplicate submissions; delayed/out-of-order response; success/failure states; reduced-motion emulation; relevant layout snapshots. Test stability without relying on hard-coded sleeps.
- Accessibility scan (e.g. axe if available) plus manual verification of keyboard/accessibility tree and contrast. Automated scans are not complete accessibility certification.
- Visual regression where an intentional baseline already exists; require review for baseline changes. Inspect dynamic motion with a short trace/recording when needed, not a single static screenshot alone.
- Performance: use local trace or existing monitoring to detect major regressions; compare representative hardware/device and unchanged baseline. Field INP only when actual field observations exist.
- If a testing dependency/harness doesn't exist, propose the smallest practical addition. Manual checks are acceptable if clearly labeled; do not falsely report automated coverage.

## Review severity

- **Blocker:** new broken primary workflow, misleading success/financial or security state, severe accessibility/focus issue, unsafe unintended operation, major unusable responsive regression. Stop and fix; escalate blocked verification.
- **Major:** material usability or performance regression, important incorrect states, preventable interaction problems. Fix before merging when introduced by this diff.
- **Minor:** polish or consistency issue with minimal functional impact. Improve in scope or backlog.
- **Suggestion:** optional animation, refactor or aesthetic preference. Never block solely on this basis.

## Report format

```text
ALTR UX CHECK | protocol version:
Scope/profile:
Changed flows:
Applicable MUST checks: [pass/fail/blocked summary]
Relevant SHOULD/MAY patterns used or intentionally omitted:
Rendered evidence / automated checks:
Unverified items:
Exceptions / out-of-scope findings:
Merge recommendation:
```

Exception record (only for meaningful deviations, not every omitted optional effect): project, rule ID, reason, alternative, impact/risk, decision owner, review/expiry date. No exception may misrepresent a result or override higher-priority security, safety or applicable requirements.
