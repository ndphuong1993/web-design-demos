// Calc service wiring. Empty = not connected yet (honest down state).
// When the Oracle calc is hosted, set endpoint to its HTTPS URL.
// WARNING: any API key placed here is public in page source; prefer a
// proxy or rely on server-side rate limiting. Never commit a real secret
// you are not willing to publish.
window.POE2_CALC = { endpoint: "", apiKey: "" };
