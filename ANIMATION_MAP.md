# The Peace Holidays — Travel Animation Map

| Page / Section | Assigned Animation / Interaction | Purpose & Restraint Rule |
|---|---|---|
| **Initial Site Load** | Custom Airplane Preloader (`#tph-preloader`) | Deep Teal `#073F3D`, official logo, self-drawing curved dotted flight route, flying airplane SVG, `"PREPARING YOUR JOURNEY..."`. Runs once per session (`sessionStorage`) with max 1.6s failsafe. |
| **Global Top Edge** | Thin Golden Scroll Progress Bar | 3px Royal Gold `#D6A12B` flight-path progress line + tiny gliding airplane icon tracking page scroll. |
| **Global Desktop Pointer** | Compass-Inspired Cursor + Magnetic CTAs | Desktop (`pointer: fine`) only. Subtle gold compass ring follower + soft 5px magnetic pull on primary CTA buttons. Disabled on touch and reduced motion. |
| **Global Bottom Corner** | Airplane Back-to-Top Button | Appears after 420px scroll; click glides the plane upward while scrolling smoothly to top. |
| **Hero → Discovery** | Video Hero + Cloud Transition | Subtle hero video zoom, staggered text/CTA reveal, and a soft ivory cloud-curve divider flowing into the Discovery search bar. |
| **Destinations Carousel (`index.html`)** | Destination Counter (`01 / 12`), Pin Drops, Passport Stamp & Clip-Mask Reveal | Tabular counter tracks active visible card; location pins drop in; passport stamp seals reveal on hover/entry; desktop-only subtle 3D tilt + gold border trace. |
| **Airplane Window Showcase (`index.html` / `destinations.html`)** | Airplane Window Frame + Drifting Clouds | Selected destination previews framed inside arched airplane windows with slow-drifting translucent clouds. |
| **Holiday Packages (`index.html`, `packages.html`, `package.html`)** | Suitcase Reveal + Boarding-Pass Package Cards + Boarding-Pass Explore Transition | Suitcase lid micro-animation on section header; perforated boarding-pass package cards (`BOM → DPS`, etc.); crisp boarding-pass slide on Explore click. |
| **Visa Portal (`visa.html`, `visa-country.html`, Home Visa Showcase)** | Rotating Globe with Orbiting Markers, World Route Map & Passport Accents | Serene globe with orbiting destination dots; golden world flight arcs drawing on scroll; clean animated search/filter reflow without distracting from fees or checklists. |
| **Customer Stories (`index.html`, `reviews.html`)** | Vertical Reel Gallery & Cinema Modal | Hover-to-preview 9:16 reels, category pills, and smooth full-screen modal playback. |
| **Enquiry Submission (All Forms)** | Boarding-Pass Success Confirmation | Submitting any enquiry renders a perforated Peace Holidays Boarding Pass ticket with reference code (`TPH-...`), destination, and 1-click WhatsApp confirmation. |
| **404 Error Page (`404.html`)** | Lost Luggage / Rerouted Flight Page | Circling airplane SVG, floating luggage tag, search shortcut, and Return Home boarding-pass CTA. |
