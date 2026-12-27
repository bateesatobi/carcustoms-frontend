# eDouanes RCA — National Customs Portal (Frontend)

Web frontend for **eDouanes RCA (SIGD-RCA)** — *Système Intégré de Gestion Douanière de la République Centrafricaine* (DGDDI · Ministry of Finance).

## Features

- **Public Sovereign Portal**: Official CEMAC / CAR Duty & Tax Simulator (live ECB/BEAC FX rates), public BESC & consignment tracking, and cryptographic QR verification.
- **Role-Based National Workspaces**: Full coverage across Importer/Exporter, Licensed Broker (CDA), Carrier/BESC Agent, Customs Inspector (Blind Inspection), Border Gate Officer (Offline-First Sängö DS), 4-Eyes Supervisor / Risk & PCA, Single Window (GUCE/PGA), Treasury & Bank Reconciliation (ISO 20022), Director General Control Tower, and System Administration (Dynamic RBAC Roles & Navigation Permissions, Password Management, Audit & Activity Log).
- **Trilingual Support**: Seamless switching across **Français (`FR`)**, **English (`EN`)**, and **Sängö (`SG`)**.
- **Full-Width Responsive UI**: Built with React 19, TypeScript, Vite, and Tailwind CSS.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Configuration

The frontend connects to the deployed backend API by default:

```env
VITE_API_URL=https://carcustoms.onrender.com
```

Copy `.env.example` to `.env` if you need to override the API endpoint locally or in deployment.

## Production Build

```bash
npm run build
```

Outputs static assets to `dist/` ready for Vercel, Netlify, Cloudflare Pages, or Render Static Sites.
