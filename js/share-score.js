/* Lost Pet Kit - "Share my score" panel: Facebook, Instagram, TikTok, Pinterest, Nextdoor, X, Threads, WhatsApp, text, email */
(function () {
  var $ = LPK.$, esc = LPK.esc;
  var NAVY = "#1F3A5F", CORAL = "#E76F51", TEAL = "#2A9D8F";
  // Built-in styles, so the panel looks right even if an old stylesheet is cached
  (function () {
    if (document.getElementById("lpk-share-css")) return;
    var s = document.createElement("style"); s.id = "lpk-share-css";
    s.textContent = "/* video pop-up */ .video-modal{position:fixed;inset:0;background:rgba(10,20,35,.82);display:flex;align-items:center;justify-content:center;z-index:1000;padding:18px} .video-box{position:relative;width:min(1000px,100%,calc((100vh - 120px) * 1.777))} .video-frame{position:relative;width:100%;padding-top:56.25%;background:#000;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.5)} .video-frame iframe,.video-frame video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000} .video-close{position:absolute;top:-54px;right:0;width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:var(--navy);font-size:30px;line-height:44px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)} .video-close:hover{background:var(--sand)}  /* share-your-score panel */ .share-box{position:relative;background:#fff;border-radius:16px;padding:26px;width:min(640px,100%);max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.4)} .share-box .share-x{top:12px;right:12px;width:40px;height:40px;line-height:40px;font-size:26px;box-shadow:none;background:#f1f5f9} .share-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px} .share-btn{display:flex;align-items:center;justify-content:center;min-height:50px;border:0;border-radius:12px;font-weight:800;font-size:1rem;text-decoration:none;cursor:pointer;font-family:inherit;padding:8px} .share-btn:hover{filter:brightness(1.08);transform:translateY(-1px)} .share-app{display:grid;grid-template-columns:150px 1fr;gap:16px;margin-top:18px;border-top:1px solid var(--line);padding-top:16px} .share-app img{width:150px;border-radius:10px;box-shadow:var(--shadow)} @media (max-width:560px){.share-app{grid-template-columns:1fr}.share-app img{width:180px}} ";
    document.head.appendChild(s);
  })();

  // Always share the real public address (bringpethome.com), even when testing elsewhere
  function base() { var d = LPK.cfg.DISPLAY_DOMAIN; return d ? "https://" + d.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "") : LPK.siteUrl(); }
  function pageUrl() { return base() + "/prepare.html"; }
  function message(score) {
    return "My pet scored " + score + "/100 on the free Pet Safety Score! 🐾 How prepared is yours? It takes 60 seconds:";
  }
  function caption(score) {
    return message(score) + " " + pageUrl() + "\n\n#PetSafety #LostPet #DogsOfInstagram #CatsOfInstagram #PetTips #PetParents";
  }

  /* Picture of the score (1080x1350 fits Instagram, Facebook and TikTok photo posts) */
  function scoreImage(score) {
    return new Promise(function (resolve) {
      var c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
      var x = c.getContext("2d"), W = 1080, H = 1350;
      var prof = (LPK.store.get("lpk_profiles", []) || []).filter(function (p) { return p.photo; })[0];
      var draw = function (img) {
        x.fillStyle = NAVY; x.fillRect(0, 0, W, H);
        x.fillStyle = "#fff"; x.textAlign = "center";
        x.font = "900 70px Helvetica, Arial, sans-serif"; x.fillText("MY PET SAFETY SCORE", W / 2, 120);
        // photo or paw
        var cx = W / 2, cy = 470, r = 250;
        x.save(); x.beginPath(); x.arc(cx, cy, r + 16, 0, Math.PI * 2); x.fillStyle = "#fff"; x.fill(); x.restore();
        if (img) {
          x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
          var s = Math.max(2 * r / img.width, 2 * r / img.height);
          x.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s); x.restore();
        } else {
          x.fillStyle = CORAL; x.beginPath(); x.ellipse(cx, cy + 60, 110, 90, 0, 0, Math.PI * 2); x.fill();
          [[-150, -40], [-60, -120], [60, -120], [150, -40]].forEach(function (p) { x.beginPath(); x.arc(cx + p[0], cy + p[1], 48, 0, Math.PI * 2); x.fill(); });
        }
        // score ring badge
        var bx = cx + 210, by = cy + 190, br = 120;
        x.beginPath(); x.arc(bx, by, br, 0, Math.PI * 2); x.fillStyle = "#fff"; x.fill();
        x.lineWidth = 22; x.strokeStyle = "#e8edf2"; x.beginPath(); x.arc(bx, by, br - 24, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = TEAL; x.beginPath(); x.arc(bx, by, br - 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * score / 100); x.stroke();
        x.fillStyle = NAVY; x.font = "900 76px Helvetica, Arial, sans-serif"; x.fillText(String(score), bx, by + 26);
        x.fillStyle = "#fff"; x.font = "800 64px Helvetica, Arial, sans-serif";
        x.fillText(prof && prof.name ? prof.name + " scored " + score + "/100" : "My pet scored " + score + "/100", W / 2, 900);
        x.fillStyle = "#dfe8f2"; x.font = "600 46px Helvetica, Arial, sans-serif"; x.fillText("How prepared is YOUR pet?", W / 2, 985);
        x.fillStyle = CORAL; x.beginPath(); x.roundRect ? x.roundRect(140, 1040, W - 280, 110, 55) : x.rect(140, 1040, W - 280, 110); x.fill();
        x.fillStyle = "#fff"; x.font = "900 50px Helvetica, Arial, sans-serif"; x.fillText("Free 60-second check", W / 2, 1112);
        x.fillStyle = TEAL; x.fillRect(0, H - 130, W, 130);
        x.fillStyle = "#fff"; x.font = "900 62px Helvetica, Arial, sans-serif"; x.fillText("BringPetHome.com", W / 2, H - 45);
        resolve(c);
      };
      if (prof) LPK.img(prof.photo).then(draw, function () { draw(null); }); else draw(null);
    });
  }

  function open(score) {
    var url = pageUrl(), msg = message(score), full = msg + " " + url;
    var e = encodeURIComponent;
    var pin = base() + "/img/pet-safety-score-pin.jpg";
    var links = [
      { n: "Facebook", c: "#1877F2", href: "https://www.facebook.com/sharer/sharer.php?u=" + e(url) },
      { n: "Instagram", c: "#C13584", app: "instagram" },
      { n: "TikTok", c: "#111111", app: "tiktok" },
      { n: "Pinterest", c: "#E60023", href: "https://www.pinterest.com/pin/create/button/?url=" + e(url) + "&media=" + e(pin) + "&description=" + e("How prepared is your pet? Take the free 60-second Pet Safety Score.") },
      { n: "Nextdoor", c: "#8ED500", t: "#1b3a00", href: "https://nextdoor.com/sharekit/?source=" + e("BringPetHome.com") + "&body=" + e(full) },
      { n: "X (Twitter)", c: "#000000", href: "https://twitter.com/intent/tweet?text=" + e(msg) + "&url=" + e(url) },
      { n: "Threads", c: "#101010", href: "https://www.threads.net/intent/post?text=" + e(full) },
      { n: "WhatsApp", c: "#25D366", href: "https://wa.me/?text=" + e(full) },
      { n: "Text message", c: TEAL, href: "sms:?&body=" + e(full) },
      { n: "Email", c: NAVY, href: "mailto:?subject=" + e("How prepared is your pet?") + "&body=" + e(full) },
      { n: "Copy link", c: "#5C6670", copy: true }
    ];
    var m = document.createElement("div");
    m.className = "video-modal share-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Share your score");
    m.innerHTML = '<div class="share-box"><button class="video-close share-x" aria-label="Close">&times;</button>' +
      '<h2 style="margin-top:0">Share your score: ' + score + '/100</h2><p class="muted" style="margin-top:-6px">Help a friend get their pet ready too.</p>' +
      '<div class="share-grid">' + links.map(function (l, i) {
        return (l.href ? '<a target="_blank" rel="noopener" href="' + esc(l.href) + '"' : '<button type="button" data-i="' + i + '"') +
          ' class="share-btn" style="background:' + l.c + ';color:' + (l.t || "#fff") + '">' + esc(l.n) + (l.href ? "</a>" : "</button>");
      }).join("") + '</div><div id="appBox"></div></div>';
    document.body.appendChild(m); document.body.style.overflow = "hidden";
    function close() { m.remove(); document.body.style.overflow = ""; document.removeEventListener("keydown", key); }
    function key(ev) { if (ev.key === "Escape") close(); }
    document.addEventListener("keydown", key);
    m.addEventListener("click", function (ev) {
      if (ev.target === m || ev.target.closest(".share-x")) return close();
      var b = ev.target.closest("button[data-i]"); if (!b) return;
      var l = links[+b.dataset.i];
      if (l.copy) return LPK.copy(full, b);
      if (l.app) appShare(l, score, m);
    });
  }

  /* Instagram and TikTok can't be posted to from a website, so: share the picture through the phone,
     or download it and copy the caption. */
  function appShare(l, score, m) {
    var box = m.querySelector("#appBox");
    box.innerHTML = '<p class="muted">Making your picture...</p>';
    scoreImage(score).then(function (c) {
      c.toBlob(function (blob) {
        var file = new File([blob], "pet-safety-score.jpg", { type: "image/jpeg" });
        var cap = caption(score);
        box.innerHTML = '<div class="share-app"><img src="' + URL.createObjectURL(blob) + '" alt="Your score picture">' +
          '<div><h3 style="margin-top:0">Post to ' + l.n + '</h3><ol class="small" style="padding-left:18px;margin:0 0 10px">' +
          (navigator.canShare && navigator.canShare({ files: [file] }) ? "<li>Tap <b>Share picture</b> and choose " + l.n + ".</li>" : "<li>Tap <b>Download picture</b>.</li><li>Open " + l.n + " and start a new post" + (l.app === "instagram" ? " or story" : "") + ".</li><li>Choose the picture you just saved.</li>") +
          "<li>Paste the caption (it's copied for you).</li></ol>" +
          '<textarea class="copybox" style="min-height:110px" readonly>' + esc(cap) + "</textarea>" +
          '<div class="btnrow">' + (navigator.canShare && navigator.canShare({ files: [file] }) ? '<button class="btn coral" id="nShare">Share picture</button>' : "") +
          '<button class="btn" id="dlPic">Download picture</button><button class="btn ghost" id="cpCap">Copy caption</button></div>' +
          '<p class="small muted">' + (l.app === "instagram" ? "Tip: links in Instagram captions aren't clickable. Add bringpethome.com/prepare.html as a link sticker on a story, or put it in your bio." : "Tip: TikTok photo posts work great. Add the link in your bio, since TikTok captions aren't clickable.") + "</p></div></div>";
        LPK.copy(cap);
        var ns = box.querySelector("#nShare");
        if (ns) ns.onclick = function () { navigator.share({ files: [file], text: cap }).catch(function () {}); };
        box.querySelector("#dlPic").onclick = function () { LPK.download(blob, "pet-safety-score.jpg"); };
        box.querySelector("#cpCap").onclick = function () { LPK.copy(cap, this); };
        box.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, "image/jpeg", 0.92);
    });
  }

  window.LPKShareScore = { open: open };
})();
