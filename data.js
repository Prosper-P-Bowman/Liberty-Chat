// Liberty Chat — Seeded Community Data & Constants
// Local demo mode data until wired to a backend.
(function () {
  "use strict";

  var STORAGE_KEY = "liberty_commons_v2";
  var LEGACY_KEY = "liberty_commons_v1";

  var TOPICS = ["All", "Ask Liberia", "Business & Trade", "Monrovia & Counties", "Jobs & Gigs", "Tech & Builders", "Diaspora & Returns"];
  var POST_TOPICS = TOPICS.slice(1);
  var COUNTIES = ["Montserrado", "Bong", "Nimba", "Grand Bassa", "Lofa", "Margibi", "Grand Gedeh", "Sinoe", "Maryland", "Grand Cape Mount", "Bomi", "Gbarpolu", "River Cess", "River Gee", "Grand Kru", "Diaspora"];
  var ROLES = ["Founder", "Student", "Builder", "Trader", "Engineer", "Farmer", "Mentor", "Investor", "Community Member"];
  var AVATAR_COLORS = ["#142847", "#1F4266", "#2B5B4B", "#7A4B1A", "#3B4A62", "#5A4430", "#1E4C52", "#6B3A2A"];

  function pickColor(id) {
    var str = String(id || "a");
    var sum = 0;
    for (var i = 0; i < str.length; i++) sum += str.charCodeAt(i);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
  }

  function createSeedMembers() {
    return [
      { id: "demo-member", name: "Musa Kollie", email: "musa@libertycommons.demo", county: "Montserrado", role: "Builder", bio: "Building small digital tools and local logistics checklists for Liberian founders and traders.", memberSince: "Dec 2025", avatar: null, avatarColor: "#142847", isAuthUser: true },
      { id: "seed-u1", name: "Korpo Freeman", county: "Montserrado", role: "Trader", bio: "Importing household hardware and building supplies through Freeport of Monrovia since 2019.", memberSince: "Mar 2024", avatar: null, avatarColor: "#1F4266" },
      { id: "seed-u2", name: "Saye Dennis", county: "Montserrado", role: "Founder", bio: "Co-founder of a wholesale distribution outfit in Duala.", memberSince: "May 2024", avatar: null, avatarColor: "#2B5B4B" },
      { id: "seed-u3", name: "Tenneh Kamara", county: "Grand Cape Mount", role: "Trader", bio: "Cross-border retail trader connecting goods between counties.", memberSince: "Jul 2024", avatar: null, avatarColor: "#7A4B1A" },
      { id: "seed-u4", name: "Emmanuel Togbah", county: "Montserrado", role: "Engineer", bio: "Small-shop electrical technician focused on inverter backup.", memberSince: "Apr 2024", avatar: null, avatarColor: "#3B4A62" },
      { id: "seed-u5", name: "Prince Cooper", county: "Margibi", role: "Builder", bio: "Solar installer working across Monrovia, Kakata, and Harbel.", memberSince: "Feb 2024", avatar: null, avatarColor: "#1E4C52" },
      { id: "seed-u6", name: "Hawa Sheriff", county: "Montserrado", role: "Founder", bio: "Runs a mini-mart and bakery in Congo Town.", memberSince: "Sep 2024", avatar: null, avatarColor: "#6B3A2A" },
      { id: "seed-u7", name: "Fatu Johnson", county: "Montserrado", role: "Founder", bio: "First-time founder documenting SME registration.", memberSince: "Jun 2024", avatar: null, avatarColor: "#5A4430" },
      { id: "seed-u8", name: "Gifty Mensah", county: "Montserrado", role: "Mentor", bio: "Small business bookkeeper and mentor.", memberSince: "Jan 2024", avatar: null, avatarColor: "#142847" },
      { id: "seed-u9", name: "Jallah Mulbah", county: "Bong", role: "Farmer", bio: "Cassava and pepper grower outside Gbarnga.", memberSince: "Aug 2024", avatar: null, avatarColor: "#2B5B4B" },
      { id: "seed-u10", name: "Bendu Flomo", county: "Nimba", role: "Founder", bio: "Runs a county agro-processing brand.", memberSince: "May 2024", avatar: null, avatarColor: "#7A4B1A" },
      { id: "seed-u11", name: "Morris Weah", county: "Montserrado", role: "Builder", bio: "Hardware distributor near Paynesville Red Light.", memberSince: "Oct 2024", avatar: null, avatarColor: "#1F4266" },
      { id: "seed-u12", name: "Oretha Gbotoe", county: "Montserrado", role: "Student", bio: "Final-year business student interested in supply chains.", memberSince: "Nov 2024", avatar: null, avatarColor: "#1E4C52" },
      { id: "seed-u13", name: "Darius Pewee", county: "Diaspora", role: "Investor", bio: "Liberian-American operator backing small pilots.", memberSince: "Mar 2024", avatar: null, avatarColor: "#3B4A62" },
      { id: "seed-u14", name: "Miatta Sirleaf", county: "Grand Bassa", role: "Founder", bio: "Building a coastal catering and food packaging venture.", memberSince: "Apr 2024", avatar: null, avatarColor: "#6B3A2A" }
    ];
  }

  function createSeedPosts() {
    return [];
  }

  window.LIBERTY_DATA = {
    STORAGE_KEY: STORAGE_KEY,
    LEGACY_KEY: LEGACY_KEY,
    TOPICS: TOPICS,
    POST_TOPICS: POST_TOPICS,
    COUNTIES: COUNTIES,
    ROLES: ROLES,
    AVATAR_COLORS: AVATAR_COLORS,
    createSeedMembers: createSeedMembers,
    createSeedPosts: createSeedPosts
  };
})();
