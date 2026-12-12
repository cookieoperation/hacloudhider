(function () {
  "use strict";

  let now = Date.now();

  function queryAllShadow(selector, root = document) {
    let elements = Array.from(root.querySelectorAll(selector));

    const hosts = root.querySelectorAll("*");
    for (const host of hosts) {
      if (host.shadowRoot) {
        elements = elements.concat(queryAllShadow(selector, host.shadowRoot));
      }
    }
    return elements;
  }

  function hideCloudElement() {
    // Match current 2026.12+ list components, links, and legacy elements
    const selectors = [
      'a[href="/config/cloud"]',
      "ha-list-nav",
      "ha-list-item-base",
      "ha-list-item-button",
      "ha-md-list-item",
      "ha-list-item",
    ].join(", ");

    const items = queryAllShadow(selectors, document.body);

    for (const item of items) {
      const isCloudHref = item.getAttribute("href") === "/config/cloud";
      const text = item.textContent || "";
      const isCloudText =
        text.includes("Home Assistant Link") ||
        text.includes("Home Assistant Cloud");

      if (isCloudHref || isCloudText) {
        // Hide the row container if the <a> tag is wrapped inside a list item
        const target =
          item.closest("ha-list-nav, ha-list-item-base, li") || item;

        if (target && target.style.display !== "none") {
          target.style.display = "none";
          const took = Date.now() - now;
          console.log(`HA Link/Cloud hidden! (took ${took} ms)`);
          return true;
        }
      }
    }
    return false;
  }

  function tryHideRepeatedly() {
    now = Date.now();
    [0, 10, 30, 50, 100, 200, 500, 1500].forEach((delay) => {
      setTimeout(hideCloudElement, delay);
    });
  }

  // Initial hide attempts
  tryHideRepeatedly();

  // Route change detection
  let currentPath = window.location.pathname;

  function checkForNavigation() {
    const newPath = window.location.pathname;
    if (newPath !== currentPath) {
      currentPath = newPath;
      tryHideRepeatedly();
    }
  }

  setInterval(checkForNavigation, 300);

  // Listen for HA-specific navigation events
  ["popstate", "click", "location-changed"].forEach((event) => {
    document.addEventListener(event, tryHideRepeatedly, true);
  });

  // Monitor for sidebar opening
  const sidebarObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "opened" &&
        mutation.target.tagName === "HA-DRAWER" &&
        mutation.target.getAttribute("opened") === "true"
      ) {
        tryHideRepeatedly();
      }
    }
  });

  sidebarObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["opened"],
    subtree: true,
  });
})();
