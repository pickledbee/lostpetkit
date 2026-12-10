/* Lost Pet Kit - situation-specific checklists and ready-made messages */
(function () {
  function petWord(d) { return d.species === "cat" ? "cat" : d.species === "dog" ? "dog" : "pet"; }
  function nm(d) { return d.name || ("your " + petWord(d)); }

  function lostChecklist(d) {
    var L = [], w = petWord(d), n = nm(d), cat = d.species === "cat", dog = d.species === "dog";
    L.push({ id: "home", group: "Right now", text: "Search your home and yard again: closets, behind appliances, under beds, garages, sheds, under decks and inside parked cars." });
    if (cat) L.push({ id: "cat-close", group: "Right now", text: "Most missing cats hide very close to home, often within a few houses. Search slowly and quietly, and look under porches, decks, bushes and sheds." });
    if (d.indoor) L.push({ id: "indoor", group: "Right now", text: "Indoor-only cats are usually frightened and silent. Search at night with a flashlight (look for eye shine), and ask neighbors for permission to check their garages, sheds and crawl spaces." });
    if (d.scared) L.push({ id: "scared", group: "Right now", text: "Don't chase or call loudly. Frightened pets can run even from their owners. If you spot " + n + ", sit or lie down, look away, speak softly and toss treats so they come to you." });
    if (!d.scared && dog) L.push({ id: "walk", group: "Right now", text: "Walk the area calling " + n + "'s name in a calm, happy voice. Bring treats and a squeaky toy, and stop often to listen." });
    L.push({ id: "scent", group: "Right now", text: "Put an unwashed item of your clothing, " + n + "'s bed and a bowl of water outside your door." });
    if (d.weather === "cold") L.push({ id: "cold", group: "Right now", text: "In freezing weather, pets look for warm places: check garages, sheds, under porches and around cars. Knock on car hoods before starting engines. Leave a sheltered box with a blanket near your door." });
    if (d.weather === "hot") L.push({ id: "hot", group: "Right now", text: "In hot weather, check shady spots, under decks and near water. Leave fresh water out, and search early in the morning and in the evening." });
    if (d.medical) L.push({ id: "medical", group: "Right now", text: "Because " + n + " is elderly, injured or needs medication, call local vets and emergency vets now, and tell shelters about the medical need. Pets with poor hearing or eyesight may not respond when called." });
    if (d.newArea) L.push({ id: "newarea", group: "Right now", text: n + " is new to the area and may try to go back to a previous home. Ask someone near your old address to watch for " + n + " and post a flyer there." });
    L.push({ id: "shelters", group: "First few hours", text: "Call every shelter and animal control office below. Give them " + n + "'s description and ask them to note your contact information." });
    L.push({ id: "chip", group: "First few hours", text: "Report " + n + " missing to the microchip registry, and make sure your phone number there is current." });
    L.push({ id: "flyers", group: "First few hours", text: "Print flyers and post them at eye level at intersections within about 2 miles. Hand mini-flyers to neighbors, walkers, mail carriers and delivery drivers." });
    L.push({ id: "online", group: "First few hours", text: "Post the social image and text on Nextdoor, local Facebook lost pet groups and the free services listed below." });
    L.push({ id: "cameras", group: "First few hours", text: "Send the camera message to neighbors near where " + n + " was last seen." });
    L.push({ id: "daily", group: "Every day", text: "Check shelter stray listings online every day, and visit shelters in person every 2 to 3 days. Descriptions on the phone can be wrong." });
    L.push({ id: "refresh", group: "Every day", text: "Replace flyers that are wet or torn, and post new ones wherever someone reports a sighting." });
    L.push({ id: "safe", group: "Every day", text: "Never send money or share a code that's texted to you. Meet anyone who says they have " + n + " in a public place, and pay any reward only after " + n + " is back with you." });
    return L;
  }

  function foundChecklist(d) {
    var w = petWord(d);
    return [
      { id: "safe", group: "Right now", text: "Keep yourself safe. Approach calmly and don't corner a scared animal. If it seems sick, injured or aggressive, call animal control." },
      { id: "tags", group: "Right now", text: "Check for ID tags and a license or rabies tag. If there's a phone number, call it." },
      { id: "separate", group: "Right now", text: "Keep the " + w + " away from your own pets until it's been checked by a vet. Give it water and a quiet place." },
      { id: "scan", group: "First few hours", text: "Take the " + w + " to any vet clinic or shelter for a free microchip scan." },
      { id: "report", group: "First few hours", text: "Call the local shelter and animal control and file a found report. Many areas expect finders to report found animals. Ask them what they want you to do next." },
      { id: "flyers", group: "First few hours", text: "Post found flyers near the spot where you found the " + w + ", and share the social image online." },
      { id: "online", group: "First few hours", text: "Post on Nextdoor, local Facebook lost pet groups and the free lost-and-found services below. Many owners search there first." },
      { id: "secret", group: "Before you hand it over", text: "Keep one detail private (a marking, scar or collar color). Ask anyone who claims the " + w + " to describe it, or to show photos or vet records." },
      { id: "nomoney", group: "Before you hand it over", text: "Be careful with anyone who asks you for money, or who can't describe the " + w + ". Meet in a public place or at the shelter." }
    ];
  }

  function postText(d, url) {
    var n = d.name || "", w = petWord(d), sum = (window.LPKFlyers ? LPKFlyers.summary(d) : "");
    var date = d.date ? LPK.niceDate(d.date) : "";
    var about = [sum, d.description].filter(Boolean).join(". ").replace(/\.\./g, ".");
    var out = [];
    if (d.mode === "found") {
      out.push("\uD83D\uDC3E FOUND " + w.toUpperCase() + (d.city ? " in " + d.city : "") + " \uD83D\uDC3E", "");
      if (about) out.push(about, "");
      if (d.lastSeen) out.push("\uD83D\uDCCD Found near: " + d.lastSeen);
      if (date) out.push("\uD83D\uDCC5 Found on: " + date);
      out.push("");
      out.push("Is this your " + w + "? Be ready to describe a marking or show photos.");
      if (d.showPhone && d.phone) out.push("\uD83D\uDCDE Call or text: " + d.phone);
      if (url) out.push("\uD83D\uDD17 Contact the finder: " + url);
      out.push("", "Please share so this " + w + " can get home! \u2764\uFE0F");
      return out.join("\n");
    }
    out.push("\uD83D\uDEA8 MISSING " + w.toUpperCase() + (d.city ? " in " + d.city : "") + (n ? ": " + n.toUpperCase() : "") + " \uD83D\uDEA8", "");
    if (about) out.push(about, "");
    if (d.lastSeen) out.push("\uD83D\uDCCD Last seen: " + d.lastSeen);
    if (date) out.push("\uD83D\uDCC5 Missing since: " + date);
    if (d.reward) out.push("\uD83D\uDCB0 Reward: " + d.reward);
    if (d.meds) out.push("\uD83D\uDC8A Needs daily medication");
    out.push("");
    if (d.species === "dog") out.push("\u26A0\uFE0F Please don't chase. Stay still and " + ((d.showPhone && d.phone) ? "call or text right away." : "report the sighting right away."));
    if (d.showPhone && d.phone) out.push("\uD83D\uDCDE Call or text: " + d.phone);
    if (url) out.push("\uD83D\uDD17 Report a sighting: " + url);
    out.push("", "Please share! Every share helps bring " + (n || "them") + " home. \u2764\uFE0F");
    return out.join("\n");
  }

  function helpText(d, url) {
    var n = d.name || "our " + petWord(d);
    return "Our " + petWord(d) + " " + (d.name || "") + " is missing near " + (d.lastSeen || "our home") + ". If you can't search in person, here's how you can still help:\n\n" +
      "1. Share our post on Facebook, Nextdoor or anywhere your neighbors will see it.\n" +
      "2. Print a few flyers and post them where you live, work or shop.\n" +
      "3. Ask stores and businesses near " + (d.lastSeen || "the area") + " to put a flyer in their window.\n" +
      "4. If you have a doorbell or security camera nearby, check the footage from " + (d.date ? LPK.niceDate(d.date) : "the day " + n + " went missing") + ".\n" +
      "5. Call local shelters and ask if " + n + " has been brought in.\n\n" +
      (url ? "Details and sighting reports: " + url + "\n" : "") +
      ((d.showPhone && d.phone) ? "Call or text: " + d.phone + "\n" : "") +
      "Thank you so much!";
  }

  function cameraText(d, url) {
    var n = d.name || "our " + petWord(d);
    return "Hi neighbor! Our " + petWord(d) + " " + (d.name || "") + " went missing near " + (d.lastSeen || "our street") +
      (d.date ? " on " + LPK.niceDate(d.date) : "") + ", around ____ (time).\n\n" +
      "Could you please check your doorbell or security camera footage from about ____ to ____? Even a few seconds showing which direction " + n + " went would help us so much.\n\n" +
      ((d.showPhone && d.phone) ? "Please call or text " + d.phone + ". " : "") +
      (url ? "You can also report what you see privately at " + url + ". " : "") +
      "Thank you!";
  }

  window.LPKLists = { lost: lostChecklist, found: foundChecklist, postText: postText, helpText: helpText, cameraText: cameraText, petWord: petWord };
})();
