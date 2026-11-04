# The Gathering & Co.

Website implementation is in [`website/`](website/).

## Run locally

```bash
cd website
npm install
npm run dev
```

Open the URL printed by Next.js. The admin preview is at `/admin`.

## Current implementation boundary

The public site and the `/admin` workspace are interactive previews. Admin content edits persist in the current browser's local storage only. Enquiry forms validate and show a preview confirmation but neither store nor send submitted information. There is no connected database, secure CMS authentication, role-based access control, email delivery, media upload service, audit log or production enquiry inbox. Do not enter real personal or confidential information through this preview.

Before production, connect a database and secure authentication provider, implement server-side authorization and content publishing, configure transactional email and file storage, verify company contact details and imagery, and have the privacy notice and terms reviewed. The legal pages and proposed contact route are explicitly identified as drafts or unverified.

The downloaded visual reference and its license/credits are kept in `website/design-reference/`, outside the public directory. The Next.js application is the working preview.