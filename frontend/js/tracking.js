const form = document.getElementById("trackForm");
const output = document.getElementById("trackingResult");
const params = new URLSearchParams(location.search);
if (params.get("id")) form.elements.orderId.value = params.get("id");

form.addEventListener("submit", async e => {
  e.preventDefault();
  output.innerHTML = "<p class='muted'>Loading order…</p>";
  try {
    const id = form.elements.orderId.value;
    const response = await fetch(`/api/orders/${encodeURIComponent(id)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Order not found.");
    const o = data.order;
    output.innerHTML = `<div class="result-card"><div class="eyebrow">ORDER #${o.id}</div><h2>${escapeHtml(o.original_name)}</h2><p>Order type: ${escapeHtml((o.order_type || "pdf").replace("_"," "))}</p><p>Print status: <strong class="status">${escapeHtml(o.print_status)}</strong></p><p>Payment status: ${escapeHtml(o.payment_status)} (demo only)</p><p>Total estimate: <strong>₹${Number(o.total_amount).toFixed(2)}</strong></p><p class="muted">This is a demonstration order; no money was collected.</p></div>`;
  } catch (err) { output.innerHTML = `<p class="message">${escapeHtml(err.message)}</p>`; }
});
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
if (form.elements.orderId.value) form.requestSubmit();
