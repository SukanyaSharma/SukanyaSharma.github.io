# Accessibility verification and maintenance

## Target and scope

This portfolio targets WCAG 2.2 AA, with readable phone/desktop layouts and information that does not depend on distinguishing colors. This document records what was implemented and tested; it is not a declaration of complete conformance or a claim to meet every accessibility standard.

Public portfolio wording, facts, captions, project metadata, and work samples were preserved during the accessibility changes. Changes are CSS, semantics, build/test infrastructure, and maintenance documentation.

## Implemented behavior

- One global maintained stylesheet; no per-page or inline product styles.
- Text reflows without hiding horizontal overflow or truncating prose. Grids use shrinkable tracks, long tokens wrap, tables/code wrap, and metadata stays present at narrow widths.
- Body copy is at least the default 1rem size, with relative type sizes and readable line height. Search input text is 1rem; zoom is allowed.
- SVG illustrations scale without raster pixelation. Artwork captions stay in normal flow when text grows. Illustrations are decorative and hidden from assistive technology; content images must have an alt attribute.
- Controls have 44px minimum height. Keyboard focus uses visible rings, including on dark surfaces. The skip link moves focus to the main landmark.
- Filter selection uses underline and heavier text in addition to color and `aria-pressed`. The result count is a polite, atomic live status; inputs/buttons identify the updated result container.
- Archive project links use their visible titles as native accessible names, with summaries and metadata outside the link. Keyboard focus outlines the full row.
- Reduced motion, increased contrast, forced colors, JavaScript-disabled access, enlarged text, and increased text spacing are supported.

## Observed local verification — December 26, 2026

A real Chromium browser ran the shared audit code with axe-core 4.14.1 against all 16 generated pages:

| Scenario                    | Coverage                                                    | Result                                                  |
| --------------------------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| Normal layout and axe rules | 16 pages × 7 widths: 320, 360, 390, 768, 1024, 1440, 1920px | 112 scenarios, no detected violations/overflow/clipping |
| Text enlarged to 200%       | 16 pages at 320px                                           | 16 scenarios, no detected overflow/clipping             |
| WCAG text-spacing overrides | 16 pages at 320px                                           | 16 scenarios, no detected overflow/clipping             |
| Total                       | All page/scenario combinations                              | **144 scenarios, zero failures**                        |

The audit reported no axe incomplete-rule results for the normal scenarios. Automated rules do not cover every success criterion.

The phone-width homepage and enlarged-spacing project layout were visually inspected. Keyboard checks confirmed that Tab reaches the skip link, Enter focuses `main`, and the Housing filter operates from the keyboard while retaining focus and exposing selected state. Its visual state showed underline, 700 font weight, and a 3px solid focus ring. The desktop page's content width equaled its viewport width.

## Automated CI coverage

The Playwright 1.66.1 suite in `tests/accessibility/site.spec.cjs` shares the browser audit helper used in local verification. Its Chromium/WebKit configuration collects 44 tests, including additional keyboard, no-JavaScript, synthetic-content, motion, forced-color, and color-vision cases.

On December 26, 2026, [GitHub Actions run 52019140526](https://github.com/SukanyaSharma/SukanyaSharma.github.io/actions/runs/52019140526) completed successfully for content commit `4a4343f3a7059d7769e56ff102b8e9abfc8cfd4e`: **42 browser tests passed, zero failed, and two were intentionally skipped**. The skipped cases are WebKit forced-color and color-vision emulation; both specialized cases passed in Chromium. The same run passed lint, authoring/DOM/script tests, static SEO checks for all 16 pages, and link validation. Five external links passed; the documented LinkedIn exception was reported as skipped and still needs manual review.

Run `just dev-setup`, `just browsers`, and `just a11y` to run that suite. `just ci` includes it. CI saves machine-readable/HTML results and diagnostic files in the accessibility artifact. Temporary audit files are removed before publishing.

## Remaining manual checks before a conformance claim

- Test with NVDA plus a desktop browser and VoiceOver plus Safari, including link navigation, filter state announcements, live result counts, and reading order.
- Test on physical iPhone and Android devices with system text preferences, touch interaction, pinch zoom, and orientation changes.
- Inspect browser zoom at 200% and 400%, as distinct from text-size and equivalent narrow-viewport regression checks.
- Review focus visibility throughout keyboard navigation, content reading order, and any changes to imagery, charts, tables, forms, or interactive behavior.
- Review meaningful-image alternatives and chart explanations with their source materials. Future content must not rely only on color.
- Where possible, obtain feedback from people using assistive technology and people with low vision or color-vision deficiencies.

## Reference criteria

- [WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/)
- [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [Non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [Use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- [Text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)
- [Target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [Playwright accessibility testing and its limits](https://playwright.dev/docs/accessibility-testing)
