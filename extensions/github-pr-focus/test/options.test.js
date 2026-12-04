const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");

const extensionRoot = path.resolve(__dirname, "..");

function read(filePath) {
  return fs.readFileSync(path.join(extensionRoot, filePath), "utf8");
}

test("loads, edits, saves, and restores category mappings", () => {
  const dom = new JSDOM(read("src/options.html"), {
    runScripts: "outside-only",
    url: "https://extension.test/options.html",
  });
  const writes = [];
  const saved = {
    focusCategories: ["code"],
    categoryPatterns: {
      artifacts: ["**/*.md"],
      tests: ["qa/**"],
      config: ["**/*.toml"],
      migrations: ["db/**"],
    },
  };
  dom.window.chrome = {
    runtime: { lastError: null },
    storage: {
      sync: {
        get: (_defaults, callback) =>
          callback({ githubPrFocusSettings: saved }),
        set: (value, callback) => {
          writes.push(JSON.parse(JSON.stringify(value)));
          callback();
        },
      },
    },
  };

  vm.runInContext(read("src/filters.js"), dom.getInternalVMContext());
  vm.runInContext(read("src/options.js"), dom.getInternalVMContext());

  const artifactField = dom.window.document.querySelector(
    "[data-category='artifacts']",
  );
  assert.equal(artifactField.value, "**/*.md");

  artifactField.value = "**/*.md\n**/*.lock";
  artifactField.dispatchEvent(new dom.window.Event("input"));
  dom.window.document.querySelector("#category-rules").dispatchEvent(
    new dom.window.Event("submit", { cancelable: true }),
  );

  assert.deepEqual(writes.at(-1), {
    githubPrFocusSettings: {
      focusCategories: ["code"],
      categoryPatterns: {
        artifacts: ["**/*.md", "**/*.lock"],
        tests: ["qa/**"],
        config: ["**/*.toml"],
        migrations: ["db/**"],
      },
    },
  });
  assert.match(
    dom.window.document.querySelector("#status").textContent,
    /Saved/,
  );

  dom.window.document.querySelector("#restore-defaults").click();
  assert.match(artifactField.value, /\*\*\/\*\.md/);
  assert.match(
    dom.window.document.querySelector("#status").textContent,
    /save to apply/,
  );
  dom.window.close();
});
