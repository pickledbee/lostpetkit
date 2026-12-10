/* Lost Pet Kit - free website widget for shelters, vets, groomers and rescues.
   Usage: <div id="lostpetkit-widget"></div><script src="https://YOUR-SITE/widget.js" async></script> */
(function () {
  var s = document.currentScript || (function () { var a = document.getElementsByTagName("script"); return a[a.length - 1]; })();
  var base = s.src.replace(/\/widget\.js.*$/, "");
  var host = location.hostname || "";
  function mount() {
    var el = document.getElementById("lostpetkit-widget");
    if (!el) { el = document.createElement("div"); s.parentNode.insertBefore(el, s); }
    el.innerHTML =
      '<div style="font-family:Helvetica,Arial,sans-serif;max-width:380px;border:2px solid #2A9D8F;background:#E8F6F3;border-radius:14px;padding:18px;text-align:center;box-sizing:border-box">' +
      '<div style="font-size:21px;font-weight:800;color:#1F3A5F;margin:0 0 6px">Is your pet missing?</div>' +
      '<div style="font-size:15px;color:#1d2731;margin:0 0 14px">Create a complete emergency kit in 60 seconds.</div>' +
      '<a href="' + base + '/lost.html?ref=' + encodeURIComponent(host) + '" target="_blank" rel="noopener" style="display:block;background:#E76F51;color:#fff;text-decoration:none;font-weight:800;padding:13px 10px;border-radius:10px;font-size:16px">Create My Free Lost Pet Kit</a>' +
      '<a href="' + base + '/found.html?ref=' + encodeURIComponent(host) + '" target="_blank" rel="noopener" style="display:block;color:#21857a;font-weight:700;margin-top:10px;font-size:14px">Found a pet? Get a free found-pet kit</a>' +
      '<div style="font-size:12px;color:#5C6670;margin-top:10px">No fees. No account. Just help bringing them home.<br>Powered by Lost Pet Kit</div></div>';
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
