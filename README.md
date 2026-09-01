<div align="center">
  <h3>A document editor for the Tachys suite — write, save, export.</h3>
  
  <p>
    <img src="https://img.shields.io/badge/version-1.0.0-blue?style=flat-square" alt="Version">
    <img src="https://img.shields.io/badge/React-18%2FVite-blue?style=flat-square" alt="React">
    <img src="https://img.shields.io/badge/TipTap-MIT-green?style=flat-square" alt="TipTap">
    <img src="https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-orange?style=flat-square" alt="Firebase">
    <img src="https://img.shields.io/badge/Tailwind-CSS-38bdf8?style=flat-square" alt="Tailwind CSS">
    <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License">
  </p>
  
  <p>
    <a href="#what-this-is">What it is</a> • 
    <a href="#architecture">Architecture</a> • 
    <a href="#tech-stack">Tech stack</a> • 
    <a href="#localization">Localization (EN/CZ)</a> • 
    <a href="#quickstart">Quickstart</a>
  </p>
</div>

## What this is

**Tachys.Docs** is a secure, browser-based document editor built for the Tachys product suite. Write, format, and export documents seamlessly with real-time autosave. Documents are securely tied to your user account and synced directly to Google Cloud Firestore with row-level security.

## Architecture

A full-stack React (Vite) + Express application featuring a TipTap rich-text editor on the client, and Firebase (Authentication & Firestore) for secure multi-account document storage.

```mermaid
graph TD
    A[Landing<br/>marketing page] --> B[Firebase Auth<br/>Google Sign-In]
    B --> C[Dashboard<br/>My Documents]
    C --> D[Editor<br/>TipTap + Toolbar]
    D -- autosave --> E[(Cloud Firestore<br/>per-account storage<br/>security rules)]
    D --> F[Export<br/>.docx • PDF]
```

## Tech stack

| Area | Choice | Why |
|---|---|---|
| Framework | React (Vite) + Express | Fast client-side SPA with a robust backend server |
| Editor | TipTap (ProseMirror) | Extensible, modern rich-text editing experience |
| Styling | Tailwind CSS | Responsive, clean utility-first styling |
| Backend & Auth | Firebase Auth & Firestore | Secure Google Sign-in and account-isolated cloud storage |
| Localization | Custom Language Provider | Instant switching between English (EN) and Czech (CZ) |
| Export | html2canvas / jspdf / docx | Instant client-side document exports |

## Quickstart

1. **Clone the repo**
   ```bash
   git clone https://github.com/Tachys/tachys.docs.git
   cd tachys.docs
   ```
2. **Setup environment**
   Copy `.env.example` to `.env` and configure your Firebase credentials.
3. **Install and run**
   ```bash
   npm install
   npm run dev
   ```

## Directory Map

```text
/
├── server.ts           # Express backend server entry point
├── src/
│   ├── components/     # Auth, Theme, Language providers & Header/Footer
│   ├── pages/          # Landing, Dashboard, and Editor views
│   ├── lib/            # Firebase, PDF & Docx helper utils
│   ├── App.tsx         # Root component & router
│   └── index.css       # Tailwind CSS configuration
└── package.json        # Dependencies & scripts
```

## Governing Principles

1. **JSON is the source of truth.** We do not store `.docx` files natively.
2. **Security on every document.** Row-level security ensures users can only read and write documents explicitly belonging to them via Firebase Authentication and Firestore rules.
3. **No GPL/Copyleft libraries.** We use only permissive MIT/Apache licenses to maintain product flexibility.

---
© 2026 Tachys s.r.o.
