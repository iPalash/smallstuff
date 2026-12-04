# GitHub PR Focus

A small Chrome extension that adds focusable change categories to a GitHub pull
request's **Files changed** page. Selections are stored with Chrome sync and
continue to work as GitHub loads more files or navigates without a full page
refresh.

The pull-request header replaces GitHub's combined line total with a breakdown
for **Code**, **Comments**, **Tests**, **Config**, **Migrations**, and
**Artifacts**. The defaults treat Markdown and documentation, lockfiles,
generated output, snapshots, fixtures, recordings, and media as Artifacts.
Common structured formats and infrastructure files count as Config; SQL and
migration directories count as Migrations. A category excluded by the active
filters is muted and struck through. An **Other** category appears only if
GitHub has not yet loaded enough file metadata to classify every changed line.

Click one or more categories to compose a focused view, such as **Code +
Config**. Click selected categories again to remove them; clearing the final
selection returns to the full diff. GitHub's gear menu is left unchanged.

Whitespace-only changes are hidden by default. When a pull-request diff opens,
the extension preserves the existing URL options and enables GitHub's native
`w=1` diff mode if it is not already active.

The extension supports both GitHub's current `/changes` interface and the
legacy `/files` interface.

## Category rules

Click the extension's toolbar icon to open its category-rule editor. Each file
category accepts one glob per line. Rules are evaluated in this order:
Artifacts, Tests, Config, Migrations, then Code as the fallback. This makes
overlaps deterministic while allowing any default—including `**/*.md`—to be
removed or reassigned.

Rules support `**` across directories, `*` within one directory, `?` for one
character, and brace choices such as `**/*.{png,jpg,webp}`. Saved changes use
Chrome Sync and update open pull-request tabs automatically.

## Install

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this `github-pr-focus` directory.
5. Open a pull request and choose **Files changed**.

Reload an already-open GitHub tab once after installing the extension.

## Default mapping

The extension recognizes common conventions including `tests/`, `test/`,
`__tests__/`, `spec/`, `e2e/`, Cypress, `*_test.go`, `test_*.*`,
`*.test.tsx`, `*.spec.js`, and popular test-runner config files. Artifacts take
precedence over Tests, so fixtures, snapshots, evidence, reports, docs,
lockfiles, and generated outputs remain separately reviewable. The options page
exposes the complete default list and can restore it at any time.

## Development

The extension has no runtime dependencies or build step. To run its tests:

```bash
npm install
npm test
```
