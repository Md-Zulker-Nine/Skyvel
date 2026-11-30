# Skyvel Sdn Bhd — website

A two-page, static marketing site and job portal for **Skyvel Sdn Bhd**, a Malaysian recruitment, manpower and HR solutions company.

- **`index.html`** — company homepage: 3D glass hero, stats, company profile, services, process, employer/candidate panels, testimonials, FAQ and contact form.
- **`careers.html`** — job portal: search, sector/location/type filters, sorting, job detail dialog, application form with resume link or upload, and a general application deep link (`careers.html#apply`).

No build step, no framework. Plain HTML, CSS and ES modules, with Three.js loaded from a CDN for the hero scene.

---

## Preview locally

The site uses ES modules and `fetch`, so it must be served over HTTP (opening the files directly with `file://` will not work).

```bash
# from the project folder
python -m http.server 4173
```

Then open:

- http://localhost:4173/index.html
- http://localhost:4173/careers.html

Any static server works (`npx serve`, VS Code Live Server, etc.).

---

## Project structure

```
SkyVel/
├─ index.html                  Homepage
├─ careers.html                Job portal + application dialogs
├─ README.md
└─ assets/
   ├─ css/
   │  ├─ base.css              Design tokens, reset, nav, footer, scrollbars
   │  ├─ home.css              Hero, stats, about, services, process, FAQ
   │  ├─ contact.css           Contact form, toast, CTA band, shared form styles
   │  ├─ careers.css           Portal, filters, job cards, dialogs
   │  └─ mobile.css            Mobile-first typography & tap targets (max-width: 760px)
   └─ js/
      ├─ ui.js                 Shared UI, CONFIG, FormSubmit helpers, validation
      ├─ main.js               Homepage entry point
      ├─ jobs-data.js          Sample job listings
      ├─ jobs.js               Filtering, sorting, job detail, application flow
      └─ scene.js              Three.js glass hero scene
```

---

## Contact and application email

Both forms are delivered through [FormSubmit](https://formsubmit.co) to:

**`headhunter@skyvelsdnbhd.com`**

### First-time activation (required)

FormSubmit only forwards mail after the inbox owner confirms the address.

1. Publish the site (or run it locally) and submit the contact form once.
2. FormSubmit sends an activation email to `headhunter@skyvelsdnbhd.com`.
3. Open that email and click the activation link.
4. Submit once more to confirm delivery.

Until activation is complete, submissions may fail — the site then shows the email/WhatsApp fallback.

### Changing the inbox

Update the address in all three places:

- `assets/js/ui.js` → `CONFIG.inbox` and `CONFIG.formEndpoint`
- `index.html` → `<form id="contact-form" action="https://formsubmit.co/…">`
- `careers.html` → `<form id="apply-form" action="https://formsubmit.co/…">`

### How delivery behaves

- JavaScript posts the form with `fetch` to the FormSubmit **AJAX** endpoint, so visitors stay on the page.
- On success, the form is replaced by a confirmation panel; applications also get a reference like `SKV-261129-A1B2`.
- If the request fails (offline, blocked, FormSubmit outage), the form shows a `mailto:` fallback pre-filled with the answers, plus a WhatsApp link.
- Empty file inputs are removed from the payload automatically.
- **Resume uploads:** FormSubmit's free AJAX tier can be unreliable with attachments. The resume **link** field is the reliable route, and the form copy already recommends it. If uploads matter, test on the live domain after activation and consider a form backend with file storage.
- Keep the `_honey` honeypot field — it silently discards bot submissions.

---

## Editing content

### Jobs

Edit `assets/js/jobs-data.js`. Each entry uses:

| Field | Notes |
| --- | --- |
| `id` | Unique slug, used in URLs and the application payload |
| `title`, `sector`, `location`, `type` | Shown on cards, filters and detail view |
| `salary`, `salaryMax` | Display string and numeric value used by “Highest salary” sort |
| `posted`, `postedDays` | Display label and numeric age used by “Newest first” |
| `urgent` | Shows the “Urgent hire” badge |
| `summary` | Card and detail intro |
| `tags` | Short chips (max 3 reads best) |
| `responsibilities`, `requirements`, `perks` | Detail dialog lists |

The portal derives the role dropdown, filter options and result count from this file. If you add a new sector, also add a matching filter chip in `careers.html` (`.chip[data-sector]`) and, if it needs its own colour, a `sectorClass` entry in `assets/js/jobs.js`.

### Testimonials, FAQs, stats and copy

These are plain HTML in `index.html` — search for the section headings (`IN THEIR WORDS`, `QUESTIONS`, `stats`) and edit the text.

> **Before launch:** replace the sample jobs and testimonials with real, approved content. Confirm every claim (13 states, 6 sectors, 48-hour shortlist, no candidate fees) with the business owner. The current figures are written to be defensible, but they are still placeholders.

### Brand colours and type

All design tokens live at the top of `assets/css/base.css` (`--cyan`, `--violet`, `--pink`, `--gold`, gradients, radii, fonts). Change them there rather than in individual components.

---

## The 3D hero

`assets/js/scene.js` renders a glass icosahedron with Three.js `MeshPhysicalMaterial` and a procedural room environment.

- Loaded via the import map in both HTML files (Three.js `0.161.0` from jsDelivr).
- Desktop uses the glass orb scene; screens up to 760 px use a smaller, lightweight animated globe.
- It respects `prefers-reduced-motion` and pauses when the hero is off-screen or the tab is hidden.
- If WebGL or the CDN fails, the canvas hides itself and the CSS gradient background remains.

To restyle it, adjust the materials and `layout()` positions in `scene.js`. Keep the object behind the hero copy (right side on desktop).

---

## Deployment

Upload the folder as-is to any static host — Netlify, Vercel, Cloudflare Pages, GitHub Pages, or shared hosting.

- No environment variables or build command.
- Set the site root to this folder; `index.html` is the entry point.
- After the domain is live, submit the form once to activate FormSubmit and test both forms end to end.

### Suggested post-launch checks

- Submit the contact form and the application form on the live domain and confirm both emails arrive.
- Test on a real phone: mobile menu, filters, job detail, application, resume link.
- Re-run Lighthouse (current local scores: Accessibility 100, Best Practices 100, SEO 100 on both pages).
- Add analytics or a privacy policy page if required by your hosting/marketing setup.

## Mobile-first design

Every visitor arrives on a phone, so the typography and tap targets are tuned for clear, premium legibility at small screens. `assets/css/mobile.css` loads last (after all other sheets) and applies `@media (max-width: 760px)` with refinements at `420px`/`360px`.

Key mobile behaviours:
- **Body copy is 16.5 px / 1.68 line height**; section titles scale with `clamp()` so they stay readable without overflowing.
- **Form inputs/selects/textareas are 16 px** — this prevents iOS Safari from zooming on focus.
- **Buttons and nav touch targets are ≥44 px** for easy one-thumb tapping.
- **Safe-area insets** are used for the header and footer so nothing sits under the notch/home indicator.
- **A compact animated 3D globe is used below 760 px**, with reduced renderer detail for mobile.
- **Mobile rendering is tuned for smooth scrolling on iPhone Safari**: static lightweight backgrounds, no card backdrop blur, a 30 fps globe, and momentum scrolling in the menu and dialogs.
- **Section spacing follows a consistent rhythm**, with compact mobile gutters and long contact details wrapping without pushing content off-screen.
- Floating accent chips are hidden on mobile so they never overlap the shortlist card.

No separate mobile page is needed — both pages use the same markup; `mobile.css` is the override layer.

---

## Accessibility and behaviour notes

- Semantic landmarks, labelled form fields, visible focus styles, and `aria-live` status messages.
- Dialogs use native `<dialog>` with Escape/backdrop close and body scroll locking.
- All motion-heavy effects (reveal, counters, tilt, 3D) are disabled or simplified under `prefers-reduced-motion`.
- The `<noscript>` fallback reveals content that would otherwise wait for the scroll observer.

---

## Credits

- Type: [Sora](https://fonts.google.com/specimen/Sora), [Manrope](https://fonts.google.com/specimen/Manrope) and [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) via Google Fonts.
- 3D: [Three.js](https://threejs.org/) r161 via jsDelivr.
- Form delivery: [FormSubmit](https://formsubmit.co).

---

© Skyvel Sdn Bhd. Recruitment • Manpower • HR Solutions.
