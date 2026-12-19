/* Home Safe stories wall. Stories appear only after the site owner approves them by email. */
(function () {
  var box = document.getElementById("stories"), form = document.getElementById("storyForm"), msg = document.getElementById("storyMsg");
  var icon = { dog: "&#128054;", cat: "&#128049;", other: "&#128062;" };
  function empty() {
    box.innerHTML = '<div class="story first"><div class="story-icon">&#127968;</div><div><b>Be the first Home Safe story</b><p>When your pet comes home, share what helped. Your words could be exactly what another family needs.</p></div></div>';
  }
  if (!LPK.apiReady()) empty();
  else LPK.apiGet({ action: "stories" }).then(function (r) {
    if (!r || !r.ok || !r.stories || !r.stories.length) return empty();
    box.innerHTML = r.stories.map(function (s) {
      return '<div class="story"><div class="story-icon">' + (icon[s.species] || icon.other) + '</div><div><b>' + LPK.esc(s.petName) + " is home safe</b>" +
        '<div class="small muted">' + LPK.esc([s.town, s.date].filter(Boolean).join(" \u00b7 ")) + "</div><p>" + LPK.esc(s.story) + "</p>" +
        (s.name ? '<div class="small">Shared by ' + LPK.esc(s.name) + "</div>" : "") + "</div></div>";
    }).join("");
  }).catch(empty);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var btn = form.querySelector("button"); btn.disabled = true; msg.textContent = "Sending...";
    LPK.api("story", {
      petName: document.getElementById("s_pet").value, species: document.getElementById("s_species").value,
      town: document.getElementById("s_town").value, name: document.getElementById("s_name").value,
      story: document.getElementById("s_story").value, email: document.getElementById("s_email").value,
      website: document.getElementById("s_web").value
    }).then(function (r) {
      if (r && r.ok) { form.innerHTML = '<p class="ok"><b>Thank you!</b> We got your story. It will appear here after a quick read.</p>'; if (window.gtag) gtag("event", "story_sent"); }
      else { msg.textContent = (r && r.error) || "Something went wrong. Please try again."; btn.disabled = false; }
    }).catch(function (err) { msg.textContent = (err && err.message) || "Something went wrong. Please try again."; btn.disabled = false; });
  });
})();
