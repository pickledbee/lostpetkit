# Lost Pet Kit

Free emergency kits for lost and found pets. A lost pet owner should never have to pay.

- Website: plain HTML, CSS and JavaScript, hosted on GitHub Pages (no build step, no outside libraries)
- Backend: `apps-script/Code.gs`, a Google Apps Script web app connected to a Google Sheet
- Settings: `js/config.js` (Apps Script URL, display domain, Amazon tag)
- Local contacts: `js/contacts.js`
- Setup: see `SETUP-STEPS.txt`

Short pet addresses like `/cooper-4827` work through `404.html`, which forwards to `pet.html?id=cooper-4827`.
