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
        if (kind === "image") {
          const preview = el("img", { className: "thumb", src: item[prop] || "", alt: "", hidden: !item[prop] });
          const file = el("input", { type: "file", accept: "image/*", title: label });
          file.onchange = async () => {
            const url = await uploadImage(file.files[0], "project");
            if (!url) return;
            item[prop] = url;
            draw();
          };
          row.append(el("label", { textContent: label }), preview, file);
          return;
        }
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
  listEditor("tools", [["name", "Name"], ["group", "Group (Web, Mobile, IoT...)"], ["icon", "Icon (e.g. html5-plain)"], ["desc", "Hover description"]], { name: "", group: "", icon: "", desc: "" }),
  listEditor("projects", [["title", "Title"], ["type", "Type (IoT, Web, Mobile...)"], ["desc", "Description", "area"], ["live", "Deployment link (https://...)"], ["url", "Code / GitHub link (optional)"], ["image", "Screenshot (optional)", "image"]], { title: "", type: "", desc: "", live: "", url: "", image: "" }),
  listEditor("certificates", [["title", "Title"], ["subtitle", "Issued by"], ["date", "Date"], ["url", "Verification link (optional)"], ["image", "Certificate picture", "image"]], { title: "", subtitle: "", date: "", url: "", image: "" }),
  ...["organizations", "awards", "education", "experience", "voluntary"].map(key =>
    listEditor(key, [["title", "Title"], ["subtitle", "Organization / details"], ["date", "Date or years"]], { title: "", subtitle: "", date: "" }))
];

// Simple fields
const simple = { name: "name", headline: "headline", about: "about", contactEmail: "email", location: "location", photoPosition: "photoPosition" };
Object.entries(simple).forEach(([id, prop]) => { $(id).oninput = () => { data[prop] = $(id).value; }; });
$("photoPosition").onchange = () => { data.photoPosition = $("photoPosition").value; };
$("available").onchange = () => { data.available = $("available").checked; };

function fillForm() {
  Object.entries(simple).forEach(([id, prop]) => { $(id).value = data[prop] || ""; });
  if (!data.photoPosition) $("photoPosition").value = "center";
  $("available").checked = !!data.available;
  if (data.photo) $("preview").src = data.photo; else $("preview").removeAttribute("src");
  ["links", "tools", "projects", "organizations", "awards", "certificates", "education", "experience", "voluntary"].forEach(k => { data[k] = data[k] || []; });
  drawLists.forEach(draw => draw());
}

async function showEditor() {
  $("loginBox").hidden = true;
  $("editor").hidden = false;
  const { data: row, error } = await sb.from("site_content").select("data").eq("id", 1).maybeSingle();
  $("saveBtn").disabled = !!error;
  if (error) say("Could not load saved data (reload before editing): " + error.message, true);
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

// Image upload (resized to max 1600px, stored in the "portfolio" bucket)
async function uploadImage(file, prefix) {
  if (!file) return null;
  try {
    say("Uploading image...");
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const canvas = el("canvas", { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, "image/webp", 0.92));
    const path = `${prefix}-${Date.now()}.${blob.type.split("/")[1]}`;
    const { error } = await sb.storage.from("portfolio").upload(path, blob, { contentType: blob.type });
    if (error) throw error;
    say("Image uploaded. Now click Save changes.");
    return sb.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
  } catch (err) {
    say("Image upload failed: " + (err.message || err), true);
    return null;
  }
}
$("photoFile").onchange = async e => {
  const url = await uploadImage(e.target.files[0], "photo");
  if (url) { data.photo = url; $("preview").src = url; }
  e.target.value = "";
};

// Save
$("saveBtn").onclick = async () => {
  say("Saving...");
  const { error } = await sb.from("site_content").upsert({ id: 1, data, updated_at: new Date().toISOString() });
  if (error) say("Save failed: " + error.message, true);
  else say("Saved ✓");
};
