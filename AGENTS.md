# Portfolio contribution workflow

## Content review

- Put every semantic content change on a dedicated branch and open a pull request against `main` for the user's review.
- Content includes portfolio copy, biographical facts, project narratives, factual metadata, citations and external link targets, captions, and work samples. Adding or removing a project, or changing whether it is published, also requires review.
- Keep a content pull request open until the user approves merging it. Do not merge it automatically.
- In the pull request description, identify the public-facing changes, sources used for factual updates, unresolved factual questions, and checks actually run. Keep the diff focused so the user can assess it.

## Direct changes to main

- Formatting-only and non-content structural changes may be committed and pushed directly to `main` without a separate pull request or approval.
- Examples include whitespace and formatting that preserve meaning, CSS styling, responsive layouts, template organization, build scripts, asset-generation infrastructure, CI, dependency maintenance, and test fixes that do not change portfolio facts or copy.
- Classify changes by their meaning, not their file extension. Formatting a Markdown file without changing its text or metadata is non-content. Changing public wording in a template is content even though the file is HTML.
- Split mixed work into separate commits: push the non-content changes to `main`, then base the content-review branch on the updated `main`. Do not bundle editorial changes into a direct-to-main infrastructure commit.

## Validation and repository handling

- Keep website content in Markdown and visual styling in `styles/global.css`. Generate images and deployable assets through the scripts invoked by `just`.
- Run appropriate checks before pushing. Use `just ci` for the complete lint, test, build, and link check when relevant; update the README when commands or maintenance workflows change.
- Treat `main` as the source branch and `gh-pages` as generated publication output. Do not edit generated HTML as a substitute for reviewing Markdown changes.
- Inspect the actual remote repository and compare against its current `main` before preparing commits or a pull request. The local source ZIP is not evidence of the remote state.
- Do not force-push or overwrite unrelated changes. If repository access or the target repository is missing, preserve prepared work locally and report the blocker; do not claim a push or pull request succeeded.
