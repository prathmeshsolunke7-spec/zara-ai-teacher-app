# Project memory

## Product intent & audience

- ZARA is a complete AI assistant app functioning as a multilingual teacher (Marathi, Hindi, English).
- Core teaching domains: TV, Mobile, Car, Bike — provides step-by-step lessons from basic to advance (e.g., "Teach me Bike puncture" yields a 10-step lesson).
- Image generation capability via Pollinations API (e.g., "Make a photo of Bike" triggers AI image render).
- Key-based access system with two tiers: User Key (chat & learning only) and Admin Key (dashboard + key management). Only Owner can create Admin Keys.
- Target users: learners seeking practical device/vehicle knowledge, with an admin/owner layer for key distribution and business metrics.

## Brand personality & voice

- ZARA introduced as "Hello, I am ZARA" — personal, approachable AI identity.
- Teacher persona: authoritative yet accessible, structured lessons from basic to advanced.
- Trilingual support implies culturally adaptive responses across Marathi, Hindi, and English.

## Visual design & UX direction

- Premium, non-cookie-cutter aesthetic with glowing animated intro on Welcome screen.
- Dark/Light mode toggle supported via Tailwind CSS classes.
- ZARA logo uses Lucide React icon, with glow animation for brand presence.
- Chat UI includes per-message "Listen" button for TTS playback using selected voice.
- Loading spinner shown during AI image generation.
- Settings screen: mode toggle, voice gender selection, delete chat, logout — clean grouped controls.
- Admin Dashboard: stat cards (Total Users, Online Users, Keys Sold, Earnings in ₹) plus key management table with create/on-off/delete actions.
- Owner-only actions (create Admin Key) hidden from regular Admins via conditional rendering.
- Flow: Welcome → Login → Chat, with Settings accessible from Chat and Dashboard accessible only for Admin/Owner keys.

## Decisions, constraints & rationale

- Supabase chosen for backend — anon-accessible tables with RLS since auth is key-based, not email/password.
- Database schema includes tables for keys, users/sessions, and chat history. Owner key seeded on init.
- Pollinations API used for image generation — no additional packages installed beyond template defaults.
- Session state managed via React context (KeyContext provider).
- Chat history persisted per key in Supabase.
- Online users calculated by sessions active within last 5 minutes.
- Earnings displayed in ₹ (INR), suggesting Indian market focus.
- Seeded Owner key: `ZARA-OWNER-2026` — enables immediate first login.
- Env vars accessed via `import.meta.env` (Vite resolves at build time).

## Open questions & assumptions

- Key pricing model and how "Keys Sold" / "Earnings" are tracked or calculated is not fully defined.
- Admin key sharing mechanism beyond Owner manually creating and distributing keys is assumed sufficient.
- Voice TTS implementation assumed to use browser Web Speech API (no external package).
- Pollinations API rate limits and error handling behavior unconfirmed.
- Chat storage structure and whether lesson content is hardcoded knowledge base vs. dynamic AI generation unclear — appears to be hardcoded teaching templates.
- No user registration flow — all access via pre-created keys by Admin/Owner.