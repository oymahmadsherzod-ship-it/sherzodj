# Constraints

Last reviewed: 2026-12-25 by project defaults

The project had no quality bar. These defaults apply until the owner changes them.

## Floor (always enforced, no setup required)

- No new suppression comments
- No unimplemented stubs
- No skipped tests without a reason
- No secrets in source
- This file does not get weakened to make a change pass

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at |
|-----------|------|-----------|---------|
| Languages | At least 211 languages | `python tests/test_page1_static.py` | task end |
| Accessibility | Zero axe violations on page 1 | `npx --yes @axe-core/cli@4.13.0 http://127.0.0.1:8765/index.html --exit` | task end |
| Browser behavior | Search, select, save, empty state, arrows | `python tests/test_page1_browser.py` | task end |

## Measured, not yet enforced

| Metric | Today | Direction |
|--------|-------|-----------|
| Page 1 language count | 224 | must not fall below 211 |
| Full UI translations | 13 languages | may grow |

## Exceptions

None.
