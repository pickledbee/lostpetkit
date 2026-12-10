/* Lost Pet Kit - public pet page (pet.html?id=cooper-4827 or /cooper-4827) */
(function () {
  var box = document.getElementById("pet"); if (!box) return;
  var $ = LPK.$, esc = LPK.esc;
  var id = (LPK.param("id") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!id) { box.innerHTML = '<div class="card"><h1>Pet page not found</h1><p>Check the address on the flyer and try again.</p><a class="btn coral" href="index.html">Go to Lost Pet Kit</a></div>'; return; }
  if (!LPK.apiReady()) { box.innerHTML = '<div class="card"><h1>Pet pages are almost ready</h1><p>This site is still being set up. Please try again soon.</p></div>'; return; }
  box.innerHTML = '<div class="card center"><p>Loading pet page...</p></div>';

  LPK.apiGet({ action: "get", id: id }).then(render).catch(function () {
    box.innerHTML = '<div class="card"><h1>We couldn\'t find that pet page</h1><p>The address might be mistyped, or the listing may have ended. Double-check the address on the flyer.</p><div class="btnrow"><a class="btn coral" href="lost.html">I lost a pet</a><a class="btn teal" href="found.html">I found a pet</a></div></div>';
  });

  function render(r) {
    var p = r.listing, lost = p.mode === "lost", word = LPKLists.petWord(p);
    var sum = [p.size, p.color, p.breed].filter(Boolean).join(" ");
    var title = lost ? (p.name ? "Missing: " + p.name : "Missing " + word) : "Found " + word;
    document.title = title + (p.city ? " in " + p.city : "") + " | Lost Pet Kit";
    var h = "";
    if (p.status === "held") {
      box.innerHTML = '<div class="pet-banner gray">This page is being checked</div><div class="card"><p>New pages get a quick safety check before they appear. Please check back shortly.</p></div>'; return;
    }
    if (p.status !== "active" && p.status !== "found") {
      box.innerHTML = '<div class="pet-banner gray">This listing has ended</div><div class="card"><p>This pet page is no longer active.</p><div class="btnrow"><a class="btn coral" href="lost.html">I lost a pet</a><a class="btn teal" href="found.html">I found a pet</a></div></div>'; return;
    }
    if (p.status === "found") {
      h += '<div class="pet-banner home">' + (lost ? esc(p.name || "This pet") + " is home safe!" : "Reunited with their family!") + "</div>";
      if (p.photoUrl) h += '<img class="pet-photo" src="' + esc(p.photoUrl) + '" alt="' + esc(p.name || word) + '" onerror="this.src=\'' + esc(p.photoUrl2 || "") + '\'">';
      h += '<div class="card center"><h2>Thank you for helping!</h2>' + (p.foundMessage ? "<p>" + esc(p.foundMessage) + "</p>" : "") + '<p class="muted">Every share and every sighting helps. A lost pet owner should never have to pay, and thanks to people like you, they don\'t have to search alone.</p><a class="btn coral" href="prepare.html">Check how prepared your own pet is</a></div>' +
        LPK.promoBirthday("reunion-page", "Celebrate every year together", "Never miss your pet's birthday or Gotcha Day. Get a free reminder a week ahead, with gift ideas and fun ways to celebrate.");
      box.innerHTML = h; return;
    }
    h += '<div class="pet-banner ' + (lost ? "lost" : "found") + '">' + (lost ? "MISSING " + word.toUpperCase() + (p.name ? ": " + esc(p.name.toUpperCase()) : "") : "FOUND " + word.toUpperCase() + ": IS THIS YOUR PET?") + "</div>";
    h += '<div class="grid2"><div>' + (p.photoUrl ? '<img class="pet-photo" src="' + esc(p.photoUrl) + '" alt="Photo of ' + esc(p.name || word) + '" onerror="if(this.dataset.f!=1){this.dataset.f=1;this.src=\'' + esc(p.photoUrl2 || "") + '\'}">' : "") + "</div><div>";
    h += '<ul class="facts">' +
      (sum ? "<li><b>Looks like</b>" + esc(sum) + "</li>" : "") +
      (p.description ? "<li><b>Details</b>" + esc(p.description) + "</li>" : "") +
      "<li><b>" + (lost ? "Last seen" : "Found near") + "</b>" + esc(p.lastSeen) + (p.city ? ", " + esc(p.city) : "") + "</li>" +
      (p.date ? "<li><b>" + (lost ? "Missing since" : "Found on") + "</b>" + esc(LPK.niceDate(p.date)) + "</li>" : "") +
      (p.meds ? "<li><b>Health</b>Needs daily medication</li>" : "") +
      (p.reward ? "<li><b>Reward</b>" + esc(p.reward) + "</li>" : "") +
      (p.phone ? '<li><b>Call or text</b><a href="tel:' + esc(p.phone.replace(/\D/g, "")) + '">' + esc(p.phone) + "</a></li>" : "") +
      "</ul>";
    if (lost && p.species === "dog") h += '<div class="callout warn"><strong>Please don\'t chase.</strong>Scared dogs run. If you see ' + esc(p.name || "this dog") + ', stay still, note the time and place, and report it below right away.</div>';
    h += "</div></div>";

    // sighting / claim form
    h += '<div class="card" id="sightCard"><h2 style="margin-top:0">' + (lost ? "Seen " + esc(p.name || "this pet") + "? Tell the owner privately" : "Is this your pet? Contact the finder privately") + "</h2>" +
      '<p class="muted small">Your message goes straight to the ' + (lost ? "owner" : "finder") + " by email. It is never posted publicly.</p>" +
      '<form id="sForm" novalidate>' +
      (lost ? '<div class="grid2"><div class="field"><label for="sWhen">When did you see them?</label><input type="text" id="sWhen" maxlength="60" placeholder="Today about 3:30 pm"></div>' +
        '<div class="field"><label for="sWhere">Where?</label><input type="text" id="sWhere" maxlength="100" placeholder="Behind the gas station on Main St"></div></div>' : "") +
      '<div class="field"><label for="sDetails">' + (lost ? "What did you see?" : "Tell the finder about your pet (describe a marking that isn't listed here)") + '</label><textarea id="sDetails" maxlength="600"></textarea></div>' +
      '<div class="grid2"><div class="field"><label for="sName">Your name <span class="opt">(optional)</span></label><input type="text" id="sName" maxlength="40"></div>' +
      '<div class="field"><label for="sContact">Your phone or email</label><input type="text" id="sContact" maxlength="80"><div class="hint">So they can reach you. Only they will see it.</div></div></div>' +
      '<input type="text" id="sWeb" class="hidden" tabindex="-1" autocomplete="off">' +
      '<div id="sMsg"></div><button class="btn coral" id="sGo" type="submit">' + (lost ? "Send sighting" : "Send message to finder") + "</button></form></div>";

    // share + help
    var url = location.href.split("#")[0];
    h += '<div class="card"><h2 style="margin-top:0">Can\'t search? You can still help</h2><ol class="steps">' +
      "<li>Share this page with neighbors and local groups.</li>" +
      "<li>If you live nearby, check your doorbell or security camera footage" + (p.date ? " from " + esc(LPK.niceDate(p.date)) : "") + ".</li>" +
      "<li>Ask businesses near " + esc(p.lastSeen) + " to watch for " + esc(p.name || "this pet") + ".</li></ol>" +
      '<div class="btnrow"><button class="btn teal" id="copyLink">Copy link</button><a class="btn ghost" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">Share on Facebook</a>' +
      (navigator.share ? '<button class="btn ghost" id="natShare">Share</button>' : "") + "</div></div>";

    h += '<div class="callout warn small"><strong>Safety note</strong>Never send money or verification codes to anyone about a lost pet. Meet only in public places. <a href="scam-safety.html">Learn more</a></div>';
    h += '<p class="small muted center"><button class="btn sm ghost" id="reportBtn">Report this listing</button></p><div id="reportBox"></div>';
    box.innerHTML = h;
    bind(p, url);
  }

  function bind(p, url) {
    $("#copyLink").onclick = function () { LPK.copy(url, this); };
    var ns = $("#natShare"); if (ns) ns.onclick = function () { navigator.share({ title: document.title, url: url }).catch(function () {}); };
    $("#sForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var where = $("#sWhere") ? $("#sWhere").value.trim() : "", details = $("#sDetails").value.trim();
      var msg = $("#sMsg");
      if (p.mode === "lost" && !where) { msg.innerHTML = '<div class="error">Please say where you saw them.</div>'; return; }
      if (!details && !where) { msg.innerHTML = '<div class="error">Please add a short message.</div>'; return; }
      var b = $("#sGo"); b.disabled = true; b.textContent = "Sending...";
      LPK.api("sighting", { id: p.slug, when: $("#sWhen") ? $("#sWhen").value.trim() : "", where: where, details: details, name: $("#sName").value.trim(), contact: $("#sContact").value.trim(), website: $("#sWeb").value, vid: LPK.visitorId() })
        .then(function () { $("#sightCard").innerHTML = '<div class="ok"><b>Thank you!</b> Your message was sent privately. You may have just helped bring this pet home.</div>'; })
        .catch(function (err) { b.disabled = false; b.textContent = "Try again"; msg.innerHTML = '<div class="error">' + esc(err.message) + "</div>"; });
    });
    $("#reportBtn").onclick = function () {
      $("#reportBox").innerHTML = '<div class="card"><label for="rReason">What\'s wrong with this listing?</label><select id="rReason"><option value="scam">Looks like a scam</option><option value="fake">Fake or not a real pet</option><option value="duplicate">Duplicate listing</option><option value="offensive">Offensive content</option><option value="other">Something else</option></select>' +
        '<div class="btnrow"><button class="btn sm" id="rGo">Send report</button></div><div id="rMsg"></div></div>';
      $("#rGo").onclick = function () {
        LPK.api("report", { id: p.slug, reason: $("#rReason").value, vid: LPK.visitorId() })
          .then(function () { $("#reportBox").innerHTML = '<div class="ok">Thanks. We\'ll review it.</div>'; })
          .catch(function (err) { $("#rMsg").innerHTML = '<div class="error">' + esc(err.message) + "</div>"; });
      };
    };
  }
})();
