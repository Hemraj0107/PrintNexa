const path = require("path");
const fs = require("fs");
const { all, one, run } = require("../config/database");
const uploadDir = path.join(__dirname, "..", "uploads");
function removeUpload(file){ if(file) fs.unlink(file.path,()=>{}); }
function createOrder(req, res) {
  if (process.env.DEMO_PAYMENTS !== "true") return res.status(503).json({ error: "Demo ordering is disabled. Configure and verify a real payment provider before accepting payments." });
  if (!req.file) return res.status(400).json({ error: "Please upload a document or photo." });
  const orderType = ["pdf", "photo", "photo_sheet"].includes(req.body.orderType) ? req.body.orderType : "pdf";
  const isPdf = orderType === "pdf";
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (isPdf ? ext !== ".pdf" : ![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) { removeUpload(req.file); return res.status(400).json({error:"File type does not match the selected order type."}); }
  const customerName = String(req.body.customerName || "").trim().slice(0,100);
  const customerPhone = String(req.body.customerPhone || "").trim().slice(0,30);
  const copies = Number.parseInt(req.body.copies,10);
  const colour = req.body.colour === "colour" ? "colour" : "bw";
  const sides = isPdf && req.body.sides === "double" ? "double" : "single";
  const pageCount = Number.parseInt(req.body.pageCount,10);
  const pages = String(req.body.pages || "all").trim().slice(0,200);
  if (!customerName) { removeUpload(req.file); return res.status(400).json({error:"Customer name is required."}); }
  if (!Number.isInteger(copies) || copies < 1 || copies > 20) { removeUpload(req.file); return res.status(400).json({error:"Copies must be between 1 and 20."}); }
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 500) { removeUpload(req.file); return res.status(400).json({error:"Invalid page count."}); }
  let selectedPages = 1;
  if (isPdf) {
    if (pages === "all") selectedPages = pageCount;
    else {
      const selected = new Set();
      for (const part of pages.split(",")) {
        const item = part.trim(); let m = item.match(/^(\d+)$/);
        if (m) { const n=+m[1]; if(n<1||n>pageCount||selected.has(n)){removeUpload(req.file);return res.status(400).json({error:"Invalid or duplicate page selection."});} selected.add(n); continue; }
        m=item.match(/^(\d+)-(\d+)$/); if(!m){removeUpload(req.file);return res.status(400).json({error:"Invalid page selection."});}
        const a=+m[1],b=+m[2]; if(a<1||b>pageCount||b<a||b-a>500){removeUpload(req.file);return res.status(400).json({error:"Invalid page range."});}
        for(let n=a;n<=b;n++){if(selected.has(n)){removeUpload(req.file);return res.status(400).json({error:"Duplicate page selection."});}selected.add(n);}
      }
      selectedPages=selected.size;
    }
  }
  const rate = isPdf ? (colour === "colour" ? 10 : 2) : (orderType === "photo_sheet" ? 20 : 10);
  const billableUnits = isPdf ? (sides === "double" ? Math.ceil(selectedPages/2) : selectedPages) : (orderType === "photo_sheet" ? 1 : Math.max(1, Number.parseInt(req.body.photoCount,10)||1));
  const total = Number((billableUnits * copies * rate).toFixed(2));
  const id = run(`INSERT INTO orders (customer_name,customer_phone,original_name,stored_name,pages,page_count,copies,colour,sides,price_per_side,total_amount,payment_status,print_status,order_type,paper_size,photo_count) VALUES (?,?,?,?,?,?,?,?,?,?,?, 'demo_paid','queued',?,?,?)`,
    [customerName,customerPhone,req.file.originalname,path.basename(req.file.filename),pages,selectedPages,copies,colour,sides,rate,total,orderType,String(req.body.paperSize||"standard").slice(0,30),Math.max(1,Number.parseInt(req.body.photoCount,10)||1)]);
  res.status(201).json({message:"Demo order created. No real payment was collected.",order:{id,totalAmount:total,paymentStatus:"demo_paid",printStatus:"queued",orderType}});
}
function getPublicOrder(req,res){const order=one("SELECT id,original_name,page_count,copies,colour,sides,total_amount,payment_status,print_status,created_at,order_type,paper_size,photo_count FROM orders WHERE id=?",[Number(req.params.id)]);if(!order)return res.status(404).json({error:"Order not found."});res.json({order});}
function listOrders(req,res){const orders=all(`SELECT id,customer_name,customer_phone,original_name,page_count,copies,colour,sides,total_amount,payment_status,print_status,created_at,order_type,paper_size,photo_count FROM orders ORDER BY id DESC LIMIT 200`);const summary=one(`SELECT COUNT(*) AS totalOrders,COALESCE(SUM(CASE WHEN date(created_at)=date('now','localtime') THEN total_amount ELSE 0 END),0) AS todayDemoRevenue,SUM(CASE WHEN print_status='queued' THEN 1 ELSE 0 END) AS pendingOrders,SUM(CASE WHEN print_status='completed' THEN 1 ELSE 0 END) AS completedOrders FROM orders`);res.json({orders,summary});}
function updatePrintStatus(req,res){const allowed=["queued","printing","completed","failed","cancelled"],status=String(req.body.status||"");if(!allowed.includes(status))return res.status(400).json({error:"Invalid print status."});const order=one("SELECT id FROM orders WHERE id=?",[Number(req.params.id)]);if(!order)return res.status(404).json({error:"Order not found."});run("UPDATE orders SET print_status=? WHERE id=?",[status,order.id]);res.json({message:"Order status updated.",id:order.id,printStatus:status});}
function downloadOrderFile(req,res){const order=one("SELECT original_name,stored_name FROM orders WHERE id=?",[Number(req.params.id)]);if(!order)return res.status(404).json({error:"Order not found."});const filePath=path.join(uploadDir,path.basename(order.stored_name));if(!fs.existsSync(filePath))return res.status(404).json({error:"File is no longer available."});res.download(filePath,order.original_name);}
module.exports={createOrder,getPublicOrder,listOrders,updatePrintStatus,downloadOrderFile};
