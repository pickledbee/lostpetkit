/* Printable pet ID wallet card + "pets home alone" card. Nothing leaves the device. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var photo = "";
  function e(s) { return (window.LPK && LPK.esc) ? LPK.esc(s) : String(s || "").replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function v(id) { return ($(id).value || "").trim(); }
  function line(label, val) { return val ? '<div class="idc-l"><span>' + label + '</span><b>' + e(val) + "</b></div>" : ""; }
  function render() {
    var name = v("c_name") || "Pet's name";
    var idCard = '<div class="idc"><div class="idc-head">PET ID</div><div class="idc-body">' +
      (photo ? '<img class="idc-photo" src="' + photo + '" alt="">' : '<div class="idc-photo idc-ph">&#128062;</div>') +
      '<div class="idc-info"><div class="idc-name">' + e(name) + "</div>" +
      line("Type", [v("c_species"), v("c_breed")].filter(Boolean).join(", ")) + line("Color", v("c_color")) +
      line("Chip #", v("c_chip")) + line("Chip co.", v("c_chipco")) + line("Vet", v("c_vet")) + line("Medical", v("c_med")) +
      line("Owner", [v("c_owner"), v("c_phone")].filter(Boolean).join("  ")) + "</div></div></div>";
    var alone = '<div class="idc alone"><div class="idc-head">MY PETS ARE HOME ALONE</div><div class="idc-body"><div class="idc-info">' +
      '<div class="idc-msg">If I am hurt or unable to speak, please make sure my pets are cared for.</div>' +
      line("Pets", v("c_pets") || name) + line("Contact", v("c_emerg")) + line("Vet", v("c_vet")) + line("Owner", v("c_owner")) + "</div></div></div>";
    var html = "";
    for (var i = 0; i < 4; i++) html += idCard + alone;
    $("cardSheet").innerHTML = html;
  }
  document.querySelectorAll(".card input, .card select").forEach(function (el) { el.addEventListener("input", render); el.addEventListener("change", render); });
  $("c_photo").addEventListener("change", function () {
    var f = this.files && this.files[0]; if (!f) return;
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var s = 240, c = document.createElement("canvas"); c.width = c.height = s;
      var m = Math.min(img.width, img.height), x = (img.width - m) / 2, y = (img.height - m) / 2;
      c.getContext("2d").drawImage(img, x, y, m, m, 0, 0, s, s);
      photo = c.toDataURL("image/jpeg", 0.85); URL.revokeObjectURL(url); render();
    };
    img.src = url;
  });
  $("printCards").addEventListener("click", function () {
    render(); document.body.classList.add("print-cards"); window.print();
    setTimeout(function () { document.body.classList.remove("print-cards"); }, 500);
    if (window.gtag) gtag("event", "print_id_cards");
  });
  render();
})();
