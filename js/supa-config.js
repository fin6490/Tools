// supa-config.js — SpinDecks' Supabase project.
// These are PUBLIC values and are meant to ship in the browser: the anon key
// only permits what Row-Level Security allows, and every table is locked to the
// signed-in user. No secrets live here.
export const SUPABASE_URL = "https://alysrhsucjhsrfhdkyco.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFseXNyaHN1Y2poc3JmaGRreWNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1OTg2MTcsImV4cCI6MjEwNjE3NDYxN30.DINVoYgBILVb0L4Yh0kZmUSM1Frf_MhzIHb6LfW4eLM";
export const SUPABASE_ENABLED = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

// Card payments (Stripe Checkout via the create-checkout Edge Function).
// Flip to true once the Stripe secrets + prices are set in Supabase and the
// webhook is live (see supabase/STRIPE_SETUP.md). Until then, the account modal
// offers the unlock-code path only.
export const PAYMENTS_ENABLED = true;
// Human-readable prices shown on the upgrade buttons (display only — the real
// amounts live in Stripe). Update these to match your Stripe prices.
export const PRICE_LABELS = { monthly: "£0.99 / month", lifetime: "£20 once" };

// Google sign-in. Flip to true once the Google provider is configured in
// Supabase (Authentication → Providers → Google) — see supabase/AUTH_SETUP.md.
export const GOOGLE_ENABLED = false;

// Holiday promo: the premium games (The Meridian, HADAL) are free for any
// signed-in account during this window. Date-based, so it switches itself off
// with no redeploy. Keep PROMO_END in sync with the same constant in the
// highroller-chat Edge Function. (Ends at 00:00 UTC on the 29th = free through
// the 28th.)
export const PROMO_END = Date.parse("2026-12-29T00:00:00Z");
export const PROMO_LABEL = "28 December";
export const promoActive = () => Date.now() < PROMO_END;
