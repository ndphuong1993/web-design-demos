# Atelier Order

Standalone interactive editorial web prototype for **Atelier Order**, an international personal shopping and overseas order curation storefront serving Vietnam across four routes: Europe (Âu), US (Mỹ), Japan (Nhật), and Korea (Hàn).

## Design Concept

- **Theme**: Specimen (light warm oat paper, near-black ink, razor-hairline `Bodoni Moda` display serif paired with `Be Vietnam Pro` body typography and `Geist Mono` tabular figures).
- **Motion & Interaction**:
  - Scroll-linked left reading progress hairline (`.spine`) using `animation-timeline: scroll(root)` when supported.
  - Four-chapter interactive Lookbook Stage in the Hero with `clip-path` curtain reveal transitions and arrow-key navigation.
  - Dual-axis Catalogue filtering (category tabs and overseas route pills) across an asymmetric 12-column editorial grid.
  - Focus-trapped Quick View modal and slide-over Order Bag drawer with `localStorage` persistence and clipboard export for Zalo / Messenger.
  - Quote Desk form generating an honest copyable order-inquiry draft without simulated backend submission.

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
