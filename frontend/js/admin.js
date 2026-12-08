const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const tokenKey = "printnexa_admin_token";
let token = sessionStorage.getItem(tokenKey);

loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  const msg = document.getElementById("loginMessage");
  msg.textContent = "";
  try {
    const response = await fetch("/api/admin/login", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({username: loginForm.elements.username.value, password: loginForm.elements.password.value})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Login failed.");
    token = data.token; sessionStorage.setItem(tokenKey, token);
    showDashboard();
  } catch (err) { msg.textContent = err.message; }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(tokenKey); token = null; dashboard.hidden = true; loginPanel.hidden = false;
});

async function showDashboard() {
  loginPanel.hidden = true; dashboard.hidden = false;
  await loadOrders();
  await loadShopQr();
}
async function loadOrders() {
  try {
    const response = await fetch("/api/admin/orders", {headers:{Authorization:`Bearer ${token}`}});
    const data = await response.json();
    if (response.status === 401) { sessionStorage.removeItem(tokenKey); token = null; dashboard.hidden = true; loginPanel.hidden = false; throw new Error(data.error); }
    if (!response.ok) throw new Error(data.error || "Could not load orders.");
    document.getElementById("totalOrders").textContent = data.summary.totalOrders || 0;
    document.getElementById("pendingOrders").textContent = data.summary.pendingOrders || 0;
    document.getElementById("completedOrders").textContent = data.summary.completedOrders || 0;
    document.getElementById("revenue").textContent = `₹${Number(data.summary.todayDemoRevenue || 0).toFixed(2)}`;
    const body = document.getElementById("ordersBody");
    body.innerHTML = data.orders.map(o => `<tr>
      <td>#${o.id}</td><td>${escapeHtml(o.customer_name)}<br>${escapeHtml(o.customer_phone || "")}</td>
      <td><strong>${escapeHtml(o.order_type || "pdf").replace("_"," ")}</strong><br>${escapeHtml(o.original_name)}</td><td>${o.order_type === "pdf" ? `${o.page_count} pages` : `${o.photo_count || 1} photo(s) · ${escapeHtml(o.paper_size || "photo")}`} · ${o.copies} cop. · ${o.colour}</td>
      <td>₹${Number(o.total_amount).toFixed(2)}</td><td class="status">${escapeHtml(o.print_status)}</td>
      <td><button class="button secondary small-button" data-file="${o.id}">File</button>
      <select data-status="${o.id}"><option>queued</option><option>printing</option><option>completed</option><option>failed</option><option>cancelled</option></select></td>
    </tr>`).join("");
    body.querySelectorAll("select[data-status]").forEach(sel => { sel.value = data.orders.find(o => String(o.id) === sel.dataset.status).print_status; sel.addEventListener("change", () => updateStatus(sel.dataset.status, sel.value)); });
    body.querySelectorAll("button[data-file]").forEach(btn => btn.addEventListener("click", () => downloadFile(btn.dataset.file)));
  } catch (err) { console.error(err); }
}
async function updateStatus(id, status) {
  const response = await fetch(`/api/admin/orders/${id}/status`, {method:"PATCH", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify({status})});
  if (!response.ok) alert("Could not update status.");
  await loadOrders();
}
async function downloadFile(id) {
  const response = await fetch(`/api/orders/${id}/file`, {headers:{Authorization:`Bearer ${token}`}});
  if (!response.ok) return alert("Unable to download document.");
  const blob = await response.blob(), url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = `printnexa-order-${id}`; a.click(); URL.revokeObjectURL(url);
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
if (token) showDashboard();

async function loadShopQr() {
  try {
    const response = await fetch("/api/admin/shop-qr", {headers:{Authorization:`Bearer ${token}`}});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not generate shop QR.");
    document.getElementById("shopQrImage").src = data.dataUrl;
    document.getElementById("posterQrImage").src = data.dataUrl;
    document.getElementById("shopQrUrl").textContent = data.targetUrl;
    document.getElementById("qrNotice").textContent = data.configured ? "Using your configured public shop URL." : "Using the current browser host. For customer phones, set PUBLIC_BASE_URL to a reachable LAN or deployed URL.";
  } catch (error) { document.getElementById("qrNotice").textContent = error.message; }
}
document.getElementById("downloadQrBtn").addEventListener("click", () => {
  const img = document.getElementById("shopQrImage");
  if (!img.src) return;
  const a = document.createElement("a"); a.href = img.src; a.download = "printNexa-shop-qr.png"; a.click();
});
document.getElementById("printQrBtn").addEventListener("click", () => window.print());
