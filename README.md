<div align="center">
  <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop" width="100%" height="240" style="object-fit: cover; border-radius: 12px; opacity: 0.85;" alt="Tachys.Docs Banner">
  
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
    <a href="#how-it-looks">How it looks</a> • 
    <a href="#decision-note">Decision Note</a> • 
    <a href="#tech-stack">Tech stack</a> • 
    <a href="#quickstart">Quickstart</a>
  </p>
</div>

## Live Deployment
- **Hosted App:** [https://tachysdocs.web.app](https://tachysdocs.web.app)

## What this is

**Tachys.Docs** is a secure, browser-based document editor — a core module of the **Tachys** product suite, alongside Tachys.Press. Write, format, and export documents seamlessly from the browser, with real-time autosave. Documents are securely tied to your Google account and synced directly to Google Cloud Firestore with row-level security.

## Architecture

A full-stack React (Vite) application featuring a TipTap rich-text editor on the client, and Firebase (Authentication & Firestore) for secure multi-account document storage.

```mermaid
graph TD
    A[Landing<br/>marketing page] --> B[Firebase Auth<br/>Google Sign-In]
    B --> C[Dashboard<br/>My Documents]
    C --> D[Editor<br/>TipTap + Toolbar]
    D -- autosave --> E[(Cloud Firestore<br/>per-account storage<br/>security rules)]
    D --> F[Export<br/>.docx • PDF]
```

## How it looks

- **Dashboard:** Clean overview of all personal documents with search, sorting, and quick actions.
- **Rich Text Editor:** Distraction-free writing environment with TipTap formatting toolbar, heading levels, lists, text alignment, highlight colors, undo/redo history (`Ctrl+Z` / `Ctrl+Shift+Z`), and table management with image embeds.
- **Bilingual Suite UI:** Instant language toggle between English (EN) and Czech (CZ) with localized strings across the entire module.

## Decision Note (What we built, what we cut, and why)

- **What we built:** A fully functional single-page document editor supporting Google Sign-In, Cloud Firestore persistence, TipTap formatting, .docx import, and .docx/PDF export, complete with dark/light themes and bilingual (EN/CZ) support.
- **What we deliberately cut:** Custom self-managed credential databases (replaced entirely by Firebase Google Auth for security and zero credential storage on our servers) and complex multi-user real-time operational transformation (scoped down to single-author document autosave per account for rock-solid stability).
- **Why TypeScript was chosen:** Migrated from pure JavaScript to TypeScript ("JavaScript++") to catch runtime errors at compile time, ensuring bulletproof stability when integrating complex third-party libraries like TipTap and Firebase.

## Tech stack

| Area | Choice | Why |
|---|---|---|
| Framework | React (Vite) | Fast client-side SPA with lightning-fast HMR and build performance |
| Editor | TipTap (ProseMirror) | Extensible, modern rich-text editing experience |
| Styling | Tailwind CSS | Responsive, clean utility-first styling consistent with Tachys brand |
| Backend & Auth | Firebase Auth & Firestore | Secure Google Sign-in and account-isolated cloud storage |
| Localization | Custom Language Provider | Instant switching between English (EN) and Czech (CZ) |
| Export | html2canvas / jspdf / docx | Instant client-side document exports |

## Quickstart

1. **Clone the repo**
   ```bash
   git clone https://github.com/IllyaKalash/Tachy.Docs.git
   cd Tachy.Docs
   ```
2. **Setup environment**
   Copy `.env.example` to `.env` and configure your Firebase credentials.
3. **Install and run**
   ```bash
   npm install
   npm run dev
   ```

## Governing Principles

1. **JSON is the source of truth.** Documents are stored internally as structured JSON models.
2. **Security on every document.** Row-level security ensures users can only read and write documents explicitly belonging to them via Firebase Authentication and Firestore rules.
3. **No GPL/Copyleft libraries.** We use only permissive MIT/Apache licenses to maintain product flexibility.

---
© 2026 Tachys s.r.o.
