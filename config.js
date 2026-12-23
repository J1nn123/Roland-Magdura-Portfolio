// EDIT EVERYTHING HERE, then save and refresh.
const CONFIG = {
  name: "Jin",
  headline: "I build IoT systems, web apps and mobile apps.",
  photo: "photo.jpg",          // put your picture in this folder with this name
  photoPosition: "center",     // "top", "center" or "bottom" to frame your face
  available: true,             // false shows "Busy"
  about: "Student at Northern Bukidnon State College, Institute for Computer Studies.",
  email: "you@example.com",
  links: [
    { label: "GitHub", icon: "github-original", url: "https://github.com/your-username" },
    { label: "LinkedIn", icon: "linkedin-plain", url: "https://linkedin.com/in/your-username" },
    { label: "Facebook", icon: "facebook-plain", url: "https://facebook.com/your-username" }
  ],
  location: "",                // e.g. "Manolo Fortich, Bukidnon" shows a map
  // Empty lists are hidden on the site
  organizations: [],
  awards: [],
  certificates: [],
  education: [{ title: "Northern Bukidnon State College", subtitle: "Institute for Computer Studies", date: "" }],
  experience: [],
  voluntary: [],
  // icon names come from https://devicon.dev (leave "" for none)
  tools: [
    { name: "HTML", group: "Web", icon: "html5-plain" },
    { name: "CSS", group: "Web", icon: "css3-plain" },
    { name: "JavaScript", group: "Web", icon: "javascript-plain" },
    { name: "PHP", group: "Web", icon: "php-plain" },
    { name: "MySQL", group: "Web", icon: "mysql-original" },
    { name: "Tailwind", group: "Web", icon: "tailwindcss-original" },
    { name: "TypeScript", group: "Mobile", icon: "typescript-plain" },
    { name: "Ionic", group: "Mobile", icon: "ionic-original" },
    { name: "ESP32", group: "IoT", icon: "" }
  ],
  projects: [
    { title: "AmmoniSense", type: "IoT", desc: "Web-based ammonia monitoring for piggeries.", url: "" },
    { title: "BLE Device Simulator", type: "Mobile", desc: "Broadcasts NH₃, temperature and humidity over BLE for testing.", url: "" },
    { title: "Store Inventory System", type: "Web", desc: "Sales, purchases, inventory and reports in PHP and MySQL.", url: "" }
  ]
};
