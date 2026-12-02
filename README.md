# Sabbir Hossain Rafat — Portfolio

A responsive portfolio built with semantic HTML, modular CSS, and native JavaScript modules. It has no runtime package dependencies. The Vercel deployment includes one serverless function for securely fetching GitHub contribution-calendar data.

## Project structure

```text
index.html                    Page structure, metadata and structured data
manifest.json                 Web app manifest
robots.txt, sitemap.xml       Crawler files for https://sabbirhossainrafat.vercel.app
vercel.json                   Security headers, caching and clean URLs on Vercel
package.json                  Test script and Node version; no dependencies
.env.example                  Names the one server-side variable, without a value
css/variables.css             Theme tokens
css/style.css                 Global layout, typography and shared components
css/typography.css            Later typography overrides
css/layout-refinements.css    Later alignment overrides
css/features/                 Project, About, navigation, journey, activity and workflow styles
js/app.js                     Application entry point
js/data/site.js               Profile content and public configuration
js/data/manual-projects.js    The selected projects and their case studies
js/lib/dom.js                 Shared DOM and link helpers
js/lib/icons.js               Reusable inline SVG icon system
js/lib/algorithms.js          Weighted fuzzy search, contribution and repository summaries
js/lib/github-api.js          GitHub REST client with caching and pagination limits
js/lib/cache.js              Guarded browser-storage access
js/features/                  One module per page area (content, identity, social, navigation,
                              projects, github, activity-trends, career, profile-details, contact)
api/github-contributions.js   Vercel serverless function: GitHub GraphQL proxy; never exposes its token
tests/                        Unit and static tests, run with node --test
docs/V1-RELEASE-CHECKLIST.md  Release checklist and the items only the owner can supply
assets/icons/                 Local SVG icon sprites
assets/images/branding/       Logo: the original plus 192 and 512 pixel PNG copies
assets/images/profile/        Portrait: the original PNG plus the WebP copy the site loads
assets/images/projects/       Project screenshots (WebP), shown on the project cards
assets/resume/                Reserved for a locally hosted CV
Sabbir_Hossain_Rafat_Academic_CV.pdf and .docx   CV files, linked from the site
```

## Technology stack

HTML5, CSS3 and native JavaScript (ES modules) in the browser; Node.js 22 for the serverless function and the tests; Vercel for hosting; npm only to run the test script. There is no framework, no bundler, no build step and no runtime dependency.

## Local development

There is no build step. ES modules need a web server, so serve the repository root over HTTP instead of opening `index.html` as a file, for example `python -m http.server 8000` and then visit `http://localhost:8000`.

The contributions endpoint needs the Vercel runtime. With the Vercel CLI (not a project dependency), `vercel dev` serves the site and `/api/github-contributions` together; put `GITHUB_TOKEN` in an untracked `.env` file first (see `.env.example`). Without the endpoint, the Daily Velocity panel says that verified trends are unavailable and the rest of the page works.

## Testing

Run `npm test` (Node 22 or later; nothing to install). It uses Node's built-in test runner and covers the contributions endpoint with a fake GitHub upstream, the search ranking, the GitHub client, caching, repository and contribution summaries, the security headers, and static checks of file references, icons, ARIA ids, the manifest and structured data. The tests never contact the network.

The release gate is a set of extra checks that stay skipped during normal runs. Run them with `RELEASE_CHECK=1 npm test` (PowerShell: `$env:RELEASE_CHECK = 1; npm test`). They check the production address and social metadata, finished case-study text, project screenshots and the owner's privacy decisions, and all of them pass for V1.0.

## Content and assets

Edit `js/data/site.js` to update profile details, skills, education, certificates, and social links. Education and experience share an editorial journey timeline; certificate cards open accessible credential details, and only supplied certificate URLs are actionable. Edit `js/data/manual-projects.js` to manage Selected Work. Its search ranks project names above tags and descriptions and tolerates small typos. The Projects section stays manually curated; selected projects show live public GitHub metrics only when their configured repositories resolve through the public API. Repository metrics are omitted with a clear status when a repository is private, renamed, or unavailable. Daily contribution totals and streaks use GitHub's contribution calendar through the server-side Vercel function. Project screenshots belong at `assets/images/projects/lumex.webp`, `assets/images/projects/drift-stream.webp`, and `assets/images/projects/library.webp`; styled fallbacks appear until real screenshots are present. The case-study workflows are local prototypes and do not connect to the projects' backends. The supplied branding image is stored at `assets/images/branding/logo.jpg`; the profile portrait belongs at `assets/images/profile/profile.png`. The CV is available from More About Me. The public contact form requires a Web3Forms access key in `web3formsKey`; restrict it to the deployed domain.

Only Drift Stream has a live demo link, and it is included exactly as provided; the other two projects have `demo: null`. Add a `demo` URL to a project in `js/data/manual-projects.js` when one exists.

## Deploy

- **GitHub Pages:** Publish the repository root. Static sections and interactive algorithms work; the contribution-trend endpoint and the security headers in `vercel.json` require Vercel.
- **Vercel:** Import the directory with no build command. Add `GITHUB_TOKEN` as a server-only environment variable (see `.env.example`), with no `read:user` permission, so the daily activity summary can use public contribution data only. The token is read only by `api/github-contributions.js` and never sent to the browser. `vercel.json` adds browser security headers and asset caching.
- The production address `https://sabbirhossainrafat.vercel.app` is set in the canonical link, `og:url`, the sitemap, `robots.txt` and the structured data, and the social image is `assets/images/branding/logo-512.png`. If the address ever changes, update all of them together; the tests check that they agree.

## Environment variables

| Name | Where | Used by | Notes |
| --- | --- | --- | --- |
| `GITHUB_TOKEN` | Vercel project settings (and an untracked `.env` for `vercel dev`) | `api/github-contributions.js` only | Fine-grained token limited to public repositories, or a classic token with no scopes. Never sent to the browser or logged. |

No other environment variable exists. The Web3Forms access key in `js/data/site.js` is a public browser-side key by design; restrict it to the production domain in the Web3Forms dashboard.

## Production checks that need the owner

The content for V1.0 is complete. These checks need the live deployment or the owner's accounts and are tracked in `docs/V1-RELEASE-CHECKLIST.md`: that the production address serves the site, the Web3Forms domain restriction, the `Strict-Transport-Security` header, the stability of the Drift Stream demo link, and the browser and assistive-technology checks. The CV PDF and DOCX are unchanged and still contain personal information that the owner has chosen to keep for V1.0; they should not be described as privacy-safe.

## Integrations

The GitHub Activity section reads public profile and repository totals from GitHub's unauthenticated REST API. Its daily totals come from GitHub's GraphQL contribution calendar through the Vercel function and are cached in the browser and at the edge. If no `GITHUB_TOKEN` is configured, the portfolio explains why verified trends are unavailable. The legacy contribution graph image is served by `ghchart.rshah.org`. The contact form validates in the browser and posts to Web3Forms only when configured.

### Contributions endpoint

`GET /api/github-contributions` returns the last 365 days of public contribution counts for the single account configured in `api/github-contributions.js`. It accepts no input.

- **Methods:** `GET` and `HEAD`; anything else returns 405. Any query string returns 400, so the endpoint cannot be used to request other accounts or to bypass caching.
- **Errors:** responses contain only `{ "error": "<code>" }`. Token problems (missing, or carrying the `read:user` scope) are reported as a generic 503 `service_unavailable`; GitHub problems as 502 `github_unavailable` or `contribution_data_unavailable`. The specific reason (for example `upstream_status_401` for a revoked token, or `timeout`) is written to the server log only.
- **Token:** use a fine-grained token limited to public repositories, or a classic token with no scopes. A classic token with other scopes still works, but the log warns once per instance.
- **Caching:** edge cache for 30 minutes with 2 hours of stale-while-revalidate, plus a 15 minute in-memory cache per function instance. Concurrent requests share one GitHub call, and a failed call is remembered for 30 seconds.
- **CORS:** no CORS headers are sent; the endpoint is for same-origin use. Add a rate-limit rule in the Vercel Firewall if you want protection against high request volumes.
- **Tests:** the endpoint tests use a fake GitHub upstream and never contact the network.

## Manual projects and icon assets

The Selected Work section renders only `MANUAL_PROJECTS` from `js/data/manual-projects.js`. GitHub profile activity and aggregate statistics remain live, but repository cards are not displayed. When a selected manual project links to a public repository, its language, stars, forks, and updated date are matched from the live GitHub API; no placeholder metrics are shown.

To add or edit a project, update `js/data/manual-projects.js` and give it a stable unique `id`. Optional fields include `description`, `preview` (or `coverImage`/`thumbnail`), `previewAlt`, `technologies`, `focus`, `category`, `status`, `private`, `demo`, `github`, `caseStudy`, `workflow`, and `caseStudyUrl`. Use an integer `order` to control display order. Private or custom projects require no GitHub API access.

Brand marks are local SVG symbols, primarily sourced from Simple Icons (CC0), in `assets/icons/brands.svg`; general interface icons use official Lucide SVG symbols in `assets/icons/lucide.svg`, rendered through the shared helper in `js/lib/icons.js`. The Lucide ISC license is included at `assets/icons/LUCIDE-LICENSE.txt`.

Brand marks use local SVG symbols and brand colors; topic labels without a verified brand icon remain text-only. The Visual Studio Code mark is a local SVG from Devicon.
