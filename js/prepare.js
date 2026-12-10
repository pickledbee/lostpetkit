/* Lost Pet Kit - Pet Safety Score and Pet Emergency Ready profiles */
(function () {
  var $ = LPK.$, $$ = LPK.$$, esc = LPK.esc;

  /* ---------------- PET SAFETY SCORE ---------------- */
  var ITEMS = [
    { id: "chip", q: "My pet has a registered microchip.", rec: "Check your pet's microchip registration", how: "A chip only helps if it's registered with your current phone number. Look up which company your chip uses, then call to confirm.", links: [["Look up my chip's company", "https://www.petmicrochiplookup.org/"], ["Microchip help", "microchip.html"]] },
    { id: "tag", q: "My pet wears a current ID tag.", rec: "Get an engraved ID tag", how: "A tag with your phone number is the fastest way home. Anyone can read it without a scanner.", links: [["Engraved pet ID tags", "amazon:engraved pet id tag"]] },
    { id: "photos", q: "I have recent, clear photos.", rec: "Take three photos today", how: "One of the face, one full side view, and one of any markings. Save them in a free emergency profile below.", links: [] },
    { id: "contact", q: "My contact information is up to date (tag and chip).", rec: "Update your contact details", how: "Moved or changed numbers? Update the tag and the microchip registry. This is the step most people forget.", links: [["Microchip help", "microchip.html"]] },
    { id: "profile", q: "I have an emergency pet profile.", rec: "Create a free emergency profile", how: "Save your pet's photo and details now. If they ever go missing, one button builds the whole kit.", links: [["Create a profile below", "#profiles"]] },
    { id: "collar", q: "My pet has a secure collar or harness.", rec: "Check the fit of the collar or harness", how: "You should fit two fingers under a collar, not more. Dogs that back out of collars do better in a well-fitted harness. Cats should wear breakaway collars.", links: [["Escape-resistant dog harnesses", "amazon:escape proof dog harness"], ["Breakaway cat collars", "amazon:breakaway cat collar"]] },
    { id: "home", q: "My home and yard are escape-resistant.", rec: "Walk your fence line and doorways", how: "Look for gaps, digging spots and gates that don't latch. Make a family habit of checking where the pet is before opening outside doors.", links: [["Pet gates", "amazon:pet gate for doorways"]] },
    { id: "sitter", q: "My pet sitter knows the emergency plan.", rec: "Make a Vacation Pet Safety Kit", how: "A printable sheet with feeding, vet info, emergency contacts and a what-to-do-if-missing plan.", links: [["Make a pet sitter sheet", "vacation.html"]] },
    { id: "who", q: "I know whom to contact if my pet disappears.", rec: "Save your local shelter numbers", how: "Know your local shelter, animal control and emergency vet before you need them.", links: [["Find shelters near me", "find"]] },
    { id: "gps", q: "I've thought about whether a GPS tracker fits my pet.", rec: "Learn whether a GPS tracker is right for your pet", how: "Trackers show live location but need charging and often a subscription. They're great for escape artists.", links: [["GPS tracker vs microchip guide", "gps-vs-microchip.html"], ["Pet GPS trackers", "amazon:dog gps tracker"]] }
  ];

  function linkHref(l) {
    if (l[1].indexOf("amazon:") === 0) return { href: LPK.amazon(l[1].slice(7)), ext: true, aff: true };
    if (l[1] === "find") return { href: "#findZip", ext: false };
    return { href: l[1], ext: /^http/.test(l[1]) };
  }

  var sc = document.getElementById("score");
  if (sc) {
    var saved = LPK.store.get("lpk_score", {});
    sc.innerHTML = '<div class="grid2"><div>' + ITEMS.map(function (it) {
      return '<label class="dash-item"><input type="checkbox" data-id="' + it.id + '"' + (saved[it.id] ? " checked" : "") + "><span>" + esc(it.q) + "</span></label>";
    }).join("") + '</div><div class="center"><div class="score-ring" id="ring"><span id="num">0</span></div><div id="scoreTxt" style="font-weight:800;color:var(--navy)"></div>' +
      '<div class="btnrow" style="justify-content:center"><button class="btn sm ghost" id="shareScore">Share my score</button><button class="btn sm ghost" id="resetScore">Reset</button></div></div></div>' +
      '<h3>Your personal recommendations</h3><div id="recs"></div>' +
      '<p class="small muted">This is a readiness checklist, not a scientific measure of pet safety. Some links are affiliate links: as an Amazon Associate we earn from qualifying purchases, at no extra cost to you. That is how this site stays free.</p>';
    function update() {
      var checked = $$("#score input:checked").map(function (c) { return c.dataset.id; });
      var s = {}; checked.forEach(function (k) { s[k] = true; }); LPK.store.set("lpk_score", s);
      var n = checked.length * 10;
      $("#num").textContent = n; $("#ring").style.background = "conic-gradient(var(--teal) " + (n * 3.6) + "deg,#e8edf2 0deg)";
      $("#scoreTxt").textContent = n === 100 ? "Excellent! Your pet is well prepared." : n >= 70 ? "Good! A few steps left." : n >= 40 ? "Room to improve." : "Let's get your pet prepared.";
      var todo = ITEMS.filter(function (it) { return !s[it.id]; });
      $("#recs").innerHTML = todo.length ? todo.map(function (it) {
        return '<div class="rec"><b>' + esc(it.rec) + "</b><br>" + esc(it.how) + (it.links.length ? '<div class="btnrow">' + it.links.map(function (l) {
          var h = linkHref(l); return '<a class="btn sm ' + (h.aff ? "teal" : "ghost") + '" href="' + esc(h.href) + '"' + (h.ext ? ' target="_blank" rel="noopener' + (h.aff ? " sponsored" : "") + '"' : "") + ">" + esc(l[0]) + "</a>";
        }).join("") + "</div>" : "") + "</div>";
      }).join("") : '<div class="ok">You\'ve done all ten steps. Share the score to help a friend get their pet ready too!</div>';
    }
    $$("#score input").forEach(function (c) { c.addEventListener("change", update); });
    $("#resetScore").onclick = function () { $$("#score input").forEach(function (c) { c.checked = false; }); update(); };
    $("#shareScore").onclick = function () {
      var txt = "My pet scored " + $("#num").textContent + "/100 on the free Pet Safety Score. How prepared is yours? " + LPK.siteUrl() + "/prepare.html";
      if (navigator.share) navigator.share({ text: txt }).catch(function () {}); else LPK.copy(txt, this);
    };
    update();
  }

  var fz = document.getElementById("findZipBtn");
  if (fz) fz.onclick = function () {
    var z = $("#findZip").value.trim(); if (!/^\d{5}$/.test(z)) { $("#findOut").innerHTML = '<div class="error">Please enter a 5-digit ZIP code.</div>'; return; }
    var C = window.LPK_CONTACTS, h = "";
    if (C && C.isLocal(z)) h += '<ul class="contact-list">' + C.list.filter(function (c) { return c.phone; }).map(function (c) { return "<li><b>" + esc(c.name) + "</b><br>" + esc(c.phone) + ' <span class="small muted">' + esc(c.type) + "</span></li>"; }).join("") + "</ul>";
    h += '<div class="btnrow">' + [["Animal shelters", "animal shelter"], ["Animal control", "animal control"], ["Emergency vets", "emergency veterinarian"]].map(function (x) { return '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + LPK.mapLink(x[1], z) + '">' + x[0] + "</a>"; }).join("") + "</div>";
    $("#findOut").innerHTML = h + '<p class="small muted">Tip: save these numbers in your phone now.</p>';
  };

  /* ---------------- EMERGENCY PROFILES (saved on this device only) ---------------- */
  var pr = document.getElementById("profiles");
  if (!pr) return;
  var editing = null, photo = null;
  function list() { return LPK.store.get("lpk_profiles", []) || []; }
  function save(arr) { return LPK.store.set("lpk_profiles", arr); }

  function renderList() {
    var arr = list(), h = "";
    if (arr.length) {
      h += arr.map(function (p) {
        return '<div class="rec" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' + (p.photo ? '<img src="' + p.photo + '" alt="" style="width:90px;height:90px;object-fit:cover;border-radius:10px">' : "") +
          '<div style="flex:1;min-width:180px"><b style="font-size:1.15rem">' + esc(p.name || "My pet") + "</b><br>" + esc([p.size, p.color, p.breed].filter(Boolean).join(" ")) + '<br><span class="tag">Emergency profile ready</span></div>' +
          '<div class="btnrow"><a class="btn coral" href="lost.html?profile=' + encodeURIComponent(p.id) + '">MY PET IS MISSING</a><button class="btn sm ghost" data-edit="' + p.id + '">Edit</button><button class="btn sm ghost" data-del="' + p.id + '">Delete</button></div></div>';
      }).join("");
    } else h += '<p class="muted">No profiles yet. Create one in about two minutes.</p>';
    h += '<button class="btn teal" id="addProfile">' + (arr.length ? "Add another pet" : "Create my pet's emergency profile") + "</button><div id='pform'></div>";
    pr.innerHTML = h;
    $("#addProfile").onclick = function () { form(null); };
    $$("[data-edit]", pr).forEach(function (b) { b.onclick = function () { form(list().filter(function (p) { return p.id === b.dataset.edit; })[0]); }; });
    $$("[data-del]", pr).forEach(function (b) { b.onclick = function () { if (confirm("Delete this profile from this device?")) { save(list().filter(function (p) { return p.id !== b.dataset.del; })); renderList(); } }; });
  }

  function form(p) {
    editing = p; photo = p ? p.photo : null; p = p || {};
    var f = '<div class="card"><h3 style="margin-top:0">' + (editing ? "Edit profile" : "New emergency profile") + "</h3>" +
      '<div class="photo-drop" id="pDrop">' + (photo ? '<img src="' + photo + '" alt="">' : "") + '<b>' + (photo ? "Tap to change photo" : "Tap to add a clear, recent photo") + '</b></div><input type="file" id="pPhoto" accept="image/*" class="hidden">' +
      '<div class="grid2" style="margin-top:14px"><div class="field"><label for="pName">Name</label><input type="text" id="pName" value="' + esc(p.name || "") + '"></div>' +
      '<div class="field"><label for="pSpecies">Type</label><select id="pSpecies"><option value="dog">Dog</option><option value="cat">Cat</option><option value="other">Other</option></select></div>' +
      '<div class="field"><label for="pColor">Color</label><input type="text" id="pColor" value="' + esc(p.color || "") + '"></div>' +
      '<div class="field"><label for="pBreed">Breed</label><input type="text" id="pBreed" value="' + esc(p.breed || "") + '"></div>' +
      '<div class="field"><label for="pSize">Size</label><select id="pSize"><option value="">-</option><option>Small</option><option>Medium</option><option>Large</option></select></div>' +
      '<div class="field"><label for="pZip">ZIP code</label><input type="text" id="pZip" maxlength="5" value="' + esc(p.zip || "") + '"></div></div>' +
      '<div class="field"><label for="pPublic">Details for a flyer</label><textarea id="pPublic" maxlength="220" placeholder="Red collar, white spot on chest">' + esc(p.public || "") + "</textarea></div>" +
      '<div class="field"><label for="pSecret">Secret marking <span class="opt">(never printed, for checking callers)</span></label><input type="text" id="pSecret" value="' + esc(p.secret || "") + '"></div>' +
      '<div class="grid2"><div class="field"><label for="pChip">Microchip number <span class="opt">(optional)</span></label><input type="text" id="pChip" value="' + esc(p.chip || "") + '"></div>' +
      '<div class="field"><label for="pChipCo">Microchip company</label><input type="text" id="pChipCo" value="' + esc(p.chipCo || "") + '"></div>' +
      '<div class="field"><label for="pPhone">Your phone</label><input type="tel" id="pPhone" value="' + esc(p.phone || "") + '"></div>' +
      '<div class="field"><label for="pEmail">Your email</label><input type="email" id="pEmail" value="' + esc(p.email || "") + '"></div></div>' +
      (LPK.apiReady() ? '<label class="check"><input type="checkbox" id="pRemind"> Email me once a year to update this photo, microchip and contact info. (No marketing emails. Unsubscribe any time.)</label>' : "") +
      '<p class="small muted">Saved only on this device. Nothing is uploaded unless you create a kit.</p><div id="pErr"></div><div class="btnrow"><button class="btn teal" id="pSave">Save profile</button><button class="btn ghost" id="pCancel">Cancel</button></div></div>';
    $("#pform").innerHTML = f;
    if (p.species) $("#pSpecies").value = p.species; if (p.size) $("#pSize").value = p.size;
    $("#pDrop").onclick = function () { $("#pPhoto").click(); };
    $("#pPhoto").onchange = function (e) { LPK.loadPhoto(e.target.files[0], 1100).then(function (d) { photo = d; $("#pDrop").innerHTML = '<img src="' + d + '" alt=""><b>Tap to change photo</b>'; }).catch(function (er) { $("#pErr").innerHTML = '<div class="error">' + esc(er.message) + "</div>"; }); };
    $("#pCancel").onclick = function () { $("#pform").innerHTML = ""; };
    $("#pSave").onclick = function () {
      var rec = { id: editing ? editing.id : "p" + Date.now().toString(36), photo: photo, name: $("#pName").value.trim(), species: $("#pSpecies").value, color: $("#pColor").value.trim(), breed: $("#pBreed").value.trim(),
        size: $("#pSize").value, zip: $("#pZip").value.trim(), public: $("#pPublic").value.trim(), secret: $("#pSecret").value.trim(), chip: $("#pChip").value.trim(), chipCo: $("#pChipCo").value.trim(),
        phone: $("#pPhone").value.trim(), email: $("#pEmail").value.trim(), updated: Date.now() };
      if (!rec.name) { $("#pErr").innerHTML = '<div class="error">Please add your pet\'s name.</div>'; return; }
      var arr = list().filter(function (x) { return x.id !== rec.id; }); arr.push(rec);
      if (!save(arr)) {
        // photo may be too big for storage: shrink and retry
        LPK.shrinkDataUrl(rec.photo, 600, 0.75).then(function (s) { rec.photo = s; arr[arr.length - 1] = rec; if (!save(arr)) $("#pErr").innerHTML = '<div class="error">This device is out of storage space.</div>'; else done(); });
      } else done();
      function done() {
        var rm = $("#pRemind");
        if (rm && rm.checked && /\S+@\S+\.\S+/.test(rec.email)) LPK.api("remind", { email: rec.email, pet: rec.name }).catch(function () {});
        renderList();
        var sc2 = document.querySelector('#score input[data-id="profile"]'); if (sc2 && !sc2.checked) { sc2.checked = true; sc2.dispatchEvent(new Event("change")); }
      }
    };
  }
  renderList();
})();
