# The Gathering & Co. website

This is the working Next.js preview for The Gathering & Co., designed to match the supplied editorial reference while keeping a pleasant, polished and mobile-ready experience.

## Start locally

```bash
npm install
npm run dev -- --hostname 0.0.0.0 --port 3000
```

Open:

- http://localhost:3000
- http://localhost:3000/admin

## What is included

- Homepage and cross-page route design aligned to the reference layout
- Service, project, platform, story, team and contact experiences
- CMS-style workspace with page content editing, page-building and theme configuration
- Responsive styling and motion treatment based on the reference system
- Browser-local persistence for preview content and brand settings

## Notes

This implementation is intentionally a front-end preview. It stores data in the browser only and does not yet provide production authentication, file uploads, a database, or a live production CMS backend.

## Current build status

Use the following commands for verification:

```bash
npm run lint
npm run build
```

## Future handoff

A full production rollout should add a managed CMS, user auth, database storage, media hosting, and legal review before public launch.
