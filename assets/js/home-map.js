const map = document.querySelector(".home-map");
const reference = document.querySelector("#home-map-reference");
const textRange = document.createRange();
textRange.selectNodeContents(reference);

function alignMapToText() {
  const lines = [...textRange.getClientRects()].filter(rect => rect.width > 0);
  if (!lines.length) return;

  const longest = lines.reduce((widest, line) => line.width > widest.width ? line : widest);
  const left = lines[0].left;
  map.style.setProperty("--map-left", `${left - map.getBoundingClientRect().left}px`);
  map.style.setProperty("--map-width", `${longest.right - left}px`);
}

alignMapToText();
const layoutObserver = new ResizeObserver(alignMapToText);
layoutObserver.observe(reference);
window.addEventListener("resize", alignMapToText);
document.fonts.ready.then(alignMapToText);

const markers = [...document.querySelectorAll(".home-map-city button")];

for (const marker of markers) {
  marker.addEventListener("focus", () => marker.parentElement.removeAttribute("data-dismissed"));
  marker.addEventListener("pointerenter", () => marker.parentElement.removeAttribute("data-dismissed"));
  marker.addEventListener("click", () => {
    const open = marker.getAttribute("aria-expanded") !== "true";
    for (const other of markers) other.setAttribute("aria-expanded", "false");
    marker.parentElement.removeAttribute("data-dismissed");
    marker.setAttribute("aria-expanded", String(open));
  });
}

document.addEventListener("click", event => {
  if (markers.includes(event.target)) return;
  for (const marker of markers) marker.setAttribute("aria-expanded", "false");
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  for (const marker of markers) {
    marker.setAttribute("aria-expanded", "false");
    marker.parentElement.setAttribute("data-dismissed", "");
  }
});
