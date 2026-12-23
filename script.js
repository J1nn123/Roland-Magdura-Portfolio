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
  $("mark").textContent = (C.name || "?")[0];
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
  // Toolkit with hover descriptions
  const about = { HTML: "Structure of my web pages.", CSS: "Styling and responsive layouts.", JavaScript: "Makes pages interactive.",
    PHP: "Server side of my web systems.", MySQL: "Database for my web systems.", Tailwind: "Utility classes for fast styling.",
    TypeScript: "Typed JavaScript for my apps.", Ionic: "Builds mobile apps with web tech.", ESP32: "Microcontroller for my IoT devices." };
  const tip = make("div");
  tip.id = "tip"; tip.hidden = true;
  document.body.append(tip);
  const toolChip = t => {
    const chip = withIcon(make("span", t.name, "chip tool"), t.icon);
    const text = t.desc || about[t.name];
    if (!text) return chip;
    chip.tabIndex = 0;
    const show = () => {
      tip.textContent = text;
      tip.hidden = false;
      const r = chip.getBoundingClientRect();
      tip.style.left = `${Math.max(8, Math.min(r.left, innerWidth - tip.offsetWidth - 8))}px`;
      tip.style.top = `${r.top > tip.offsetHeight + 12 ? r.top - tip.offsetHeight - 8 : r.bottom + 8}px`;
    };
    const hide = () => { tip.hidden = true; };
    chip.onmouseenter = chip.onfocus = chip.onclick = show;
    chip.onmouseleave = chip.onblur = hide;
    addEventListener("scroll", hide);
    return chip;
  };
  const groups = {};
  (C.tools || []).forEach(t => (groups[t.group || "Tools"] ||= []).push(t));
  $("skillList").replaceChildren(...Object.entries(groups).map(([name, list]) => {
    const box = make("div", "", "card");
    const row = make("div", "", "row");
    row.append(...list.map(toolChip));
    box.append(make("h3", name), row);
    return box;
  }));
  $("homeTools").replaceChildren(...(C.tools || []).map(toolChip));

  // Certificates
  $("certificateList").replaceChildren(...(C.certificates || []).map(c => {
    const box = make("div", "", "card");
    const link = (href, node) => {
      const a = make("a");
      a.href = href; a.target = "_blank"; a.rel = "noopener";
      a.append(node);
      return a;
    };
    if (c.image) {
      const img = make("img", "", "cert");
      img.src = c.image; img.alt = c.title; img.loading = "lazy";
      box.append(link(c.image, img));
    }
    box.append(make("h3", c.title));
    if (c.subtitle) box.append(make("p", c.subtitle));
    if (c.date) box.append(make("p", c.date));
    if (c.url) box.append(link(/^https?:\/\//i.test(c.url) ? c.url : `https://${c.url}`, "Verify ↗"));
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
        const row = make("div", "", "row");
        [[p.live, "Live demo ↗"], [p.url, "Code ↗"]].forEach(([url, label]) => {
          if (!url) return;
          const a = make("a", label, "chip");
          a.href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
          a.target = "_blank"; a.rel = "noopener";
          row.append(a);
        });
        box.append(row);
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
  $("noCerts").hidden = !!((C.certificates || []).length || (C.awards || []).length);

  // Tabs: the menu shows one page at a time
  const showTab = () => {
    const id = location.hash.slice(1);
    const tab = [...document.querySelectorAll(".tab")].find(t => t.id === id) || $("home");
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
    document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("active", a.hash === `#${tab.id}`));
    $("tip").hidden = true;
    scrollTo(0, 0);
  };
  addEventListener("hashchange", showTab);
  showTab();

  // Contact form opens the visitor's email app
  $("form").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    location.href = `mailto:${C.email}?subject=${encodeURIComponent("Portfolio message from " + f.get("name"))}`
      + `&body=${encodeURIComponent(f.get("message") + "\n\nReply to: " + f.get("email"))}`;
  };
}

loadContent().then(render);
