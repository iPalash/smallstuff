const test = require("node:test");
const assert = require("node:assert/strict");

const {
  DEFAULT_CATEGORY_PATTERNS,
  getFileCategory,
  isTestArtifact,
  isTestFile,
  matchesGlob,
  normalizeFilePath,
  sanitizeCategoryPatterns,
} = require("../src/filters.js");

test("recognizes common test files and directories", () => {
  const testFiles = [
    "api/handler_test.go",
    "src/button.spec.tsx",
    "src/button.test.js",
    "tests/test_checkout.py",
    "packages/web/__tests__/header.tsx",
    "e2e/login-flow.ts",
    "scripts/test_candidate_bundle.sh",
    "mobile/session_test.dart",
    "lib/accountTest.php",
    "playwright.config.ts",
  ];

  for (const filePath of testFiles) {
    assert.equal(isTestFile(filePath), true, filePath);
  }
});

test("does not hide production files with test-like words", () => {
  const sourceFiles = [
    "src/testing-utils.ts",
    "src/contest.ts",
    "src/latest.py",
    "docs/testing-strategy.md",
    "docs/specs/architecture.md",
    "app/testimonials/page.tsx",
    "internal/specification/parser.go",
  ];

  for (const filePath of sourceFiles) {
    assert.equal(isTestFile(filePath), false, filePath);
  }
});

test("normalizes URL-encoded paths", () => {
  assert.equal(
    normalizeFilePath("/src/button%20group.test.tsx?diff=split#L20"),
    "src/button group.test.tsx",
  );
});

test("removes GitHub's bidirectional path markers", () => {
  assert.equal(
    normalizeFilePath("\u200etemplates/backend/tests/conftest.py\u200e"),
    "templates/backend/tests/conftest.py",
  );
});

test("splits config, migrations, and test artifacts from source code", () => {
  const categories = new Map([
    ["src/app.go", "source"],
    ["README.md", "artifacts"],
    ["backend/hld/candidate/BRIEF.md", "artifacts"],
    ["docs/specs/architecture.md", "artifacts"],
    ["packages/sdk/docs/example.go", "artifacts"],
    ["packages/sdk/README", "artifacts"],
    ["packages/web/package-lock.json", "artifacts"],
    ["dist/app.min.js", "artifacts"],
    ["assets/preview.png", "artifacts"],
    ["security/evidence/dns-snapshot.txt", "artifacts"],
    ["build/reports/junit.xml", "artifacts"],
    ["api/generated/events.pb.go", "artifacts"],
    ["audit/results/scan.sarif", "artifacts"],
    ["config/app.json", "config"],
    ["deploy/values.yaml", "config"],
    ["pyproject.toml", "config"],
    ["infra/main.tf", "config"],
    ["services/api/Dockerfile.dev", "config"],
    ["services/api/go.mod", "config"],
    ["android/build.gradle.kts", "config"],
    ["tools/BUILD.bazel", "config"],
    ["python/requirements-dev.txt", "config"],
    ["db/migrations/001_create_users.sql", "migrations"],
    ["db/migrations/002_backfill.ts", "migrations"],
    ["tests/parser_test.go", "tests"],
    ["tests/config.yaml", "tests"],
    ["tests/schema.sql", "tests"],
    ["tests/fixtures/user.json", "artifacts"],
    ["pkg/__snapshots__/output.snap", "artifacts"],
    ["testdata/golden-response.json", "artifacts"],
  ]);

  for (const [filePath, category] of categories) {
    assert.equal(getFileCategory(filePath), category, filePath);
  }
  assert.equal(isTestArtifact("tests/fixtures/user.json"), true);
  assert.equal(isTestFile("tests/fixtures/user.json"), false);
  assert.equal(isTestArtifact("snapshots/card.snap"), true);
});

test("supports editable glob mappings with deterministic precedence", () => {
  const custom = sanitizeCategoryPatterns({
    artifacts: [],
    tests: ["qa/**", "**/*.check.*"],
    config: ["**/*.md", "settings/**"],
    migrations: ["database/**"],
  });

  assert.equal(getFileCategory("README.md", custom), "config");
  assert.equal(getFileCategory("qa/settings/app.yml", custom), "tests");
  assert.equal(getFileCategory("database/backfill.ts", custom), "migrations");
  assert.equal(getFileCategory("src/app.ts", custom), "source");
});

test("matches root, nested, wildcard, and brace globs", () => {
  assert.equal(matchesGlob("README.md", "**/*.md"), true);
  assert.equal(matchesGlob("docs/guide.md", "**/*.md"), true);
  assert.equal(matchesGlob("assets/logo.webp", "**/*.{png,jpg,webp}"), true);
  assert.equal(matchesGlob("src/nested/app.ts", "src/*.ts"), false);
  assert.equal(matchesGlob("src/app.ts", "src/???.ts"), true);
});

test("sanitizes saved rules while preserving intentional empty categories", () => {
  const patterns = sanitizeCategoryPatterns({
    artifacts: [],
    tests: [" tests/** ", "tests/**", ""],
  });

  assert.deepEqual(patterns.artifacts, []);
  assert.deepEqual(patterns.tests, ["tests/**"]);
  assert.deepEqual(patterns.config, [...DEFAULT_CATEGORY_PATTERNS.config]);
  assert.deepEqual(
    patterns.migrations,
    [...DEFAULT_CATEGORY_PATTERNS.migrations],
  );
});
