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
