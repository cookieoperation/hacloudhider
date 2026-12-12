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

  // Helper that walks up BOTH regular DOM parents AND ShadowRoot hosts
  function findRowContainer(el) {
    let curr = el;
    while (curr && curr !== document.body) {
      const tag = curr.tagName;
      if (
        tag === "HA-LIST-ITEM" ||
        tag === "HA-MD-LIST-ITEM" ||
        tag === "HA-LIST-ITEM-BASE" ||
        tag === "LI"
      ) {
        return curr;
      }

      if (curr.parentElement) {
        curr = curr.parentElement;
      } else {
        const root = curr.getRootNode();
        curr = root instanceof ShadowRoot ? root.host : null;
      }
    }
    return null;
  }

  function hideCloudElement() {
    // Match either the outer list item by text OR the inner link by href
    const items = queryAllShadow(
      'ha-list-item, ha-md-list-item, ha-list-item-base, a[href="/config/cloud"]',
      document.body
    );

    for (const item of items) {
      const href = item.getAttribute("href") || "";
      const text = item.textContent || "";

      const isCloud =
        href === "/config/cloud" ||
        href.endsWith("/config/cloud") ||
        text.includes("Home Assistant Link") ||
        text.includes("Home Assistant Cloud");

      if (isCloud) {
        const row = findRowContainer(item) || item;

        if (row && row.style.display !== "none") {
          row.style.setProperty("display", "none", "important");
          const took = Date.now() - now;
          console.log(`HA Link/Cloud full row hidden! (took ${took} ms)`, row);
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
