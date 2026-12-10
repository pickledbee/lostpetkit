/* Lost Pet Kit - flyer, poster, sign and social image drawing.
   Everything is drawn on a canvas in the visitor's own browser.
   No QR codes, by design. */
(function () {
  var NAVY = "#1F3A5F", CORAL = "#E76F51", TEAL = "#2A9D8F", GRAY = "#5C6670", INK = "#1d2731";
  var FONT = "Helvetica, Arial, sans-serif";

  var T = {
    en: {
      lost: { dog: "MISSING DOG", cat: "MISSING CAT", other: "MISSING PET" },
      lostShort: { dog: "LOST DOG", cat: "LOST CAT", other: "LOST PET" },
      found: { dog: "FOUND DOG", cat: "FOUND CAT", other: "FOUND PET" },
      lastSeen: "Last seen", since: "Missing since", foundNear: "Found near", foundOn: "Found on",
      reward: "REWARD", call: "CALL OR TEXT", report: "Report sightings:", reportFound: "Owner? Contact the finder:",
      dontChase: "Please don't chase. Call or text right away.", meds: "Needs daily medication",
      claim: "Is this your pet? Be ready to describe a marking or show photos.",
      seen: "HAVE YOU SEEN", isYours: "IS THIS YOUR PET?",
      credit: "Made free at {d}. A lost pet owner should never have to pay.", locale: "en-US"
    },
    es: {
      lost: { dog: "PERRO PERDIDO", cat: "GATO PERDIDO", other: "MASCOTA PERDIDA" },
      lostShort: { dog: "PERRO PERDIDO", cat: "GATO PERDIDO", other: "MASCOTA PERDIDA" },
      found: { dog: "PERRO ENCONTRADO", cat: "GATO ENCONTRADO", other: "MASCOTA ENCONTRADA" },
      lastSeen: "Visto por última vez", since: "Perdido desde", foundNear: "Encontrado cerca de", foundOn: "Encontrado el",
      reward: "RECOMPENSA", call: "LLAME O ENVÍE MENSAJE", report: "Reporte avistamientos:", reportFound: "¿Es el dueño? Contacte:",
      dontChase: "Por favor no lo persiga. Llame o envíe mensaje de inmediato.", meds: "Necesita medicamento diario",
      claim: "¿Es su mascota? Prepárese para describir una marca o mostrar fotos.",
      seen: "¿HA VISTO A", isYours: "¿ES SU MASCOTA?",
      credit: "Hecho gratis en {d}. Nadie debería pagar por buscar a su mascota.", locale: "es-US"
    }
  };

  function t(d) { return T[d.lang] || T.en; }
  function sp(d) { return ({ dog: "dog", cat: "cat" })[d.species] || "other"; }
  function headline(d, short) { var L = t(d); return d.mode === "found" ? L.found[sp(d)] : (short ? L.lostShort : L.lost)[sp(d)]; }
  function fmtDate(d) {
    if (!d.date) return "";
    var x = new Date(d.date + "T12:00:00");
    return isNaN(x) ? d.date : x.toLocaleDateString(t(d).locale, { month: "long", day: "numeric", year: "numeric" });
  }
  function summary(d) {
    return [d.size, d.color, d.breed].filter(Boolean).join(" ").trim();
  }
  function contactLines(d) {
    var L = t(d), out = [];
    if (d.showPhone && d.phone) out.push({ label: L.call, value: d.phone });
    if (d.address) out.push({ label: d.mode === "found" ? L.reportFound : L.report, value: d.address });
    return out;
  }
  function font(ctx, size, weight) { ctx.font = (weight || "700") + " " + size + "px " + FONT; }

  /* Draw a photo in a box WITHOUT cutting off the pet: the whole photo is shown,
     and the empty space is filled with a soft blurred copy (white for ink saver). */
  function photo(ctx, img, x, y, w, h, bw) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = bw ? "#fff" : "#eef2f6"; ctx.fillRect(x, y, w, h);
    if (img) {
      var src = bw ? grayCopy(img) : img;
      // show the whole pet, allowing only a small trim at the edges
      var fit = Math.min(Math.max(w / img.width, h / img.height), Math.min(w / img.width, h / img.height) * 1.2);
      var dw = img.width * fit, dh = img.height * fit;
      if (!bw && (dw < w - 2 || dh < h - 2)) {
        // soft background in the photo's own average color
        var one = document.createElement("canvas"); one.width = one.height = 1;
        var oc = one.getContext("2d"); oc.drawImage(src, 0, 0, 1, 1);
        var px = oc.getImageData(0, 0, 1, 1).data;
        ctx.fillStyle = "rgb(" + px[0] + "," + px[1] + "," + px[2] + ")"; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.fillRect(x, y, w, h);
      }
      ctx.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    ctx.restore();
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = bw ? "#000" : NAVY; ctx.strokeRect(x, y, w, h); ctx.restore();
  }
  var grayCache = new WeakMap();
  function grayCopy(img) {
    if (grayCache.has(img)) return grayCache.get(img);
    var c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    var g = c.getContext("2d"); g.drawImage(img, 0, 0);
    var p = g.getImageData(0, 0, c.width, c.height), a = p.data;
    for (var i = 0; i < a.length; i += 4) { var v = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11; a[i] = a[i + 1] = a[i + 2] = v; }
    g.putImageData(p, 0, 0); grayCache.set(img, c); return c;
  }

  function lineCount(ctx, text, maxW) {
    var words = String(text || "").split(/\s+/), line = "", n = 0;
    words.forEach(function (w) { var test = line ? line + " " + w : w; if (ctx.measureText(test).width > maxW && line) { n++; line = w; } else line = test; });
    return line ? n + 1 : n;
  }

  /* ---------- Main portrait flyer. H can be shorter (used by tear-off). ---------- */
  function flyer(ctx, W, H, d, o) {
    o = o || {};
    var bw = !!o.bw, poster = !!o.poster, L = t(d), M = 60, inner = W - M * 2;
    var accent = bw ? "#000" : (d.mode === "found" ? TEAL : CORAL);
    var band = bw ? "#000" : NAVY;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);

    // ---- measure the text blocks first, then give the photo what's left
    var detail = [];
    var sum = summary(d);
    var descr = [sum, d.description].filter(Boolean).join(". ").replace(/\.\./g, ".");
    if (poster) descr = sum || d.description || "";
    if (d.mode === "found") {
      if (d.lastSeen) detail.push({ k: L.foundNear, v: d.lastSeen });
      if (d.date) detail.push({ k: L.foundOn, v: fmtDate(d) });
    } else {
      if (d.lastSeen) detail.push({ k: L.lastSeen, v: d.lastSeen });
      if (d.date && !poster) detail.push({ k: L.since, v: fmtDate(d) });
    }
    var descSize = poster ? 56 : 42, descLines = 0;
    font(ctx, descSize, "700");
    if (descr) descLines = Math.min(poster ? 2 : 3, lineCount(ctx, descr, inner));
    var detSize = poster ? 46 : 36;
    var contacts = contactLines(d);

    var headH = poster ? 260 : 210;
    var nameH = d.mode === "found" ? 80 : (d.name ? (poster ? 150 : 115) : 10);
    var descH = descLines * (descSize * 1.2) + 10;
    var detH = detail.length * (detSize * 1.35) + 6;
    var medsH = d.meds && d.mode !== "found" ? 52 : 0;
    var rewardH = d.reward && d.mode !== "found" ? (poster ? 110 : 88) : 0;
    var noteH = (d.mode === "found" || (sp(d) === "dog" && !poster)) ? 52 : 0;
    var contactH = Math.max(1, contacts.length) * (poster ? 112 : 92) + 36;
    var footH = 52;
    var photoH = H - (headH + nameH + descH + detH + medsH + rewardH + noteH + contactH + footH + 50);
    photoH = Math.max(H * 0.22, photoH);

    // ---- header band
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, headH);
    ctx.fillStyle = "#fff";
    var hs = LPK.fit(ctx, headline(d, poster), inner, poster ? 210 : 170, 60, "900");
    font(ctx, hs, "900"); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(headline(d, poster), W / 2, headH / 2 + 6);
    ctx.textBaseline = "alphabetic";
    var y = headH;

    // ---- name / subtitle
    if (d.mode === "found") {
      ctx.fillStyle = band; font(ctx, LPK.fit(ctx, L.isYours, inner, 64, 30, "800"), "800");
      ctx.fillText(L.isYours, W / 2, y + 62); y += nameH;
    } else if (d.name) {
      ctx.fillStyle = band; var ns = LPK.fit(ctx, d.name.toUpperCase(), inner, poster ? 140 : 104, 40, "900");
      font(ctx, ns, "900"); ctx.fillText(d.name.toUpperCase(), W / 2, y + nameH - 22); y += nameH;
    } else y += nameH;

    // ---- photo
    photo(ctx, d.photo, M, y + 8, inner, photoH, bw); y += photoH + 30;

    // ---- description
    if (descLines) {
      ctx.fillStyle = INK; font(ctx, descSize, "700");
      y = LPK.wrap(ctx, descr, W / 2, y + descSize * 0.9, inner, descSize * 1.2, poster ? 2 : 3, "center") - descSize * 0.2 + 10;
    }
    // ---- details
    detail.forEach(function (it) {
      var txt = it.k + ": " + it.v;
      font(ctx, LPK.fit(ctx, txt, inner, detSize, 22, "600"), "600"); ctx.fillStyle = INK; ctx.textAlign = "center";
      ctx.fillText(txt, W / 2, y + detSize); y += detSize * 1.35;
    });
    y += 6;
    if (medsH) { ctx.fillStyle = accent; font(ctx, 38, "800"); ctx.fillText(L.meds.toUpperCase(), W / 2, y + 40); y += medsH; }
    if (rewardH) {
      ctx.fillStyle = bw ? "#000" : "#F4A261"; var rh = rewardH - 14;
      ctx.fillRect(M + 80, y + 4, inner - 160, rh);
      ctx.fillStyle = bw ? "#fff" : INK; var rt = L.reward + ": " + d.reward;
      font(ctx, LPK.fit(ctx, rt, inner - 200, poster ? 76 : 58, 26, "900"), "900");
      ctx.textBaseline = "middle"; ctx.fillText(rt, W / 2, y + 4 + rh / 2 + 2); ctx.textBaseline = "alphabetic";
      y += rewardH;
    }
    if (noteH) {
      ctx.fillStyle = GRAY; font(ctx, 32, "600");
      var nt = d.mode === "found" ? L.claim : L.dontChase;
      font(ctx, LPK.fit(ctx, nt, inner, 32, 20, "600"), "600");
      ctx.fillText(nt, W / 2, y + 36); y += noteH;
    }

    // ---- contact band (always at the bottom)
    var cy = H - footH - contactH;
    ctx.fillStyle = band; ctx.fillRect(0, cy, W, contactH);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    var rowH = poster ? 112 : 92, ry = cy + 22;
    contacts.forEach(function (c) {
      font(ctx, poster ? 34 : 28, "700"); ctx.fillStyle = bw ? "#ddd" : "#c9d6e3"; ctx.fillText(c.label, W / 2, ry + 28);
      ctx.fillStyle = "#fff"; font(ctx, LPK.fit(ctx, c.value, inner, poster ? 78 : 60, 24, "900"), "900");
      ctx.fillText(c.value, W / 2, ry + rowH - 10); ry += rowH;
    });

    // ---- credit line
    ctx.fillStyle = GRAY; var cr = L.credit.replace("{d}", LPK.displayDomain());
    font(ctx, LPK.fit(ctx, cr, inner, 24, 14, "500"), "500");
    ctx.fillText(cr, W / 2, H - 18);
  }

  /* ---------- Tear-off tabs version ---------- */
  function tearoff(ctx, W, H, d, o) {
    var top = Math.round(H * 0.73);
    var c = document.createElement("canvas"); c.width = W; c.height = top;
    flyer(c.getContext("2d"), W, top, d, o);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.drawImage(c, 0, 0);

    var y0 = top + 18, n = 7, tw = W / n, maxLen = H - y0 - 44;
    // what goes on each tab: name, phone, and the web address split so it never runs off the tab
    var lines = [{ t: (d.mode === "found" ? headline(d, true) : (d.name || headline(d, true))).toUpperCase(), s: 32, w: "900", c: d.mode === "found" ? TEAL : CORAL }];
    if (d.showPhone && d.phone) lines.push({ t: d.phone, s: 30, w: "900", c: INK });
    if (d.address) {
      font(ctx, 22, "700");
      if (ctx.measureText(d.address).width <= maxLen) lines.push({ t: d.address, s: 22, w: "700", c: NAVY });
      else {
        var cut = d.address.lastIndexOf("/");
        lines.push({ t: d.address.slice(0, cut + 1), s: 22, w: "600", c: NAVY });
        lines.push({ t: d.address.slice(cut + 1), s: 28, w: "900", c: NAVY });
      }
    }
    lines.forEach(function (l) { l.size = LPK.fit(ctx, l.t, maxLen, l.s, 13, l.w); });
    var total = lines.reduce(function (s, l) { return s + l.size * 1.18; }, 0);

    // cut lines
    ctx.strokeStyle = "#9aa5b1"; ctx.lineWidth = 2; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(W, y0);
    for (var i = 1; i < n; i++) { ctx.moveTo(i * tw, y0); ctx.lineTo(i * tw, H); }
    ctx.stroke(); ctx.setLineDash([]);
    // little "tear here" label
    ctx.fillStyle = "#9aa5b1"; font(ctx, 18, "700"); ctx.textAlign = "right";
    ctx.fillText(d.lang === "es" ? "CORTE Y LLEVE" : "TEAR ONE OFF", W - 14, y0 - 6);

    for (var j = 0; j < n; j++) {
      ctx.save();
      ctx.translate(j * tw + tw / 2, (y0 + H) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      var yy = -total / 2;
      lines.forEach(function (l) {
        yy += l.size * 0.95;
        font(ctx, l.size, l.w); ctx.fillStyle = l.c; ctx.fillText(l.t, 0, yy);
        yy += l.size * 0.23;
      });
      ctx.restore();
    }
  }

  /* ---------- 4 mini flyers on one sheet ---------- */
  function mini(ctx, W, H, d, o) {
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    flyer(c.getContext("2d"), W, H, d, o);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    var hw = W / 2, hh = H / 2, pad = 14;
    for (var i = 0; i < 4; i++) {
      var x = (i % 2) * hw, y = Math.floor(i / 2) * hh;
      ctx.drawImage(c, x + pad, y + pad, hw - pad * 2, hh - pad * 2);
    }
    ctx.strokeStyle = "#aaa"; ctx.setLineDash([12, 10]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hw, 0); ctx.lineTo(hw, H); ctx.moveTo(0, hh); ctx.lineTo(W, hh); ctx.stroke(); ctx.setLineDash([]);
  }

  /* ---------- Landscape window sign ---------- */
  function windowSign(ctx, W, H, d, o) {
    var bw = o && o.bw, L = t(d), M = 50;
    var accent = bw ? "#000" : (d.mode === "found" ? TEAL : CORAL);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
    var pw = Math.round(W * 0.45);
    photo(ctx, d.photo, M, 70, pw, H - 140, bw);
    var x = M + pw + 50, tw = W - x - M, cx = x + tw / 2, y = 110;
    ctx.textAlign = "center";
    if (d.mode === "found") {
      ctx.fillStyle = accent; font(ctx, LPK.fit(ctx, headline(d), tw, 120, 40, "900"), "900"); ctx.fillText(headline(d), cx, y + 90); y += 150;
      ctx.fillStyle = NAVY; font(ctx, LPK.fit(ctx, L.isYours, tw, 80, 30, "900"), "900"); ctx.fillText(L.isYours, cx, y + 60); y += 110;
    } else {
      ctx.fillStyle = accent; font(ctx, LPK.fit(ctx, L.seen, tw, 96, 40, "900"), "900"); ctx.fillText(L.seen, cx, y + 80); y += 120;
      var nm = (d.name || "").toUpperCase() + "?";
      if (d.lang === "es") nm = (d.name || "").toUpperCase() + "?";
      ctx.fillStyle = NAVY; font(ctx, LPK.fit(ctx, nm, tw, 170, 50, "900"), "900"); ctx.fillText(nm, cx, y + 150); y += 190;
    }
    var sm = summary(d) || d.description || "";
    if (sm) { ctx.fillStyle = INK; font(ctx, 46, "700"); y = LPK.wrap(ctx, sm, cx, y + 40, tw, 56, 2, "center") + 6; }
    if (d.lastSeen) { var ls = (d.mode === "found" ? L.foundNear : L.lastSeen) + ": " + d.lastSeen; font(ctx, LPK.fit(ctx, ls, tw, 38, 20, "600"), "600"); ctx.fillText(ls, cx, y + 30); y += 56; }
    if (d.reward && d.mode !== "found") { ctx.fillStyle = bw ? "#000" : CORAL; font(ctx, 54, "900"); ctx.fillText(L.reward + ": " + d.reward, cx, y + 56); y += 80; }
    var cs = contactLines(d), by = H - 70 - cs.length * 100;
    ctx.fillStyle = bw ? "#000" : NAVY; ctx.fillRect(x - 10, by - 10, tw + 20, cs.length * 100 + 10);
    cs.forEach(function (c, i) {
      ctx.fillStyle = "#c9d6e3"; font(ctx, 28, "700"); ctx.fillText(c.label, cx, by + 30 + i * 100);
      ctx.fillStyle = "#fff"; font(ctx, LPK.fit(ctx, c.value, tw - 20, 62, 22, "900"), "900"); ctx.fillText(c.value, cx, by + 84 + i * 100);
    });
  }

  /* ---------- Square social media image ---------- */
  function social(ctx, S, d) {
    var L = t(d), accent = d.mode === "found" ? TEAL : CORAL, M = 44;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, S, S);
    // header band
    var bandH = d.city ? 172 : 140;
    ctx.fillStyle = accent; ctx.fillRect(0, 0, S, bandH);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    font(ctx, LPK.fit(ctx, headline(d), S - M * 2, 104, 40, "900"), "900");
    ctx.fillText(headline(d), S / 2, 104);
    if (d.city) {
      var city = d.city.toUpperCase();
      font(ctx, LPK.fit(ctx, city, S - M * 2, 46, 20, "800"), "800");
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillText(city, S / 2, 152);
    }
    // bottom panel lines (measured first)
    var lines = [];
    var title = d.mode === "found" ? L.isYours : (d.name || "").toUpperCase();
    if (title) lines.push({ t: title, s: 78, w: "900", c: "#fff", gap: 8 });
    var sum = summary(d);
    if (sum) lines.push({ t: sum, s: 38, w: "700", c: "#dfe8f2", gap: 6 });
    if (d.lastSeen) lines.push({ t: (d.mode === "found" ? L.foundNear : L.lastSeen) + ": " + d.lastSeen, s: 36, w: "600", c: "#dfe8f2", gap: 12 });
    if (d.reward && d.mode !== "found") lines.push({ t: L.reward + ": " + d.reward, s: 40, w: "900", c: INK, pill: "#F4A261", gap: 18 });
    contactLines(d).forEach(function (c) { lines.push({ t: c.value, s: 50, w: "900", c: "#F4A261", gap: 8 }); });
    var panelH = 0;
    lines.forEach(function (l) { panelH += l.s * 1.08 + l.gap + (l.pill ? 18 : 0); });
    panelH += 92;                                   // padding + credit line
    var panelY = S - panelH;
    // photo fills the space between band and panel
    var py = bandH + 20, ph = panelY - py - 20;
    photo(ctx, d.photo, M, py, S - M * 2, ph, false);
    // panel
    ctx.fillStyle = NAVY; ctx.fillRect(0, panelY, S, panelH);
    var y = panelY + 26;
    lines.forEach(function (l) {
      var size = LPK.fit(ctx, l.t, S - M * 2 - (l.pill ? 60 : 0), l.s, 18, l.w);
      font(ctx, size, l.w);
      if (l.pill) {
        var w = ctx.measureText(l.t).width + 60, h = size + 20;
        ctx.fillStyle = l.pill; roundRect(ctx, S / 2 - w / 2, y, w, h, h / 2); ctx.fill();
        ctx.fillStyle = l.c; ctx.textBaseline = "middle"; ctx.fillText(l.t, S / 2, y + h / 2 + 2); ctx.textBaseline = "alphabetic";
        y += h + l.gap;
      } else {
        ctx.fillStyle = l.c; ctx.fillText(l.t, S / 2, y + size * 0.85); y += size * 1.08 + l.gap;
      }
    });
    ctx.fillStyle = "#9fb3c8"; font(ctx, 24, "600");
    var share = (d.lang === "es" ? "Por favor comparta  \u2022  Kit gratis: " : "Please share  \u2022  Free kit: ") + LPK.displayDomain();
    font(ctx, LPK.fit(ctx, share, S - M * 2, 26, 16, "600"), "600"); ctx.fillText(share, S / 2, S - 32);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------- Public API ---------- */
  var FORMATS = {
    color: { label: "Full-page color flyer", use: "Poles, store boards, vet offices", w: 1275, h: 1650, pw: 612, ph: 792, draw: function (x, W, H, d) { flyer(x, W, H, d, {}); } },
    bw: { label: "Black & white ink saver", use: "Print lots of copies cheaply", w: 1275, h: 1650, pw: 612, ph: 792, draw: function (x, W, H, d) { flyer(x, W, H, d, { bw: true }); } },
    tear: { label: "Tear-off contact tabs", use: "Community bulletin boards", w: 1275, h: 1650, pw: 612, ph: 792, draw: function (x, W, H, d) { tearoff(x, W, H, d, { bw: false }); } },
    poster: { label: "Large-print poster", use: "Busy roads, readable from a car", w: 1275, h: 1650, pw: 612, ph: 792, draw: function (x, W, H, d) { flyer(x, W, H, d, { poster: true }); } },
    window: { label: "Window sign", use: "Your window, car, or a friendly store", w: 1650, h: 1275, pw: 792, ph: 612, draw: function (x, W, H, d) { windowSign(x, W, H, d, {}); } },
    mini: { label: "Mini-flyers (4 per page)", use: "Hand to neighbors and drivers", w: 1275, h: 1650, pw: 612, ph: 792, draw: function (x, W, H, d) { mini(x, W, H, d, { bw: false }); } }
  };

  function render(fmt, d) {
    var f = FORMATS[fmt], c = document.createElement("canvas");
    c.width = f.w; c.height = f.h; f.draw(c.getContext("2d"), f.w, f.h, d); return c;
  }

  window.LPKFlyers = {
    FORMATS: FORMATS,
    render: render,
    pdf: function (fmt, d) { var f = FORMATS[fmt]; return LPK.pdf([{ canvas: render(fmt, d), w: f.pw, h: f.ph }]); },
    social: function (d) { var c = document.createElement("canvas"); c.width = c.height = 1080; social(c.getContext("2d"), 1080, d); return c; },
    headline: headline,
    summary: summary
  };
})();
