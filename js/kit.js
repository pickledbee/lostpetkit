/* Lost Pet Kit - the emergency kit (lost, found and shelter-staff modes) */
(function () {
  var root = document.getElementById("kit");
  if (!root) return;
  var MODE = root.getAttribute("data-mode") || "lost";     // lost | found
  var STAFF = root.getAttribute("data-staff") === "1";
  var KEY = "lpk_kit_" + MODE + (STAFF ? "_staff" : "");
  var state = { photo: null, img: null, d: null, lang: "en" };
  var $ = LPK.$, $$ = LPK.$$, esc = LPK.esc;

  function seg(name, opts, val) {
    return '<div class="seg" data-seg="' + name + '">' + opts.map(function (o) {
      return '<label class="' + (o[0] === val ? "on" : "") + '"><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === val ? " checked" : "") + '>' + o[1] + "</label>";
    }).join("") + "</div>";
  }

  /* ---------------- FORM ---------------- */
  function formHtml() {
    var lost = MODE === "lost";
    var today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var api = LPK.apiReady();
    return '' +
      '<form id="kitForm" class="card" novalidate>' +
      (STAFF ? '<div class="callout"><strong>Shelter staff mode</strong>Fill this in while you talk with the owner. Use the owner\'s details. If you add the owner\'s email, they get a private link to manage their pet page.</div>' : "") +
      '<div id="resume"></div>' +
      '<div class="field"><label>' + (lost ? "Your pet's photo" : "Photo of the pet you found") + '</label>' +
      '<div class="photo-drop" id="drop"><img id="prev" class="hidden" alt="Photo preview"><div id="dropTxt"><b>Tap to add a photo</b><br><span class="muted small">A clear, recent photo works best. Location data is removed automatically.</span></div></div>' +
      '<input type="file" id="photo" accept="image/*" class="hidden"></div>' +
      '<div class="field"><label>' + (lost ? "Your pet is a..." : "The pet is a...") + '</label>' + seg("species", [["dog", "Dog"], ["cat", "Cat"], ["other", "Other"]], "dog") + "</div>" +
      (lost ? '<div class="field"><label for="name">Pet\'s name</label><input type="text" id="name" maxlength="30" autocomplete="off"></div>' : "") +
      '<div class="grid2"><div class="field"><label for="color">Color</label><input type="text" id="color" maxlength="40" placeholder="Black and white"></div>' +
      '<div class="field"><label for="breed">Breed <span class="opt">(optional)</span></label><input type="text" id="breed" maxlength="40" placeholder="Labrador mix"></div></div>' +
      '<div class="field"><label>Size <span class="opt">(optional)</span></label>' + seg("size", [["Small", "Small"], ["Medium", "Medium"], ["Large", "Large"]], "") + "</div>" +
      '<div class="field"><label for="desc">' + (lost ? "Other details people should know" : "General description") + ' <span class="opt">(optional)</span></label>' +
      '<textarea id="desc" maxlength="220" placeholder="' + (lost ? "Red collar, white spot on chest, very friendly" : "Friendly, wearing a blue collar") + '"></textarea>' +
      '<div class="hint">' + (lost ? "Tip: keep one detail secret (like a small scar) so you can check that a caller really has your pet." : "Keep one detail private (a marking or scar) so you can check that the person claiming the pet is the real owner.") + "</div></div>" +
      '<div class="formsec"><h3>' + (lost ? "Where and when" : "Where and when you found it") + "</h3>" +
      '<div class="field"><label for="seen">' + (lost ? "Last seen near" : "Found near") + '</label><input type="text" id="seen" maxlength="80" placeholder="Main St and Oak Ave">' +
      '<div class="hint">Use cross streets or a landmark. Never your home address.</div></div>' +
      '<div class="grid2"><div class="field"><label for="city">City or town</label><input type="text" id="city" maxlength="40" placeholder="Green Bay"></div>' +
      '<div class="field"><label for="zip">ZIP code</label><input type="text" id="zip" inputmode="numeric" maxlength="5" placeholder="54301"></div></div>' +
      '<div class="grid2"><div class="field"><label for="date">' + (lost ? "Date missing" : "Date found") + '</label><input type="date" id="date" value="' + today + '"></div>' +
      (lost ? '<div class="field"><label for="reward">Reward <span class="opt">(optional)</span></label><input type="text" id="reward" maxlength="20" placeholder="$200"></div>' : "<div></div>") + "</div></div>" +
      (lost ? '<div class="formsec"><h3>A few quick questions</h3><p class="muted small">Your checklist changes to fit your situation.</p>' +
        '<label class="check"><input type="checkbox" id="scared"> My pet is shy or easily frightened</label>' +
        '<label class="check" id="indoorRow"><input type="checkbox" id="indoor"> My cat normally stays indoors</label>' +
        '<label class="check"><input type="checkbox" id="medical"> My pet is elderly, injured, or needs medication</label>' +
        '<label class="check"><input type="checkbox" id="meds"> Put "Needs daily medication" on the flyer</label>' +
        '<label class="check"><input type="checkbox" id="newArea"> My pet is new to this area</label>' +
        '<div class="field" style="margin-top:12px"><label>Weather right now</label>' + seg("weather", [["mild", "Mild"], ["cold", "Freezing"], ["hot", "Hot"]], "mild") + "</div></div>" : "") +
      '<div class="formsec"><h3>How people reach you</h3>' +
      '<div class="field"><label for="phone">Phone number <span class="opt">(optional)</span></label><input type="tel" id="phone" maxlength="20" placeholder="920-555-0123">' +
      '<label class="check"><input type="checkbox" id="showPhone" checked> Print this number on the flyers</label>' +
      '<div class="hint">Safer idea: use a free Google Voice number instead of your personal cell.</div></div>' +
      (api ? '<label class="check" style="font-weight:700;color:var(--navy)"><input type="checkbox" id="publish" checked> Also create a free pet page where people can send sightings privately</label>' +
        '<div id="pubBox"><div class="field"><label for="email">' + (STAFF ? "Owner's email" : "Your email") + '</label><input type="email" id="email" maxlength="80" autocomplete="email">' +
        '<div class="hint">We email you a private link to edit, mark ' + (lost ? "found" : "as reunited") + ', or delete the page. Your email is never shown. The page shows your photo, description and cross streets only.</div></div></div>'
        : '<p class="hint">Shareable pet pages are coming soon. For now, your phone number is how people reach you.</p>') +
      '<input type="text" id="website" class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      "</div>" +
      '<div id="formErr"></div>' +
      '<button class="btn coral big" type="submit" id="go">' + (lost ? "Create my free emergency kit" : "Create my free found-pet kit") + "</button>" +
      '<p class="center small muted" style="margin-top:10px">Free. No account. A lost pet owner should never have to pay.</p>' +
      "</form>";
  }

  function bindForm() {
    var form = $("#kitForm");
    $$(".seg", form).forEach(function (s) {
      s.addEventListener("change", function () { $$("label", s).forEach(function (l) { l.classList.toggle("on", l.querySelector("input").checked); }); toggleIndoor(); });
    });
    function toggleIndoor() { var r = $("#indoorRow"); if (r) r.classList.toggle("hidden", val("species") !== "cat"); }
    toggleIndoor();
    $("#drop").addEventListener("click", function () { $("#photo").click(); });
    $("#photo").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      $("#dropTxt").innerHTML = "<b>Loading photo...</b>";
      LPK.loadPhoto(f, 1400).then(setPhoto).catch(function (err) { $("#dropTxt").innerHTML = '<b style="color:#c0392b">' + esc(err.message) + "</b>"; });
    });
    var pub = $("#publish");
    if (pub) pub.addEventListener("change", function () { $("#pubBox").classList.toggle("hidden", !pub.checked); });
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
  }
  function setPhoto(dataUrl) {
    state.photo = dataUrl;
    var p = $("#prev"); p.src = dataUrl; p.classList.remove("hidden");
    $("#dropTxt").innerHTML = '<span class="muted small">Tap to change photo</span>';
  }
  function val(name) { var c = document.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : ""; }
  function v(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function on(id) { var el = document.getElementById(id); return !!(el && el.checked); }

  function prefillFromProfile() {
    var pid = LPK.param("profile"); if (!pid || MODE !== "lost") return;
    var p = (LPK.store.get("lpk_profiles", []) || []).filter(function (x) { return x.id === pid; })[0];
    if (!p) return;
    ["name", "color", "breed", "phone", "email", "zip", "city"].forEach(function (k) { var el = document.getElementById(k); if (el && p[k]) el.value = p[k]; });
    if (p.public) $("#desc").value = p.public;
    if (p.species) { var r = document.querySelector('input[name="species"][value="' + p.species + '"]'); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } }
    if (p.size) { var s = document.querySelector('input[name="size"][value="' + p.size + '"]'); if (s) { s.checked = true; s.dispatchEvent(new Event("change", { bubbles: true })); } }
    if (p.photo) setPhoto(p.photo);
    $("#resume").innerHTML = '<div class="ok"><b>' + esc(p.name || "Your pet") + "'s emergency profile is loaded.</b> Add where and when they were last seen, then create the kit.</div>";
  }

  function showResume() {
    var saved = LPK.store.get(KEY);
    if (!saved || !saved.d || LPK.param("profile")) return;
    var label = saved.d.mode === "found" ? "found " + LPKLists.petWord(saved.d) : (saved.d.name || "your pet") + "'s";
    $("#resume").innerHTML = '<div class="callout sand"><strong>Continue where you left off?</strong>You already made a kit for ' + esc(label) + '. <div class="btnrow"><button type="button" class="btn sm teal" id="openSaved">Open my kit</button><button type="button" class="btn sm ghost" id="newKit">Start a new kit</button></div></div>';
    $("#openSaved").onclick = function () { state.photo = saved.photo; state.lang = saved.lang || "en"; LPK.img(saved.photo).then(function (img) { saved.d.photo = img; state.img = img; state.d = saved.d; results(); }); };
    $("#newKit").onclick = function () { $("#resume").innerHTML = ""; };
  }

  /* ---------------- SUBMIT ---------------- */
  function fail(msg) { $("#formErr").innerHTML = '<div class="error">' + esc(msg) + "</div>"; $("#go").disabled = false; $("#go").textContent = MODE === "lost" ? "Create my free emergency kit" : "Create my free found-pet kit"; }

  function submit() {
    $("#formErr").innerHTML = "";
    if (v("website")) return; // spam bot
    var lost = MODE === "lost";
    var d = {
      mode: MODE, species: val("species") || "dog", name: lost ? v("name") : "", color: v("color"), breed: v("breed"), size: val("size"),
      description: v("desc"), lastSeen: v("seen"), city: v("city"), zip: v("zip"), date: v("date"), reward: lost ? v("reward") : "",
      phone: v("phone"), showPhone: on("showPhone"), email: v("email"), publish: on("publish") && LPK.apiReady(),
      scared: on("scared"), indoor: on("indoor"), medical: on("medical"), meds: on("meds"), newArea: on("newArea"), weather: val("weather") || "mild",
      lang: "en"
    };
    if (/^\s*(\$?\s*0+([.,]0+)?|none|no|n\/?a|-)\s*$/i.test(d.reward)) d.reward = "";
    if (!state.photo) return fail("Please add a photo. It's the most important part of the flyer.");
    if (lost && !d.name) return fail("Please add your pet's name.");
    if (!d.lastSeen) return fail(lost ? "Please add where your pet was last seen (cross streets or a landmark)." : "Please add where you found the pet.");
    if (!/^\d{5}$/.test(d.zip)) return fail("Please add a 5-digit ZIP code so we can find shelters near you.");
    if (d.publish && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return fail("Please add a valid email so we can send your private management link, or uncheck the pet page option.");
    if (!(d.showPhone && d.phone) && !d.publish && !state.keepSlug) return fail("People need a way to reach you. Add a phone number to print on the flyer" + (LPK.apiReady() ? ", or create a pet page." : "."));
    var btn = $("#go"); btn.disabled = true; btn.textContent = "Building your kit...";

    LPK.img(state.photo).then(function (img) {
      state.img = img; d.photo = img;
      if (!d.publish) return null;
      btn.textContent = "Creating your pet page...";
      return LPK.shrinkDataUrl(state.photo, 900, 0.8).then(function (small) {
        return LPK.api("create", {
          mode: d.mode, species: d.species, name: d.name, color: d.color, breed: d.breed, size: d.size, description: d.description,
          lastSeen: d.lastSeen, city: d.city, zip: d.zip, date: d.date, reward: d.reward, meds: d.meds,
          phone: d.showPhone ? d.phone : "", showPhone: d.showPhone, email: d.email, staff: STAFF,
          ref: LPK.param("ref") || "", photo: small.split(",")[1], website: v("website")
        });
      });
    }).then(function (res) {
      if (res && res.slug) { d.slug = res.slug; d.address = LPK.petAddress(res.slug); d.url = LPK.petUrl(res.slug); d.pageStatus = res.status; }
      finish(d);
    }).catch(function (err) {
      if (err && err.message === "not-configured") return finish(d);
      if (d.showPhone && d.phone) { d.pageError = err.message; return finish(d); }
      fail("We couldn't create the pet page (" + err.message + "). Add a phone number for the flyer and try again.");
    });
  }

  function finish(d) {
    state.d = d;
    var toSave = Object.assign({}, d); delete toSave.photo; delete toSave.email;
    LPK.shrinkDataUrl(state.photo, 1100, 0.85).then(function (small) {
      if (!LPK.store.set(KEY, { d: toSave, photo: small, lang: state.lang, saved: Date.now() })) { /* storage full: still fine */ }
    });
    results();
  }

  /* ---------------- RESULTS ---------------- */
  function results() {
    var d = state.d, lost = d.mode === "lost", url = d.url || "";
    d.lang = state.lang;
    var F = LPKFlyers.FORMATS;
    var title = lost ? (d.name ? d.name + "'s emergency kit is ready" : "Your emergency kit is ready") : "Your found-pet kit is ready";
    var h = "";
    h += '<div class="kit-head"><h2>' + esc(title) + "</h2>";
    if (d.address) {
      h += '<div>Pet page address (printed on every flyer):</div><div class="addr">' + esc(d.address) + "</div>";
      h += d.pageStatus === "held" ? '<p class="small" style="margin:.6em 0 0">Your page will appear after a quick safety check. Your flyers are ready to print now.</p>'
        : '<p class="small" style="margin:.6em 0 0">Check your email for your private management link. <a style="color:#F4A261" href="' + esc(url) + '" target="_blank" rel="noopener">Open your pet page</a></p>';
    } else if (d.pageError) h += '<p class="small">We couldn\'t create your pet page right now, so your flyers show your phone number instead.</p>';
    h += '<p class="small" style="margin:.6em 0 0;opacity:.85">This kit is saved on this device. Come back to this page any time to reopen it.</p></div>';

    h += lost
      ? '<div class="callout warn"><strong>Protect yourself from scams</strong>Be careful with anyone who asks for money before you see your pet, or asks for a code sent to your phone. A real finder can describe a marking that isn\'t on your flyer. Pay any reward only after your pet is safely back, and meet in a public place. <a href="scam-safety.html">More safety tips</a></div>'
      : '<div class="callout warn"><strong>Make sure the pet goes to its real owner</strong>Keep one detail private and ask anyone who claims the pet to describe it, or to show photos or vet records. Never pay or accept money to hand over a pet you found.</div>';

    // flyers
    h += '<div class="card"><h2 style="margin-top:0">1. Print your flyers</h2><p class="muted">Every format was made at the same time. Tap a format to download it as a PDF, then print.</p>' +
      '<div class="field"><label>Flyer language</label>' + seg("flang", [["en", "English"], ["es", "Español"]], state.lang) + "</div>" +
      '<div class="flyer-grid" id="flyers"></div>' +
      '<div class="btnrow" style="margin-top:16px"><button class="btn coral" id="allPdf">Download all formats (one PDF)</button></div>' +
      '<p class="small muted">Post flyers at eye level at intersections and on bulletin boards where it\'s allowed. Please don\'t put them in mailboxes. U.S. law doesn\'t allow anything without postage in a mailbox.</p></div>';

    // social
    h += '<div class="card"><h2 style="margin-top:0">2. Post online</h2><p class="muted">Download the picture, copy the text, and post both together.</p><div class="social-grid"><div><img id="socialImg" class="social-prev" alt="Social media image">' +
      '<div class="btnrow"><button class="btn teal" id="dlSocial">Download image</button>' + (navigator.share ? '<button class="btn ghost" id="shareBtn">Share</button>' : "") + "</div></div>" +
      '<div><label for="post">Post text</label><textarea id="post" class="copybox" rows="14"></textarea><div class="btnrow"><button class="btn sm" data-copy="post">Copy text</button>' +
      (url ? '<a class="btn sm ghost" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">Share page on Facebook</a>' : "") +
      '</div><p class="small muted">Post on Nextdoor, local Facebook lost pet groups, and the free services in section 4.</p></div></div></div>';

    // checklist + dashboard
    h += '<div class="card"><h2 style="margin-top:0">3. ' + (lost ? "Your search checklist" : "What to do next") + '</h2><p class="muted">Check things off as you go. Your progress is saved on this device.</p>' +
      '<div class="progress"><div id="bar"></div></div><div class="small muted" id="barTxt"></div><div id="checks"></div>' +
      (lost ? '<h3>Search dashboard</h3><div class="grid3"><div><b>Flyers posted</b><div class="counter" data-count="flyers"><button type="button">-</button><output>0</output><button type="button">+</button></div></div>' +
        '<div><b>Shelters called</b><div class="counter" data-count="calls"><button type="button">-</button><output>0</output><button type="button">+</button></div></div>' +
        '<div><b>Sightings followed up</b><div class="counter" data-count="sight"><button type="button">-</button><output>0</output><button type="button">+</button></div></div></div>' +
        '<div class="field" style="margin-top:12px"><label for="streets">Streets and areas searched</label><textarea id="streets" placeholder="Oak Ave (Tues night), park behind school..."></textarea></div>' : "") +
      "</div>";

    // contacts
    h += '<div class="card"><h2 style="margin-top:0">4. Call shelters and post on other services</h2><div id="contacts"></div></div>';

    if (lost) {
      h += '<div class="card"><h2 style="margin-top:0">5. Let friends help</h2>' +
        '<h3>Help Without Searching</h3><p class="muted">Send this to friends and family who can\'t walk the neighborhood.</p><textarea id="help" class="copybox"></textarea><div class="btnrow"><button class="btn sm" data-copy="help">Copy message</button></div>' +
        '<h3>Ask neighbors to check their cameras</h3><p class="muted">Fill in the times, then send it to neighbors near where ' + esc(d.name || "your pet") + ' was last seen.</p><textarea id="cam" class="copybox"></textarea><div class="btnrow"><button class="btn sm" data-copy="cam">Copy message</button></div></div>';
      h += '<div class="card"><h2 style="margin-top:0">6. Microchip</h2><p>If ' + esc(d.name || "your pet") + ' has a microchip, call the chip company now to report them missing and confirm your phone number. Getting a chip implanted and registering it are two separate steps. Many chips were never registered.</p>' +
        '<div class="btnrow"><a class="btn sm teal" target="_blank" rel="noopener" href="https://www.petmicrochiplookup.org/">Find which company your chip uses</a><a class="btn sm ghost" href="microchip.html">Microchip help</a></div></div>';
    } else {
      h += '<div class="card"><h2 style="margin-top:0">5. Free microchip scan</h2><p>Any vet clinic or animal shelter can scan for a microchip for free. If they find one, they can contact the chip company, which contacts the owner.</p><div class="btnrow"><a class="btn sm teal" href="found-a-stray.html">Read the full found-pet guide</a></div></div>';
    }
    h += '<div class="btnrow noprint"><button class="btn ghost" id="editKit">Edit details</button><a class="btn ghost" href="' + (lost ? "lost.html" : "found.html") + '" id="newOne">Start a new kit</a></div>';

    root.innerHTML = h;
    window.scrollTo(0, root.offsetTop - 10);
    drawFlyers(); drawSocial(); fillTexts(); drawChecklist(); drawContacts(); bindResults();
  }

  function drawFlyers() {
    var d = state.d; d.lang = state.lang;
    var box = $("#flyers"), F = LPKFlyers.FORMATS; box.innerHTML = "";
    Object.keys(F).forEach(function (k) {
      var wrap = document.createElement("div"); wrap.className = "flyer-opt";
      var c = LPKFlyers.render(k, d); wrap.appendChild(c);
      wrap.insertAdjacentHTML("beforeend", "<b>" + F[k].label + "</b><span>" + F[k].use + '</span><button class="btn sm" data-fmt="' + k + '">Download PDF</button>');
      box.appendChild(wrap);
    });
  }
  function drawSocial() { var d = state.d; d.lang = state.lang; var c = LPKFlyers.social(d); $("#socialImg").src = c.toDataURL("image/jpeg", 0.9); state.social = c; }
  function fillTexts() {
    var d = state.d, url = d.url || "";
    $("#post").value = LPKLists.postText(d, url);
    if ($("#help")) $("#help").value = LPKLists.helpText(d, url);
    if ($("#cam")) $("#cam").value = LPKLists.cameraText(d, url);
  }
  function dashKey() { var d = state.d; return "lpk_dash_" + (d.slug || (d.mode + "_" + (d.name || "") + "_" + d.date)); }
  function drawChecklist() {
    var d = state.d, list = d.mode === "lost" ? LPKLists.lost(d) : LPKLists.found(d);
    var dash = LPK.store.get(dashKey(), { done: {}, counts: {}, streets: "" });
    var h = "", g = "";
    list.forEach(function (it) {
      if (it.group !== g) { g = it.group; h += "<h3>" + esc(g) + "</h3>"; }
      var done = !!dash.done[it.id];
      h += '<label class="dash-item' + (done ? " done" : "") + '"><input type="checkbox" data-id="' + it.id + '"' + (done ? " checked" : "") + "><span>" + esc(it.text) + "</span></label>";
    });
    $("#checks").innerHTML = h;
    function progress() { var n = $$("#checks input").length, c = $$("#checks input:checked").length; $("#bar").style.width = Math.round(c / n * 100) + "%"; $("#barTxt").textContent = c + " of " + n + " done. You're doing everything you can."; }
    $$("#checks input").forEach(function (cb) {
      cb.addEventListener("change", function () { dash.done[cb.dataset.id] = cb.checked; cb.parentNode.classList.toggle("done", cb.checked); LPK.store.set(dashKey(), dash); progress(); });
    });
    progress();
    $$(".counter").forEach(function (ct) {
      var k = ct.dataset.count, out = ct.querySelector("output"), b = ct.querySelectorAll("button");
      out.textContent = dash.counts[k] || 0;
      b[0].onclick = function () { dash.counts[k] = Math.max(0, (dash.counts[k] || 0) - 1); out.textContent = dash.counts[k]; LPK.store.set(dashKey(), dash); };
      b[1].onclick = function () { dash.counts[k] = (dash.counts[k] || 0) + 1; out.textContent = dash.counts[k]; LPK.store.set(dashKey(), dash); };
    });
    var st = $("#streets"); if (st) { st.value = dash.streets || ""; st.addEventListener("input", function () { dash.streets = st.value; LPK.store.set(dashKey(), dash); }); }
  }
  function drawContacts() {
    var d = state.d, C = window.LPK_CONTACTS, zip = d.zip, h = "";
    if (C && C.isLocal(zip)) {
      h += '<h3>Northeast Wisconsin shelters and services</h3><ul class="contact-list">' + C.list.map(function (c) {
        return "<li><b>" + esc(c.name) + '</b><br><span class="small muted">' + esc(c.type) + (c.address ? " • " + esc(c.address) : "") + "</span><br>" +
          (c.phone ? '<a class="call" href="tel:' + c.phone.replace(/\D/g, "") + '">' + esc(c.phone) + "</a> " : "") +
          (c.web ? ' <a target="_blank" rel="noopener" href="' + esc(c.web) + '">Website</a>' : "") +
          (c.note ? '<br><span class="small">' + esc(c.note) + "</span>" : "") + "</li>";
      }).join("") + '</ul><p class="small muted">List checked ' + esc(C.updated) + ". Numbers can change, so call to confirm.</p>";
    }
    h += '<h3>Find more near ' + esc(zip) + '</h3><p class="small muted">These open a map search in a new tab. Treat results as leads, and call to confirm.</p><div class="btnrow">' +
      [["Animal shelters", "animal shelter"], ["Animal control", "animal control"], ["Emergency vets", "emergency veterinarian"], ["Vet clinics", "veterinarian"], ["Pet rescues", "animal rescue"]].map(function (x) {
        return '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + LPK.mapLink(x[1], zip) + '">' + x[0] + "</a>";
      }).join("") + "</div>";
    h += '<h3>Post on established lost-and-found services</h3><ul class="contact-list">' + C.services.map(function (s) {
      return '<li><a target="_blank" rel="noopener" href="' + esc(s.web) + '">' + esc(s.name) + "</a></li>";
    }).join("") + '</ul><p class="small muted">We don\'t send anything for you. Each service has its own free sign-up.</p>';
    $("#contacts").innerHTML = h;
  }
  function bindResults() {
    var d = state.d;
    var base = (d.mode === "found" ? "Found-" + LPKLists.petWord(d) : "Missing-" + LPK.fileName(d.name || LPKLists.petWord(d)));
    $$("[data-seg=flang]").forEach(function (s) {
      s.addEventListener("change", function () {
        state.lang = val("flang") || "en"; $$("label", s).forEach(function (l) { l.classList.toggle("on", l.querySelector("input").checked); });
        drawFlyers(); drawSocial(); var sv = LPK.store.get(KEY); if (sv) { sv.lang = state.lang; LPK.store.set(KEY, sv); }
      });
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-fmt]");
      if (b) { d.lang = state.lang; LPK.download(LPKFlyers.pdf(b.dataset.fmt, d), base + "-" + b.dataset.fmt + (state.lang === "es" ? "-es" : "") + ".pdf"); return; }
      var cp = e.target.closest("[data-copy]");
      if (cp) LPK.copy($("#" + cp.dataset.copy).value, cp);
    });
    $("#allPdf").onclick = function () {
      d.lang = state.lang; var F = LPKFlyers.FORMATS;
      var pages = Object.keys(F).map(function (k) { return { canvas: LPKFlyers.render(k, d), w: F[k].pw, h: F[k].ph }; });
      LPK.download(LPK.pdf(pages), base + "-all-flyers" + (state.lang === "es" ? "-es" : "") + ".pdf");
    };
    $("#dlSocial").onclick = function () { LPK.download(state.social.toDataURL("image/jpeg", 0.92), base + "-social.jpg"); };
    var sb = $("#shareBtn");
    if (sb) sb.onclick = function () {
      state.social.toBlob(function (blob) {
        var file = new File([blob], base + ".jpg", { type: "image/jpeg" });
        var data = { text: $("#post").value };
        if (navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
        if (d.url) data.url = d.url;
        navigator.share(data).catch(function () {});
      }, "image/jpeg", 0.92);
    };
    $("#editKit").onclick = function () { start(true); };
  }

  /* ---------------- START ---------------- */
  function start(editing) {
    root.innerHTML = formHtml(); bindForm();
    if (editing && state.d) {
      var d = state.d;
      ["name", "color", "breed", "phone", "city", "zip", "date", "reward"].forEach(function (k) { var el = document.getElementById(k); if (el && d[k] != null) el.value = d[k]; });
      $("#desc").value = d.description || ""; $("#seen").value = d.lastSeen || "";
      ["scared", "indoor", "medical", "meds", "newArea"].forEach(function (k) { var el = document.getElementById(k); if (el) el.checked = !!d[k]; });
      ["species", "size", "weather"].forEach(function (k) { var r = document.querySelector('input[name="' + k + '"][value="' + d[k] + '"]'); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
      if (d.slug && $("#publish")) { $("#publish").checked = false; $("#pubBox").classList.add("hidden"); $("#resume").innerHTML = '<div class="callout">Your pet page already exists. To change it, use the private link in your email. Edits here update your flyers only.</div>'; state.keepSlug = d.slug; }
      if (state.photo) setPhoto(state.photo);
    } else { showResume(); prefillFromProfile(); }
  }
  // When editing a kit that already has a page, keep the same address on the flyers
  var _finish = finish;
  finish = function (d) { if (state.keepSlug && !d.slug) { d.slug = state.keepSlug; d.address = LPK.petAddress(d.slug); d.url = LPK.petUrl(d.slug); } _finish(d); };

  start(false);
})();
