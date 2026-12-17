const $ = id => document.getElementById(id);
const withIcon = (el, icon) => {
  if (icon) {
    const i = document.createElement("i");
    i.className = `devicon-${icon}`;
    el.prepend(i, " ");
  }
  return el;
};
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};

// Theme + clock work right away
const root = document.documentElement;
try { root.dataset.theme = localStorage.getItem("theme") || "dark"; } catch (e) {}
$("themeBtn").onclick = () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
};
function tick() {
  const now = new Date();
  $("day").textContent = now.toLocaleDateString("en-US", { weekday: "long" });
  $("time").textContent = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
tick();
setInterval(tick, 1000);

// Get content from Supabase; fall back to config.js if it isn't set up or fails
async function loadContent() {
  if (typeof SUPABASE_KEY === "string" && SUPABASE_KEY && !SUPABASE_KEY.includes("paste")) {
    try {
      const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data, error } = await sb.from("site_content").select("data").eq("id", 1).maybeSingle();
      if (!error && data && data.data) return { ...CONFIG, ...data.data };
    } catch (e) { console.warn("Supabase unavailable, using config.js", e); }
  }
  return CONFIG;
}

function render(C) {
  document.title = `${C.name} | Portfolio`;
  document.querySelector("[data-name]").textContent = C.name;
  $("headline").textContent = C.headline;
  $("about").textContent = C.about;
  $("status").textContent = C.available ? "Available" : "Busy";
  $("dot").classList.toggle("busy", !C.available);
  $("contact").href = `mailto:${C.email}`;

  // Photo (shows your initial until there is one)
  $("initial").textContent = (C.name || "?")[0];
  $("photo").onload = () => { $("photo").hidden = false; $("initial").hidden = true; };
  $("photo").onerror = () => $("photo").hidden = true;
  $("photo").style.objectPosition = C.photoPosition || "center";
  if (C.photo) $("photo").src = C.photo; else $("photo").hidden = true;

  $("links").replaceChildren(...(C.links || []).map(l => {
    const a = make("a", `${l.label} ↗`, "chip");
    a.href = l.url; a.target = "_blank"; a.rel = "noopener";
    return withIcon(a, l.icon);
  }));
  $("tools").replaceChildren(...(C.tools || []).map(t => withIcon(make("span", t.name, "chip"), t.icon)));

  const projects = C.projects || [];
  function showProjects(type) {
    $("projectList").replaceChildren(...projects
      .filter(p => type === "All" || p.type === type)
      .map(p => {
        const box = make("div", "", "project");
        box.append(make("h3", p.title), make("p", p.desc));
        if (p.url) {
          const a = make("a", "View ↗");
          a.href = p.url; a.target = "_blank"; a.rel = "noopener";
          box.append(a);
        }
        return box;
      }));
  }
  $("filters").replaceChildren(...["All", ...new Set(projects.map(p => p.type))].map((type, i) => {
    const b = make("button", type, i ? "chip" : "chip active");
    b.onclick = () => {
      document.querySelector(".chip.active").classList.remove("active");
      b.classList.add("active");
      showProjects(type);
    };
    return b;
  }));
  showProjects("All");
}

loadContent().then(render);
