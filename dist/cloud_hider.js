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
    // 1. Search for the link or text element inside shadow roots
    const candidates = queryAllShadow(
      'a[href="/config/cloud"], ha-list-nav, ha-list-item-base, ha-list-item-button, ha-md-list-item, ha-list-item, [role="listitem"], [role="button"]',
      document.body
    );

    for (const item of candidates) {
      const href = item.getAttribute("href") || "";
      const text = item.textContent || "";

      const isCloud =
        href === "/config/cloud" ||
        href.endsWith("/config/cloud") ||
        text.includes("Home Assistant Link") ||
        text.includes("Home Assistant Cloud");

      if (isCloud) {
        // Walk up through shadow boundaries if needed to find the full row container
        let row = item.closest(
          'a[href="/config/cloud"], ha-list-nav, ha-list-item-base, ha-md-list-item, ha-list-item, [role="listitem"], li'
        );

        // If the matched element is inside a shadow root (e.g. a button inside ha-list-nav),
        // grab the custom element host so its leading icon slot is also hidden
        if (!row) {
          const rootNode = item.getRootNode();
          if (rootNode instanceof ShadowRoot && rootNode.host) {
            row = rootNode.host;
          } else {
            row = item;
          }
        }

        // Also check if row itself sits inside an outer list-item host
        const outerRoot = row.getRootNode();
        if (
          outerRoot instanceof ShadowRoot &&
          outerRoot.host &&
          outerRoot.host.tagName.startsWith("HA-LIST")
        ) {
          row = outerRoot.host;
        }

        if (row && row.style.display !== "none") {
          row.style.setProperty("display", "none", "important");
          const took = Date.now() - now;
          console.log(`HA Link/Cloud row hidden! (took ${took} ms)`, row);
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
