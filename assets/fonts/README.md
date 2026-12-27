# Portfolio typefaces

Self-hosted WOFF2 files keep typography independent of external font-service requests.

- **Fraunces**, Phaedra Charles and Flavia Zimbardi: headings; normal 400/500 and italic 400. [Google Fonts specimen](https://fonts.google.com/specimen/Fraunces).
- **DM Sans**, the DM Sans Project Authors: body text; normal 400/600/700. [Google Fonts specimen](https://fonts.google.com/specimen/DM+Sans).
- **IBM Plex Mono**, IBM Corp.: typed metadata, dates, folder labels, and credits; normal 400/500. [IBM Plex](https://github.com/IBM/plex).

Each family uses the SIL Open Font License; the corresponding OFL text is included here and published alongside the fonts. Source TTFs were retrieved from the Google Fonts CSS API on December 27, 2026 and converted to WOFF2 with FontTools, retaining Latin, Latin Extended, general punctuation and arrow characters. No glyph designs or family names were changed. CSS uses `font-display: swap` with local fallback stacks. Optical sizing is enabled.

`just assets` copies these checked-in files into `static/assets/fonts/`; building the site does not require a network connection or FontTools. To add another language, obtain the appropriate original font coverage from Google Fonts and regenerate the subset. Keep the relevant license with any updated files.
