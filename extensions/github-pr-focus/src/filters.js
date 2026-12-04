(function exposeFilters(root, factory) {
  const filters = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = filters;
  } else {
    root.GitHubPrFocusFilters = filters;
  }
})(typeof globalThis === "undefined" ? this : globalThis, function createFilters() {
  "use strict";

  const FILE_CATEGORY_ORDER = Object.freeze([
    "artifacts",
    "tests",
    "config",
    "migrations",
  ]);

  const DEFAULT_CATEGORY_PATTERNS = Object.freeze({
    artifacts: Object.freeze([
      "**/*.md",
      "**/*.mdx",
      "**/*.adoc",
      "**/*.rst",
      "**/README*",
      "**/CHANGELOG*",
      "**/LICENSE*",
      "**/NOTICE*",
      "**/AUTHORS*",
      "**/CONTRIBUTORS*",
      "**/CODE_OF_CONDUCT*",
      "**/SECURITY*",
      "**/doc/**",
      "**/docs/**",
      "**/documentation/**",
      "**/artifacts/**",
      "**/__recordings__/**",
      "**/__snapshots__/**",
      "**/cassettes/**",
      "**/evidence/**",
      "**/fixture/**",
      "**/fixtures/**",
      "**/golden/**",
      "**/goldens/**",
      "**/recordings/**",
      "**/reports/**",
      "**/results/**",
      "**/snapshots/**",
      "**/test-artifacts/**",
      "**/test-data/**",
      "**/testdata/**",
      "**/coverage/**",
      "**/dist/**",
      "**/generated/**",
      "**/vendor/**",
      "**/*.generated.*",
      "**/*.gen.*",
      "**/*.golden",
      "**/*.snap",
      "**/*.map",
      "**/*.lcov",
      "**/*.sarif",
      "**/*.patch",
      "**/*.diff",
      "**/*.min.css",
      "**/*.min.js",
      "**/*.pb.go",
      "**/*.pb.js",
      "**/*.pb.ts",
      "**/*.lock",
      "**/bun.lockb",
      "**/go.sum",
      "**/go.work.sum",
      "**/package-lock.json",
      "**/pnpm-lock.yaml",
      "**/yarn.lock",
      "**/*.{png,jpg,jpeg,gif,webp,ico,pdf,zip,gz,tar,mp3,mp4,wav,webm}",
    ]),
    tests: Object.freeze([
      "**/__tests__/**",
      "**/__mocks__/**",
      "**/cypress/**",
      "**/e2e/**",
      "**/integration-tests/**",
      "**/integration_tests/**",
      "**/spec/**",
      "**/specs/**",
      "**/test/**",
      "**/tests/**",
      "**/*_test.go",
      "**/test_*.*",
      "**/*_test.py",
      "**/*_test.rb",
      "**/*_test.rs",
      "**/*_test.{c,cc,cpp,cxx,h,hpp}",
      "**/*_test.{dart,ex,exs,php,swift}",
      "**/test_*.py",
      "**/test_*.rb",
      "**/*_spec.rb",
      "**/*.test.*",
      "**/*.tests.*",
      "**/*.spec.*",
      "**/*Test.java",
      "**/*Test.kt",
      "**/*Test.php",
      "**/*Test.scala",
      "**/*Tests.cs",
      "**/*Tests.{java,kt,php,scala,swift}",
      "**/*.feature",
      "**/conftest.py",
      "**/pytest.ini",
      "**/jest.config.*",
      "**/vitest.config.*",
      "**/playwright.config.*",
      "**/cypress.config.*",
    ]),
    config: Object.freeze([
      "**/*.json",
      "**/*.jsonc",
      "**/*.yaml",
      "**/*.yml",
      "**/*.toml",
      "**/*.ini",
      "**/*.cfg",
      "**/*.conf",
      "**/*.properties",
      "**/*.xml",
      "**/*.env",
      "**/.env",
      "**/.env.*",
      "**/.editorconfig",
      "**/.gitattributes",
      "**/.gitignore",
      "**/.npmrc",
      "**/.nvmrc",
      "**/.prettierrc*",
      "**/.eslintrc*",
      "**/*.tf",
      "**/*.tfvars",
      "**/Dockerfile*",
      "**/.bazelrc",
      "**/*.gradle",
      "**/*.gradle.kts",
      "**/BUILD",
      "**/BUILD.bazel",
      "**/Cargo.toml",
      "**/Gemfile",
      "**/go.mod",
      "**/Makefile",
      "**/Pipfile",
      "**/Procfile",
      "**/WORKSPACE",
      "**/WORKSPACE.bazel",
      "**/requirements*.txt",
    ]),
    migrations: Object.freeze([
      "**/*.sql",
      "**/migration/**",
      "**/migrations/**",
      "**/db/migrate/**",
    ]),
  });

  const globCache = new Map();
  const sanitizedPatternsCache = new WeakMap();

  function normalizeFilePath(filePath) {
    if (typeof filePath !== "string") return "";

    const withoutQuery = filePath
      .split(/[?#]/, 1)[0]
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
    try {
      return decodeURIComponent(withoutQuery)
        .replaceAll("\\", "/")
        .replace(/^\/+|\/+$/g, "");
    } catch (_error) {
      return withoutQuery
        .replaceAll("\\", "/")
        .replace(/^\/+|\/+$/g, "");
    }
  }

  function normalizePattern(pattern) {
    return typeof pattern === "string"
      ? pattern.trim().replaceAll("\\", "/").replace(/^\/+/, "")
      : "";
  }

  function expandBraces(pattern) {
    const match = pattern.match(/\{([^{}]+)\}/);
    if (!match) return [pattern];

    return match[1].split(",").flatMap((choice) =>
      expandBraces(
        `${pattern.slice(0, match.index)}${choice.trim()}${pattern.slice(
          match.index + match[0].length,
        )}`,
      ),
    );
  }

  function globToRegExp(pattern) {
    let source = "^";
    for (let index = 0; index < pattern.length; index += 1) {
      const character = pattern[index];
      if (character === "*" && pattern[index + 1] === "*") {
        if (pattern[index + 2] === "/") {
          source += "(?:.*/)?";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else if (character === "*") {
        source += "[^/]*";
      } else if (character === "?") {
        source += "[^/]";
      } else {
        source += character.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
      }
    }
    return new RegExp(`${source}$`, "i");
  }

  function matchesNormalizedGlob(path, pattern) {
    let expressions = globCache.get(pattern);
    if (!expressions) {
      expressions = expandBraces(pattern).map(globToRegExp);
      globCache.set(pattern, expressions);
    }
    return expressions.some((expression) => expression.test(path));
  }

  function matchesGlob(filePath, pattern) {
    const path = normalizeFilePath(filePath);
    const glob = normalizePattern(pattern);
    return Boolean(path && glob) && matchesNormalizedGlob(path, glob);
  }

  function sanitizeCategoryPatterns(categoryPatterns) {
    if (categoryPatterns === DEFAULT_CATEGORY_PATTERNS) {
      return DEFAULT_CATEGORY_PATTERNS;
    }
    if (!categoryPatterns || typeof categoryPatterns !== "object") {
      return Object.fromEntries(
        FILE_CATEGORY_ORDER.map((category) => [
          category,
          [...DEFAULT_CATEGORY_PATTERNS[category]],
        ]),
      );
    }
    if (sanitizedPatternsCache.has(categoryPatterns)) {
      return sanitizedPatternsCache.get(categoryPatterns);
    }

    const sanitized = Object.fromEntries(
      FILE_CATEGORY_ORDER.map((category) => {
        const savedPatterns = categoryPatterns[category];
        if (!Array.isArray(savedPatterns)) {
          return [category, [...DEFAULT_CATEGORY_PATTERNS[category]]];
        }
        const patterns = savedPatterns
          .map(normalizePattern)
          .filter((pattern) => pattern && pattern.length <= 240);
        return [category, [...new Set(patterns)].slice(0, 120)];
      }),
    );
    sanitizedPatternsCache.set(categoryPatterns, sanitized);
    sanitizedPatternsCache.set(sanitized, sanitized);
    return sanitized;
  }

  function matchesCategory(filePath, category, categoryPatterns) {
    const patterns = categoryPatterns[category] || [];
    const path = normalizeFilePath(filePath);
    return Boolean(path) && patterns.some((pattern) => matchesNormalizedGlob(path, pattern));
  }

  function isTestArtifact(filePath, categoryPatterns = DEFAULT_CATEGORY_PATTERNS) {
    const patterns = sanitizeCategoryPatterns(categoryPatterns);
    return matchesCategory(filePath, "artifacts", patterns);
  }

  function isTestFile(filePath, categoryPatterns = DEFAULT_CATEGORY_PATTERNS) {
    return getFileCategory(filePath, categoryPatterns) === "tests";
  }

  function getFileCategory(filePath, categoryPatterns = DEFAULT_CATEGORY_PATTERNS) {
    const normalized = normalizeFilePath(filePath);
    if (!normalized) return "source";

    const patterns = sanitizeCategoryPatterns(categoryPatterns);
    for (const category of FILE_CATEGORY_ORDER) {
      if (matchesCategory(normalized, category, patterns)) return category;
    }
    return "source";
  }

  return {
    DEFAULT_CATEGORY_PATTERNS,
    FILE_CATEGORY_ORDER,
    getFileCategory,
    isTestArtifact,
    isTestFile,
    matchesGlob,
    normalizeFilePath,
    sanitizeCategoryPatterns,
  };
});
