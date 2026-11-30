# Atelier Order

Standalone interactive editorial web prototype for **Atelier Order**, a dedicated Japan personal shopping and domestic Japanese order curation storefront serving Vietnam (Tokyo, Kyoto, Osaka, Ginza, Aoyama, Shibuya, Fukuoka).

## Design Concept

- **Theme**: Specimen (light warm oat paper, near-black ink, razor-hairline `Bodoni Moda` display serif paired with `Be Vietnam Pro` body typography and `Geist Mono` tabular figures).
- **Motion & Interaction**:
  - Scroll-linked left reading progress hairline (`.spine`) using `animation-timeline: scroll(root)` when supported.
  - Four-chapter interactive Lookbook Stage in the Hero with `clip-path` curtain reveal transitions, touch swipe, and arrow-key navigation.
  - Japan district marquee band with pause/resume control.
  - Category filtering across an asymmetric 12-column editorial grid with live item count and mobile 2-col / 1-col Zara-style view switcher.
  - Focus-trapped Quick View modal and slide-over Order Bag drawer with `localStorage` persistence and clipboard export for Zalo / Messenger.
  - Japan Quote Desk form (Uniqlo JP, Rakuten, Amazon JP, Mercari, Zara JP) generating an honest copyable order-inquiry draft without simulated backend submission.

## Preview Locally

Open `index.html` directly in a browser, or serve the folder over HTTP:

```bash
python -m http.server 8080 --directory Web_Design/atelier-order
```

Then visit `http://localhost:8080`.

## Replacing Concept Assets & Contact Details

- **Images**: Replace the files in `assets/` (`hero-editorial.jpg`, `cat-apparel.jpg`, `cat-footwear.jpg`, `cat-wellness.jpg`, `cat-objects.jpg`, `editorial-campaign.jpg`), or call `window.hallmarkSlots({ hero: 'path/to/photo.jpg', campaign: 'path/to/banner.jpg' })` at runtime.
- **Contact channels**: Update `<span class="fill" data-fill="contact">` in `index.html` with your live Zalo OA or Messenger link.
- **Quote form submission**: Wire `#quote-form`'s `data-endpoint` attribute and submit handler in `app.js` when connecting a live backend endpoint.
