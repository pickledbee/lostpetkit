/* Lost Pet Kit - local contacts
   Northeast Wisconsin list, checked December 2026. Phone numbers change:
   call to confirm, and update this list any time. Everywhere else uses
   free Google Maps search links (no API key, no cost). */
window.LPK_CONTACTS = {
  // ZIP codes starting with these numbers get the Northeast Wisconsin list
  zipPrefixes: ["541", "542", "543", "549"],
  updated: "December 2026",
  list: [
    { name: "Wisconsin Humane Society, Green Bay Campus", type: "Shelter (handles strays for Brown and Kewaunee Counties)",
      phone: "920-469-3110", address: "1830 Radisson St, Green Bay, WI 54302", web: "https://www.wihumane.org/lost-found-pets/",
      note: "Check their online stray listings every day, and visit in person every 2 to 3 days." },
    { name: "Brown County non-emergency dispatch", type: "Animal control / stray reports",
      phone: "920-391-7470", address: "Brown County, WI", web: "",
      note: "Ask whether an officer picked up a pet matching yours." },
    { name: "VEG ER for Pets, Green Bay", type: "24/7 emergency vet",
      phone: "", address: "2234 Monroe Rd, Suite 150, Bellevue, WI", web: "https://www.veg.com/locations/wisconsin/bellevue",
      note: "Injured pets are often brought to emergency vets. Call to describe your pet." },
    { name: "Wisconsin Humane Society, Door County Campus", type: "Shelter (Door County)",
      phone: "920-746-1111", address: "3475 Park Dr, Sturgeon Bay, WI 54235", web: "https://www.wihumane.org/lost-found-pets/", note: "" },
    { name: "Fox Valley Humane Association", type: "Shelter (Outagamie County / Appleton)",
      phone: "920-733-1717", address: "N115 Two Mile Rd, Appleton, WI 54914", web: "https://www.foxvalleypets.org/", note: "" },
    { name: "Shawano County Humane Society", type: "Shelter (Shawano County)",
      phone: "715-526-2606", address: "1290 Jaycee Ct, Shawano, WI 54166", web: "", note: "" },
    { name: "Lakeshore Humane Society", type: "Shelter (Manitowoc County)",
      phone: "920-684-5401", address: "1551 N 8th St, Manitowoc, WI 54220", web: "https://www.lakeshorehumane.org/", note: "" },
    { name: "Lost Dogs of Wisconsin / Lost Cats of Wisconsin", type: "Free volunteer help and statewide posting",
      phone: "", address: "Online", web: "https://lostdogsofwisconsin.org/",
      note: "Volunteers share lost and found pets statewide and give free advice." }
  ],
  // Other established services to post on (links only; nothing is sent automatically)
  services: [
    { name: "Petco Love Lost (free photo matching)", web: "https://lost.petcolove.org/" },
    { name: "PawBoost (free lost & found listings)", web: "https://www.pawboost.com/" },
    { name: "Nextdoor (your neighborhood)", web: "https://nextdoor.com/" },
    { name: "Facebook: search for your town's lost pet group", web: "https://www.facebook.com/search/groups/?q=lost%20pets" },
    { name: "Microchip registry lookup (AAHA)", web: "https://www.petmicrochiplookup.org/" }
  ],
  isLocal: function (zip) {
    zip = String(zip || "").trim();
    return this.zipPrefixes.some(function (p) { return zip.indexOf(p) === 0; });
  }
};
