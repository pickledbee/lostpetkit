/* Lost Pet Kit - partner tools: website widget code, Pet Safe Business sign, contact form */
(function () {
  var $ = LPK.$, esc = LPK.esc;

  /* Widget code box */
  var wc = document.getElementById("widgetCode");
  if (wc) {
    var src = LPK.siteUrl() + "/widget.js";
    wc.value = '<div id="lostpetkit-widget"></div>\n<script src="' + src + '" async></script>';
    var link = document.getElementById("linkCode");
    if (link) link.value = '<a href="' + LPK.siteUrl() + '/lost.html" target="_blank" rel="noopener">Is your pet missing? Create a free Lost Pet Kit in 60 seconds</a>';
    LPK.$$("[data-copy]").forEach(function (b) { b.onclick = function () { LPK.copy(document.getElementById(b.dataset.copy).value, b); }; });
  }

  /* Pet Safe Business window sign */
  var sb = document.getElementById("signBtn");
  if (sb) sb.onclick = function () {
    var biz = $("#bizName").value.trim() || "This business";
    var c = document.createElement("canvas"); c.width = 1275; c.height = 1650; var x = c.getContext("2d"), W = 1275;
    x.fillStyle = "#fff"; x.fillRect(0, 0, W, 1650);
    x.fillStyle = "#2A9D8F"; x.fillRect(0, 0, W, 380);
    // paw
    x.fillStyle = "#fff"; x.beginPath(); x.ellipse(W / 2, 220, 70, 56, 0, 0, Math.PI * 2); x.fill();
    [[-80, 130], [-30, 95], [30, 95], [80, 130]].forEach(function (p) { x.beginPath(); x.arc(W / 2 + p[0], p[1], 26, 0, Math.PI * 2); x.fill(); });
    x.textAlign = "center"; x.fillStyle = "#fff"; x.font = "900 70px Helvetica, Arial, sans-serif"; x.fillText("PET SAFE BUSINESS", W / 2, 340);
    x.fillStyle = "#1F3A5F"; var fs = LPK.fit(x, biz, W - 160, 84, 36, "900"); x.font = "900 " + fs + "px Helvetica, Arial, sans-serif"; x.fillText(biz, W / 2, 520);
    x.fillStyle = "#1d2731"; x.font = "700 54px Helvetica, Arial, sans-serif";
    LPK.wrap(x, "We're happy to post missing and found pet flyers.", W / 2, 640, W - 200, 66, 3, "center");
    x.fillStyle = "#FFF4E6"; x.fillRect(90, 860, W - 180, 470);
    x.fillStyle = "#E76F51"; x.font = "900 64px Helvetica, Arial, sans-serif"; x.fillText("LOST OR FOUND A PET?", W / 2, 960);
    x.fillStyle = "#1d2731"; x.font = "600 44px Helvetica, Arial, sans-serif"; x.fillText("Make a free emergency kit in 60 seconds:", W / 2, 1050);
    x.fillStyle = "#1F3A5F"; var d = LPK.displayDomain(); fs = LPK.fit(x, d, W - 240, 80, 30, "900"); x.font = "900 " + fs + "px Helvetica, Arial, sans-serif"; x.fillText(d, W / 2, 1160);
    x.fillStyle = "#1d2731"; x.font = "600 38px Helvetica, Arial, sans-serif"; x.fillText("Flyers  •  Social posts  •  Shelter contacts  •  Checklist", W / 2, 1250);
    x.fillStyle = "#E76F51"; x.font = "800 46px Helvetica, Arial, sans-serif"; x.fillText("A lost pet owner should never have to pay.", W / 2, 1450);
    x.fillStyle = "#5C6670"; x.font = "600 34px Helvetica, Arial, sans-serif"; x.fillText("No fees. No sign-ups. Just help bringing them home.", W / 2, 1515);
    LPK.download(LPK.pdf([{ canvas: c, w: 612, h: 792 }]), LPK.fileName(biz) + "-pet-safe-sign.pdf");
  };

  /* Contact form */
  var cf = document.getElementById("contactForm");
  if (cf) {
    if (!LPK.apiReady()) { cf.innerHTML = '<p class="muted">The contact form will be available soon.</p>'; return; }
    cf.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = $("#cEmail").value.trim(), msg = $("#cMsg").value.trim();
      if (!/\S+@\S+\.\S+/.test(email) || !msg) { $("#cOut").innerHTML = '<div class="error">Please add your email and a message.</div>'; return; }
      var b = $("#cGo"); b.disabled = true;
      LPK.api("contact", { name: $("#cName").value.trim(), email: email, topic: $("#cTopic").value, message: msg, website: $("#cWeb").value })
        .then(function () { cf.innerHTML = '<div class="ok"><b>Thanks!</b> Check your email for a quick reply with answers to common questions.</div>'; })
        .catch(function (err) { b.disabled = false; $("#cOut").innerHTML = '<div class="error">' + esc(err.message) + "</div>"; });
    });
  }
})();
