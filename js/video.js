/* Lost Pet Kit - "Watch how it works" video pop-up (stays on the site) */
(function () {
  var link = document.querySelector("[data-video]");
  if (!link) return;
  var src = link.getAttribute("data-video"), modal = null, lastFocus = null;
  function open(e) {
    e.preventDefault(); lastFocus = document.activeElement;
    modal = document.createElement("div");
    modal.className = "video-modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "How Lost Pet Kit works video");
    modal.innerHTML = '<div class="video-box"><button class="video-close" aria-label="Close video">&times;</button>' +
      '<div class="video-frame"><video src="' + src + '" poster="video/how-it-works-poster.jpg" controls autoplay playsinline preload="auto" title="How Lost Pet Kit works"></video></div></div>';
    document.body.appendChild(modal); document.body.style.overflow = "hidden";
    modal.querySelector(".video-close").focus();
    modal.addEventListener("click", function (ev) { if (ev.target === modal || ev.target.closest(".video-close")) close(); });
  }
  function close() {
    if (!modal) return; var v = modal.querySelector("video"); if (v) v.pause(); modal.remove(); modal = null; document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  link.addEventListener("click", open);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
