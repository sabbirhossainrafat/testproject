# V1.0 release checklist

Nothing in this checklist has been published or released. The existing tag `v1.0.0` is not moved, deleted or recreated, and no new tag has been created: the owner creates `v1.0.1` after merging. The executable part of the checklist is the release gate: `RELEASE_CHECK=1 npm test` (PowerShell: `$env:RELEASE_CHECK = 1; npm test`).

## 1. Completed for V1.0

| Item | State |
| --- | --- |
| Production address | `https://sabbirhossainrafat.vercel.app` is used for the canonical link, `og:url`, the sitemap, the `Sitemap:` line in `robots.txt` and the structured-data `url`. It was supplied and approved by the owner. It has not been checked against the live site from the development environment. |
| Social sharing image | `assets/images/branding/logo-512.png` (512 by 512 pixels, a pixel-art portrait logo) for `og:image` and `twitter:image`, with matching alt text and size. Approved by the owner. |
| Project screenshots | The three screenshots supplied by the owner are in `assets/images/projects/` (`lumex.webp`, `drift-stream.webp`, `library.webp`) and load without 404 errors. They are unmodified copies of the supplied files. |
| Case studies | All 12 owner-approved descriptions (Role, Technology stack, Technical challenge and Outcome for each project) are integrated word for word. The project is named "Library", and its screenshot alt text identifies it as the Library educational application (Studia). |
| Website privacy | The owner's decisions are applied to the website: no date of birth in the page, data or structured data; no phone number or WhatsApp link; location shown at city level only. |
| Release gate | All 9 checks pass. |

Notes on the screenshots, as stated by the owner:

- The Drift Stream screenshot is the newer version in which the category area is deliberately covered by a solid red band. It is a visual showcase of the application interface. It is not evidence that live playback currently works.
- The Studia branding in the Library screenshot is intentional: Studia is the application shown as "Library" in the portfolio.
- The owner does not claim ownership of any third-party branding, broadcast content or person's likeness.

## 2. Known and accepted for V1.0 (owner decisions)

- **The CV files are unchanged, on purpose.** `Sabbir_Hossain_Rafat_Academic_CV.pdf` and `Sabbir_Hossain_Rafat_Academic_CV.docx` still contain personal information that was identified earlier (a phone number and a neighbourhood-level location). The owner has explicitly chosen to keep both files as they are for V1.0. They are not privacy-safe and must not be described as such. The PDF is linked from the site. The DOCX is not linked, but it sits in the web root and is likely reachable by its file path.
- **Repository history is unchanged.** Earlier commits still contain the values that were removed from the website.
- **Library wording, for the owner to review.** The summary text on the Library project card and the sample interactive prototype in its dialog were written earlier and describe library operations. The approved case study describes an educational library application that stores information in the browser. Both are unchanged; review them for consistency if that matters.

## 3. Still to verify (owner, live)

These need the live deployment or the owner's accounts, and have not been verified by the automated tests.

- [ ] `https://sabbirhossainrafat.vercel.app` serves the site, and the canonical, `og:url` and sitemap addresses open correctly.
- [ ] `GITHUB_TOKEN` is set in Vercel, and the token is fine-grained with public access only, or classic with no scopes.
- [ ] `HEAD /api/github-contributions` returns 200, `GET` returns JSON with 365 days, and `?x=1` returns 400.
- [ ] Response headers include the Content Security Policy from `vercel.json`. Check whether `Strict-Transport-Security` is sent by the platform and add it only if it is not.
- [ ] The Web3Forms access key is restricted to the production domain in the Web3Forms dashboard, and one real test message is delivered. The key in `js/data/site.js` is public by design.
- [ ] The Drift Stream demo link in `js/data/manual-projects.js` is a Vercel preview deployment address. Confirm that it is public and permanent, since preview addresses can be protected or removed.
- [ ] No console errors and no failed requests on the live page.
- [ ] Optional: add a rate-limit rule in the Vercel Firewall for `/api/github-contributions`.

Manual checks that the automated tests cannot replace:

- [ ] Keyboard-only pass through the whole page and every dialog.
- [ ] Screen reader pass (for example NVDA with a Chromium browser and VoiceOver with Safari).
- [ ] Firefox, Safari and Edge. The automated browser tests used Chromium only.
- [ ] A real phone and a real tablet in both orientations.
- [ ] Link check of every external link, including the Google Drive certificate link.
- [ ] Optional: preview the social card with the sharing debuggers of the platforms you use.

## 4. Release steps (owner)

1. Run `npm test` and `RELEASE_CHECK=1 npm test`; both must show zero failures.
2. Merge the migration branch into the main branch with a normal pull request (no force push).
3. Deploy, then repeat the live checks in section 3.
4. Create the release tag `v1.0.1` after merging. Do not move, delete or recreate `v1.0.0`. A GitHub release has not been created.

## 5. Already implemented and verified

- Frontend quality, accessibility and responsive fixes (Phase 2) and the QA fixes (Phase 4).
- Restricted contributions endpoint with safe errors, caching and diagnostics (Phases 1 and 3).
- Strict Content Security Policy without inline styles or a blanket image allowance (Phase 5).
- Optimised logo and portrait images alongside the untouched originals, and 192 and 512 pixel manifest icons (Phase 5).
- Website privacy changes (owner decisions applied) and the V1.0 finalization described in section 1.
