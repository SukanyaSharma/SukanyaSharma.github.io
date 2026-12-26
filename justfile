# List available commands.
default:
    @just --list

# Generate CSS, JavaScript, illustrations, and favicon from source.
assets:
    python3 scripts/generate_assets.py

# Convert content/**/*.md into the complete static HTML site.
build: assets
    hugo --minify --cleanDestinationDir

# Build and validate links, assets, search metadata, and global stylesheet use.
check: build
    python3 scripts/check_site.py public
    python3 scripts/check_seo.py public

# Preview with live rebuilding, including global CSS changes.
serve: assets
    python3 scripts/serve.py

# Create a draft Markdown project from the archetype.
new-project slug:
    python3 scripts/new_project.py {{quote(slug)}}

# Build, validate, and package the reproducible source tree.
package: check
    python3 scripts/package.py

# Remove generated output only.
clean:
    python3 scripts/clean.py

# Install pinned tools from the official Hugo and just releases.
setup:
    sh scripts/install_tools.sh

# Exercise Markdown edits, draft handling, asset rebuilding, and subpath hosting.
test: build
    python3 scripts/test_build.py
    python3 -m unittest discover -s tests -p "test_*.py" -v
    node --test tests/archive.test.cjs

# Install dev-only linters and DOM test dependencies.
dev-setup:
    sh scripts/dev_setup.sh

# Lint Python and JavaScript and check source/documentation formatting.
lint:
    sh scripts/lint.sh

# Build and check all internal and external published links.
links: check
    python3 scripts/check_external_links.py public

# Run the same quality gate as GitHub Actions.
ci: lint test a11y links

# Install browser engines for accessibility checks (development/CI only).
browsers:
    node_modules/.bin/playwright install --with-deps chromium webkit

# Check WCAG rules, phone/desktop reflow, text resizing, keyboard use, and vision modes.
a11y: build
    sh scripts/accessibility.sh

# Validate crawlability and search metadata in the normal build.
seo: check

# Validate absolute production canonicals/sitemap before publishing.
release: check
    python3 scripts/check_seo.py public --production
