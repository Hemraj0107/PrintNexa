# printNexa
**Scan. Upload. Pay. Print.**

A starter MVP for QR-based self-service printing. It includes a customer upload flow, print-option pricing, an admin dashboard, a local SQLite database (via sql.js), and a placeholder Print Agent.

## Requirements
- Node.js 20+ (Node.js 24 should work)
- npm
- Windows is only required for the optional Python Print Agent

## Setup
1. Extract the ZIP.
2. Open the extracted `printNexa` folder in VS Code.
3. Copy `.env.example` to `.env`.
4. Change `JWT_SECRET` and `ADMIN_PASSWORD` in `.env`.
5. In the project root, run:

   ```powershell
   npm install
   npm run dev
   ```

6. Open `http://localhost:5000`.

The backend serves the frontend, so you do not need XAMPP or a separate frontend server. The SQLite database is created automatically at `backend/database/printnexa.db`.

## Demo flow
1. Open the customer page.
2. Upload a PDF (max size controlled by `MAX_UPLOAD_MB`).
3. Choose print options and create a **demo order**.
4. Open the Admin link and sign in using the credentials in `.env`.
5. Review the order and change its status in the dashboard.

### Important payment limitation
`DEMO_PAYMENTS=true` creates a clearly labelled demo-paid order for demonstration only. It does **not** collect money, verify a UPI transfer, or authorize real commercial printing. Before going live, set `DEMO_PAYMENTS=false` and integrate a payment provider with server-side signature/webhook verification. Never trust a browser success message as proof of payment.

## PDF preview and page selection
The customer upload page uses Mozilla PDF.js in the browser to read the selected PDF, automatically detect its page count, and render a preview of the first page. Customers can enter `all`, individual pages (for example `1,3,5`), or ranges (for example `1-3,5`). The browser validates page numbers and duplicate selections before submitting. The server still performs its own basic validation; do not treat browser validation as a security boundary.

## Printer integration
The `print-agent/` directory is a scaffold only. It does not yet send real jobs to a printer. The actual method depends on the Xerox model, its network protocols, drivers, and the shop computer. Test the printer model and connection before enabling automatic printing.

## Security / production checklist
- Use HTTPS and a strong unique `JWT_SECRET`.
- Change the default admin password.
- Add shop-specific accounts and authorization before multi-shop use.
- Integrate real payment verification and refunds.
- Add file scanning, strict retention/deletion policies, backups, and audit logs.
- Keep uploaded documents private; do not expose the uploads directory.
- Configure printer-side confirmation and duplicate-job protection.
- Deploy the backend on a persistent host with durable storage. This MVP's local SQLite file is not suitable for multiple backend instances or serverless ephemeral storage.

## Project layout
```text
printNexa/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── uploads/
│   └── server.js
├── frontend/
│   ├── admin/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── upload.html
│   └── tracking.html
├── print-agent/
│   ├── agent.py
│   └── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```


## Multi-page preview and shop QR code
- The upload form supports Previous/Next page navigation, page indicator, and zoom controls for PDF preview.
- After signing in to `/admin/`, the shop owner can download a QR PNG or print a simple QR poster.
- Set `PUBLIC_BASE_URL` in `.env` to the exact base URL customers should open. For same-Wi-Fi testing, use the shop PC's LAN IPv4 address, for example `http://192.168.1.25:5000`; allow Node.js through Windows Firewall on a private network. For public customer access, deploy behind HTTPS and set the deployed origin.
- The default `localhost` QR only works on the same computer; it will not work from a customer's phone. QR generation does not itself publish the server to the internet.


## Photo printing (prototype)
The customer upload page supports three order modes: PDF documents, a single cropped photo, and an automatically arranged photo sheet. Photo sheets support A4 and 4×6 inch canvas presets and 2–12 image placements. The sheet preview is generated in the browser and uploaded as a PNG. Cropper.js is loaded from a CDN for single-photo cropping; PDF.js is also CDN-hosted. An internet connection is required for those browser libraries.

**Demo pricing only:** PDF B&W ₹2 per billable sheet, PDF colour ₹10, single-photo ₹10 per uploaded photo unit, and photo sheet ₹20 per sheet. These are prototype estimates, not shop-approved rates. Confirm actual printer, paper, size, and shop pricing before production. Real payment and automatic physical printing are not implemented.
