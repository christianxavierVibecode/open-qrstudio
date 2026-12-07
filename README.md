<div align="center">

  <img src="static/android-chrome-192x192.png" alt="QR Studio Logo" width="80" height="80" />

# QR Studio

**A modern, privacy-first, open-source Custom QR Code Studio**  
_Custom QR codes, built in seconds — tailor dot patterns, finder corners, center logos, and brand colors with live preview and instant browser-side export._

  <p align="center">
    <img src="https://img.shields.io/badge/Svelte-5-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5" />
    <img src="https://img.shields.io/badge/SvelteKit-3-FF3E00?style=flat-square&logo=svelte&logoColor=white" alt="SvelteKit" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/IndexedDB-Dexie-3B82F6?style=flat-square" alt="Dexie IndexedDB" />
    <img src="https://img.shields.io/badge/Sharp-WEBP-99CC00?style=flat-square" alt="Sharp WEBP" />
    <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License MIT" />
  </p>

</div>

---

## 📸 1. Tampilan & Demo Aplikasi

QR Studio adalah aplikasi pembuatan QR Code yang memungkinkan pengguna untuk membuat QR Code dengan mudah dan cepat. Aplikasi ini mendukung berbagai jenis QR Code, termasuk URL, teks, kontak, dan lainnya. Dengan antarmuka yang sederhana dan intuitif, pengguna dapat menghasilkan QR Code berkualitas tinggi dalam hitungan detik. Dengan fokus utama kami ialah **FREE**, **NO ADS** dan **PRIVACY**, kami berkomitmen untuk memberikan pengalaman terbaik bagi pengguna tanpa gangguan iklan dan menjaga privasi data pengguna.

<div align="center">
  <video src="DevReferences/Docs/qrstudio-demo.webm" controls width="100%" poster="static/android-chrome-512x512.png">
    Your browser does not support the video tag. Watch the demo at <a href="DevReferences/Docs/qrstudio-demo.webm">DevReferences/Docs/qrstudio-demo.webm</a>.
  </video>
</div>

---

## 💡 2. Why QR Studio? (Problem vs Solution)

Many online QR code generators require paid subscriptions for high-resolution exports, inject tracking redirects, or limit logo and color customization.

QR Studio takes a different approach:

| Conventional QR Platforms            | QR Studio Solution                                                                                                      |
| :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------- |
| Tracking links & server-side logging | **100% Privacy-First**: QR codes are generated directly in your browser with zero tracking redirects.                   |
| Paywalled HD exports & watermarks    | **Free High-Res Export**: Export crisp PNGs up to `4096 × 4096 px`, vector SVG, or lightweight WEBP without watermarks. |
| Basic black-and-white squares only   | **Full Visual Customization**: Multiple dot styles, custom corner finder shapes, per-corner colors, and center logos.   |
| Lost work on page refresh            | **IndexedDB Auto-Save**: All settings and fetched favicons are automatically persisted locally in your browser.         |

---

## ✨ 2. Key Features

- 🎨 **QR Styles & Corner Shapes (`01 — Style`)**:
  - Multiple dot styles (`liquid`, `dots`, `rounded`, `square`, etc.) with live preview.
  - Customizable 3 corner finder shapes (`Square`, `Rounded`, `Circle`).
- 🌈 **Advanced Color System (`02 — Colors`)**:
  - **12 Quick Presets**: `Mono`, `Koral`, `Samudra`, `Hutan`, `Kurir`, `Sunset`, `Neon`, `Matcha`, `Berry`, `Kopi`, `Crimson`, and `Midnight`.
  - **Custom `ColorInput` Popover**: 2D Saturation/Brightness pad, Hue & Opacity sliders, `Hex` / `RGB` / `RGBA` input support, and `localStorage` Saved Colors.
  - Per-corner customization for **Top-Left**, **Top-Right**, and **Bottom-Left** finder frames and center eyes.
- 🖼️ **Center Logo & Favicon Downloader (`03 — Logo`)**:
  - Drag & drop local images (`PNG`, `JPG`, `SVG`, `WEBP`, up to 5 MB).
  - **Fetch Website Favicon**: Enter a domain (e.g. `github.com`) or direct image URL to download high-res/SVG favicons via a same-origin SvelteKit proxy (`/api/favicon`) and cache them in IndexedDB (`Dexie`).
  - **Auto-Color from Image**: Automatically extracts dominant and accent colors from the uploaded logo/favicon to style your QR code.
- 💾 **IndexedDB Auto-Save**:
  - Automatically saves your URL, style, colors, logo, and advanced settings to IndexedDB.
  - Restores your last session on reload with a 5-second fade notification toast and a **Clear Data** button.
- 📦 **Multi-Format Export**:
  - **PNG**: `512 px`, `1024 px`, `2048 px (HD)`, and `4096 px (Print)`.
  - **SVG Vector**: Crisp, infinitely scalable vector output.
  - **WEBP**: High-resolution, smaller file size powered by **Sharp** (`/api/webp`).
  - **Copy to Clipboard**: Instant copy with **`Ctrl + Shift + C`** shortcut.

---

## 🛠️ 3. Tech Stack

| Layer                | Technology                            |
| :------------------- | :------------------------------------ |
| **Framework**        | Svelte 5 + SvelteKit                  |
| **Language**         | TypeScript                            |
| **Styling**          | Tailwind CSS v4                       |
| **QR Engine**        | `qrcode-generator`                    |
| **Client Storage**   | `dexie` (IndexedDB) + `localStorage`  |
| **Image Processing** | `sharp` (Server-side WEBP conversion) |

---

## 🚀 4. Getting Started

### Prerequisites

- Node.js `>= 22.16`
- npm

### Installation & Development

```sh
# 1. Clone the repository
git clone https://github.com/christianxavierVibecode/open-qrstudio.git
cd open-qrstudio

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

### Typecheck & Production Build

```sh
# Run Svelte & TypeScript checks
npm run check

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 📄 5. License & Author

Licensed under the **MIT License**.

Crafted by **Christian Xavier** — [christianxavier.web.id](https://christianxavier.web.id) · [GitHub](https://github.com/christianxavierVibecode/) · [YouTube](https://www.youtube.com/@ChristianXavier-VibeCode)
