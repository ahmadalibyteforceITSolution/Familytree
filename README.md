# Family Tree Builder (شجرہ نسب)

**Live Demo:** https://familytree-three-mauve.vercel.app/

Interactive, multi-generation family genealogy web application built with **Vue 3**, **Vite**, and **MongoDB Atlas** (database: `family`), featuring full **Urdu (RTL) with Jameel Noori Nastaleeq** support and an **English (LTR)** toggle.

## Features

- **Multi-Tree Dashboard**: Create, open, and manage multiple family trees, or load a pre-built 3-generation Urdu/English sample tree.
- **Interactive Genealogy Canvas**:
  - Represents spouses (including multiple spouses), couples, parents, children, and siblings across multiple generations without overlapping cards.
  - Gender-coded cards: light blue (`#DCEEFF`) for Male, light pink (`#FCE1EA`) for Female, with clear borders and readable text.
  - Pan, drag, zoom in/out, mouse-wheel zoom, fit-to-screen, and center-on-root controls.
- **Add / Edit Person Profiles**:
  - Full name (Urdu & English), gender, exact or approximate/unknown date of birth, deceased status & date of death, profile photo upload (validated & resized, with preview/replace/remove), and biography/notes.
  - `+` action on every node and profile to add Wife/Husband, Son, Daughter, Father, Mother, Brother, or Sister.
- **Show / Hide Branches**: Collapse or expand any person's descendant branch without deleting any data, with a count badge for hidden descendants.
- **Search & Navigation**: Search by Urdu or English name to immediately focus the canvas on that person and open their profile.
- **Safe Deletion**: Confirmation dialog explaining exactly which relationships will be unlinked before deleting a person.
- **Persistent Storage & JSON Backup**: Automatically saves to browser `localStorage`, plus one-click JSON export (single tree or all trees, including photos) and JSON restore in **Settings & Backup**.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Jameel Noori Nastaleeq Font Setup

The stylesheet declares `Jameel Noori Nastaleeq` as the primary Urdu font (automatically picking up a locally installed font on Windows/macOS) with **Noto Nastaliq Urdu** (loaded from Google Fonts) as the Nastaleeq fallback.

For production hosting with a properly licensed webfont file:
1. Place your licensed `JameelNooriNastaleeq.woff2` file inside `public/fonts/`.
2. Add `url('/fonts/JameelNooriNastaleeq.woff2') format('woff2')` to the `@font-face` rule in `src/styles/main.css`.
