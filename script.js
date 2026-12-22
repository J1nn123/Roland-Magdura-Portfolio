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
  document.querySelectorAll("[data-name]").forEach(n => n.textContent = C.name);
  $("headline").textContent = C.headline;
  $("about-text").textContent = C.about;
  $("status").textContent = C.available ? "Available" : "Busy";
  $("dot").classList.toggle("busy", !C.available);

  // Photo (shows your initial until there is one)
  $("initial").textContent = (C.name || "?")[0];
  $("photo").onload = () => { $("photo").hidden = false; $("initial").hidden = true; };
  $("photo").onerror = () => { $("photo").hidden = true; $("initial").hidden = false; };
  $("photo").style.objectPosition = C.photoPosition || "center";
  if (C.photo) $("photo").src = C.photo; else $("photo").hidden = true;

  $("links").replaceChildren(...(C.links || []).map(l => {
    const a = make("a", `${l.label} ↗`, "chip");
    a.href = l.url; a.target = "_blank"; a.rel = "noopener";
    return withIcon(a, l.icon);
  }));
  // Skills, grouped
  const groups = {};
  (C.tools || []).forEach(t => (groups[t.group || "Tools"] ||= []).push(t));
  $("skillList").replaceChildren(...Object.entries(groups).map(([name, list]) => {
    const box = make("div", "", "card");
    const row = make("div", "", "row");
    row.append(...list.map(t => withIcon(make("span", t.name, "chip"), t.icon)));
    box.append(make("h3", name), row);
    return box;
  }));

  // Organizations, awards, education, experience, voluntary work
  ["organization", "award", "education", "experience", "voluntary"].forEach(id => {
    const key = id === "organization" || id === "award" ? id + "s" : id;
    $(id + "List").replaceChildren(...(C[key] || []).map(item => {
      const box = make("div", "", "card");
      box.append(make("h3", item.title));
      if (item.subtitle) box.append(make("p", item.subtitle));
      if (item.date) box.append(make("p", item.date));
      return box;
    }));
  });

  const projects = C.projects || [];
  function showProjects(type) {
    $("projectList").replaceChildren(...projects
      .filter(p => type === "All" || p.type === type)
      .map(p => {
        const box = make("div", "", "card");
        if (p.image) {
          const img = make("img");
          img.src = p.image; img.alt = p.title; img.loading = "lazy";
          box.append(img);
        }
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
      $("filters").querySelector(".active").classList.remove("active");
      b.classList.add("active");
      showProjects(type);
    };
    return b;
  }));
  showProjects("All");

  // Map, footer, and menu (empty sections are hidden)
  if (C.location) {
    $("map").src = `https://maps.google.com/maps?q=${encodeURIComponent(C.location)}&output=embed`;
    $("map").hidden = false;
  }
  $("foot").textContent = `© ${new Date().getFullYear()} ${C.name}`;
  document.querySelectorAll("main section").forEach(section => {
    const list = section.querySelector(".cards");
    section.hidden = !!list && !list.children.length;
    if (section.hidden) return;
    const a = make("a", section.querySelector("h2").textContent);
    a.href = `#${section.id}`;
    $("nav").insertBefore(a, $("themeBtn"));
  });

  // Contact form opens the visitor's email app
  $("form").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    location.href = `mailto:${C.email}?subject=${encodeURIComponent("Portfolio message from " + f.get("name"))}`
      + `&body=${encodeURIComponent(f.get("message") + "\n\nReply to: " + f.get("email"))}`;
  };
}

loadContent().then(render);
