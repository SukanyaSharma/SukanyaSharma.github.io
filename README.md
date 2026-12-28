# Sukanya Sharma — Markdown portfolio

A static portfolio built with **Hugo**, with commands in a **justfile**. All site copy and metadata live in Markdown. All maintained visual styling lives in one global CSS file. The build generates every deployable asset and all HTML.

The 14 initial project/experience entries and first-draft design are preserved. The content inventory still needs the reviews in `CONTENT_REVIEW.md`.

## Start locally

Requirements: Python 3.10+, Hugo 0.172.1, and just 1.60.0. The site build uses Python's standard library only; no pip packages, Node packages, remote fonts, theme submodules, or API keys are needed to build or serve the site. Linting and the full test suite additionally use development dependencies described below.

To install the tested tool versions on Linux, macOS, or WSL:

```sh
sh scripts/install_tools.sh
export PATH="$PWD/.tools/bin:$PATH"
just check
just serve
```

The installer downloads the pinned binaries from the official Hugo and just GitHub releases into `.tools/bin`. Versions are kept in `tool-versions.env`. If compatible versions are already on your PATH, skip installation. On Windows use WSL or an environment with a POSIX shell.

`just serve` prints the local URL, normally `http://localhost:1313/`. It rebuilds when you edit Markdown, templates, the global stylesheet, or asset source. Press Ctrl+C to stop.

## Regenerate the site and assets

Run these commands from the source folder containing `justfile` and `hugo.toml`. In a new terminal, first make the installed tools available:

```sh
export PATH="$PWD/.tools/bin:$PATH"
```

For normal content, styling, or graphic changes:

```sh
just check
just serve
```

`just check` regenerates all assets, converts Markdown into HTML, and validates the result. `just serve` then starts the live preview. Asset generation is already a build dependency; you do not need a separate asset command before building.

To regenerate only assets:

```sh
just assets
```

| Generated file                                                                         | Maintained source                                              |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `static/assets/style.css`                                                              | `styles/global.css`                                            |
| `static/assets/filter.js`                                                              | `scripts/archive.js`                                           |
| `static/assets/housing.svg`, `guide.svg`, `industry.svg`, `zoning.svg`, `research.svg` | Geometry in `scripts/generate_assets.py`; colors in global CSS |
| `static/assets/brand.svg`, `static/assets/favicon.svg`                                 | Generator geometry; `--olive`, `--rust`, `--accent` in CSS     |
| `public/`                                                                              | Hugo renders Markdown/templates and copies generated assets    |

To prove the output can be recreated from source, remove generated files and rebuild:

```sh
just clean
just check
```

This preserves Markdown, CSS, templates, scripts, and installed tools. For the complete authoring and rebuild checks, install development dependencies as described below, then run `just test`.

To create a new distributable source package:

```sh
just package
```

The result is `dist/sukanya-portfolio-source.zip`. It includes this README and the source needed to regenerate everything; generated HTML, generated assets, and installed tool binaries are excluded.

## Where to edit

| Change                                                                                 | Source                               |
| -------------------------------------------------------------------------------------- | ------------------------------------ |
| Project narrative and metadata                                                         | `content/projects/<project>.md`      |
| Name, homepage introduction, navigation, shared labels                                 | `content/_index.md`                  |
| Selected work heading/description                                                      | `content/sections/selected.md`       |
| Biography, expertise, and career history                                               | `content/about/_index.md`            |
| Education                                                                              | `content/academic-profile/_index.md` |
| Speaking                                                                               | `content/speaking/_index.md`         |
| Contact copy and link                                                                  | `content/sections/contact.md`        |
| Archive introduction                                                                   | `content/projects/_index.md`         |
| **All colors, fonts, spacing, layouts, responsive behavior, and illustration palette** | **`styles/global.css`**              |
| Page markup and reusable components                                                    | `layouts/`                           |
| Generated graphic geometry                                                             | `scripts/generate_assets.py`         |
| Filtering behavior                                                                     | `scripts/archive.js`                 |

Markdown files use YAML front matter between `---` lines for titles, dates, roles, categories, links, and other metadata. The narrative below it is ordinary Markdown. Hugo renders headings, emphasis, lists, tables, code blocks, and other supported Markdown directly. Raw HTML is disabled for content, so project files cannot introduce inline styling.

The HTML templates contain layout, not portfolio copy. The generated stylesheet is an exact copy of the single maintained global CSS file. There are no per-page stylesheets, `style` attributes, or CSS inserted by JavaScript. Illustration colors and favicon colors are derived from the same global stylesheet.

## Add or update a project

```sh
just new-project housing-study
```

This creates `content/projects/housing-study.md` from the project archetype. Fill in the front matter and narrative. New files default to `draft: true`; change that to `false` when ready for the published site.

- `title`: full title for the project page and archive.
- `card_title`: optional shorter title for a selected-work card.
- `description`: concise summary used in cards, archive, and metadata.
- `category`: any category name. Filters are discovered from the Markdown automatically.
- `period`: human-readable dates, such as `2024–2025`.
- `weight`: lower numbers appear earlier in the archive.
- `featured`: whether to include a homepage card.
- `featured_order`: order of featured cards.
- `illustration`: `housing`, `guide`, `industry`, `zoning`, or `research`.
- `skills`: a YAML list.
- `links`: a YAML list of `label` and `url` pairs.

For example:

```yaml
links:
  - label: Read the public report
    url: https://example.org/report.pdf
```

A project file becomes `/projects/housing-study/`. Adding, editing, renaming, or removing a Markdown file requires no registry or JSON update. The build removes stale HTML from deleted projects. Published projects with missing required metadata fail the build with the filename and field to fix.

## Commands

| Command                   | Result                                                                       |
| ------------------------- | ---------------------------------------------------------------------------- |
| `just`                    | List recipes                                                                 |
| `just assets`             | Generate illustrations, favicon, deployable CSS, and JavaScript              |
| `just build`              | Run asset generation, then Hugo's Markdown-to-HTML conversion                |
| `just check`              | Build and validate links, assets, global CSS, search metadata, and sitemap   |
| `just seo`                | Build and run the same static search/indexing checks                         |
| `just release`            | Build/check and require a public HTTPS `HUGO_BASEURL` for publication        |
| `just serve`              | Preview with live rebuilding                                                 |
| `just new-project <slug>` | Create a draft Markdown project                                              |
| `just test`               | Build/authoring, SEO regression, DOM filtering, and link-checker tests       |
| `just package`            | Build, validate, and create a source ZIP in `dist/`                          |
| `just clean`              | Remove generated outputs and caches                                          |
| `just setup`              | Run the pinned-tool installer when just is already installed                 |
| `just dev-setup`          | Install pinned development-only lint and test dependencies                   |
| `just lint`               | Lint Python/JavaScript and check Markdown/CSS/JS/YAML/JSON formatting        |
| `just links`              | Build and check internal plus external published links                       |
| `just browsers`           | Install development-only Chromium/WebKit test engines and system libraries   |
| `just a11y`               | Build and run browser accessibility, reflow, keyboard, and vision-mode tests |
| `just ci`                 | Run the complete lint, test, accessibility, build, and link quality gate     |

The build recipe is intentionally direct:

```just
build: assets
    hugo --minify --cleanDestinationDir
```

Education degree cards are rendered by `layouts/partials/education.html` from the `degrees` front matter in `content/academic-profile/_index.md`. Each degree can include a local logo, a location, a chronological `timeline` list, and expandable groups whose bodies use Markdown. Set `record_label` to keep the detailed chronology and work inside a collapsed native disclosure, leaving the degree summary visible. Timeline entries support `period`, `type`, `title`, `organization`, `location`, Markdown `description`, and a `project` page reference. They render as a vertical list with date labels; on narrow screens the dates stack above each entry. Date labels reflect the source precision and do not imply that overlapping roles occurred sequentially. Native `details` controls support touch and keyboard navigation without JavaScript. Store verified institutional SVGs in `assets/universities/` with their source notes; the asset generator copies them to `static/assets/universities/` without a network request.

The `assets` recipe invokes `scripts/generate_assets.py`. It creates deterministic SVG illustrations and the favicon, copies the global CSS, and emits JavaScript from its source. All assets are reproducible without network access after tool installation. Shapes are abstract editorial artwork, not real project plans or research results. Graphic geometry is in the generator; its colors are controlled in CSS.

Generated files live in `static/assets/` and `public/`. They are ignored by Git and excluded from the source package. Do not edit them: change Markdown, global CSS, layouts, or generator source, then run the appropriate recipe.

## Deploy using the gh-pages branch

Keep Markdown, CSS, templates, scripts, and `justfile` on your source branch (normally `main`). Publish the **contents of generated `public/`** at the root of the separate `gh-pages` branch.

This source repository is `SukanyaSharma/SukanyaSharma.github.io`; the personal-site examples below use its URL. Git must be configured with your name/email and authenticated for GitHub pushes. For an alternative project repository such as `portfolio`, change both the repository URL and the build URL as shown below.

As of December 26, 2026, the repository remains private and the site is not published. Its GitHub Pages settings currently says **Upgrade or make this repository public to enable Pages**. Publishing therefore needs a repository-visibility decision or an account plan that supports Pages from private repositories. Do not change visibility or publish unreviewed content automatically; the initial copy is in PR #1 for review.

### 1. Choose one publishing method

If the included `.github/workflows/pages.yml` is already active in your repository, disable its **Publish portfolio to GitHub Pages** workflow before using branch publishing: open **Actions → that workflow → … → Disable workflow**. Let an already-running deployment finish or cancel it. Keep GitHub Actions available for GitHub's own Pages publishing job; disable only this custom workflow.

The supplied workflow is an alternative deployment method and runs manually only. It never deploys automatically on pushes. Disable it when using branch publishing to avoid an accidental manual deployment through a second method.

### 2. Build the website

From the source folder:

```sh
export PATH="$PWD/.tools/bin:$PATH"
export HUGO_BASEURL="https://sukanyasharma.github.io/"
just release
touch public/.nojekyll
```

For a project repository named `portfolio`, use this base URL instead:

```sh
export HUGO_BASEURL="https://sukanyasharma.github.io/portfolio/"
just release
touch public/.nojekyll
```

The `.nojekyll` file tells GitHub to publish the already-built files directly. Create it after the build, because Hugo cleans generated output on each build.

### 3. Prepare a separate deployment folder — once

Set these variables from the source folder. Choose a **new, separate folder** for deployment; do not point it at the source folder or an unrelated repository.

```sh
portfolio_repo_url="https://github.com/SukanyaSharma/SukanyaSharma.github.io.git"
portfolio_deploy_dir="../portfolio-gh-pages"
```

For the first publication, when no remote `gh-pages` branch exists:

```sh
git init -b gh-pages "$portfolio_deploy_dir"
git -C "$portfolio_deploy_dir" remote add origin "$portfolio_repo_url"
```

If `gh-pages` already exists remotely, **use this instead** to retain its history:

```sh
git clone --single-branch --branch gh-pages "$portfolio_repo_url" "$portfolio_deploy_dir"
```

For a `portfolio` project repository, change `portfolio_repo_url` to `https://github.com/SukanyaSharma/portfolio.git`.

### 4. Publish the generated files

Still from the source folder, with the deployment-folder variable set:

```sh
git -C "$portfolio_deploy_dir" rm -r --ignore-unmatch .
cp -a public/. "$portfolio_deploy_dir"/
git -C "$portfolio_deploy_dir" add --all
if ! git -C "$portfolio_deploy_dir" diff --cached --quiet; then
    git -C "$portfolio_deploy_dir" commit -m "Deploy portfolio"
fi
git -C "$portfolio_deploy_dir" push -u origin gh-pages
```

The removal command replaces tracked files **only in the dedicated deployment folder**, so pages removed from Markdown do not linger online. The copy includes `.nojekyll`. No force push is needed. The branch root should contain `index.html`, `assets/`, and `projects/`, rather than an enclosing `public/` directory.

### 5. Set GitHub Pages to the branch

Once the branch has been pushed:

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment → Source**, select **Deploy from a branch**.
3. Select **gh-pages** and **/(root)**.
4. Click **Save**.
5. Check the Pages URL and the **pages build and deployment** run for completion.

The expected personal-site URL is `https://sukanyasharma.github.io/`. A `portfolio` project site's URL is `https://sukanyasharma.github.io/portfolio/`.

### Later updates

Keep the separate deployment folder. From the source folder, repeat these commands, using the correct site URL:

```sh
export PATH="$PWD/.tools/bin:$PATH"
export HUGO_BASEURL="https://sukanyasharma.github.io/"
portfolio_deploy_dir="../portfolio-gh-pages"
just release
touch public/.nojekyll
git -C "$portfolio_deploy_dir" pull --ff-only
```

Then repeat **step 4** to replace the generated files, commit changes, and push. If the pull or push reports conflicting remote changes, stop and resolve them; do not use a force push. Commit your Markdown, CSS, scripts, and documentation changes separately on the source branch so they remain reproducible.

## Alternative: direct GitHub Actions deployment

To use the included workflow instead of manually updating `gh-pages`:

1. Add this package's contents at the root of the source repository, including `.github/workflows/pages.yml` and other dotfiles.
2. Use `main`, or change the workflow's trigger to your source branch.
3. Select **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Enable **Publish portfolio to GitHub Pages**, then select **Run workflow** on `main` after content review is complete. This workflow is manual-only.

The workflow installs pinned tools and development dependencies, obtains the actual Pages URL, installs accessibility test browsers, runs `just ci` and `just release`, and deploys `public/` as an artifact only after those checks pass. Use one publishing method at a time. Publishing has not been performed here. Repository visibility remains private; this workflow does not change visibility or GitHub Pages availability under your account's plan.

## Search discovery and indexing

Published pages contain the full Markdown-derived content and ordinary internal links in HTML. Search engines can read every project without running JavaScript or interacting with archive filters. The build generates:

- Unique page titles and descriptions, using the existing Markdown title/description or section summary.
- An XML sitemap covering published, indexable pages; drafts and homepage-only sections are excluded. Explicit `noindex: true` pages are excluded too.
- A crawler-friendly `robots.txt`, with the absolute sitemap address on production builds.
- Absolute canonical URLs, Open Graph/Twitter metadata, and JSON-LD identifying the person, website, and page, once the final base URL is supplied. The homepage describes a personal profile. Names and profile links come from the existing Markdown; project authorship, dates, awards, and other claims are not inferred.

`just check` and `just seo` validate metadata, duplicate titles/descriptions, crawler access, sitemap coverage, and JSON-LD. The authoring tests exercise both root and repository-path production URLs and verify draft/noindex exclusions. These checks run in source CI on every push and pull request. `just release` additionally rejects relative, local, or insecure base URLs. It validates generated files; it does not contact Google or confirm that GitHub is serving the site.

Always build a deployment with the **actual final URL**, including the trailing slash. This repository uses the personal-site row; the other rows illustrate alternative deployments:

| Hosting choice                       | Build base URL                               | Sitemap to submit after deployment                      |
| ------------------------------------ | -------------------------------------------- | ------------------------------------------------------- |
| `SukanyaSharma.github.io` repository | `https://sukanyasharma.github.io/`           | `https://sukanyasharma.github.io/sitemap.xml`           |
| `portfolio` project repository       | `https://sukanyasharma.github.io/portfolio/` | `https://sukanyasharma.github.io/portfolio/sitemap.xml` |
| Custom domain                        | Your final HTTPS domain and path             | That same base URL followed by `sitemap.xml`            |

Local builds using the default `/` omit absolute canonicals and structured data instead of inventing a public URL. `just serve` adds `noindex` metadata and disallows crawling of its development server. Never deploy the development server output.

### Verify ownership and submit the sitemap after going live

1. Confirm the public homepage, project pages, and sitemap load without authentication and return HTTP 200. Check that the final address matches the canonical URLs. For a project site, inspect **`https://sukanyasharma.github.io/robots.txt`** at the origin root: `/portfolio/robots.txt` cannot override root crawler rules. A missing root robots file is normally fine; a blocking rule must be fixed at the root site.
2. Add the exact site URL as a **URL-prefix property** in [Google Search Console](https://search.google.com/search-console). Use its HTML-tag verification method and copy the issued tag's `content` value into `HUGO_GOOGLE_SITE_VERIFICATION` for your production build. Rebuild and deploy, then finish verification in Search Console.
3. Submit the deployed `sitemap.xml` URL through Search Console's **Sitemaps** report. Use **URL Inspection** to test the live homepage and request indexing. Monitor the indexing report for crawl or canonical problems; submission does not establish that a page is indexed.
4. Add the site in [Bing Webmaster Tools](https://www.bing.com/webmasters/). Import the verified Search Console property, or use Bing's HTML-meta verification and set `HUGO_BING_SITE_VERIFICATION` to the issued `msvalidate.01` content value. Rebuild/deploy if needed, finish verification, and submit the same sitemap under **Sitemaps**.

For a branch deployment, export any issued verification values in the shell **before** running `just release`. Set them again on later builds so the ownership tags remain present. These values are published in HTML and are not passwords. Do not use sample or invented verification strings.

For the alternative direct Actions deployment, add repository **Actions variables** with those exact environment-variable names under **Settings → Secrets and variables → Actions → Variables**. The deployment workflow reads them automatically. Verification values stay outside portfolio copy; no HTML edits are needed.

Technical eligibility does not guarantee indexing or ranking. Search engines decide whether and when to include pages. Detailed, accurate project narratives and relevant links from your existing professional profiles can help discovery. Any changes to public wording, descriptions, factual metadata, or external profile links still require a content-review PR. Keep URL slugs stable; plan redirects if they change after launch.

Official guidance: [Google technical requirements](https://developers.google.com/search/docs/essentials/technical), [Search Console setup](https://developers.google.com/search/docs/monitor-debug/search-console-start), [sitemap submission](https://support.google.com/webmasters/answer/7451001), and [Bing setup and sitemaps](https://blogs.bing.com/webmaster/2025/6/Start-Using-Bing-Webmaster-Tools-to-Improve-Your-Site-Visibility/).

## Continuous integration, linting, tests, and dead links

`.github/workflows/ci.yml` defines **Portfolio CI**. It runs on each push and pull request for source branches containing the workflow, and can be run manually. There are no branch-name or path filters. The separate `gh-pages` branch contains compiled files, not source workflows; GitHub's Pages publishing job handles that branch.

The initial infrastructure-only commit on `main` has an `.initial-content-review` marker and no `content/` directory while the first portfolio copy awaits review. CI still runs lint and independent Python script tests in that stage. The content PR removes the marker and adds the Markdown, enabling the full build, DOM, accessibility, SEO, and dead-link checks. A marker alongside content, or a missing homepage after the marker is removed, fails CI. Do not add this marker back to skip site checks on later changes.

Keep **Portfolio CI** enabled when using `gh-pages` branch publishing. Disable only the optional **Publish portfolio to GitHub Pages** workflow, as described above. The quality workflow is read-only and does not deploy or require repository secrets. It also runs browser accessibility and responsive-layout checks after installing development-only Chromium and WebKit engines.

### Install the development checks

In addition to the normal build tools, install **Node.js 24** and ensure `npm` is on PATH. Then run:

```sh
export PATH="$PWD/.tools/bin:$PATH"
just dev-setup
just browsers
just ci
```

`just dev-setup` installs Ruff from `requirements-dev.txt` into `.venv/`, and installs ESLint, Prettier, and jsdom using `npm ci`. Exact JavaScript versions and transitive dependencies are recorded in `package-lock.json`. These dependencies are used only for development/CI; they are not shipped to website visitors or required for a normal site build.

### What CI checks

| Check                        | Coverage                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ruff                         | Python lint, imports, and formatting in scripts and tests                                                                                                                    |
| ESLint and Node syntax check | Undefined names, unused variables, unreachable code, and JavaScript syntax                                                                                                   |
| Prettier                     | Consistent Markdown, CSS, JavaScript, YAML, and JSON source formatting; generated output and Hugo templates are excluded                                                     |
| Build/authoring tests        | Clean asset generation, deterministic assets, draft exclusion, Markdown rendering, automatic categories, global CSS/favicon changes, repository subpaths, stale-page removal |
| DOM tests                    | Category selection, case-insensitive search, combined filters, empty results, reset, and restored keyboard focus against generated HTML                                      |
| Link-checker tests           | Redirects, HTTP errors, transient retries, network failures, URL deduplication, and narrow documented exclusions, using a local HTTP server                                  |
| Internal links               | Every generated page's local targets, anchors, resources, single global stylesheet, and absence of inline styles                                                             |
| External links               | Unique HTTP(S) destinations in generated HTML, including project resources and remote images                                                                                 |

Run individual stages with `just lint`, `just test`, or `just links`. `just ci` runs the same stages as GitHub Actions, including `just a11y`; install the browser engines once with `just browsers`. The optional direct-deployment workflow also runs this quality gate before deploying.

### Link policy and reports

`just links` first builds and checks local links, then runs `scripts/check_external_links.py` using `.linkcheck.json`.

- External destinations are checked with HTTP GET and redirects are followed. Only response headers are needed; large documents are not read into memory.
- Timeouts and transient HTTP failures are retried twice. Persistent network/TLS errors and HTTP errors fail the command. HTTP 403, 404, or 999 are not accepted globally.
- URLs are deduplicated; the report lists each source page that contains a destination.
- URL fragments on local pages are validated. External page/PDF fragments are not validated; their HTTP destination is checked.
- Exclusions require an **exact URL and an explanatory reason**. The only initial exception is the LinkedIn profile, which returned HTTP 999 to the automated client. It is reported as **skipped**, not passed, and needs manual review. No whole domain is excluded.
- HTTP 429 responses are retried; persistent rate limits are reported as warnings and do not block deployment. Other failures, including HTTP 404/410 and network failures, still block deployment. Warnings require manual review and do not establish availability.
- `reports/link-check.json` records passed, failed, skipped, and warning destinations. CI uploads this as the **link-check-report** artifact, including on failure when the report exists.

To investigate a failed run, open **Actions → Portfolio CI → failed run**, inspect the failing step, and download its link report. Fix dead links in Markdown. For a legitimate target that blocks automated clients, manually verify it before adding a narrowly scoped exclusion with a reason. Network failures can also reflect a temporarily unavailable server; rerun after investigating rather than hiding the status globally.

The generated report, `.venv/`, `node_modules/`, and lint caches are ignored by Git and excluded from the source ZIP.

### Correct formatting and rerun

To apply the same formatters locally:

```sh
.venv/bin/ruff check --fix scripts tests
.venv/bin/ruff format scripts tests
node_modules/.bin/prettier --write .
just ci
```

Review fixes before committing. To make passing CI a merge requirement, configure a repository ruleset/branch protection rule requiring the **Lint, tests, accessibility, and dead links** check. That account setting has not been applied here.

Reference documentation: [GitHub workflow triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [Ruff](https://docs.astral.sh/ruff/), [Prettier](https://prettier.io/docs/install), [Hugo Markdown](https://gohugo.io/content-management/formats/), [front matter](https://gohugo.io/content-management/front-matter/), [GitHub Pages](https://gohugo.io/host-and-deploy/deploy-to-github-pages/), and [just](https://just.systems/man/en/).

## Accessibility and phone/desktop layouts

The implementation targets **WCAG 2.2 AA**. See `ACCESSIBILITY.md` for scope, evidence, and the remaining manual checks. Automated tests are regression checks, not a certification of complete conformance.

All visual changes remain in `styles/global.css`: fluid grids, wrapping text, responsive SVGs/images, normal-flow artwork captions, 44px minimum controls, visible focus rings, strong control boundaries, and text/underline cues for selected filters. Navigation and content remain available without JavaScript. Zoom is not disabled. The stylesheet supports reduced-motion, increased-contrast, and forced-color preferences.

Run the browser checks with:

```sh
just dev-setup
just browsers
just a11y
```

`just browsers` downloads test engines and, on Linux, installs their system dependencies. It is needed for development/CI checks only. It does not add browser code or test dependencies to the published website.

`just a11y` builds the site and prepares a temporary audit UI in `public/__qa/`. The wrapper removes it when the tests finish, including on failure. It is excluded from normal builds and the source package. The test server is bound to localhost and honors repository-path deployments.

The suite discovers all generated pages and checks widths of 320, 360, 390, 768, 1024, 1440, and 1920 CSS pixels, plus 200% text and WCAG text-spacing overrides at 320px. It runs axe's A/AA rule tags through WCAG 2.2 plus best-practice rules, and checks page overflow, off-screen content, clipped text, image attributes, and minimum control heights. Additional cases exercise keyboard skip navigation, JavaScript-disabled access, long tokens/tables/code/large images, reduced motion, forced colors, and visible selection cues under color-vision simulations.

Chromium and WebKit run the general suite. Forced-colors and the protanopia, deuteranopia, tritanopia, and achromatopsia simulations use Chromium's emulation API; those two specialized cases are explicitly skipped in WebKit. Vision-mode screenshots are diagnostic aids, not proof of usability for every person with a color-vision deficiency.

CI uploads `reports/accessibility.json`, the HTML report, and failure/vision-mode diagnostics as **accessibility-report**. Test fixtures and reports are not published. The full gate is `just ci`.

When adding work samples, provide useful Markdown image alt text that describes the information conveyed. Keep decorative generated artwork hidden from assistive technology. Meaningful charts need labels, patterns/line styles, or other non-color cues and an accessible explanation. Treat any new wording, alt descriptions, captions, facts, or work samples as content changes requiring a review PR.

## Troubleshooting and keeping this guide current

| Issue                                | Action                                                                                                    |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `just` or `hugo` not found           | Run the installer if needed, then re-run `export PATH="$PWD/.tools/bin:$PATH"` from the source root.      |
| Missing illustration or asset        | Run `just assets`; check the project's `illustration` name against the supported values.                  |
| New project missing from the website | Complete required metadata and change `draft: true` to `draft: false`, then rebuild.                      |
| Changed CSS does not appear          | Edit `styles/global.css`, regenerate with `just check`, then refresh the browser.                         |
| Broken links under a repository path | Rebuild with the correct `HUGO_BASEURL`, including the repository name and trailing slash.                |
| Git says there is nothing to commit  | Generated files are unchanged; a new deployment commit is unnecessary.                                    |
| Site still shows an old version      | Confirm the latest push reached the selected publishing branch and its Pages run completed, then refresh. |

Whenever recipes, script names, output folders, prerequisites, lint/link-check configuration, CI, or publishing behavior change, update this README in the same source change. Run `just --list` to check that the documented recipe names still match the justfile.

## Notes, reading and engagements

Add entries as Markdown under `content/notes/` and `content/reading/` using Markdown headings, dates and links. Each folder opens its own listing page. Edit `content/speaking/_index.md` to add events; `tag` provides a static Conference, Public meeting, or Other label, while `event_type` retains the more specific type for the source record. Optional `scope`, `topics`, and `description` appear in the engagement list. Use invited roles only when confirmed. Every engagement is visible without a search or filter control. Add existing media coverage to `media_items` with `title`, `url`, `publication`, `author`, `date`, `iso_date`, `description`, and optional `related_links`. `media_heading` labels a full-width coverage section before the event list, rendered by `layouts/partials/engagements.html`. Keep the Markdown body to the section introduction so media is not squeezed into the summary column. Content changes require a review pull request.

## Individual notes and reading entries

Add Markdown files under `content/notes/` or `content/reading/`. Use `title`, `description`, `date`, optional `topics` (a YAML list), and `draft: true` until reviewed. The section indexes and homepage list published entries automatically. Project topic browsing uses reviewed project classifications; detailed skills remain searchable and visible on project pages. Notes, reading, and engagements retain their own sections. An engagement may specify a `project` using an existing Hugo page path. Do not add unverified content.

## Content integrity

Publish only user-confirmed facts or facts supported by reliable documentation. Do not invent roles, dates, outcomes, links, invitations, notes, reading entries or project imagery. Illustrations are decorative, not project documentation. Review sources and individual attribution before approving content changes. Where evidence is incomplete, omit unsupported specifics or retain the entry as a draft. Do not publish or link the historical CV.

## Topic-led project explorer

Configure `ui.topic_tiles` in `content/_index.md` with `label`, `topic`, and `icon`. Set `ui.archive_explorer: true` to use the homepage explorer: topic controls on the left and one results panel on the right, stacking vertically at phone widths. The conceptual overlap diagram and generated skills/topic index have been removed from the templates, JavaScript, and CSS.

`ui.explorer_hint` explains overlapping-topic selection and explicitly directs visitors to **Show all** for the full archive. The instruction, initial prompt, result heading, refinement label, and fallback link text remain in Markdown. Topic selections use their exact intersection.

The explorer starts with no projects displayed. Selecting a topic shows matching work; adding topics narrows it to shared matches. **Clear topics** is a separate text action that clears the topics and search and returns to the initial prompt. **Show all** is a distinct filled button that clears topics and search and displays every archived project. Removing the last selected topic returns to the prompt. Search is available only after choosing topics or Show all. The no-match reset returns to the prompt and focuses the first topic button.

The standalone `/projects/` archive retains its complete project list and existing filters, including without JavaScript. A no-JavaScript link in the homepage explorer leads to that complete archive. The homepage's initial project list is hidden in the server-rendered HTML to avoid flashing the full archive before the script initializes.

The archive inherits primary categories from project Markdown, adds reviewed classifications from `data/topic_map.yaml`, and includes optional project `topics`. `layouts/partials/project-topics.html` supplies these tags to each row. Project summaries and detailed skills are preserved; review any new classifications in a content PR.

Topic selections have a checkmark, underline, contrasting background, and `aria-pressed`, with visible focus and forced-color support. Action styles distinguish Clear topics and Show all from topic buttons. Browser checks cover the initial state, intersection, no-match, Clear topics, Show all, phone reflow, desktop column placement, and the no-JavaScript archive path.

## Homepage folder shortcuts

Edit the `folder_groups` list in `content/_index.md` to change group labels, folder labels or destinations. Set `page` to a dedicated Hugo page path, or omit it for a homepage `anchor`. Projects retains its homepage archive anchor beneath Selected Work, and the other folders link to dedicated pages. The professional and interests styles distinguish the groups through layout, icon size and color. Folder artwork is decorative SVG; links work without JavaScript. Existing navigation remains available.

Project cards use the full project title. An optional `subtitle` in project Markdown frontmatter provides an italicized statement of project purpose; avoid unsupported outcomes or promotional claims.

### Future field-note navigation

Keep the landing page focused on the professional portfolio, with education available as a compact record. Once there is a substantive collection of field notes and reflections spanning educational and professional life, consider a content-view toggle inspired by Hari Gunda’s experience page. Choose the view names from the actual writing; do not adopt “Professional/Fun” or expose empty modes before the content exists.

### Editorial typography and project visuals

The warm editorial palette and all visual styling live in `styles/global.css`. Fraunces carries headings, DM Sans carries body text, and IBM Plex Mono supplies typed dates, labels, folder names, and credits. Fonts are self-hosted with `font-display: swap`; source and license details are in [assets/fonts/README.md](assets/fonts/README.md). Builds copy the checked-in WOFF2 files and do not contact a font service.

An optional `visual` object in project front matter replaces the conceptual illustration with a source-linked image on its card and detail page. Set `asset` to its published `assets/projects/` path, plus `alt`, `width`, `height`, `caption`, `credit`, and `source_url`. Keep source artwork in `assets/projects/`; `just assets` copies it to generated output. Captions and source links are semantic content and follow the existing content-review workflow. A portfolio-made graphic must be labelled as such; do not describe it as an official cover or photograph. Preserve map legends and original analytical colors, and keep image attribution separate from the author's project role.

The global stylesheet URL includes a hash of its contents. A CSS edit changes that URL automatically, so browsers request the current palette and fonts after deployment. `just check` verifies the versioned URL while retaining the single-stylesheet contract.
