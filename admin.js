const $ = id => document.getElementById(id);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const keyReady = typeof SUPABASE_KEY === "string" && SUPABASE_KEY && !SUPABASE_KEY.includes("paste");
if (!keyReady) $("setupMsg").hidden = false;
const sb = keyReady ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

let data = JSON.parse(JSON.stringify(CONFIG));

function say(text, isError) {
  $("msg").textContent = text;
  $("msg").className = isError ? "err" : "";
}

// Repeating rows (links, tools, projects)
function listEditor(key, fields, blank) {
  const draw = () => {
    $(key).replaceChildren(...data[key].map((item, i) => {
      const row = el("div", { className: "item" });
      fields.forEach(([prop, label, kind]) => {
        const input = el(kind === "area" ? "textarea" : "input", { value: item[prop] || "", placeholder: label, title: label });
        input.oninput = () => { item[prop] = input.value; };
        row.append(input);
      });
      const del = el("button", { type: "button", className: "chip danger", textContent: "Remove" });
      del.onclick = () => { data[key].splice(i, 1); draw(); };
      row.append(del);
      return row;
    }));
  };
  $(key + "Add").onclick = () => { data[key].push({ ...blank }); draw(); };
  return draw;
}
const drawLists = [
  listEditor("links", [["label", "Label"], ["icon", "Icon (e.g. github-original)"], ["url", "URL"]], { label: "", icon: "", url: "" }),
  listEditor("tools", [["name", "Name"], ["icon", "Icon (e.g. html5-plain)"]], { name: "", icon: "" }),
  listEditor("projects", [["title", "Title"], ["type", "Type (IoT, Web, Mobile...)"], ["desc", "Description", "area"], ["url", "URL (optional)"]], { title: "", type: "", desc: "", url: "" })
];

// Simple fields
const simple = { name: "name", headline: "headline", about: "about", contactEmail: "email", photoPosition: "photoPosition" };
Object.entries(simple).forEach(([id, prop]) => { $(id).oninput = () => { data[prop] = $(id).value; }; });
$("photoPosition").onchange = () => { data.photoPosition = $("photoPosition").value; };
$("available").onchange = () => { data.available = $("available").checked; };

function fillForm() {
  Object.entries(simple).forEach(([id, prop]) => { $(id).value = data[prop] || ""; });
  if (!data.photoPosition) $("photoPosition").value = "center";
  $("available").checked = !!data.available;
  if (data.photo) $("preview").src = data.photo; else $("preview").removeAttribute("src");
  data.links = data.links || []; data.tools = data.tools || []; data.projects = data.projects || [];
  drawLists.forEach(draw => draw());
}

async function showEditor() {
  $("loginBox").hidden = true;
  $("editor").hidden = false;
  const { data: row, error } = await sb.from("site_content").select("data").eq("id", 1).maybeSingle();
  if (error) say("Could not load saved data: " + error.message, true);
  data = { ...JSON.parse(JSON.stringify(CONFIG)), ...(row && row.data ? row.data : {}) };
  fillForm();
}

// Login / logout
$("loginBtn").onclick = async () => {
  if (!sb) return;
  $("loginMsg").textContent = "Logging in...";
  const { error } = await sb.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
  if (error) { $("loginMsg").textContent = "Login failed: " + error.message; return; }
  $("loginMsg").textContent = "";
  showEditor();
};
$("password").onkeydown = e => { if (e.key === "Enter") $("loginBtn").click(); };
$("logoutBtn").onclick = async () => { await sb.auth.signOut(); location.reload(); };
if (sb) sb.auth.getSession().then(({ data: { session } }) => { if (session) showEditor(); });

// Photo upload (resized to max 1200px, stored in the "portfolio" bucket)
$("photoFile").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    say("Uploading photo...");
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(img.width, img.height));
    const canvas = el("canvas", { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    const path = `photo-${Date.now()}.png`;
    const { error } = await sb.storage.from("portfolio").upload(path, blob, { contentType: "image/png" });
    if (error) throw error;
    data.photo = sb.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
    $("preview").src = data.photo;
    say("Photo uploaded. Now click Save changes.");
  } catch (err) {
    say("Photo upload failed: " + (err.message || err), true);
  }
  e.target.value = "";
};

// Save
$("saveBtn").onclick = async () => {
  say("Saving...");
  const { error } = await sb.from("site_content").upsert({ id: 1, data, updated_at: new Date().toISOString() });
  if (error) say("Save failed: " + error.message, true);
  else say("Saved ✓");
};
