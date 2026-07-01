# Epic 1: User (Patient & Family) Epic

We have implemented the three core components of the User Epic to improve the patient safety, emergency readiness, and integration robustness.

## Proposed Changes

### 1. Emergency SOS Workflow
- **Database Modification:** Created a migration (`0064_emergency_profile_link.sql`) to add `profile_id` to the `emergency_access_tokens` table. This allows direct linking of generated tokens to specific patient profiles rather than trying to filter by the `user_id` of the user initiating the SOS (since patient profiles belong to a family and do not have direct `user_id` columns).
- **SOS API Route (`/api/emergency/sos`):** Updated to accept and insert the `profile_id` when generating a new token.
- **First Responder Portal (`/emergency/[token]`):** Refactored token validation and data loading. It now resolves `profile_id` directly from `emergency_access_tokens` and pulls the specific patient profile (including allergies, chronic conditions, and emergency contacts) to display to first responders securely.

### 2. Wearable Webhooks & Real-time Alerts
- **Webhooks Route (`/api/wearables/webhook`):**
  - Added support for incoming real-time alerts (e.g. `fall_detected`, `irregular_heart_rate`).
  - Added automatic threshold checks (e.g. heart rate > 140 bpm or < 45 bpm) that dynamically classify metrics as irregular vitals.
  - Resolved the `user_id` for a given `profile_id` by traversing family structures (`patient_profiles` -> `family_members` -> `users`) and matching names or defaulting to family owners.
  - Logs critical events into `public.wearable_alerts` and dispatches alerts directly to the family's notification center in `public.notifications`.

### 3. ABHA Flow Robustness
- **ABHA Sync Route (`/api/abha/sync-records`):** Corrected column structures in the `.insert` database query (`category`, `file_type`, `file_size`, and `uploaded_by`) to ensure it complies with SQL schema constraints and avoids runtime errors.
- **ABHA Connection & OTP Modal (`AbhaOtpModal.tsx`):**
  - Added online connectivity check using `navigator.onLine` to prevent hitting endpoints when offline.
  - Implemented a detailed `sync-failed` UI state that is triggered when background records sync fails, allowing users to "Retry Sync" or "Skip for Now" (which still preserves the ABHA linking).

---

## Verification Plan

### Automated Build Checks
- Run `npm run build` to verify compiling, route-linking, and TypeScript alignment.
