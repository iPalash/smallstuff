(function initializeOptions() {
  "use strict";

  const filters = globalThis.GitHubPrFocusFilters;
  if (!filters) return;

  const STORAGE_KEY = "githubPrFocusSettings";
  const form = document.querySelector("#category-rules");
  const status = document.querySelector("#status");
  const fields = new Map(
    [...document.querySelectorAll("textarea[data-category]")].map((field) => [
      field.dataset.category,
      field,
    ]),
  );

  function patternsFromField(field) {
    return field.value
      .split("\n")
      .map((pattern) => pattern.trim())
      .filter(Boolean);
  }

  function updateCount(category) {
    const count = patternsFromField(fields.get(category)).length;
    document.querySelector(`[data-count-for='${category}']`).textContent =
      `${count} ${count === 1 ? "rule" : "rules"}`;
  }

  function renderPatterns(categoryPatterns) {
    const patterns = filters.sanitizeCategoryPatterns(categoryPatterns);
    for (const category of filters.FILE_CATEGORY_ORDER) {
      fields.get(category).value = patterns[category].join("\n");
      updateCount(category);
    }
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? "var(--red)" : "var(--green)";
  }

  function readPatterns() {
    return filters.sanitizeCategoryPatterns(
      Object.fromEntries(
        filters.FILE_CATEGORY_ORDER.map((category) => [
          category,
          patternsFromField(fields.get(category)),
        ]),
      ),
    );
  }

  function loadSettings() {
    chrome.storage.sync.get({ [STORAGE_KEY]: {} }, (stored) => {
      if (chrome.runtime.lastError) {
        setStatus(chrome.runtime.lastError.message, true);
        return;
      }
      renderPatterns(stored[STORAGE_KEY]?.categoryPatterns);
    });
  }

  for (const [category, field] of fields) {
    field.addEventListener("input", () => {
      updateCount(category);
      setStatus("Unsaved changes");
    });
  }

  document.querySelector("#restore-defaults").addEventListener("click", () => {
    renderPatterns(filters.DEFAULT_CATEGORY_PATTERNS);
    setStatus("Defaults restored locally — save to apply");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    chrome.storage.sync.get({ [STORAGE_KEY]: {} }, (stored) => {
      if (chrome.runtime.lastError) {
        setStatus(chrome.runtime.lastError.message, true);
        return;
      }
      const settings = {
        ...(stored[STORAGE_KEY] || {}),
        categoryPatterns: readPatterns(),
      };
      chrome.storage.sync.set({ [STORAGE_KEY]: settings }, () => {
        if (chrome.runtime.lastError) {
          setStatus(chrome.runtime.lastError.message, true);
          return;
        }
        setStatus("Saved — open pull requests update automatically");
      });
    });
  });

  loadSettings();
})();
