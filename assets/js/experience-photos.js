(() => {
  const dialog = document.querySelector(".experience-lightbox");
  const imageSlot = dialog.querySelector(".experience-lightbox-image");
  let openedFrom;

  document.addEventListener("click", (event) => {
    const link = event.target.closest(".experience-photos a, .experience-inline-photo a");
    if (!link || typeof dialog.showModal !== "function" || event.defaultPrevented ||
        event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    const thumbnail = link.querySelector("img");
    const enlarged = new Image();
    enlarged.alt = thumbnail.alt;
    enlarged.src = link.href;
    imageSlot.replaceChildren(enlarged);
    openedFrom = link;
    dialog.showModal();
    event.preventDefault();
  });

  dialog.addEventListener("close", () => {
    openedFrom.focus();
  });
})();
