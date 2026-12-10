/* Lost Pet Kit - Vacation Pet Safety Kit (printable pet sitter sheet) */
(function () {
  var box = document.getElementById("vacation"); if (!box) return;
  var $ = LPK.$, esc = LPK.esc, photo = null;
  var F = [
    ["vName", "Pet's name", "text", ""], ["vType", "Type and breed", "text", "Dog, Beagle mix"],
    ["vFeed", "Feeding (what, how much, when)", "area", "1 cup dry food at 7am and 6pm. No table scraps."],
    ["vMeds", "Medications and care", "area", "None"], ["vHabits", "Habits, fears and escape risks", "area", "Afraid of thunder. Will dart out the front door. Use the back door."],
    ["vOwner", "Owner name and cell phone", "text", ""], ["vAway", "Travel dates and where we'll be", "text", "June 3 to June 10, Orlando"],
    ["vBackup", "Backup contact (name and phone)", "text", ""], ["vVet", "Regular vet (name and phone)", "text", ""],
    ["vEr", "Emergency vet (name and phone)", "text", ""], ["vChip", "Microchip number and company", "text", ""],
    ["vHouse", "House notes (leash, food, supplies)", "area", "Leash hangs by the back door. Food in the pantry."]
  ];
  var saved = LPK.store.get("lpk_vacation", {});
  var profiles = LPK.store.get("lpk_profiles", []) || [];
  var h = '<div class="card">' + (profiles.length ? '<div class="field"><label for="vProf">Fill in from an emergency profile</label><select id="vProf"><option value="">Choose a pet...</option>' + profiles.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>"; }).join("") + "</select></div>" : "") +
    '<div class="field"><label>Photo <span class="opt">(optional)</span></label><input type="file" id="vPhoto" accept="image/*"></div><div class="grid2">' +
    F.map(function (f) {
      var v = saved[f[0]] || "";
      return '<div class="field"' + (f[2] === "area" ? ' style="grid-column:1/-1"' : "") + '><label for="' + f[0] + '">' + f[1] + "</label>" +
        (f[2] === "area" ? '<textarea id="' + f[0] + '" placeholder="' + esc(f[3]) + '">' + esc(v) + "</textarea>" : '<input type="text" id="' + f[0] + '" placeholder="' + esc(f[3]) + '" value="' + esc(v) + '">') + "</div>";
    }).join("") + '</div><div class="field"><label for="vZip">ZIP code where the pet is staying</label><input type="text" id="vZip" maxlength="5" value="' + esc(saved.vZip || "") + '"></div>' +
    '<div class="btnrow"><button class="btn coral" id="vMake">Make my pet sitter sheet (PDF)</button></div><p class="small muted">Saved on this device so you can reuse it next trip.</p></div>';
  box.innerHTML = h;

  var vp = $("#vProf");
  if (vp) vp.onchange = function () {
    var p = profiles.filter(function (x) { return x.id === vp.value; })[0]; if (!p) return;
    $("#vName").value = p.name || ""; $("#vType").value = [p.species, p.breed].filter(Boolean).join(", ");
    $("#vChip").value = [p.chip, p.chipCo].filter(Boolean).join(", "); $("#vZip").value = p.zip || "";
    if (p.phone) $("#vOwner").value = p.phone; if (p.photo) photo = p.photo;
  };
  $("#vPhoto").onchange = function (e) { LPK.loadPhoto(e.target.files[0], 900).then(function (d) { photo = d; }); };

  $("#vMake").onclick = function () {
    var data = {}; F.forEach(function (f) { data[f[0]] = $("#" + f[0]).value.trim(); }); data.vZip = $("#vZip").value.trim();
    LPK.store.set("lpk_vacation", data);
    (photo ? LPK.img(photo) : Promise.resolve(null)).then(function (img) {
      var c = document.createElement("canvas"); c.width = 1275; c.height = 1650; var x = c.getContext("2d"), W = 1275, M = 70;
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, 1650);
      x.fillStyle = "#1F3A5F"; x.fillRect(0, 0, W, 170);
      x.fillStyle = "#fff"; x.font = "900 64px Helvetica, Arial, sans-serif"; x.textAlign = "left"; x.fillText("PET SITTER INFO SHEET", M, 95);
      x.font = "600 34px Helvetica, Arial, sans-serif"; x.fillText((data.vName || "My pet") + (data.vType ? "  •  " + data.vType : ""), M, 145);
      var y = 210, colW = W - M * 2;
      if (img) { var s = Math.min(300 / img.width, 300 / img.height); x.drawImage(img, W - M - img.width * s, y, img.width * s, img.height * s); colW = W - M * 2 - 330; }
      function sec(label, text, w) {
        if (!text) return;
        x.fillStyle = "#E76F51"; x.font = "800 26px Helvetica, Arial, sans-serif"; x.fillText(label.toUpperCase(), M, y + 26); y += 38;
        x.fillStyle = "#1d2731"; x.font = "500 30px Helvetica, Arial, sans-serif"; y = LPK.wrap(x, text, M, y + 26, w || W - M * 2, 38, 4) + 18;
      }
      sec("Owner", data.vOwner, colW); sec("Away", data.vAway, colW); sec("Backup contact", data.vBackup, colW); sec("Regular vet", data.vVet, colW);
      y = Math.max(y, img ? 540 : y);
      sec("Emergency vet", data.vEr); sec("Feeding", data.vFeed); sec("Medications and care", data.vMeds); sec("Habits, fears and escape risks", data.vHabits);
      sec("Microchip", data.vChip); sec("House notes", data.vHouse);
      // missing plan box
      var bh = 1650 - y - 90; if (bh < 300) bh = 300;
      var by = 1650 - bh - 60;
      x.fillStyle = "#FDECE7"; x.fillRect(M - 20, by, W - M * 2 + 40, bh); x.fillStyle = "#E76F51"; x.fillRect(M - 20, by, 10, bh);
      x.fillStyle = "#1F3A5F"; x.font = "900 36px Helvetica, Arial, sans-serif"; x.fillText("IF " + (data.vName || "THE PET").toUpperCase() + " GOES MISSING", M + 10, by + 52);
      x.fillStyle = "#1d2731"; x.font = "500 28px Helvetica, Arial, sans-serif";
      var steps = ["1. Call the owner and the backup contact right away.",
        "2. Search the house, garage and yard first. Pets often hide nearby.",
        "3. Don't chase. Sit down, speak softly, and toss treats.",
        "4. Go to " + LPK.displayDomain() + " and tap I LOST A PET for free flyers, posts and a checklist.",
        "5. Call local shelters and animal control" + (data.vZip ? " near " + data.vZip : "") + ", and the microchip company."];
      var yy = by + 100; steps.forEach(function (s) { yy = LPK.wrap(x, s, M + 10, yy, W - M * 2 - 20, 36, 2) + 8; });
      x.fillStyle = "#5C6670"; x.font = "500 22px Helvetica, Arial, sans-serif"; x.textAlign = "center";
      x.fillText("Made free at " + LPK.displayDomain() + ". A lost pet owner should never have to pay.", W / 2, 1650 - 24);
      LPK.download(LPK.pdf([{ canvas: c, w: 612, h: 792 }]), LPK.fileName(data.vName || "pet") + "-sitter-sheet.pdf");
    });
  };
})();
