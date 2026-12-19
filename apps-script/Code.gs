/**
 * LOST PET KIT - Google Apps Script backend
 * -----------------------------------------
 * Handles shareable pet pages, private sighting reports, private management
 * links, safety checks, alerts, the daily summary and automatic clean-up.
 *
 * SETUP (full click-by-click steps are in SETUP-STEPS.txt):
 *   1. Paste this whole file into Code.gs and save.
 *   2. Run the function "setup" once and click Allow.
 *   3. Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 *   4. Copy the Web app URL into js/config.js on the website AND into WEBAPP_URL below.
 */

// ===================== SETTINGS =====================
var SPREADSHEET_ID = "1yIiedKGE9co5f8vcoxdwqsGoSzN1EfTJw1sqzEYUgIM";
var SITE_URL = "https://bringpethome.com";   // change when you buy a domain (no slash at the end)
var DISPLAY_DOMAIN = "BringPetHome.com";                                      // e.g. "LostPetKit.com" (empty = use SITE_URL)
var WEBAPP_URL = "https://script.google.com/macros/s/AKfycbwwJHReYwscYqdR0IDHUwTZgcQ2YYboht9yR_wIw8o7uMp4tpk-Ie2xSTW6AeCgAvz7EQ/exec";                                          // paste your /exec Web app URL here after deploying
var ADMIN_EMAIL = "";                                         // empty = your own Google account email
var SITE_NAME = "Lost Pet Kit";
var LISTING_DAYS = 60;      // pet pages stay live this long (owners can renew)
var CLEANUP_DAYS = 30;      // personal info deleted this many days after a page ends
var MAX_LISTINGS_PER_EMAIL_PER_DAY = 3;
var MAX_LISTINGS_PER_HOUR = 60;
var MAX_SIGHTINGS_PER_PAGE_PER_HOUR = 20;
// ====================================================

var HEADERS = {
  Listings: ["slug", "created", "updated", "status", "mode", "species", "name", "color", "breed", "size", "description", "lastSeen", "city", "zip", "date", "reward", "meds", "phone", "email", "tokenHash", "photoId", "expires", "flags", "reportCount", "foundAt", "foundMessage", "staff", "ref"],
  Sightings: ["id", "slug", "created", "when", "where", "details", "name", "contact", "status", "flags", "vid"],
  Reports: ["slug", "created", "vid", "reason"],
  Reminders: ["email", "pet", "created", "lastSent", "token", "active"],
  Stories: ["id", "created", "status", "petName", "species", "town", "story", "name", "email"],
  Log: ["time", "type", "detail"]
};

var RISK = [
  [/send (me )?(the )?money/i, "money request"], [/gift ?cards?/i, "gift card"], [/\bzelle\b/i, "Zelle"], [/\bvenmo\b/i, "Venmo"],
  [/cash ?app/i, "Cash App"], [/paypal/i, "PayPal"], [/western union|moneygram|wire (transfer|the money)/i, "wire transfer"],
  [/shipping (fee|cost|money)|transport (fee|cost)/i, "shipping fee"], [/verif(y|ication) code|\bcode\b[^.]{0,40}\b(text|sent|phone)|\b(text|sent)\b[^.]{0,40}\bcode\b/i, "verification code"],
  [/bitcoin|crypto|\busdt\b/i, "crypto"], [/pay (me )?(first|upfront|up front|before)/i, "payment first"]
];
var LINK_RISK = [/https?:\/\//i, /www\./i, /\b[a-z0-9-]+\.(com|net|org|xyz|info|ru|io|co|top|site|online|link)\b/i];

// ===================== WEB ENTRY POINTS =====================
function doGet(e) {
  rememberUrl_();
  var p = (e && e.parameter) || {};
  try {
    if (p.admin) return adminAction_(p);
    if (p.unsub) return unsubscribe_(p.unsub);
    if (p.action === "get") return json_(getListing_(p.id));
    if (p.action === "stories") return json_(getStories_());
    return json_({ ok: true, service: SITE_NAME });
  } catch (err) {
    log_("error", "doGet: " + err);
    return json_({ ok: false, error: friendly_(err) });
  }
}

function doPost(e) {
  rememberUrl_();
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    switch (b.action) {
      case "create": return json_(createListing_(b));
      case "sighting": return json_(addSighting_(b));
      case "report": return json_(addReport_(b));
      case "mget": return json_(manageGet_(b));
      case "mupdate": return json_(manageUpdate_(b));
      case "mfound": return json_(manageFound_(b));
      case "mrenew": return json_(manageRenew_(b));
      case "mdelete": return json_(manageDelete_(b));
      case "remind": return json_(addReminder_(b));
      case "contact": return json_(contact_(b));
      case "story": return json_(addStory_(b));
      default: return json_({ ok: false, error: "Unknown request." });
    }
  } catch (err) {
    log_("error", "doPost: " + err + (err.stack ? " " + err.stack : ""));
    return json_({ ok: false, error: friendly_(err) });
  }
}

// ===================== LISTINGS =====================
function createListing_(b) {
  if (clip_(b.website, 50)) return { ok: true, slug: null };       // spam bot honeypot
  var mode = b.mode === "found" ? "found" : "lost";
  var species = ["dog", "cat"].indexOf(b.species) >= 0 ? b.species : "other";
  var email = clip_(b.email, 100).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new UserError("Please enter a valid email address.");
  var name = clip_(b.name, 30), lastSeen = clip_(b.lastSeen, 80), zip = clip_(b.zip, 5);
  if (mode === "lost" && !name) throw new UserError("Please add your pet's name.");
  if (!lastSeen) throw new UserError("Please add where the pet was last seen.");
  if (!/^\d{5}$/.test(zip)) throw new UserError("Please add a 5-digit ZIP code.");
  if (!b.photo || b.photo.length > 2500000) throw new UserError("Please add a photo (smaller than 2 MB).");

  if (!rate_("em:" + email, MAX_LISTINGS_PER_EMAIL_PER_DAY, 86400)) throw new UserError("You've created several pages today. Please use the private links in your email to update them.");
  if (!rate_("global:create", MAX_LISTINGS_PER_HOUR, 3600)) throw new UserError("We're very busy right now. Please try again in a few minutes. Your flyers can still be printed.");

  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = sheet_("Listings"), existing = {};
    sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().forEach(function (r) { existing[r[0]] = true; });
    var stem = (mode === "found" ? "found-" + species : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 20) || "pet";
    if (/^[0-9-]+$/.test(stem)) stem = "pet-" + stem;
    var slug;
    for (var i = 0; i < 50; i++) { slug = stem + "-" + (1000 + Math.floor(Math.random() * 9000)); if (!existing[slug]) break; }

    var blob = Utilities.newBlob(Utilities.base64Decode(b.photo), "image/jpeg", slug + ".jpg");
    var file = photoFolder_().createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var token = newToken_();
    var rec = {
      slug: slug, created: now_(), updated: now_(), mode: mode, species: species, name: name,
      color: clip_(b.color, 40), breed: clip_(b.breed, 40), size: clip_(b.size, 10), description: clip_(b.description, 220),
      lastSeen: lastSeen, city: clip_(b.city, 40), zip: "'" + zip, date: clip_(b.date, 10), reward: mode === "lost" ? clip_(b.reward, 20) : "",
      meds: b.meds ? "yes" : "", phone: clip_(b.phone, 20), email: email, tokenHash: hash_(token), photoId: file.getId(),
      expires: new Date(Date.now() + LISTING_DAYS * 864e5).toISOString(), reportCount: 0, staff: b.staff ? "yes" : "", ref: clip_(b.ref, 60)
    };
    var flags = riskFlags_([rec.name, rec.description, rec.reward, rec.lastSeen, rec.color, rec.breed, rec.city].join(" "), true);
    rec.flags = flags.join(", ");
    rec.status = flags.length ? "held" : "active";
    append_("Listings", rec);
  } finally { lock.releaseLock(); }

  var manage = SITE_URL + "/manage.html?t=" + token;
  var page = petUrl_(slug);
  var petName = rec.mode === "found" ? "the " + species + " you found" : rec.name;
  sendMail_(email, (rec.status === "held" ? "Your pet page is being checked: " : "Your pet page is ready: ") + (rec.mode === "found" ? "Found " + species : rec.name),
    box_("Your pet page" + (rec.status === "held" ? " will be live shortly" : " is live")) +
    p_(rec.status === "held" ? "Every new page gets a quick safety check. Yours will appear soon. Your flyers are ready to print now." : "People can now see " + esc_(petName) + "'s page and send sightings to you privately.") +
    p_("<b>Pet page (printed on your flyers):</b><br><a href='" + page + "'>" + esc_(displayPet_(slug)) + "</a>") +
    p_("<b>Your private management link</b> (keep it private, it's like a key):<br><a href='" + manage + "'>Edit, mark " + (rec.mode === "found" ? "reunited" : "found") + ", renew or delete your page</a>") +
    safety_() + p_("Your page stays active for " + LISTING_DAYS + " days, and you can renew it any time.") + sig_(), false);

  if (rec.status === "held") alertAdmin_("Held for review: new listing " + slug,
    p_("A new listing was held because it contains: <b>" + esc_(rec.flags) + "</b>") + listingSummary_(rec) +
    actions_([["Approve and publish", "approve", "listing", slug], ["Remove", "remove", "listing", slug]]));
  CacheService.getScriptCache().remove("L:" + slug);
  return { ok: true, slug: slug, status: rec.status };
}

function getListing_(id) {
  id = clip_(id, 60).toLowerCase();
  var cache = CacheService.getScriptCache(), hit = cache.get("L:" + id);
  if (hit) return JSON.parse(hit);
  var r = find_("Listings", "slug", id);
  if (!r) return { ok: false, error: "Not found" };
  var st = r.status;
  var out;
  if (st === "held") out = { ok: true, listing: { slug: id, status: "held" } };
  else if (st !== "active" && st !== "found") out = { ok: true, listing: { slug: id, status: "ended" } };
  else out = {
    ok: true, listing: {
      slug: r.slug, status: st, mode: r.mode, species: r.species, name: r.name, color: r.color, breed: r.breed, size: r.size,
      description: r.description, lastSeen: r.lastSeen, city: r.city, date: dateStr_(r.date), reward: r.reward, meds: r.meds === "yes",
      phone: r.phone, foundMessage: r.foundMessage,
      photoUrl: r.photoId ? "https://lh3.googleusercontent.com/d/" + r.photoId + "=w1200" : "",
      photoUrl2: r.photoId ? "https://drive.google.com/thumbnail?id=" + r.photoId + "&sz=w1200" : ""
    }
  };
  cache.put("L:" + id, JSON.stringify(out), 120);
  return out;
}

// ===================== SIGHTINGS =====================
function addSighting_(b) {
  if (clip_(b.website, 50)) return { ok: true };
  var slug = clip_(b.id, 60).toLowerCase(), L = find_("Listings", "slug", slug);
  if (!L || L.status !== "active") throw new UserError("This pet page isn't accepting messages right now.");
  var vid = clip_(b.vid, 40) || "anon";
  if (!rate_("s:" + slug, MAX_SIGHTINGS_PER_PAGE_PER_HOUR, 3600)) throw new UserError("This page has received a lot of messages. Please try again a little later.");
  if (!rate_("sv:" + vid, 6, 3600)) throw new UserError("You've sent several messages. Please wait a little before sending more.");
  var s = { id: "s" + Date.now().toString(36) + Math.floor(Math.random() * 1000), slug: slug, created: now_(), when: clip_(b.when, 60), where: clip_(b.where, 100),
    details: clip_(b.details, 600), name: clip_(b.name, 40), contact: clip_(b.contact, 80), vid: vid };
  if (!s.where && !s.details) throw new UserError("Please add a short message.");
  var flags = riskFlags_(s.where + " " + s.details + " " + s.name, true).concat(riskFlags_(s.contact, false));
  s.flags = flags.join(", ");
  s.status = flags.length ? "held" : "sent";
  append_("Sightings", s);
  if (s.status === "sent") relaySighting_(L, s);
  else alertAdmin_("Held for review: message for " + slug,
    p_("This message was held because it contains: <b>" + esc_(s.flags) + "</b>") + sightingHtml_(s) +
    actions_([["Forward to owner", "fwd", "sighting", s.id], ["Discard", "discard", "sighting", s.id]]));
  return { ok: true };
}

function relaySighting_(L, s) {
  var lost = L.mode === "lost";
  sendMail_(L.email, lost ? "New sighting: someone may have seen " + L.name : "Someone thinks the pet you found is theirs",
    box_(lost ? "Someone may have seen " + esc_(L.name) + "!" : "A possible owner sent you a message") +
    sightingHtml_(s) +
    (lost ? p_("Go to the spot as soon as you can. Bring treats and something that smells like home. If " + esc_(L.name) + " is scared, sit down and let them come to you.")
      : p_("Before you hand the pet over, ask them to describe the detail you kept private, or to show photos or vet records. Meet in a public place.")) +
    safety_() + sig_(), false);
}

function sightingHtml_(s) {
  return "<div style='background:#f6f8fa;border-left:5px solid #2A9D8F;padding:12px 16px;margin:12px 0'>" +
    (s.when ? "<b>When:</b> " + esc_(s.when) + "<br>" : "") + (s.where ? "<b>Where:</b> " + esc_(s.where) + "<br>" : "") +
    (s.details ? "<b>Message:</b> " + esc_(s.details) + "<br>" : "") +
    (s.name || s.contact ? "<b>From:</b> " + esc_([s.name, s.contact].filter(String).join(", ")) : "<i>No contact info was left.</i>") + "</div>";
}

// ===================== REPORTS =====================
function addReport_(b) {
  var slug = clip_(b.id, 60).toLowerCase(), vid = clip_(b.vid, 40), L = find_("Listings", "slug", slug);
  if (!L) throw new UserError("Listing not found.");
  if (!vid) throw new UserError("Please try again.");
  if (!rate_("rv:" + vid, 10, 86400)) return { ok: true };
  var week = Date.now() - 7 * 864e5, seen = {}, dup = false;
  rows_("Reports").forEach(function (r) {
    if (r.slug !== slug) return;
    if (r.vid === vid) dup = true;
    if (new Date(r.created).getTime() > week) seen[r.vid] = true;
  });
  if (dup) return { ok: true };       // one report per visitor, duplicates ignored
  append_("Reports", { slug: slug, created: now_(), vid: vid, reason: clip_(b.reason, 20) });
  seen[vid] = true;
  var count = Object.keys(seen).length;
  var flags = String(L.flags || "");
  var ch = { reportCount: count };
  // Reports never remove a listing on their own. At 3+ different reporters, a person reviews it.
  if (count >= 3 && flags.indexOf("reports") < 0 && flags.indexOf("reviewed") < 0) {
    ch.flags = (flags ? flags + ", " : "") + "reports";
    alertAdmin_("Please review: " + slug + " was reported " + count + " times",
      p_("Different visitors reported this listing (latest reason: <b>" + esc_(b.reason) + "</b>). It is still visible until you decide.") +
      listingSummary_(L) + actions_([["Keep it (looks fine)", "keep", "listing", slug], ["Remove it", "remove", "listing", slug]]));
  }
  update_("Listings", L, ch);
  return { ok: true };
}

// ===================== OWNER MANAGEMENT (private link) =====================
function byToken_(t) {
  t = clip_(t, 100);
  if (t.length < 40) throw new UserError("This private link isn't valid.");
  var L = find_("Listings", "tokenHash", hash_(t));
  if (!L || ["deleted", "archived", "removed"].indexOf(L.status) >= 0) throw new UserError("This private link is no longer valid.");
  return L;
}

function manageGet_(b) {
  var L = byToken_(b.t), photo = "";
  if (L.photoId) { try { photo = Utilities.base64Encode(DriveApp.getFileById(L.photoId).getBlob().getBytes()); } catch (e) {} }
  var sightings = rows_("Sightings").filter(function (s) { return s.slug === L.slug && s.status === "sent"; })
    .map(function (s) { return { created: s.created, when: s.when, where: s.where, details: s.details, name: s.name, contact: s.contact }; }).reverse();
  return {
    ok: true, photo: photo, sightings: sightings,
    listing: { slug: L.slug, status: L.status, mode: L.mode, species: L.species, name: L.name, description: L.description, lastSeen: L.lastSeen,
      reward: L.reward, phone: L.phone, date: dateStr_(L.date), expires: dateStr_(L.expires), foundAt: L.foundAt, foundMessage: L.foundMessage }
  };
}

function manageUpdate_(b) {
  var L = byToken_(b.t);
  var ch = { description: clip_(b.description, 220), lastSeen: clip_(b.lastSeen, 80) || L.lastSeen, reward: L.mode === "lost" ? clip_(b.reward, 20) : "", phone: clip_(b.phone, 20), updated: now_() };
  var flags = riskFlags_([ch.description, ch.lastSeen, ch.reward].join(" "), true);
  if (flags.length && L.status === "active") {
    ch.status = "held"; ch.flags = flags.join(", ");
    alertAdmin_("Held for review: edited listing " + L.slug, p_("An owner edit contains: <b>" + esc_(ch.flags) + "</b>") + listingSummary_(Object.assign({}, L, ch)) +
      actions_([["Approve", "approve", "listing", L.slug], ["Remove", "remove", "listing", L.slug]]));
  }
  update_("Listings", L, ch);
  CacheService.getScriptCache().remove("L:" + L.slug);
  return { ok: true, status: ch.status || L.status };
}

function manageFound_(b) {
  var L = byToken_(b.t), msg = clip_(b.message, 300);
  if (riskFlags_(msg, true).length) msg = "";
  update_("Listings", L, { status: "found", foundAt: now_(), foundMessage: msg, updated: now_() });
  CacheService.getScriptCache().remove("L:" + L.slug);
  log_("found", L.slug);
  return { ok: true };
}

function manageRenew_(b) {
  var L = byToken_(b.t);
  var ch = { expires: new Date(Date.now() + LISTING_DAYS * 864e5).toISOString(), updated: now_() };
  if (L.status === "expired") ch.status = "active";
  update_("Listings", L, ch);
  CacheService.getScriptCache().remove("L:" + L.slug);
  return { ok: true };
}

function manageDelete_(b) {
  var L = byToken_(b.t);
  wipeListing_(L, "deleted");
  return { ok: true };
}

function wipeListing_(L, status) {
  if (L.photoId) { try { DriveApp.getFileById(L.photoId).setTrashed(true); } catch (e) {} }
  update_("Listings", L, { status: status, email: "", phone: "", tokenHash: "", photoId: "", description: "", reward: "", updated: now_() });
  CacheService.getScriptCache().remove("L:" + L.slug);
}

// ===================== REMINDERS + CONTACT =====================
function addReminder_(b) {
  var email = clip_(b.email, 100).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new UserError("Please enter a valid email.");
  if (!rate_("rm:" + email, 3, 86400)) return { ok: true };
  var pet = clip_(b.pet, 30);
  var dup = rows_("Reminders").some(function (r) { return r.email === email && r.pet === pet && String(r.active) !== "no"; });
  if (!dup) append_("Reminders", { email: email, pet: pet, created: now_(), lastSent: "", token: "t" + newToken_().slice(0, 31), active: "yes" });
  return { ok: true };
}

function contact_(b) {
  if (clip_(b.website, 50)) return { ok: true };
  var email = clip_(b.email, 100), msg = clip_(b.message, 1500), topic = clip_(b.topic, 60), name = clip_(b.name, 40);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !msg) throw new UserError("Please add your email and a message.");
  if (!rate_("c:" + email.toLowerCase(), 3, 86400) || !rate_("global:contact", 30, 3600)) throw new UserError("Thanks! We've already received your messages and will reply soon.");
  alertAdmin_("Contact form: " + topic, p_("<b>From:</b> " + esc_(name) + " &lt;" + esc_(email) + "&gt;") + p_(esc_(msg).replace(/\n/g, "<br>")), email);
  sendMail_(email, "We got your message - " + SITE_NAME,
    box_("Thanks for reaching out!") + p_("We read every message and will reply soon. In the meantime, here are quick answers:") +
    "<ul><li><b>Edit, renew, mark found or delete a pet page:</b> open the private link in the email we sent when you created the page.</li>" +
    "<li><b>Lost the private link?</b> Reply to this email from the same address you used, and include the pet page address.</li>" +
    "<li><b>Is it really free?</b> Yes. A lost pet owner should never have to pay.</li>" +
    "<li><b>Shelters and businesses:</b> free tools are at <a href='" + SITE_URL + "/partners.html'>" + SITE_URL + "/partners.html</a></li></ul>" + sig_(), false);
  return { ok: true };
}

function unsubscribe_(tok) {
  tok = clip_(tok, 40);
  var n = 0;
  rows_("Reminders").forEach(function (r) { if (r.token === tok) { update_("Reminders", r, { active: "no" }); n++; } });
  return html_(n ? "You're unsubscribed" : "Link not found", n ? "You won't get any more yearly reminders." : "This link may have already been used.");
}

// ===================== ADMIN (links in your alert emails) =====================
function adminAction_(p) {
  var key = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY");
  if (!key || p.key !== key) return html_("Not allowed", "This link isn't valid.");
  var label = { approve: "Approve and publish this listing", remove: "Remove this listing", keep: "Keep this listing", fwd: "Forward this message to the owner", discard: "Discard this message", publish: "Publish this Home Safe story", reject: "Do not publish this story" }[p["do"]];
  if (!label) return html_("Unknown action", "");
  if (p.confirm !== "1") {
    var url = webUrl_() + "?admin=1&key=" + encodeURIComponent(p.key) + "&do=" + encodeURIComponent(p["do"]) + "&type=" + encodeURIComponent(p.type) + "&id=" + encodeURIComponent(p.id) + "&confirm=1";
    return html_(label + "?", "Item: <b>" + esc_(p.id) + "</b><br><br><a href='" + url + "' style='display:inline-block;background:#E76F51;color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:bold'>Yes, " + label.toLowerCase() + "</a>");
  }
  if (p.type === "listing") {
    var L = find_("Listings", "slug", p.id);
    if (!L) return html_("Not found", "");
    if (p["do"] === "approve") {
      update_("Listings", L, { status: L.status === "held" ? "active" : L.status, flags: (L.flags ? L.flags + ", " : "") + "approved", updated: now_() });
      if (L.email) sendMail_(L.email, "Your pet page is now live", box_("Your pet page is live") + p_("<a href='" + petUrl_(L.slug) + "'>" + esc_(displayPet_(L.slug)) + "</a>") + sig_(), false);
    } else if (p["do"] === "remove") wipeListing_(L, "removed");
    else if (p["do"] === "keep") update_("Listings", L, { flags: String(L.flags || "").replace(/,?\s*reports/, "") + ", reviewed" });
    CacheService.getScriptCache().remove("L:" + L.slug);
    return html_("Done", "Listing <b>" + esc_(L.slug) + "</b> updated.");
  }
  if (p.type === "sighting") {
    var S = find_("Sightings", "id", p.id);
    if (!S) return html_("Not found", "");
    if (p["do"] === "fwd") { var L2 = find_("Listings", "slug", S.slug); if (L2 && L2.email) relaySighting_(L2, S); update_("Sightings", S, { status: "sent" }); }
    else update_("Sightings", S, { status: "discarded" });
    return html_("Done", "Message updated.");
  }
  if (p.type === "story") {
    var St = find_("Stories", "id", p.id);
    if (!St) return html_("Not found", "");
    update_("Stories", St, { status: p["do"] === "publish" ? "published" : "rejected" });
    CacheService.getScriptCache().remove("stories");
    return html_("Done", p["do"] === "publish" ? "The story is now on the Home Safe wall." : "The story will not be published.");
  }
  return html_("Unknown item", "");
}

// ===================== HOME SAFE STORIES =====================
// Families send a short reunion story. Nothing is public until you tap Publish in the alert email.
function addStory_(b) {
  if (clip_(b.website, 50)) return { ok: true };
  var email = clip_(b.email, 100), story = clip_(b.story, 900), petName = clip_(b.petName, 30);
  if (!petName || story.length < 30) throw new UserError("Please add your pet's name and a few sentences about how they came home.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new UserError("Please enter a valid email address. It is never shown.");
  if (!rate_("st:" + email.toLowerCase(), 2, 86400) || !rate_("global:story", 20, 3600)) throw new UserError("Thanks! We already have your story.");
  var rec = { id: "s" + Date.now().toString(36) + Math.floor(Math.random() * 1000), created: now_(), status: "waiting", petName: petName,
    species: ["dog", "cat"].indexOf(b.species) >= 0 ? b.species : "other", town: clip_(b.town, 40), story: story, name: clip_(b.name, 30), email: email };
  var flags = riskFlags_([rec.story, rec.town, rec.name, rec.petName].join(" "), true);
  append_("Stories", rec);
  alertAdmin_("New Home Safe story: " + petName, (flags.length ? p_("<b style='color:#E76F51'>Warning: " + esc_(flags.join(", ")) + "</b>") : "") +
    p_("<b>" + esc_(petName) + "</b> (" + esc_(rec.species) + ") from " + esc_(rec.town || "no town given") + "<br>Shared by: " + esc_(rec.name || "first name not given") + " &lt;" + esc_(email) + "&gt;") +
    "<div style='background:#f6f8fa;padding:12px 16px'>" + esc_(story) + "</div>" +
    actions_([["Publish it", "publish", "story", rec.id], ["Don't publish", "reject", "story", rec.id]]), email);
  return { ok: true };
}
function getStories_() {
  var c = CacheService.getScriptCache(), hit = c.get("stories");
  if (hit) return JSON.parse(hit);
  var list = rows_("Stories").filter(function (r) { return r.status === "published"; }).reverse().slice(0, 60).map(function (r) {
    return { petName: r.petName, species: r.species, town: r.town, story: r.story, name: r.name, date: dateStr_(r.created) };
  });
  var out = { ok: true, stories: list };
  c.put("stories", JSON.stringify(out), 600);
  return out;
}

// ===================== DAILY JOB (runs every morning) =====================
function dailyJob() {
  var now = Date.now(), dayAgo = now - 864e5, out = { newL: 0, found: 0, sightings: 0, held: [], heldS: [], reported: [], active: 0, expired: 0, cleaned: 0, reminders: 0 };

  rows_("Listings").forEach(function (L) {
    var created = new Date(L.created).getTime(), updated = new Date(L.updated || L.created).getTime();
    if (created > dayAgo) out.newL++;
    if (L.status === "found" && new Date(L.foundAt).getTime() > dayAgo) out.found++;
    if (L.status === "held") out.held.push(L.slug);
    if (String(L.flags).indexOf("reports") >= 0 && L.status === "active") out.reported.push(L.slug);
    if (L.status === "active") out.active++;
    // expire old pages and send the owner a fresh private link to renew
    if ((L.status === "active" || L.status === "held") && L.expires && new Date(L.expires).getTime() < now) {
      var token = newToken_();
      update_("Listings", L, { status: "expired", tokenHash: hash_(token), updated: now_() });
      CacheService.getScriptCache().remove("L:" + L.slug);
      out.expired++;
      if (L.email) sendMail_(L.email, "Your pet page has paused: " + (L.name || "found " + L.species),
        box_("Your pet page has paused after " + LISTING_DAYS + " days") +
        p_("Still searching? You can make it live again for another " + LISTING_DAYS + " days with one click. Here is your new private link (the old one no longer works):") +
        p_("<a href='" + SITE_URL + "/manage.html?t=" + token + "'>Renew, mark found, or delete my page</a>") +
        p_("If you don't renew, your photo and contact details are deleted in " + CLEANUP_DAYS + " days.") + sig_(), false);
      return;
    }
    // clean up personal info 30 days after a page ends
    if (["expired", "found", "deleted", "removed"].indexOf(L.status) >= 0 && updated < now - CLEANUP_DAYS * 864e5 && (L.email || L.photoId || L.phone)) {
      wipeListing_(L, L.status === "found" ? "found-archived" : "archived");
      out.cleaned++;
    }
  });

  var oldSlugs = {};
  rows_("Listings").forEach(function (L) { if (/archived|deleted|removed/.test(L.status)) oldSlugs[L.slug] = true; });
  rows_("Sightings").forEach(function (s) {
    if (new Date(s.created).getTime() > dayAgo) out.sightings++;
    if (s.status === "held") out.heldS.push(s.id);
    if (oldSlugs[s.slug] && (s.contact || s.name)) update_("Sightings", s, { contact: "", name: "" });
  });

  // yearly "update your pet's info" reminders (opt-in only)
  rows_("Reminders").forEach(function (r) {
    if (String(r.active) !== "yes" || out.reminders >= 20) return;
    var last = new Date(r.lastSent || r.created).getTime();
    if (last < now - 365 * 864e5) {
      var ok = sendMail_(r.email, "Yearly check: is " + (r.pet || "your pet") + "'s info up to date?",
        box_("A quick yearly safety check for " + esc_(r.pet || "your pet")) +
        "<ul><li>Take a new, clear photo and update your emergency profile.</li><li>Confirm your phone number with the microchip company.</li><li>Check that the ID tag is readable and current.</li></ul>" +
        p_("<a href='" + SITE_URL + "/prepare.html'>Take the free Pet Safety Score</a>") +
        p_("<small>You asked for this once-a-year reminder. <a href='" + webUrl_() + "?unsub=" + r.token + "'>Unsubscribe</a></small>") + sig_(), false);
      if (ok) { update_("Reminders", r, { lastSent: now_() }); out.reminders++; }
    }
  });

  // site check
  var site = "not checked";
  try { site = "HTTP " + UrlFetchApp.fetch(SITE_URL + "/index.html", { muteHttpExceptions: true, followRedirects: true }).getResponseCode(); } catch (e) { site = "ERROR " + e; }
  var quota = MailApp.getRemainingDailyQuota();

  var key = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY");
  function links(arr, type) {
    return arr.length ? "<ul>" + arr.slice(0, 15).map(function (id) {
      var base = webUrl_() + "?admin=1&key=" + key + "&type=" + type + "&id=" + encodeURIComponent(id) + "&do=";
      return "<li>" + esc_(id) + " - " + (type === "listing" ? "<a href='" + petUrl_(id) + "'>view</a> | <a href='" + base + "approve'>approve</a> | <a href='" + base + "keep'>keep</a> | <a href='" + base + "remove'>remove</a>"
        : "<a href='" + base + "fwd'>forward</a> | <a href='" + base + "discard'>discard</a>") + "</li>";
    }).join("") + "</ul>" : " none";
  }
  alertAdmin_("Daily summary: " + out.newL + " new, " + out.found + " home safe",
    box_("Lost Pet Kit daily summary") +
    "<table cellpadding='6' style='border-collapse:collapse'>" +
    row_("New pet pages (24h)", out.newL) + row_("Marked found (24h)", out.found) + row_("Sightings sent (24h)", out.sightings) +
    row_("Active pages", out.active) + row_("Paused today (60 days)", out.expired) + row_("Cleaned up (privacy)", out.cleaned) +
    row_("Yearly reminders sent", out.reminders) + row_("Website check", site) + row_("Emails left today", quota) + "</table>" +
    (quota < 20 ? p_("<b style='color:#c0392b'>Email quota is getting low.</b> Owner emails pause when it runs out and resume tomorrow.") : "") +
    p_("<b>Listings waiting for you:</b>" + links(out.held, "listing")) +
    p_("<b>Reported listings (still visible):</b>" + links(out.reported, "listing")) +
    p_("<b>Messages waiting for you:</b>" + links(out.heldS, "sighting")));
}

// ===================== ONE-TIME SETUP =====================
function setup() {
  Object.keys(HEADERS).forEach(function (n) { sheet_(n); });
  var ss = ss_(), first = ss.getSheetByName("Sheet1");
  if (first && ss.getSheets().length > 1 && first.getLastRow() === 0) ss.deleteSheet(first);
  photoFolder_();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_KEY")) props.setProperty("ADMIN_KEY", newToken_().slice(0, 32));
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "dailyJob") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("dailyJob").timeBased().everyDays(1).atHour(7).create();
  MailApp.sendEmail(admin_(), "Lost Pet Kit is set up", "Setup worked. Sheets, photo folder and the daily 7am summary are ready.\nNext: Deploy > New deployment > Web app.");
  Logger.log("Setup complete. Check your email. Next step: Deploy > New deployment > Web app.");
}

// ===================== HELPERS =====================
function UserError(msg) { this.message = msg; this.user = true; }
UserError.prototype = Object.create(Error.prototype);
function friendly_(err) { return err && err.user ? err.message : "Something went wrong on our end. Please try again."; }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function html_(title, body) {
  return HtmlService.createHtmlOutput("<div style='font-family:Arial,sans-serif;max-width:560px;margin:40px auto;padding:20px'><h2 style='color:#1F3A5F'>" + esc_(title) + "</h2><p>" + body + "</p></div>").setTitle(SITE_NAME);
}
function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function sheet_(name) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(HEADERS[name]); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight("bold"); }
  return sh;
}
function rows_(name) {
  var sh = sheet_(name), v = sh.getDataRange().getValues(), h = v[0], out = [];
  for (var i = 1; i < v.length; i++) { var o = { _row: i + 1 }; for (var j = 0; j < h.length; j++) o[h[j]] = v[i][j] instanceof Date ? v[i][j].toISOString() : v[i][j]; out.push(o); }
  return out;
}
function find_(name, key, value) { var all = rows_(name); for (var i = all.length - 1; i >= 0; i--) if (String(all[i][key]) === String(value)) return all[i]; return null; }
function append_(name, obj) { var h = HEADERS[name]; sheet_(name).appendRow(h.map(function (k) { return cell_(obj[k]); })); }
function update_(name, rowObj, changes) {
  var sh = sheet_(name), h = HEADERS[name];
  Object.keys(changes).forEach(function (k) { var c = h.indexOf(k); if (c >= 0) { sh.getRange(rowObj._row, c + 1).setValue(cell_(changes[k])); rowObj[k] = changes[k]; } });
}
function cell_(v) { if (v == null) return ""; if (typeof v === "string" && /^[=+\-@]/.test(v)) return "'" + v; return v; }
function clip_(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n); }
function esc_(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function now_() { return new Date().toISOString(); }
function dateStr_(v) { if (!v) return ""; var s = String(v); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : Utilities.formatDate(new Date(v), "America/Chicago", "yyyy-MM-dd"); }
function newToken_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""); }
function hash_(s) { return "h" + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)).map(function (b) { return ((b < 0 ? b + 256 : b).toString(16)).padStart(2, "0"); }).join(""); }
function riskFlags_(text, checkLinks) {
  var f = [];
  RISK.forEach(function (r) { if (r[0].test(text)) f.push(r[1]); });
  if (checkLinks && LINK_RISK.some(function (r) { return r.test(text); })) f.push("outside link");
  return f;
}
function rate_(key, max, seconds) {
  var c = CacheService.getScriptCache(), k = "rate:" + key, n = Number(c.get(k) || 0);
  if (n >= max) return false; c.put(k, String(n + 1), seconds); return true;
}
function photoFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("PHOTO_FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder("Lost Pet Kit Photos"); props.setProperty("PHOTO_FOLDER_ID", f.getId()); return f;
}
function rememberUrl_() {
  try { var u = ScriptApp.getService().getUrl(); if (u && /\/exec$/.test(u)) PropertiesService.getScriptProperties().setProperty("WEBAPP_URL", u); } catch (e) {}
}
function webUrl_() { return WEBAPP_URL || PropertiesService.getScriptProperties().getProperty("WEBAPP_URL") || ""; }
function admin_() { return ADMIN_EMAIL || Session.getEffectiveUser().getEmail(); }
function petUrl_(slug) { return SITE_URL + "/" + slug; }
function displayPet_(slug) { return (DISPLAY_DOMAIN || SITE_URL.replace(/^https?:\/\//, "")) + "/" + slug; }
function log_(type, detail) { try { sheet_("Log").appendRow([now_(), type, String(detail).slice(0, 1000)]); } catch (e) {} }

function sendMail_(to, subject, htmlBody, isAdmin, replyTo) {
  var left = MailApp.getRemainingDailyQuota();
  if (left < (isAdmin ? 1 : 4)) { log_("quota", "Skipped email to " + to + ": " + subject); return false; }  // keeps a few for admin alerts
  var opts = { htmlBody: "<div style='font-family:Arial,sans-serif;font-size:15px;color:#1d2731;max-width:600px'>" + htmlBody + "</div>", name: SITE_NAME };
  if (replyTo) opts.replyTo = replyTo;
  MailApp.sendEmail(to, subject, subject, opts);
  return true;
}
function alertAdmin_(subject, body, replyTo) { return sendMail_(admin_(), "[Lost Pet Kit] " + subject, body, true, replyTo); }
function box_(t) { return "<div style='background:#1F3A5F;color:#fff;padding:16px 20px;border-radius:10px;font-size:20px;font-weight:bold'>" + t + "</div>"; }
function p_(t) { return "<p style='margin:14px 0'>" + t + "</p>"; }
function row_(k, v) { return "<tr><td style='border-bottom:1px solid #eee'>" + k + "</td><td style='border-bottom:1px solid #eee'><b>" + esc_(v) + "</b></td></tr>"; }
function safety_() {
  return "<div style='background:#FDECE7;border-left:5px solid #E76F51;padding:12px 16px;margin:16px 0'><b>Stay safe:</b> Be careful with anyone who asks for money before you see the pet, or asks for a code sent to your phone. A real finder can describe a marking that isn't on your flyer. Meet in a public place, and pay any reward only after the pet is safely back.</div>";
}
function sig_() { return "<p style='color:#5C6670;font-size:13px;margin-top:24px'>" + SITE_NAME + " - A lost pet owner should never have to pay.<br><a href='" + SITE_URL + "'>" + SITE_URL.replace(/^https?:\/\//, "") + "</a></p>"; }
function listingSummary_(L) {
  return "<div style='background:#f6f8fa;padding:12px 16px;margin:12px 0'><b>" + esc_(L.mode === "found" ? "FOUND " + L.species : L.name) + "</b> (" + esc_(L.species) + ")<br>" +
    esc_([L.size, L.color, L.breed].filter(String).join(" ")) + "<br>" + esc_(L.description) + "<br>Last seen: " + esc_(L.lastSeen) + ", " + esc_(L.city) + " " + esc_(L.zip) +
    (L.reward ? "<br>Reward: " + esc_(L.reward) : "") + "<br>Owner email: " + esc_(L.email) + (L.photoId ? "<br><a href='https://drive.google.com/file/d/" + L.photoId + "/view'>View photo</a>" : "") + "</div>";
}
function actions_(list) {
  var key = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY"), base = webUrl_();
  if (!base) return p_("<i>Paste your Web app URL into WEBAPP_URL in Code.gs to get one-click buttons here.</i>");
  return "<p>" + list.map(function (a) {
    return "<a href='" + base + "?admin=1&key=" + key + "&do=" + a[1] + "&type=" + a[2] + "&id=" + encodeURIComponent(a[3]) + "' style='display:inline-block;margin:4px 8px 4px 0;background:" + (a[1] === "remove" || a[1] === "discard" ? "#E76F51" : "#2A9D8F") + ";color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold'>" + a[0] + "</a>";
  }).join("") + "</p>";
}
