# V1.0 release checklist

Nothing in this checklist has been published or released. Items marked "owner" need information or a decision that only the site owner can provide. The executable part of the checklist is the release gate: `RELEASE_CHECK=1 npm test` (PowerShell: `$env:RELEASE_CHECK = 1; npm test`). It fails for every item below that is still pending.

## 1. Owner input required before release

### 1.1 Final domain (owner)

The production domain has not been supplied, so none of these has been configured and none should be guessed.

| File | Change once the domain is known |
| --- | --- |
| `sitemap.xml` | Replace `SITE_URL/` with the HTTPS home page URL and remove the placeholder comment. |
| `robots.txt` | Add a `Sitemap: https://<domain>/sitemap.xml` line. |
| `index.html` | Add `<link rel="canonical">` and `<meta property="og:url">` with the home page URL. |
| `index.html` | Add `og:image`, `og:image:alt` and `twitter:image` pointing at the social sharing image, and consider `twitter:card` set to `summary_large_image` if the image is wide. |
| `index.html` (structured data) | Add `url` with the home page URL. |

The social sharing image (1200 by 630 pixels is the usual size) has not been supplied. It must come from the owner or be explicitly approved; it must not be invented.

### 1.2 Project screenshots (owner)

The page already handles a missing screenshot with a text placeholder, but each visitor's browser requests the missing files and logs a 404. Supply real screenshots at these exact paths (alt text already exists in `js/data/manual-projects.js`):

- `assets/images/projects/lumex.webp`
- `assets/images/projects/drift-stream.webp`
- `assets/images/projects/library.webp`

### 1.3 Case-study text (owner)

Twelve case-study sections in `js/data/manual-projects.js` still contain unfinished instructions instead of real content. Replace each with verified text written by the owner. Do not publish them as they are.

| Project | Sections needing text |
| --- | --- |
| Lumex | Role, Technology stack, Technical challenge, Outcome |
| Drift Stream | Role, Technology stack, Technical challenge, Outcome |
| Library Management System | Role, Technology stack, Technical challenge, Outcome |

The "Shipped features" sections (all three projects) and Lumex's "Long-term vision" already contain real text.

### 1.4 Privacy decisions (owner)

The owner has decided that the date of birth must not be public or in structured data, that the phone number must not be displayed directly, and that the location must be city-level only. These decisions are recorded but have not yet been applied. The exact occurrences and the proposed changes were delivered with the Phase 5 report for approval. The CV PDF and DOCX are separate files and are not changed by the site.

### 1.5 Other owner checks

- The Drift Stream demo link in `js/data/manual-projects.js` is a Vercel preview deployment address. Confirm it is the permanent, publicly reachable address.
- The Web3Forms access key in `js/data/site.js` is public by design. Restrict it to the production domain in the Web3Forms dashboard and send one real test message.
- The repository already contains a tag named `v1.0.0` that points at an older, pre-migration commit. Decide whether to move it or to use a different tag name for the release.
- The repository has no licence file for the site's own code. Choose one if the code is meant to be reused.

## 2. Verification before release

Run locally:

- [ ] `npm test` passes.
- [ ] `RELEASE_CHECK=1 npm test` passes (all owner items above are done).

Check on a Vercel preview or production deployment (these need the live service and have not been verified by the automated tests):

- [ ] `GITHUB_TOKEN` is set, and the token is fine-grained with public access only, or classic with no scopes.
- [ ] `HEAD /api/github-contributions` returns 200, `GET` returns JSON with 365 days, and `?x=1` returns 400.
- [ ] Response headers include the Content Security Policy from `vercel.json`. Check whether `Strict-Transport-Security` is sent by the platform and add it only if it is not.
- [ ] Optional: add a rate-limit rule in the Vercel Firewall for `/api/github-contributions`.
- [ ] The contact form delivers a message and shows an error when the service is unavailable.
- [ ] No console errors on the live page; the three screenshot requests no longer return 404.

Manual checks that the automated tests cannot replace:

- [ ] Keyboard-only pass through the whole page and every dialog.
- [ ] Screen reader pass (for example NVDA with a Chromium browser and VoiceOver with Safari).
- [ ] Browsers other than Chromium: Firefox, Safari and Edge.
- [ ] A real phone and a real tablet in both orientations.
- [ ] Link check of every external link, including the Google Drive certificate link.

## 3. Release steps (owner)

1. Finish section 1 and re-run the release gate.
2. Merge the migration branch into the main branch.
3. Deploy and repeat the live checks in section 2.
4. Tag the release (see the tag note in 1.5). A GitHub release has not been created.

## 4. Already implemented and verified

- Frontend quality, accessibility and responsive fixes (Phase 2) and the QA fixes (Phase 4).
- Restricted contributions endpoint with safe errors, caching and diagnostics (Phases 1 and 3).
- Strict Content Security Policy without inline styles or a blanket image allowance (Phase 5).
- Optimised logo and portrait images alongside the untouched originals, and 192 and 512 pixel manifest icons (Phase 5).
