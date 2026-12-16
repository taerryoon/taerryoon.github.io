const pdfLibrary = "https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/";

async function initialize(viewer) {
  const stage = viewer.querySelector(".presentation-stage");
  const controls = viewer.querySelector(".presentation-controls");
  const canvas = stage.querySelector("canvas");
  const status = viewer.querySelector(".presentation-status");
  const counter = controls.querySelector("output");
  const previous = controls.querySelector("[data-previous]");
  const next = controls.querySelector("[data-next]");
  const expand = controls.querySelector("[data-expand]");
  const dialog = viewer.nextElementSibling;
  let documentSlides;
  let current = 1;
  let request = 0;
  let touchStart;

  const expanded = () => document.fullscreenElement === viewer || dialog.open;

  function updateControls() {
    counter.value = documentSlides ? current + " / " + documentSlides.numPages : "";
    previous.disabled = current <= 1;
    next.disabled = !documentSlides || current >= documentSlides.numPages;
    const action = expanded() ? "Exit full screen" : "Enter full screen";
    expand.setAttribute("aria-label", action);
    expand.title = action;
  }

  async function draw() {
    if (!documentSlides) return;
    const frame = ++request;
    try {
      const slide = await documentSlides.getPage(current);
      if (frame !== request) return;
      const natural = slide.getViewport({ scale: 1 });
      const fit = stage.clientWidth / natural.width;
      const screenFit = expanded() ? Math.min(fit, stage.clientHeight / natural.height) : fit;
      const scale = Math.max(0.1, screenFit) * Math.min(devicePixelRatio || 1, 3);
      const viewport = slide.getViewport({ scale });
      const buffer = document.createElement("canvas");
      buffer.width = Math.ceil(viewport.width);
      buffer.height = Math.ceil(viewport.height);
      await slide.render({ canvas: buffer, viewport }).promise;
      if (frame !== request) return;
      canvas.width = buffer.width;
      canvas.height = buffer.height;
      canvas.getContext("2d").drawImage(buffer, 0, 0);
      canvas.setAttribute("aria-label", "Slide " + current + " of " + documentSlides.numPages);
      canvas.hidden = false;
      controls.hidden = false;
      status.hidden = true;
      updateControls();
    } catch {
      if (frame !== request) return;
      canvas.hidden = true;
      status.textContent = "This slide could not be displayed.";
      status.hidden = false;
      updateControls();
    }
  }

  function step(offset) {
    const slide = current + offset;
    if (!documentSlides || slide < 1 || slide > documentSlides.numPages) return;
    current = slide;
    updateControls();
    draw();
  }

  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  viewer.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  });
  stage.addEventListener("pointerdown", event => {
    touchStart = event.pointerType === "touch" && event.isPrimary
      ? { x: event.clientX, y: event.clientY, id: event.pointerId }
      : null;
  });
  stage.addEventListener("pointercancel", () => { touchStart = null; });
  stage.addEventListener("pointerup", event => {
    if (touchStart?.id !== event.pointerId) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });

  expand.addEventListener("click", async () => {
    if (document.fullscreenElement === viewer) {
      await document.exitFullscreen();
      return;
    }
    if (dialog.open) {
      dialog.close();
      return;
    }
    try {
      await viewer.requestFullscreen();
    } catch {
      dialog.append(viewer);
      dialog.showModal();
      expand.focus();
      updateControls();
      draw();
    }
  });
  dialog.addEventListener("close", () => {
    dialog.before(viewer);
    expand.focus();
    updateControls();
    draw();
  });
  document.addEventListener("fullscreenchange", () => {
    updateControls();
    draw();
  });

  try {
    const pdfjs = await import(pdfLibrary + "pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = pdfLibrary + "pdf.worker.min.mjs";
    documentSlides = await pdfjs.getDocument({ url: viewer.dataset.pdf, isEvalSupported: false }).promise;
    await draw();
    let width = stage.clientWidth;
    new ResizeObserver(() => {
      if (width === stage.clientWidth) return;
      width = stage.clientWidth;
      draw();
    }).observe(stage);
  } catch {
    status.textContent = "The presentation could not be loaded. Please try refreshing the page.";
  }
}

document.querySelectorAll(".presentation[data-pdf]").forEach(initialize);
