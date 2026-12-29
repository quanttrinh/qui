#!/usr/bin/env bash
# Install a pinned, checksum-verified aube binary (aube, aubr, aubx).
#
# The version, checksum, and release target come from scripts/tools/aube.env,
# so Renovate can bump them without touching this script or the CI workflow.
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
env_file="$script_dir/tools/aube.env"
# shellcheck source=lib/download.sh
. "$script_dir/lib/download.sh"
# shellcheck source=lib/env.sh
. "$script_dir/lib/env.sh"

env_file_validate "$env_file"
env_file_require "$env_file" AUBE_TAG AUBE_SHA256 AUBE_REPO AUBE_TARGET

AUBE_TAG="$(env_file_get "$env_file" AUBE_TAG)"
AUBE_SHA256="$(env_file_get "$env_file" AUBE_SHA256)"
AUBE_REPO="$(env_file_get "$env_file" AUBE_REPO)"
AUBE_TARGET="$(env_file_get "$env_file" AUBE_TARGET)"
aube_version="${AUBE_TAG#v}"

dest_dir="/usr/local/bin"

usage() {
  cat <<'USAGE'
Usage: install-aube.sh [--dest DIR]

Installs the pinned aube release (aube, aubr, aubx) into DIR
(default: /usr/local/bin).
USAGE
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dest)
      [ "$#" -ge 2 ] || { echo "install-aube.sh: --dest requires a value" >&2; exit 2; }
      dest_dir="$2"
      shift 2
      ;;
    --dest=*)
      dest_dir="${1#*=}"
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "install-aube.sh: unknown argument: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

archive="$tmp_dir/aube.tar.gz"
asset="aube-${AUBE_TAG}-${AUBE_TARGET}.tar.gz"
url="https://github.com/${AUBE_REPO}/releases/download/${AUBE_TAG}/${asset}"

download_and_verify "$url" "$AUBE_SHA256" "$archive"

mkdir -p "$dest_dir"
tar -xzf "$archive" -C "$tmp_dir" aube aubr aubx
for binary in aube aubr aubx; do
  install -m 755 "$tmp_dir/$binary" "$dest_dir/$binary"
done

actual="$("${dest_dir}/aube" --version | head -n1 | awk '{print $1}')"
actual="${actual#v}"
if [ "$actual" != "$aube_version" ]; then
  echo "install-aube.sh: version mismatch: got '$actual', expected '$aube_version'" >&2
  exit 1
fi

echo "aube ${actual} installed to ${dest_dir}"
