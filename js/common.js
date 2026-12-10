/* Lost Pet Kit - shared helpers (no outside libraries needed) */
(function () {
  var C = window.LPK_CONFIG || {};
  var LPK = {};

  LPK.cfg = C;
  LPK.apiReady = function () { return !!C.API_URL && C.API_URL.indexOf("http") === 0; };

  /* Base path: works on username.github.io/lostpetkit and on a custom domain */
  LPK.base = function () {
    if (location.hostname.endsWith("github.io")) {
      var seg = location.pathname.split("/")[1];
      return seg ? "/" + seg : "";
    }
    return "";
  };
  LPK.siteUrl = function () { return location.origin + LPK.base(); };
  LPK.displayDomain = function () {
    if (C.DISPLAY_DOMAIN) return C.DISPLAY_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return (location.host + LPK.base()) || "LostPetKit.com";
  };
  LPK.petUrl = function (slug) { return LPK.siteUrl() + "/" + slug; };
  LPK.petAddress = function (slug) { return LPK.displayDomain() + "/" + slug; };

  LPK.$ = function (s, el) { return (el || document).querySelector(s); };
  LPK.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  LPK.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  LPK.param = function (k) { return new URLSearchParams(location.search).get(k); };

  /* Safe local storage (some browsers block it) */
  LPK.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* Talk to the Apps Script backend */
  LPK.api = function (action, data) {
    if (!LPK.apiReady()) return Promise.reject(new Error("not-configured"));
    var payload = Object.assign({ action: action }, data || {});
    return fetch(C.API_URL, { method: "POST", body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || j.ok === false) throw new Error((j && j.error) || "Something went wrong."); return j; });
  };
  LPK.apiGet = function (params) {
    if (!LPK.apiReady()) return Promise.reject(new Error("not-configured"));
    var q = new URLSearchParams(params).toString();
    return fetch(C.API_URL + "?" + q).then(function (r) { return r.json(); })
      .then(function (j) { if (!j || j.ok === false) throw new Error((j && j.error) || "Not found."); return j; });
  };

  /* Anonymous id for this browser (used so one visitor can only report a listing once) */
  LPK.visitorId = function () {
    var id = LPK.store.get("lpk_vid");
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); LPK.store.set("lpk_vid", id); }
    return id;
  };

  LPK.copy = function (text, btn) {
    var done = function () { if (btn) { var t = btn.textContent; btn.textContent = "Copied!"; setTimeout(function () { btn.textContent = t; }, 1600); } };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove(); done(); }
  };

  LPK.download = function (blobOrUrl, name) {
    var url = typeof blobOrUrl === "string" ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    var a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    if (typeof blobOrUrl !== "string") setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  LPK.fileName = function (s) { return String(s || "pet").replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-") || "pet"; };

  /* Load a photo file, redraw it (this removes hidden GPS/location data), and shrink it */
  LPK.loadPhoto = function (file, maxSide) {
    maxSide = maxSide || 1400;
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error("Please choose a photo file."));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = function () { rej(new Error("That photo couldn't be opened. Try a JPG or PNG.")); };
      img.src = url;
    });
  };
  LPK.img = function (src) {
    return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = rej; i.src = src; });
  };
  LPK.shrinkDataUrl = function (dataUrl, maxSide, q) {
    return LPK.img(dataUrl).then(function (img) {
      var s = Math.min(1, maxSide / Math.max(img.width, img.height));
      var c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", q || 0.82);
    });
  };

  /* Word-wrap text on a canvas. Returns the y after the last line. */
  LPK.wrap = function (ctx, text, x, y, maxW, lineH, maxLines, align) {
    var words = String(text || "").split(/\s+/), line = "", lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; } else line = test;
    }
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "..."; }
    ctx.textAlign = align || "left";
    lines.forEach(function (l, n) { ctx.fillText(l, x, y + n * lineH); });
    return y + lines.length * lineH;
  };
  /* Largest font size (px) that fits text on one line */
  LPK.fit = function (ctx, text, maxW, start, min, weight) {
    var s = start; weight = weight || "800";
    do { ctx.font = weight + " " + s + "px Helvetica, Arial, sans-serif"; if (ctx.measureText(text).width <= maxW) break; s -= 2; } while (s > min);
    return s;
  };

  /* ---------- Tiny PDF maker: each page is one JPEG image (no libraries) ---------- */
  LPK.pdf = function (pages) {
    // pages: [{canvas, w, h}] where w,h are page size in points (612x792 = US Letter)
    var enc = new TextEncoder();
    var parts = [], offsets = [], len = 0;
    function add(x) { var b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; }
    function obj(n, body) { offsets[n] = len; add(n + " 0 obj\n"); body(); add("\nendobj\n"); }
    var n = pages.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + " 0 R");
    add("%PDF-1.4\n%âãÏÓ\n");
    obj(1, function () { add("<< /Type /Catalog /Pages 2 0 R >>"); });
    obj(2, function () { add("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>"); });
    pages.forEach(function (p, i) {
      var pid = 3 + i * 3, cid = pid + 1, iid = pid + 2;
      var b64 = p.canvas.toDataURL("image/jpeg", p.quality || 0.9).split(",")[1];
      var bin = atob(b64), jpg = new Uint8Array(bin.length);
      for (var k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
      var cs = "q " + p.w + " 0 0 " + p.h + " 0 0 cm /Im" + i + " Do Q";
      obj(pid, function () { add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + p.w + " " + p.h + "] /Resources << /XObject << /Im" + i + " " + iid + " 0 R >> >> /Contents " + cid + " 0 R >>"); });
      obj(cid, function () { add("<< /Length " + cs.length + " >>\nstream\n" + cs + "\nendstream"); });
      obj(iid, function () {
        add("<< /Type /XObject /Subtype /Image /Width " + p.canvas.width + " /Height " + p.canvas.height +
          " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>\nstream\n");
        add(jpg); add("\nendstream");
      });
    });
    var xref = len, total = 3 + n * 3;
    var x = "xref\n0 " + total + "\n0000000000 65535 f \n";
    for (var j = 1; j < total; j++) x += String(offsets[j]).padStart(10, "0") + " 00000 n \n";
    add(x + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    return new Blob(parts, { type: "application/pdf" });
  };

  /* Map search links: no API, no key, always current */
  LPK.mapLink = function (what, zip) {
    return "https://www.google.com/maps/search/" + encodeURIComponent(what + " near " + (zip || ""));
  };

  LPK.amazon = function (search) {
    return "https://www.amazon.com/s?k=" + encodeURIComponent(search) + "&tag=" + encodeURIComponent(C.AMAZON_TAG || "");
  };

  /* Friendly link to free pet birthday reminders (only on calm pages, never on emergency kits) */
  LPK.promoBirthday = function (camp, head, body) {
    var u = "https://weekaheadgifts.com/pet-birthday-reminders.html?utm_source=bringpethome&utm_medium=referral&utm_campaign=" + encodeURIComponent(camp);
    return '<div class="promo-card"><div class="promo-icon" aria-hidden="true">&#127874;</div><div class="promo-text"><b>' + LPK.esc(head) + "</b><span>" + LPK.esc(body) +
      '</span></div><a class="btn coral promo-btn" href="' + u + '" target="_blank" rel="noopener">Set up free reminders</a></div>';
  };

  LPK.daysBetween = function (a, b) { return Math.max(0, Math.round((b - a) / 86400000)); };
  LPK.niceDate = function (iso) {
    if (!iso) return "";
    var d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };

  /* Mobile menu + current year */
  document.addEventListener("DOMContentLoaded", function () {
    LPK.$$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  });

  window.LPK = LPK;
})();
