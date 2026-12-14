// Polyfill condicional únicamente si el navegador no soporta Popover API nativo
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
}

(function initNavigation() {
  const header = document.getElementById("site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  if (!header || !inner || !menu) return;

  let prevCollapsedWidth = header.getBoundingClientRect().width;

  function updateNavLayout(forceMeasure = false) {
    const isCurrentlyWide = header.classList.contains("is-wide");
    const currentWidth = header.getBoundingClientRect().width;

    // Mientras está colapsado, solo re-medir si el header creció (evita layout thrash)
    if (!forceMeasure && !isCurrentlyWide && currentWidth <= prevCollapsedWidth) {
      return;
    }

    const wasPopoverOpen =
      !isCurrentlyWide &&
      typeof menu.matches === "function" &&
      menu.matches(":popover-open");

    header.classList.add("is-measuring");
    header.classList.add("is-wide");
    menu.removeAttribute("popover");

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

    if (!fitsInline) {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      prevCollapsedWidth = currentWidth;
      if (wasPopoverOpen && typeof menu.showPopover === "function") {
        try {
          menu.showPopover();
        } catch {
          // Ignorar si no está conectado o no soportado
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  }

  // Cerrar el popover al navegar a un ancla en diseño angosto
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    if (!header.classList.contains("is-wide") && typeof menu.hidePopover === "function") {
      try {
        menu.hidePopover();
      } catch {
        // Ignorar si ya está cerrado
      }
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => updateNavLayout(false));
    ro.observe(header);
    ro.observe(menu);
  }

  updateNavLayout(true);

  // Scrollspy accesible para indicar sección activa en navegación
  const navLinks = Array.from(menu.querySelectorAll("a[href^='#']"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if (typeof IntersectionObserver !== "undefined" && sections.length > 0) {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length === 0) return;
        const activeId = `#${visible[0].target.id}`;
        navLinks.forEach((link) => {
          if (link.getAttribute("href") === activeId) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0.1, 0.5] }
    );
    sections.forEach((sec) => io.observe(sec));
  }
})();
