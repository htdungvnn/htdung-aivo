#!/usr/bin/env bash
#
# Detect the workspaces that a commit range touches.
#
# The detection reads the changed files from `git` and never from the GitHub
# API. The API of a pull request describes the pull request itself, while the
# checkout of a `pull_request` event produces the *merge commit* of the pull
# request. The two disagree, and the API reports no change at all when the
# pull request only merges the default branch into itself. The result was that
# every quality job of a pull request was silently skipped.
#
# The git based detection also works for a pull request from a fork, where the
# token of the repository is not available.
#
# Usage:
#   scripts/ci/detect-changes.sh <base> >> "$GITHUB_OUTPUT"
#
# Arguments:
#   <base>  The reference of the comparison. It may be a commit SHA, a branch
#           name or a remote branch name. The reference is resolved against the
#           local history, so the checkout needs the full history
#           (`fetch-depth: 0`). When the reference cannot be resolved, every
#           tracked file counts as changed. That is the safe fallback: the gate
#           then runs every job instead of skipping it.
#
# Output:
#   One `key=value` line per filter, on the format the GitHub Actions output
#   syntax expects. The `base` key holds the resolved commit that the
#   comparison used, so a later step can reuse it.

set -euo pipefail

base="${1:-}"

# Resolve a reference to a commit SHA. A branch name may exist only as a
# remote branch, because the checkout of a pull request does not create the
# local branches.
resolve_base() {
  local reference="$1"

  if git rev-parse --verify --quiet "${reference}^{commit}" > /dev/null; then
    git rev-parse "${reference}^{commit}"
    return 0
  fi

  if git rev-parse --verify --quiet "origin/${reference}^{commit}" > /dev/null; then
    git rev-parse "origin/${reference}^{commit}"
    return 0
  fi

  return 1
}

changed_files="$(mktemp)"
trap 'rm -f "$changed_files"' EXIT

base_commit=""
if [ -n "$base" ]; then
  base_commit="$(resolve_base "$base" || true)"
fi

if [ -z "$base_commit" ]; then
  # The checkout of a pull request is the merge commit of the pull request.
  # Its second parent is the tip of the pull request branch, which is the
  # correct comparison base even when the remote branch was never fetched.
  if git rev-parse --verify --quiet "HEAD^2^{commit}" > /dev/null; then
    base_commit="$(git rev-parse "HEAD^2^{commit}")"
    echo "::notice::The reference '$base' could not be resolved. The second parent of the merge commit is used instead."
  fi
fi

fallback=false

if [ -n "$base_commit" ]; then
  # The merge base is the commit the branch was forked from. Comparing against
  # it ignores the changes that landed on the base branch in the meantime.
  #
  # The merge base does not exist when the two histories are unrelated. The
  # comparison then falls back to every tracked file, so that the gate runs
  # every job instead of skipping it.
  if merge_base="$(git merge-base "$base_commit" HEAD 2> /dev/null)"; then
    git diff --name-only "$merge_base" HEAD > "$changed_files"
  else
    echo "::notice::The reference '$base' has no common ancestor with HEAD. Every tracked file counts as changed."
    git ls-files > "$changed_files"
    fallback=true
  fi
else
  echo "::notice::The reference '$base' could not be resolved. Every tracked file counts as changed."
  git ls-files > "$changed_files"
  fallback=true
fi

api=false
web=false
mobile=false
packages=false
migrations=false
any=false

while IFS= read -r file; do
  case "$file" in
    apps/api/*) api=true ;;
  esac

  case "$file" in
    apps/web/*) web=true ;;
  esac

  # The patch of the workspace patches a dependency of the mobile app, so a
  # change of a patch is a change of the mobile app.
  case "$file" in
    apps/mobile/* | patches/*) mobile=true ;;
  esac

  case "$file" in
    apps/api/migrations/*) migrations=true ;;
  esac

  case "$file" in
    packages/* | patches/* | package.json | pnpm-lock.yaml | pnpm-workspace.yaml | turbo.json)
      packages=true
      ;;
  esac

  case "$file" in
    apps/* | packages/* | patches/* | package.json | pnpm-lock.yaml | pnpm-workspace.yaml | turbo.json | .github/workflows/* | .gitleaks.toml | docs/* | scripts/*)
      any=true
      ;;
  esac
done < "$changed_files"

if [ "$fallback" = true ]; then
  # The change set could not be determined, so every filter is enabled. A
  # gate that runs is always safer than a gate that skips itself.
  api=true
  web=true
  mobile=true
  packages=true
  migrations=true
  any=true
fi

{
  echo "api=$api"
  echo "web=$web"
  echo "mobile=$mobile"
  echo "packages=$packages"
  echo "migrations=$migrations"
  echo "any=$any"
  echo "base=${base_commit:-}"
}
