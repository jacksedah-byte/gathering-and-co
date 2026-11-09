# The Gathering & Co.

Website implementation is in [`website/`](website/).

## Run locally

```bash
cd website
npm install
npm run dev
```

Open the URL printed by Next.js. The admin preview is at `/admin`.

## Current implementation

The public site is a Next.js application. The CMS at `/admin` uses WorkOS AuthKit for sign-in and Convex for content, media, partners, subscribers, enquiries, access control, revisions and the activity log. See [`website/README.md`](website/README.md) for setup, including the WorkOS redirect and Convex settings the CMS needs before anyone can sign in.

The downloaded visual reference and its license/credits are kept in `website/design-reference/`, outside the public directory.
