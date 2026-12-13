(() => {
  const storageKey = "terry-yoon-theme";
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const mobileLayout = window.matchMedia("(max-width: 54rem)");
  let preference;

  try {
    const savedTheme = localStorage.getItem(storageKey);
    if (savedTheme === "light" || savedTheme === "dark") preference = savedTheme;
  } catch {
    // The site still follows the system setting if storage is unavailable.
  }

  const currentTheme = () => preference ?? (systemTheme.matches ? "dark" : "light");
  root.dataset.theme = currentTheme();

  function preventPhotoInteraction(event) {
    if (event.target.matches?.('img[draggable="false"]')) event.preventDefault();
  }

  document.addEventListener("contextmenu", preventPhotoInteraction);
  document.addEventListener("dragstart", preventPhotoInteraction);

  document.addEventListener("DOMContentLoaded", () => {
    const themeButton = document.querySelector(".theme-toggle");
    const themeIcon = themeButton.querySelector("use");
    const iconSource = themeIcon.getAttribute("href").split("#")[0];
    const menuButton = document.querySelector(".menu-toggle");
    const nav = document.querySelector("#site-nav");

    function renderTheme() {
      const theme = currentTheme();
      root.dataset.theme = theme;
      themeIcon.setAttribute("href", iconSource + (theme === "dark" ? "#moon" : "#sun"));
      themeButton.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }

    themeButton.addEventListener("click", () => {
      preference = currentTheme() === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(storageKey, preference);
      } catch {
        // The current page can still switch themes.
      }
      renderTheme();
    });
    systemTheme.addEventListener("change", renderTheme);
    renderTheme();

    function setMenu(open) {
      nav.hidden = mobileLayout.matches && !open;
      menuButton.setAttribute("aria-expanded", String(mobileLayout.matches && open));
      menuButton.textContent = open ? "Close" : "Menu";
    }

    menuButton.addEventListener("click", () => setMenu(nav.hidden));
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !mobileLayout.matches || nav.hidden) return;
      setMenu(false);
      menuButton.focus();
    });
    mobileLayout.addEventListener("change", () => {
      const focusInNav = nav.contains(document.activeElement);
      const focusOnMenu = document.activeElement === menuButton;
      setMenu(false);
      if (mobileLayout.matches && focusInNav) menuButton.focus();
      if (!mobileLayout.matches && focusOnMenu) nav.querySelector("a").focus();
    });

    themeButton.hidden = false;
    menuButton.hidden = false;
    setMenu(false);
  });
})();
