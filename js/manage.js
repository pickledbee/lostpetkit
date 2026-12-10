/* Lost Pet Kit - private management page (link emailed to the owner) */
(function () {
  var box = document.getElementById("manage"); if (!box) return;
  var $ = LPK.$, esc = LPK.esc;
  var t = LPK.param("t") || "";
  var P = null, beforeImg = null, afterImg = null;
  if (!t) { box.innerHTML = '<div class="card"><h1>Private link missing</h1><p>Please open the link from the email we sent you.</p></div>'; return; }
  if (!LPK.apiReady()) { box.innerHTML = '<div class="card"><p>This site is still being set up.</p></div>'; return; }
  load();

  function load() {
    box.innerHTML = '<div class="card center">Loading your pet page...</div>';
    LPK.api("mget", { t: t }).then(function (r) {
      P = r.listing;
      if (r.photo) LPK.img("data:image/jpeg;base64," + r.photo).then(function (i) { beforeImg = i; render(r); }); else render(r);
    }).catch(function (err) { box.innerHTML = '<div class="card"><h1>We couldn\'t open this page</h1><p>' + esc(err.message) + "</p><p>If you deleted the listing, it is gone for good.</p></div>"; });
  }

  function render(r) {
    var p = P, lost = p.mode === "lost", name = p.name || ("your " + LPKLists.petWord(p));
    var url = LPK.petUrl(p.slug);
    var h = '<h1>Manage ' + esc(lost ? name + "'s page" : "your found-pet page") + "</h1>";
    h += '<div class="card"><p><b>Status:</b> ' + esc(statusText(p.status)) + '<br><b>Page address:</b> <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(LPK.petAddress(p.slug)) + "</a><br>" +
      (p.expires ? "<b>Active until:</b> " + esc(LPK.niceDate(p.expires)) : "") + '</p><p class="small muted">Keep this link private. Anyone with it can change your listing.</p></div>';

    if (p.status === "found") {
      h += reunionHtml(p);
    } else if (p.status === "active" || p.status === "held" || p.status === "expired") {
      h += '<div class="card"><h2 style="margin-top:0">' + (lost ? "Is " + esc(name) + " home?" : "Reunited with the owner?") + "</h2>" +
        '<div class="field"><label for="fMsg">A thank-you message for your page <span class="opt">(optional)</span></label><textarea id="fMsg" maxlength="300" placeholder="' + (lost ? "Thank you to everyone in our neighborhood who shared and searched!" : "Back with their family. Thank you for sharing!") + '"></textarea></div>' +
        '<button class="btn teal big" id="foundBtn">' + (lost ? "Yes! Mark as home safe" : "Yes! Mark as reunited") + "</button></div>";
      if (r.sightings && r.sightings.length) {
        h += '<div class="card"><h2 style="margin-top:0">Messages you\'ve received (' + r.sightings.length + ")</h2>" + r.sightings.map(function (s) {
          return '<div class="rec"><b>' + esc(s.when || LPK.niceDate(s.created)) + "</b>" + (s.where ? " near " + esc(s.where) : "") + "<br>" + esc(s.details || "") +
            (s.contact ? '<br><span class="small">Contact: ' + esc(s.name ? s.name + ", " : "") + esc(s.contact) + "</span>" : "") + "</div>";
        }).join("") + '<p class="small muted">Messages that looked risky were held for a safety check first.</p></div>';
      }
      h += '<div class="card"><h2 style="margin-top:0">Edit details</h2>' +
        '<div class="field"><label for="eDesc">Details</label><textarea id="eDesc" maxlength="220">' + esc(p.description || "") + "</textarea></div>" +
        '<div class="grid2"><div class="field"><label for="eSeen">' + (lost ? "Last seen near" : "Found near") + '</label><input type="text" id="eSeen" maxlength="80" value="' + esc(p.lastSeen || "") + '"></div>' +
        (lost ? '<div class="field"><label for="eReward">Reward</label><input type="text" id="eReward" maxlength="20" value="' + esc(p.reward || "") + '"></div>' : "<div></div>") + "</div>" +
        '<div class="field"><label for="ePhone">Phone shown on the page <span class="opt">(leave empty to hide)</span></label><input type="tel" id="ePhone" maxlength="20" value="' + esc(p.phone || "") + '"></div>' +
        '<div id="eMsg"></div><div class="btnrow"><button class="btn" id="saveBtn">Save changes</button><button class="btn ghost" id="renewBtn">Keep active 60 more days</button></div>' +
        '<p class="small muted">Changes here update your pet page. Remember to print new flyers if the details changed.</p></div>';
    }
    h += '<div class="card"><h2 style="margin-top:0">Delete this listing</h2><p class="muted">This removes the page, photo and your contact details for good.</p><button class="btn ghost" id="delBtn" style="border-color:#c0392b;color:#c0392b">Delete permanently</button><div id="dMsg"></div></div>';
    box.innerHTML = h;
    bind(p);
  }

  function statusText(s) {
    return { active: "Live", held: "Waiting for a quick safety check", found: "Home safe / reunited", expired: "Paused (renew to make it live again)" }[s] || s;
  }

  function bind(p) {
    var fb = $("#foundBtn");
    if (fb) fb.onclick = function () {
      fb.disabled = true; fb.textContent = "Saving...";
      LPK.api("mfound", { t: t, message: $("#fMsg").value.trim() }).then(function () { load(); })
        .catch(function (e) { fb.disabled = false; fb.textContent = "Try again"; alertBox("#eMsg", e.message); });
    };
    var sb = $("#saveBtn");
    if (sb) sb.onclick = function () {
      sb.disabled = true;
      LPK.api("mupdate", { t: t, description: $("#eDesc").value.trim(), lastSeen: $("#eSeen").value.trim(), reward: $("#eReward") ? $("#eReward").value.trim() : "", phone: $("#ePhone").value.trim() })
        .then(function (r) { sb.disabled = false; $("#eMsg").innerHTML = '<div class="ok">' + (r.status === "held" ? "Saved. Your page will be live again after a quick safety check." : "Saved.") + "</div>"; })
        .catch(function (e) { sb.disabled = false; alertBox("#eMsg", e.message); });
    };
    var rb = $("#renewBtn");
    if (rb) rb.onclick = function () { LPK.api("mrenew", { t: t }).then(function () { load(); }).catch(function (e) { alertBox("#eMsg", e.message); }); };
    $("#delBtn").onclick = function () {
      if (!window.confirm("Delete this listing permanently? This can't be undone.")) return;
      LPK.api("mdelete", { t: t }).then(function () { LPK.store.del("lpk_kit_" + p.mode); box.innerHTML = '<div class="card"><h1>Deleted</h1><p>Your listing, photo and contact details have been removed.</p><a class="btn coral" href="index.html">Back to Lost Pet Kit</a></div>'; })
        .catch(function (e) { alertBox("#dMsg", e.message); });
    };
    if (p.status === "found") bindReunion(p);
  }
  function alertBox(sel, msg) { var el = $(sel); if (el) el.innerHTML = '<div class="error">' + esc(msg) + "</div>"; }

  /* ---------- Reunion celebration graphic ---------- */
  function reunionHtml(p) {
    return '<div class="card"><h2 style="margin-top:0">Welcome home! Make a celebration picture</h2>' +
      '<p class="muted">Share a thank-you with everyone who helped. Contact details are left off automatically.</p>' +
      '<div class="field"><label>Add a "home again" photo <span class="opt">(optional)</span></label><input type="file" id="afterPhoto" accept="image/*"></div>' +
      '<div class="field"><label for="thanks">Thank-you line</label><input type="text" id="thanks" maxlength="70" value="' + esc(p.foundMessage ? p.foundMessage.slice(0, 70) : "Thank you for sharing and searching!") + '"></div>' +
      '<canvas id="reunion" width="1080" height="1080" class="social-prev" style="width:100%;max-width:460px"></canvas>' +
      '<div class="btnrow"><button class="btn teal" id="dlReunion">Download picture</button>' + (navigator.share ? '<button class="btn ghost" id="shReunion">Share</button>' : "") + "</div></div>" +
      LPK.promoBirthday("reunion-owner", "Celebrate " + (p.name || "your pet") + " every year", "Never miss " + (p.name ? p.name + "'s" : "your pet's") + " birthday or Gotcha Day again. Get a free reminder a week ahead, with gift ideas and fun ways to celebrate.");
  }
  function bindReunion(p) {
    draw(p);
    $("#thanks").addEventListener("input", function () { draw(p); });
    $("#afterPhoto").addEventListener("change", function (e) {
      LPK.loadPhoto(e.target.files[0], 1200).then(LPK.img).then(function (i) { afterImg = i; draw(p); });
    });
    $("#dlReunion").onclick = function () { LPK.download($("#reunion").toDataURL("image/jpeg", 0.92), LPK.fileName(p.name || "pet") + "-home-safe.jpg"); };
    var sh = $("#shReunion");
    if (sh) sh.onclick = function () {
      $("#reunion").toBlob(function (b) {
        var f = new File([b], "home-safe.jpg", { type: "image/jpeg" }), d = { text: $("#thanks").value };
        if (navigator.canShare && navigator.canShare({ files: [f] })) d.files = [f];
        navigator.share(d).catch(function () {});
      }, "image/jpeg", 0.92);
    };
  }
  function cover(ctx, img, x, y, w, h) {
    ctx.fillStyle = "#e8edf2"; ctx.fillRect(x, y, w, h); if (!img) return;
    var r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
    ctx.drawImage(img, (img.width - sw) / 2, Math.max(0, (img.height - sh) / 2 * 0.6), sw, sh, x, y, w, h);
  }
  function draw(p) {
    var c = $("#reunion"), x = c.getContext("2d"), S = 1080, lost = p.mode === "lost";
    x.fillStyle = "#2A9D8F"; x.fillRect(0, 0, S, S);
    x.fillStyle = "#fff"; x.textAlign = "center";
    var head = lost ? "HOME SAFE!" : "REUNITED!";
    x.font = "900 130px Helvetica, Arial, sans-serif"; x.fillText(head, S / 2, 150);
    if (afterImg && beforeImg) {
      cover(x, beforeImg, 50, 200, 480, 560); cover(x, afterImg, 550, 200, 480, 560);
      x.fillStyle = "rgba(31,58,95,.85)"; x.fillRect(50, 700, 480, 60); x.fillRect(550, 700, 480, 60);
      x.fillStyle = "#fff"; x.font = "800 36px Helvetica, Arial, sans-serif"; x.fillText(lost ? "MISSING" : "FOUND", 290, 742); x.fillText("HOME", 790, 742);
    } else cover(x, afterImg || beforeImg, 140, 200, 800, 560);
    x.fillStyle = "#fff";
    var nm = lost ? (p.name || "Our pet") : "This " + LPKLists.petWord(p);
    var days = p.date ? LPK.daysBetween(new Date(p.date + "T12:00:00"), new Date(p.foundAt || Date.now())) : null;
    var line = nm + (days != null ? (lost ? " was missing " : " was reunited after ") + (days === 0 ? "less than a day" : days === 1 ? "1 day" : days + " days") : " is home");
    var fs = LPK.fit(x, line, S - 100, 58, 26, "800"); x.font = "800 " + fs + "px Helvetica, Arial, sans-serif"; x.fillText(line, S / 2, 840);
    var th = $("#thanks") ? $("#thanks").value : "";
    x.font = "600 40px Helvetica, Arial, sans-serif"; LPK.wrap(x, th, S / 2, 910, S - 120, 48, 2, "center");
    x.fillStyle = "#d6f0ec"; x.font = "500 26px Helvetica, Arial, sans-serif"; x.fillText("Made free at " + LPK.displayDomain(), S / 2, S - 30);
  }
})();
