# The Gathering & Co. Website

**Project:** The Gathering & Co.
**Repository:** https://github.com/Jase-jay/gathering-and-co
**Application directory:** `website/`
**Application version:** 0.1.0
**Framework:** Next.js 16.4.4
**Documentation reviewed:** 4 November 2026

---

## 1. Project Overview

The Gathering & Co. website is the digital platform for The Gathering & Co., an events, experiences and convenings company.

The website communicates the company's identity, introduces its services and platforms, presents its work and experiences, provides information about its team and enables prospective clients, collaborators and partners to engage with the company.

The application consists of two principal interfaces:

### 1.1 Public-facing website

The public website provides the company's online presence. It includes:

- Homepage and company introduction.
- Company story and team information.
- Services and areas of work.
- Experiences and project portfolio.
- Platforms and event concepts.
- Insights and editorial content.
- Partnerships and collaboration information.
- Contact and project enquiry pages.
- Privacy policy and terms and conditions.

### 1.2 Administration and CMS interface

The administration interface is available at `/admin`. It uses WorkOS AuthKit for administrator sign-in and Convex for shared content, media, partners, access control, and enquiry storage.

It provides a browser-based workspace for managing and previewing website content. Its implemented areas include:

- Overview, with a Convex activity feed.
- Homepage.
- Experiences.
- Pages.
- Services.
- Platforms.
- Sponsors & partners, including the homepage carousel settings.
- Our Team.
- Insights.
- Media Library.
- Subscribers.
- Team & Access.
- Enquiries.
- Settings.
- Design & Identity.

The CMS supports published and draft pages, page-builder sections, global design settings, partner and sponsor carousel management, a Convex media library, newsletter subscribers, role-based access, revision history, an activity audit trail, and an enquiry inbox. Browser-local content from the earlier preview can be imported into a new empty Convex deployment by the first allowlisted administrator.

---

## 2. Project Status

The website is an implemented Next.js application with a public-facing structure and an administration interface.

The following checks were completed on 8 November 2026:

| Check | Result |
|---|---|
| ESLint | Passed |
| Next.js production build | Passed |
| TypeScript build checks | Passed |
| Static page generation | Completed |
| Convex schema and functions | Typechecked locally |

The production build generated 37 static pages.

### 2.1 Important implementation distinction

The application code includes the Convex database schema and functions, WorkOS AuthKit-to-Convex authentication, protected CMS operations, Convex media storage, partner carousel data, newsletter subscribers, revisions, activity logging, and enquiry handling. These services become operational only after a Convex deployment and WorkOS application are configured using the setup below.

This repository does not include deployment credentials or a WorkOS application. Until configured:

- `/admin` displays a setup screen rather than falling back to unprotected browser-only editing.
- Enquiry submission remains disabled and displays a setup message.
- Convex CLI code generation has not been run against the project deployment; local generated type shims are replaced by `npx convex dev` after linking.

Admin mutations and private queries require a verified WorkOS email on the CMS access list. The permanent root allowlist is Convex's `CMS_ADMIN_EMAILS` environment variable; additional Owners, Editors and Viewers can be managed inside the CMS under Team & Access. Public site queries return published page content only.

---

## 3. Technology Stack

The application uses the following technologies and packages.

| Technology | Purpose |
|---|---|
| Next.js 16.4.4 | Application framework and routing |
| React 19.3.0 | User interface |
| React DOM 19.3.0 | Browser rendering |
| TypeScript 5 | Typed application development |
| Tailwind CSS 4 | Styling infrastructure |
| GSAP 3.15.0 | Animation and motion |
| Convex 1.49.0 | Database, functions, and file storage |
| WorkOS AuthKit (`@workos-inc/authkit-nextjs`) | Hosted sign-in, SSO and identity |
| ESLint 9 | Code quality and linting |
| Playwright | Browser testing dependency |
| Turbopack | Development and build tooling |

The application uses the Next.js App Router.

### 3.1 Configuration files

| File | Responsibility |
|---|---|
| `package.json` | Dependencies and application scripts |
| `next.config.ts` | Next.js configuration |
| `tsconfig.json` | TypeScript configuration |
| `eslint.config.mjs` | ESLint configuration |
| `postcss.config.mjs` | PostCSS configuration |
| `src/app/globals.css` | Global styling |
| `src/app/reference.css` | Additional reference styling |
| `src/app/layout.tsx` | Application root layout |

The Next.js configuration enables Cache Components and Partial Prefetching. Remote images from `images.unsplash.com` are permitted in the image configuration.

---

## 4. Repository Structure

The GitHub repository contains the website application inside the `website/` directory.

The principal application structure is:

```text
gathering-and-co/
└── website/
    ├── public/
    │   ├── file.svg
    │   ├── globe.svg
    │   ├── next.svg
    │   ├── vercel.svg
    │   └── window.svg
    │
    ├── src/
    │   └── app/
    │       ├── admin/
    │       │   └── page.tsx
    │       ├── contact/
    │       │   └── page.tsx
    │       ├── experiences/
    │       │   ├── [project]/
    │       │   │   └── page.tsx
    │       │   └── page.tsx
    │       ├── insights/
    │       │   └── page.tsx
    │       ├── our-story/
    │       │   └── page.tsx
    │       ├── our-team/
    │       │   └── page.tsx
    │       ├── pages/
    │       │   └── [slug]/
    │       │       └── page.tsx
    │       ├── partnerships/
    │       │   └── page.tsx
    │       ├── platforms/
    │       │   ├── [platform]/
    │       │   │   └── page.tsx
    │       │   └── page.tsx
    │       ├── start-a-project/
    │       │   └── page.tsx
    │       ├── terms-and-conditions/
    │       │   └── page.tsx
    │       ├── privacy-policy/
    │       │   └── page.tsx
    │       ├── thank-you/
    │       │   └── page.tsx
    │       ├── what-we-do/
    │       │   ├── [service]/
    │       │   │   └── page.tsx
    │       │   └── page.tsx
    │       ├── work-with-us/
    │       │   └── page.tsx
    │       ├── cms-content.ts
    │       ├── contact-form.tsx
    │       ├── experience-data.ts
    │       ├── experience-list.tsx
    │       ├── home-experience.tsx
    │       ├── page-frame.tsx
    │       ├── scroll-scenes.tsx
    │       ├── site-chrome.tsx
    │       ├── use-cms-page.ts
    │       ├── globals.css
    │       ├── reference.css
    │       ├── layout.tsx
    │       └── page.tsx
    │
    ├── AGENTS.md
    ├── eslint.config.mjs
    ├── next.config.ts
    ├── package.json
    ├── postcss.config.mjs
    └── tsconfig.json
```

This is a structural overview, not an exhaustive inventory of every file in the repository.

### 4.1 Important application files

**`src/app/page.tsx`**

Application homepage entry point.

**`src/app/layout.tsx`**

Root application layout.

**`src/app/admin/page.tsx`**

Administration and CMS interface.

**`src/app/cms-content.ts`**

Browser-side CMS content storage utilities and content types.

**`src/app/use-cms-page.ts`**

CMS-related page functionality.

**`src/app/experience-data.ts`**

Experience and project data.

**`src/app/experience-list.tsx`**

Experience listing interface.

**`src/app/contact-form.tsx`**

Contact form interface.

**`src/app/site-chrome.tsx`**

Shared website interface elements.

**`src/app/page-frame.tsx`**

Shared page presentation component.

**`src/app/scroll-scenes.tsx`**

Scroll-related visual components.

**`src/app/home-experience.tsx`**

Homepage experience component.

---

## 5. Public Website and Routes

The application uses file-based routing through the Next.js App Router.

The following routes were identified in the production build.

| Route | Purpose |
|---|---|
| `/` | Homepage |
| `/admin` | Administration and CMS |
| `/contact` | Contact information and enquiry interface |
| `/experiences` | Experiences and project portfolio |
| `/experiences/[project]` | Dynamic experience detail pages |
| `/insights` | Insights and editorial content |
| `/our-story` | Company story |
| `/our-team` | Team information |
| `/pages/[slug]` | Dynamic CMS page route |
| `/partnerships` | Partnership information |
| `/platforms` | Platforms overview |
| `/platforms/[platform]` | Dynamic platform detail pages |
| `/search` | Site search across published collections and pages (noindex) |
| `/start-a-project` | Project enquiry entry point |
| `/what-we-do` | Services overview |
| `/what-we-do/[service]` | Dynamic service detail pages |
| `/work-with-us` | Work and collaboration information |
| `/privacy-policy` | Privacy policy |
| `/terms-and-conditions` | Terms and conditions |
| `/thank-you` | Confirmation page |
| `/_not-found` | Not-found route |

### 5.1 Additional implemented content routes

The build also identified the following explicit content routes:

**Experiences**

- `/experiences/generation-mental-health-conference`
- `/experiences/africa-childcare-forum-2026`

Additional experience paths are included in the dynamic experience route output.

**Platforms**

- `/platforms/fuckup-nights-nairobi`
- `/platforms/tedx-countdown`
- `/platforms/the-gathering-summit`

**Services**

The services overview and dynamic service detail routes are implemented under `/what-we-do/`. Explicit service pages are generated through the dynamic service route.

### 5.2 Dynamic routes

The application uses dynamic route segments for content that can be presented through shared page templates.

Examples:

- `[project]` for experience pages.
- `[platform]` for platform pages.
- `[service]` for service pages.
- `[slug]` for CMS-managed pages.

The existence of a dynamic route does not mean every possible URL is a valid published page. The content and route handling determine which entries are available.

---

## 6. Content Management System

The administration interface is located at:

`/admin`

It is designed as a browser-based workspace for managing the content presented by the public website.

### 6.1 CMS sections

The implemented administration areas include:

| Section | Intended responsibility |
|---|---|
| Overview | Administrative overview |
| Homepage | Homepage content and presentation preview |
| Experiences | Experience and project records |
| Pages | General website pages |
| Services | Service content |
| Platforms | Platform content |
| Our Team | Team information |
| Insights | Editorial content |
| Enquiries | Enquiry interface |
| Settings | Administrative and presentation settings |

The precise capabilities of each section are determined by its current implementation.

### 6.2 Content editing

The CMS includes content records and create/edit interfaces.

The administration interface includes functionality for working with records and their publication status.

Content statuses include:

- Published
- Draft
- Review

A publication status in the browser-based CMS should not be confused with a secure, server-controlled publication workflow.

### 6.3 Homepage management

The homepage administration interface includes visual preview functionality for homepage sections.

The current implementation identifies homepage section ordering and media as visual preview functionality.

It should not be assumed that homepage configuration is stored in a shared production database.

### 6.4 Enquiries

The administration interface contains an Enquiries section.

The presence of this section does not establish a production enquiry database or server-side enquiry processing workflow. Those capabilities require backend integration.

### 6.5 Settings

The administration interface includes a Settings area backed by Convex. It manages the company profile, contact details, social links, the site-wide announcement bar, and the newsletter form. Deployment secrets are never entered in the CMS; WorkOS and Convex credentials belong in the hosting and Convex environment settings.

---

## 7. Content Architecture and Data Storage

Convex is the primary content store. The CMS reads and writes these Convex tables:

| Table | Purpose |
|---|---|
| `cmsRecords` | Pages, services, experiences, platforms, team profiles and insights, including structured page-builder sections. |
| `cmsDesign` | Global colours, typography, navigation, footer and layout settings. |
| `partners` | Sponsors and partners shown in the homepage carousel. |
| `partnerSettings` | Carousel heading, copy, speed, direction and display options. |
| `siteSettings` | Company profile, contact details, social links, announcement bar and newsletter copy. |
| `mediaAssets` | Registry of images and videos stored in Convex file storage. |
| `cmsMembers` | Additional Owners, Editors and Viewers beyond the root allowlist. |
| `revisions` | Per-record version history with restore. |
| `activity` | Audit trail of CMS actions. |
| `subscribers` | Newsletter signups from the public footer. |
| `enquiries` | Project, partnership and collaborator enquiries. |

Convex file storage holds all uploaded media. Queries return published public content only; private content, media metadata, access records, revisions, subscribers and enquiries require an authorised WorkOS identity.

Browser-local storage remains only as a fallback for an unconfigured preview and as a one-time migration source.

### 7.1 CMS page content

The file:

`src/app/cms-content.ts`

defines the CMS page content type and browser storage utilities.

The page content type includes:

- Title
- Lead
- Body
- Image
- Status

The page status supports:

- Published
- Draft
- Review

The page content storage key is:

`gathering-co-public-pages-v1`

The associated browser event is:

`gathering-co-public-pages-updated`

The storage utilities include functions to read and save page content.

### 7.2 Administration preview data

The administration interface uses the browser storage key:

`gathering-co-admin-preview`

This is used for administration preview data.

### 7.3 Browser-local storage limitations (legacy fallback only)

When Convex is not configured, the site falls back to browser-local data. In that mode:

- Data is stored in the browser where it is created.
- Other visitors do not automatically receive the same changes.
- Changes are not automatically synchronised between devices.
- Clearing browser data may remove saved content.
- Browser-local storage is not a database backup.
- It does not provide server-side access control.
- It is not suitable as the permanent content store for a production business website.

### 7.4 Recommended production content architecture

A production CMS should use a server-side data architecture.

A suitable future architecture would include:

1. A managed database for website content.
2. Server-side API or server actions for content operations.
3. Secure authentication for authorised administrators.
4. Role-based permissions.
5. Managed image and document storage.
6. Content validation and sanitisation.
7. Draft and publication workflows.
8. Backups and recovery procedures.
9. Audit logs for administrative activity.

These are recommendations for future implementation, not descriptions of existing integrations.

---

## 8. Design System and User Experience

The application contains shared styling and presentation components.

The main styling files are:

- `src/app/globals.css`
- `src/app/reference.css`

The application also contains shared interface and visual experience components:

- `site-chrome.tsx`
- `page-frame.tsx`
- `scroll-scenes.tsx`
- `home-experience.tsx`

GSAP is included as an animation dependency.

The Next.js image configuration permits remote image loading from:

`images.unsplash.com`

### 8.1 Design maintenance

When changing the design:

- Preserve the existing page structure unless a deliberate redesign is required.
- Check desktop and mobile layouts.
- Maintain consistency across shared components.
- Avoid duplicating global styles unnecessarily.
- Verify navigation and internal links.
- Check dynamic routes after changes.
- Test the production build after significant implementation changes.

The existing implementation should be treated as the starting point for future development rather than replaced without a clear reason.

---

## 9. Installation and Local Development

### 9.1 Requirements

A development environment requires:

- Node.js compatible with the installed Next.js version.
- npm.
- Git.
- Access to the GitHub repository.

### 9.2 Clone the repository

From a suitable working directory:

```bash
git clone https://github.com/Jase-jay/gathering-and-co.git
cd gathering-and-co/website
```

### 9.3 Install dependencies

```bash
npm install
```

### 9.4 Start the development server

```bash
npm run dev
```

To expose the development server on all network interfaces, as used in the Codespaces environment:

```bash
npm run dev -- --hostname 0.0.0.0 --port 3000
```

### 9.5 Open the application

Visit:

- Public website: `http://localhost:3000`
- Administration interface: `http://localhost:3000/admin`

In GitHub Codespaces, use the forwarded port shown in the Ports panel.

---

## 10. Available Commands

The application defines the following npm scripts.

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs ESLint |

### 10.1 Recommended verification sequence

Before committing application changes:

```bash
npm run lint
npm run build
```

Both commands completed successfully during the verification performed on 4 November 2026.

A successful build confirms that the application compiles. It does not, by itself, verify every browser interaction, form submission, CMS workflow or production integration.

---

## 11. Configuration and Environment Variables

The main Next.js configuration is:

`next.config.ts`

The inspected configuration includes:

- Cache Components enabled.
- Partial Prefetching enabled.
- Turbopack CSS loader configuration.
- Remote image pattern for `images.unsplash.com`.

The inspected application source and configuration did not expose any `process.env` or `NEXT_PUBLIC_` references.

This does not prove that future integrations will not require environment variables.

### 11.1 Future environment configuration

Production integrations may require environment variables for:

- Database connections.
- Authentication providers.
- Email delivery.
- Media storage.
- Analytics.
- Third-party APIs.

Sensitive values must be stored in the hosting provider's secure environment configuration.

Do not commit API keys, passwords, access tokens or database credentials to GitHub.

A public environment variable prefixed with `NEXT_PUBLIC_` is exposed to the browser. Never use that prefix for secrets.

---

## 12. Deployment and Hosting

The application is a Next.js project contained in the `website/` directory.

### 12.1 Deployment configuration

For a hosting provider that supports Next.js:

| Setting | Value |
|---|---|
| Framework | Next.js |
| Root directory | `website` |
| Install command | `npm install` |
| Build command | `npm run build` |
| Development command | `npm run dev` |
| Production start command | `npm run start` |

The exact settings should be checked against the hosting provider and deployment method being used.

### 12.2 Deployment process

A typical deployment process is:

1. Commit the verified application changes.
2. Push the changes to the GitHub repository.
3. Connect or update the hosting provider's repository integration.
4. Set the project root directory to `website`.
5. Configure any required environment variables.
6. Run a production deployment.
7. Verify the public domain.
8. Test important public routes.
9. Test the administration interface.
10. Review browser console and deployment logs.

### 12.3 Domain configuration

Domain configuration must be completed through the selected hosting provider and domain registrar.

Before changing DNS records:

- Confirm which hosting provider is serving the website.
- Confirm the intended production domain.
- Record the existing DNS configuration.
- Avoid removing unrelated email or domain verification records.
- Verify SSL and HTTPS after deployment.

The repository itself does not establish which domain or hosting account is currently serving the production website.

---

## 13. Security and Access Control

The administration interface is protected by WorkOS AuthKit and Convex server-side authorisation.

### 13.1 Implemented controls

- Hosted WorkOS AuthKit sign-in with email verification, SSO and multi-factor options.
- Convex validates the WorkOS access token against the AuthKit JWKS.
- Every CMS query and mutation requires an authenticated identity with an email claim.
- `CMS_ADMIN_EMAILS` is the permanent root allowlist; `cmsMembers` adds Owners, Editors and Viewers.
- Viewer, Editor and Owner roles are enforced in Convex functions, not only in the interface.
- Published public queries return published content only.
- Media uploads use Convex storage upload URLs and are registered in `mediaAssets`.
- Enquiry submissions are validated and honeypot-protected.
- CMS mutations write to the `activity` audit trail and page saves write to `revisions`.
- Secrets remain in the hosting and Convex environments, never in the browser bundle.

### 13.2 Recommended hardening before launch

1. Add rate limiting to public enquiry and newsletter mutations.
2. Configure Convex backups and a recovery procedure.
3. Enable WorkOS multi-factor or SSO requirements for CMS accounts.
4. Review the `CMS_ADMIN_EMAILS` root allowlist regularly.
5. Set production WorkOS redirect URIs and CORS origins.
6. Serve the site over HTTPS and keep secrets in managed environment variables.
7. Review privacy and consent copy for enquiry and subscriber data.
8. Add monitoring and error reporting.

---

## 14. Production Readiness and Development Roadmap

The existing application provides the foundation for the company's public website and CMS experience.

The following roadmap distinguishes the current implementation from future work.

### Phase 1: Existing website

- Public-facing website.
- Main navigation and page structure.
- Services and platform pages.
- Experience and project pages.
- Company story and team pages.
- Insights and partnership pages.
- Contact and project enquiry interfaces.
- Administration and CMS.
- Browser-local content fallback for unconfigured previews.

### Phase 2: Production CMS (implemented)

- Convex database and server-side content operations.
- CMS records connected to public website content.
- WorkOS AuthKit administrator authentication.
- Owner, Editor and Viewer permissions enforced in Convex.
- Persistent publication workflows.
- Shared homepage, design and partner carousel configuration.
- Per-record revision history and an activity audit trail.

### Phase 3: Media and enquiry infrastructure (implemented)

- Convex media storage and a searchable media library.
- Secure image and video uploads.
- Contact and newsletter forms connected to Convex.
- Enquiry persistence and status management.
- Validated and honeypot-protected public submissions.

### Phase 3.1: Next infrastructure steps

- Email notifications for new enquiries and subscribers.
- Scheduled newsletter delivery through an email provider.
- Automated database and media backups.

### Phase 4: Business operations and optimisation

- Search engine optimisation.
- Analytics and reporting.
- Performance monitoring.
- Accessibility review.
- Cross-browser testing.
- Mobile usability review.
- Content governance.
- Privacy and legal review.

### Phase 5: Long-term development

Future functionality should be introduced according to actual business requirements, technical capacity and operational priorities.

Do not add integrations simply to increase the apparent complexity of the platform.

---

## 15. Testing and Verification

### 15.1 Build verification

Run:

```bash
npm run lint
npm run build
```

### 15.2 Public website checks

Verify:

- Homepage loads correctly.
- Main navigation works.
- Services pages load.
- Platform pages load.
- Experience pages load.
- Story and team pages load.
- Insights and partnerships pages load.
- Contact and project enquiry interfaces load.
- Legal pages load.
- Dynamic routes behave correctly.
- Not-found handling works.

### 15.3 CMS checks

Verify:

- `/admin` loads.
- Navigation between administration sections works.
- Content records display correctly.
- Create and edit interfaces behave as expected.
- Status changes behave as expected.
- Browser-local persistence works.
- Public page previews reflect supported content changes.
- Refreshing the browser does not unexpectedly lose saved preview data.

### 15.4 Responsive checks

Test the website on:

- Desktop.
- Tablet.
- Mobile.

Pay particular attention to navigation, typography, imagery, page spacing, forms and interactive components.

### 15.5 Important testing distinction

A successful production build is not equivalent to a complete end-to-end test.

Interactive workflows and production integrations require separate testing.

---

## 16. Troubleshooting

### 16.1 Dependencies fail to install

Run:

```bash
npm install
```

Review the error output and confirm that the Node.js and npm versions are compatible with the application dependencies.

### 16.2 Development server does not start

Confirm that the terminal is inside:

```text
/workspaces/gathering-and-co/website
```

Then run:

```bash
npm run dev
```

If port 3000 is already occupied, use another available port.

### 16.3 Production build fails

Run:

```bash
npm run lint
npm run build
```

Review the first relevant error before changing application code.

Next.js 16.4.4 has version-specific behaviour. Consult the installed documentation under:

```text
node_modules/next/dist/docs/
```

The repository's `AGENTS.md` also contains instructions to consult the installed Next.js documentation before making code changes.

### 16.4 CMS changes do not appear on another device

This is expected with browser-local storage.

The current CMS preview does not synchronise content through a shared production database.

### 16.5 Images do not load

Check:

- The image source.
- The remote image hostname.
- The `images` configuration in `next.config.ts`.
- Network availability.
- Browser console errors.

The currently inspected remote image configuration permits `images.unsplash.com`.

---

## 17. Developer Handover

### 17.1 Repository

GitHub:

https://github.com/Jase-jay/gathering-and-co

### 17.2 Application directory

```text
website/
```

### 17.3 Main development workflow

From the repository root:

```bash
cd website
npm install
npm run dev
```

### 17.4 Before committing changes

```bash
npm run lint
npm run build
git status
```

### 17.5 Commit and push

From the repository root:

```bash
git add website/
git commit -m "Describe the changes"
git push origin main
```

If only the README has changed, stage only that file:

```bash
git add website/README.md
git commit -m "Add comprehensive website documentation"
git push origin main
```

### 17.6 Recovery and backup practices

The GitHub repository should remain the version-controlled source of truth for application code.

Recommended practices:

- Commit meaningful changes regularly.
- Push completed work to GitHub.
- Avoid keeping important work exclusively in a Codespace.
- Review `git status` before committing.
- Avoid committing credentials and secrets.
- Keep dependencies and lockfiles under version control.
- Verify production builds before deployment.
- Maintain separate backups for production database and media content when those integrations are introduced.

---

## 18. Documentation Maintenance

This README describes the implementation inspected on 5 November 2026.

Update this document whenever significant changes are made to:

- Application architecture.
- Public website routes.
- CMS modules.
- Content structures.
- Data storage.
- Dependencies.
- Authentication.
- Database integrations.
- Media management.
- Hosting and deployment.
- Security arrangements.
- Testing procedures.

When documenting functionality, distinguish clearly between:

1. Implemented and tested.
2. Implemented but not yet tested.
3. Partially implemented.
4. Planned but not implemented.

Do not describe planned features as operational functionality.

---

**The Gathering & Co.**
Website and CMS Technical Documentation

---

## 19. WorkOS AuthKit and Convex Setup

The CMS login uses **WorkOS AuthKit** for hosted sign-in and **Convex** for access control and data. The WorkOS CLI can automate dashboard setup on a machine where a browser sign-in is available:

```bash
npx workos@latest install
```

The CLI installs `@workos-inc/authkit-nextjs`, writes the callback route and Next.js 16 `proxy.ts`, and writes the WorkOS keys to `.env.local`. This repository already contains the equivalent manually wired integration, so the CLI is optional — only the WorkOS keys and dashboard settings below are required.

### 19.1 Configure the WorkOS dashboard

1. Create a WorkOS account and open **AuthKit** in the dashboard.
2. Copy the **Client ID** (`client_...`) and **API Key** (`sk_...`).
3. Under **Redirects**, add `<origin>/callback` for **every address you sign in from**: `http://localhost:3000/callback` for local development, `https://your-domain.com/callback` (and `https://www.your-domain.com/callback` if used) in production, and your `*.vercel.app` address if you sign in there. The app works out the callback from the domain each request arrives on, so a domain missing from this list is the most common reason the CMS sign-in fails.
4. Add each of those origins (without `/callback`) to the allowed **CORS origins**.
5. Under AuthKit **JWT Templates**, add the claims Convex needs. WorkOS access tokens do not include an email by default, so this step is required:

```json
{
  "email": "{{user.email}}",
  "name": "{{user.first_name}} {{user.last_name}}",
  "email_verified": "{{user.email_verified}}"
}
```

AuthKit verifies email addresses by default, so the verified email is safe to use as the CMS identity.

### 19.2 App environment variables

Set these in the project's environment / Keys settings (never commit secret values):

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
WORKOS_CLIENT_ID=client_...
WORKOS_API_KEY=sk_...
WORKOS_COOKIE_PASSWORD=a-random-string-of-at-least-32-characters
```

`WORKOS_API_KEY` and `WORKOS_COOKIE_PASSWORD` are server-only. Generate the cookie password with `openssl rand -base64 32`. Use the client ID and API key from the **same** WorkOS environment (Staging or Production), and set that same client ID on Convex.

`NEXT_PUBLIC_WORKOS_REDIRECT_URI` is now optional. It is only used when its domain matches the request, so an old value cannot redirect sign-ins to a dead address. `.env.example` lists every variable.

Only `/admin`, `/sign-in` and `/callback` run the WorkOS session check. Public pages stay prerendered.

### 19.3 Convex deployment variables

Set these on the Convex deployment (not in the browser bundle):

```bash
npx convex env set WORKOS_CLIENT_ID client_...
npx convex env set CMS_ADMIN_EMAILS admin@example.com,another-admin@example.com
```

Deploy after setting `WORKOS_CLIENT_ID`, because `convex/auth.config.ts` validates WorkOS tokens against that client ID:

```bash
npx convex dev --once --typecheck disable
```

`CMS_ADMIN_EMAILS` is the permanent root allowlist. Owners can add Editors and Viewers to the `cmsMembers` table from **Team & Access**; they sign in with the same WorkOS AuthKit flow using the email you add.

### 19.4 Sign in and manage content

1. Start the app with `npm run dev` and open `/admin`.
2. Choose **Continue with WorkOS**. AuthKit handles email, passkey, SSO or multi-factor sign-in according to your dashboard configuration.
3. Convex validates the WorkOS access token and checks the verified email against `CMS_ADMIN_EMAILS` and the `cmsMembers` table.
4. Owners land in the workspace; non-approved accounts see an access-denied screen with sign-out.

On a new deployment, the CMS imports browser-local preview content and design data. Preserve that browser's local data until the import is verified. All new content, media uploads, partners, subscribers, revisions and activity logs are stored in Convex.

### 19.5 Optional: email alerts for new enquiries

New enquiries are always saved to the CMS inbox. To also receive an email for each one through Resend, set on Convex:

```bash
npx convex env set RESEND_API_KEY re_...
# Optional: alerts already go to hello@ and partnerships@thegatheringandco.online
# npx convex env set ENQUIRY_NOTIFY_EMAIL hello@thegatheringandco.online
# npx convex env set PARTNERSHIPS_NOTIFY_EMAIL partnerships@thegatheringandco.online
npx convex env set ENQUIRY_FROM_EMAIL "The Gathering & Co. <hello@thegatheringandco.online>"
```

The sender address must use a domain verified in Resend. Replies go straight to the person who enquired.

### 19.6 If you cannot sign in to the CMS

| What you see | Cause and fix |
|---|---|
| WorkOS shows an error about the redirect URI | The site's `/callback` address is missing from WorkOS → Redirects for the environment whose client ID you use. Add it. |
| "Connect WorkOS and Convex" setup screen | A website environment variable is missing, or `WORKOS_COOKIE_PASSWORD` is shorter than 32 characters. Redeploy after fixing. |
| "WorkOS signed you in, but Convex did not accept the token" | `WORKOS_CLIENT_ID` on Convex differs from the website's, or Convex was not redeployed after setting it. |
| "Your session has no email claim" | Add the JWT template in 19.1 to the WorkOS environment you are using (Staging and Production each need their own). |
| "This account isn't an approved CMS admin" | Add your email to `CMS_ADMIN_EMAILS` on Convex, or ask an Owner to add you under Team & Access. |

### 19.7 Local checks

```bash
npm run lint
npm run build
```

These checks do not verify a real WorkOS email delivery or an authenticated Convex session. After linking the deployment, `npx convex dev --once` verifies the schema, functions, and auth configuration.
