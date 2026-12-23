# OH LA FAIRY — Firebase + Next.js

## 1) Firebase Console (project: oh-la-fairy)
1. **Authentication → Sign-in method**: enable *Email/Password*, *Phone*, and *Email link (passwordless)*.
2. **Authentication → Settings → Authorized domains**: add your Vercel domain (e.g. `ohlafairy-xxxx.vercel.app`). Without this, login fails.
3. **Firestore Database**: Create database (production mode) → *Rules* tab → paste `firestore.rules` → Publish.
4. **Storage**: Get started → *Rules* tab → paste `storage.rules` → Publish.
5. **Project settings → Service accounts → Generate new private key**. Open the downloaded JSON, copy ALL of it.

## 2) Vercel → Settings → Environment Variables
- `FIREBASE_SERVICE_ACCOUNT` = the whole JSON from step 1.5 (required for orders/payments)
- `NEXT_PUBLIC_SITE_URL` = your site URL
- Razorpay (optional, COD works without): `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

Firebase web config is already built into `lib/firebase/client.ts`. Then Redeploy.

## 2b) Cloudinary (photo / video / 3D uploads, no billing needed)
1. cloudinary.com → free signup → Dashboard → copy **Cloud name**.
2. Settings → Upload → **Upload presets** → Add → Signing mode **Unsigned** → Save → copy preset name.
3. Vercel env vars: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` → Redeploy.

## 3) Become OWNER
1. Open your site → /login → create your account.
2. Firebase Console → Authentication → Users → copy your **User UID**.
3. Firestore → Start collection `admins` → Document ID = your UID → fields: `role` (string) = `owner`, `active` (boolean) = true.
4. Open `/admin`. Add categories + products. Owner can set shipping / COD in *Site & Settings*.
Staff: /admin → **Team & Access** (owner only) — add by email. Customers can never make themselves admin.

## 4) Edit brand details
`lib/site.ts` → Instagram / YouTube / Facebook links, logo (`/logo.png` in `public/`), announcement bar.

## Local
`npm install` → copy `.env.example` to `.env.local` → `npm run dev`

## Not built yet
Video library UI (hero video via URL works), banners editor, coupon UI (coupons are read from the `coupons` collection by checkout),
refund / return / exchange screens, Shiprocket, email/SMS notifications, invoices, wishlist, reviews, policy pages, PIN serviceability check.

## Order flow (seller approval)
Customer places order -> you get a Telegram message + live badge in /admin -> **Accept** (or Reject with reason: stock is restored,
online payments are auto-refunded if Razorpay keys are set) -> tracking updates -> **Print label** (4x6 inch, barcode) -> Delivered.
Set your pickup address in Admin -> Site & Settings so it prints on the label.

## Affiliate
Every customer gets a personal link (`/?ref=CODE` and product share links). A delivered order credits the referrer's commission
(% set in Site & Settings). Owner pays out via UPI and taps **Mark paid** in Admin -> Affiliates. Self-referral is blocked.

## IMPORTANT after this update
Replace your Firestore rules with `firestore.rules` and Publish. Add any alert channel (NTFY_TOPIC / RESEND_API_KEY+ALERT_EMAIL / CALLMEBOT_* / Telegram) in Vercel and Redeploy.
