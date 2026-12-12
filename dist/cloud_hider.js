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
    const candidates = queryAllShadow(
      'a[href="/config/cloud"], ha-list-item-button, ha-list-nav, ha-list-item-base, ha-md-list-item, ha-list-item',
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
        // Walk up through parents & shadow hosts until we find the full row container
        // (the container that includes the leading icon, without swallowing the whole card)
        let target = item;
        let current = item;

        for (let i = 0; i < 6; i++) {
          const parent =
            current.parentElement ||
            (current.getRootNode() instanceof ShadowRoot
              ? current.getRootNode().host
              : null);

          if (!parent || parent === document.body) break;

          // Stop if parent is the card or full list containing other settings items
          const parentText = parent.textContent || "";
          if (
            parentText.includes("Devices & services") ||
            parent.tagName === "HA-CARD" ||
            parent.tagName === "HA-NAVIGATION-LIST"
          ) {
            break;
          }

          target = parent;
          current = parent;
        }

        if (target && target.style.display !== "none") {
          target.style.setProperty("display", "none", "important");
          const took = Date.now() - now;
          console.log(`HA Link/Cloud hidden! (took ${took} ms)`, target);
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

