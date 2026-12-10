# Utkarsh Shrivastava — Portfolio (DWG NO. UTK-24BME)

A single-page portfolio themed as a living machine: an engineering blueprint with working 3D machinery.
Built with **React 19 + Vite + Tailwind CSS v4**, **Three.js** via `@react-three/fiber`, `drei` and `postprocessing`,
**GSAP ScrollTrigger**, **Lenis** smooth scroll, **Framer Motion** and **Recharts**.

## Quick start

Requires Node.js 18+ (tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the production build locally
```

## Editing content

**All text lives in [`src/data/portfolio.js`](src/data/portfolio.js).** You never need to touch a component to:

| To change… | Edit in `portfolio.js` |
| --- | --- |
| Name, typed roles, tagline, CGPA, location | `profile` |
| Email, phone, LinkedIn, **WhatsApp**, location | `contact` (WhatsApp number and greeting are `WHATSAPP_NUMBER` / `WHATSAPP_TEXT` at the top) |
| Hire Me heading and opportunity types | `hireMe` |
| About paragraphs and stat counters | `about` |
| Education timeline | `education` |
| Skill panels and dial values | `skills` (`level` is 0–100, self-assessed; adjust freely) |
| Internship log | `experience` |
| Projects, metric tiles, screenshots | `projects` |
| Footer line | `footer` |

The live URL (`https://utkarsh1819.github.io`) is set in `index.html` (canonical, Open Graph tags), `public/sitemap.xml`, `public/robots.txt` and `site.url` in `portfolio.js`. Change all four if you move to another domain.

### Your own 3D model in the hero (optional)
Put a `.glb` file in `public/models/` and set `site.heroModelUrl` to `'/models/your-model.glb'`. It appears in the hero next to the procedural machine (loaded with the Draco decoder in `public/draco/`). Leave it as `''` to skip it.

## Resume PDF

Replace `public/resume.pdf` (currently a one-page placeholder) with your own file and keep the name.
To use a different name, change `profile.resumeUrl`.

## Project screenshots (ANSYS / CFD images)

Every project has image slots shown in its drawing-sheet modal. They currently point to placeholder SVGs:

```
public/projects/heatsink-01.svg   public/projects/heatsink-02.svg
public/projects/rotor-01.svg      public/projects/rotor-02.svg
```

1. Export your screenshots (16:9 works best, e.g. 1600×900 `.png`, `.jpg` or `.webp`).
2. Drop them in `public/projects/`.
3. Point `src` at them in `projects[n].images`, e.g. `{ src: '/projects/heatsink-temp.png', caption: 'Temperature contour' }`.

You can add or remove slots freely. If a file is missing, the modal shows an "IMAGE SLOT" panel instead of a broken image.

> The Pareto front chart and the Campbell diagram use **illustrative sample data** and are labelled as such.
> To plot your real results, edit the `designs` array in `src/components/visuals/ParetoChart.jsx`
> and the `modes` array in `src/components/visuals/CampbellDiagram.jsx`.

## Contact form

Copy `.env.example` to `.env` (already done once) and configure **one** provider:

- **Formspree** (simplest): create a form at formspree.io and set `VITE_FORMSPREE_ID`.
- **EmailJS**: set `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` and `VITE_EMAILJS_PUBLIC_KEY`. The template receives `from_name`, `from_email`, `reply_to`, `company`, `opportunity` and `message`.

The form lives in the **Hire Me** modal (navbar, hero and contact buttons). If neither is set, or the values still start with `your_`, it opens the visitor's mail app addressed to you.
On Vercel or Netlify, add the same variables in the project's **Environment Variables** settings, because `.env` is git-ignored.

## Deployment

### GitHub Pages (live: https://utkarsh1819.github.io)
`.github/workflows/deploy.yml` builds the site and publishes it on every push to `main`. Watch it under the repo's **Actions** tab.
One-time setup: the repo is named `Utkarsh1819.github.io`, and **Settings → Pages → Source** is set to **GitHub Actions**.
For the contact form, add `VITE_FORMSPREE_ID` (or the three `VITE_EMAILJS_*` values) under **Settings → Secrets and variables → Actions**, then re-run the workflow.

### Vercel
1. Push the folder to a GitHub repository.
2. On vercel.com, choose **Add New → Project** and import the repo. Vercel detects Vite (`vercel.json` is included).
3. Add your `VITE_*` environment variables, then click **Deploy**.

Or use the CLI: `npm i -g vercel && vercel --prod`.

### Netlify
1. Push to GitHub. On app.netlify.com choose **Add new site → Import an existing project**.
2. The build settings come from `netlify.toml` (`npm run build`, publish `dist`).
3. Add your `VITE_*` environment variables under **Site configuration → Environment variables**, then deploy.

Or drag and drop the `dist/` folder (after `npm run build`) onto app.netlify.com/drop.

## Performance

**One WebGL canvas for the whole site.** `src/three/stage/Stage.jsx` is a fixed, full-screen canvas behind the page. It draws:

1. the **machine room**: a continuous industrial hall. Scrolling moves the camera from the hero gear train to the steam engine, conveyor, turbine hall, heat-sink bench, rotor rig and control room.
2. every **section scene** (3D name, bearing, gearbox, turbine, heat sink, rotor, drive shaft). Each is scissored exactly over its page element. Sections declare these with `<SceneCanvas>`. Slot areas must stay transparent: use `<MetalCard hollow>`, or pass `backdrop` for a solid panel.

There is one render loop: GSAP's ticker drives Lenis, ScrollTrigger, the shared machine state (`src/lib/machineBus.js`), the SVG gears and R3F (`frameloop="never"` plus `advance()`).

**Loading order**

- The HTML paints the hero poster (`public/hero/*.avif|webp`, preloaded).
- React renders the hero; the boot loader is CSS transforms only and lasts ≤ 1.2 s.
- Sections below the fold are split into their own chunks and prefetched when the browser is idle. Phones mount them on the first touch or as you scroll toward them.
- three.js (~308 KB gz) loads only after first paint:
  - desktop: on the first interaction, a 3D control, or 3.5 s after load
  - phones: on the first touch only
- Howler and the audio files load only after you switch sound on. EmailJS is a plain `fetch` with no SDK. Charts load when their card scrolls near.
- Fonts are self-hosted Latin WOFF2 with `font-display: swap`. The heading and body fonts are preloaded.
- Builds produce gzip and brotli copies (`vite-plugin-compression2`).
- `npm run analyze` writes `dist/stats.html` (treemap) and `dist/stats.txt`.

**Quality tiers** (`src/three/stage/quality.js`). The starting guess comes from `src/lib/perf.js`; `detect-gpu` (self-hosted benchmarks) can only lower it. The stage waits (≤ 1.2 s) for that answer so it opens at its final resolution. `PerformanceMonitor` steps down a tier if the frame rate sags, but only cuts effects and particles: the canvas resolution never changes after it appears, because a resize blanks it for a frame (it made the hero name blink).

| Tier | What you get |
| --- | --- |
| high | bloom, heat shimmer, ACES, vignette, grain, light shafts + dust, full particles, DPR ≤ 1.5 |
| medium | the same effects at half the particles, DPR ≤ 1.15 |
| low / phones | no post-processing, no light shafts, ¼ particles, DPR ≤ 1 |
| reduced motion | no WebGL at all: static images, no smooth scroll |

The stage skips rendering while the tab is hidden and drops to 30 fps after 10 s without input. Force a tier with `?perf=low|medium|high`.

**Optimising your own models.** There are no GLTF files in the project yet. If you add one (`site.heroModelUrl`), compress it first:
`npx @gltf-transform/cli optimize in.glb public/models/out.glb --compress draco --texture-compress ktx2`
The Draco decoder is self-hosted in `public/draco/`.

## Sound
Sound is off by default. The speaker toggle in the navbar turns on the machine hum, clicks when you hover clickables, and a clunk when you press. The files are in `public/audio/`.

## Features and where they live

| Feature | File |
| --- | --- |
| Single stage, slot renderer, post-processing (bloom, heat shimmer) | `src/three/stage/*`, `src/three/SceneCanvas.jsx` |
| Machine room + scroll camera path, wall gears that speed up near the cursor | `src/three/stage/MachineRoom.jsx` |
| Hero: inline-4 crank (exact slider-crank kinematics), flywheel, belt drive, gear train, Start Engine | `src/three/stations/HeroStation.jsx`, `parts.jsx`, `src/components/sections/Hero.jsx` |
| Other stations (steam engine, conveyor, turbine hall, heat bench, rotor rig, control room) | `src/three/stations/Stations.jsx` |
| Extruded 3D name with letters that spin like dials on hover | `src/three/scenes/HeroNameScene.jsx` |
| Exploded bearing with CAD leader lines (About) | `src/three/scenes/BearingScene.jsx`, `src/three/LeaderLabel.jsx` |
| Drive shaft with belt (Education), sliding-mesh gearbox (Skills) | `src/three/DriveShaft.jsx`, `src/three/scenes/GearboxScene.jsx` |
| Francis turbine in a cut-away spiral casing, wicket gates, GPU water, generator gauge | `src/three/stations/Stations.jsx` (`TurbineAssembly`), `src/components/sections/Experience.jsx` |
| Heat sink (instanced fins, streamline shader), rotor (GPU whirl), vibration trace + resonance lamp | `src/three/HeatSink3D.jsx`, `Rotor3D.jsx`, `src/components/sections/Projects.jsx` |
| Sparks, steam, light shafts, dust (all GPU-animated) | `src/three/fx/*` |
| Gear doors + conveyor headings, odometer readouts, magnetic buttons, gear cursor | `src/components/ui/SectionHeading.jsx`, `Readout.jsx`, `SparkButton.jsx`, `Cursor.jsx` |
| Control-panel form with mushroom SEND button (room lights turn green on send) | `src/components/sections/HireMeModal.jsx` |
| Laser-cut images, drawing-sheet unfold, CNC link underline, WhatsApp coin flip | `src/index.css`, `ProjectModal.jsx`, `WhatsAppButton.jsx` |

### Gear maths
All gears share one module *m*, so pitch radius is *r = m·N/2* and meshing centres sit *r₁ + r₂* apart.
A child gear placed at angle θ from its parent turns at −(N₁/N₂)× the parent's speed, with phase offset
`θ + 180 − 180/N₂ + (θ − φ₁)·N₁/N₂`, so a parent tooth always faces a child gap.

### Accessibility and motion
- `prefers-reduced-motion` stops the gear clock, 3D animation, Lenis, the typewriter, sparks and CSS animations, and shortens the loader.
- The page has a skip link, labelled landmarks, focus-trapped modals (Esc closes them), visible focus rings and `aria-live` form status.
- The custom cursor only runs on fine pointers. Touch devices keep native behaviour.
