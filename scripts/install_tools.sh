#!/bin/sh
# Install the tested Hugo and just binaries from their official release archives.
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
. ./tool-versions.env
case "$(uname -s)" in
  Linux) hugo_os=linux; just_os=unknown-linux-musl ;;
  Darwin) hugo_os=darwin; just_os=apple-darwin ;;
  *) printf '%s\n' 'Use Linux, macOS, or WSL, or install Hugo and just with your package manager.' >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64|amd64) hugo_arch=amd64; just_arch=x86_64 ;;
  arm64|aarch64) hugo_arch=arm64; just_arch=aarch64 ;;
  *) printf '%s\n' 'Unsupported architecture; install Hugo and just with your package manager.' >&2; exit 1 ;;
esac
mkdir -p .tools/bin
portfolio_tmp=$(mktemp -d)
trap 'rm -rf "$portfolio_tmp"' EXIT HUP INT TERM
curl --fail --silent --show-error --location --retry 3 \
  "https://github.com/gohugoio/hugo/releases/download/v${HUGO_VERSION}/hugo_${HUGO_VERSION}_${hugo_os}-${hugo_arch}.tar.gz" \
  --output "${portfolio_tmp}/hugo.tar.gz"
curl --fail --silent --show-error --location --retry 3 \
  "https://github.com/casey/just/releases/download/${JUST_VERSION}/just-${JUST_VERSION}-${just_arch}-${just_os}.tar.gz" \
  --output "${portfolio_tmp}/just.tar.gz"
tar -xzf "${portfolio_tmp}/hugo.tar.gz" -C .tools/bin hugo
tar -xzf "${portfolio_tmp}/just.tar.gz" -C .tools/bin just
.tools/bin/hugo version
.tools/bin/just --version
printf '%s\n' 'Installed in .tools/bin. Add this directory to PATH before running just.'
