#!/usr/bin/env bash
#
# The helpers of the gate that are shared by every platform.
#
# The gate runs on three platforms: macOS, Linux and Windows. The Windows
# runner is a self-hosted machine, so it uses the bash of Git for Windows
# (MSYS2). That bash understands POSIX paths, and a Windows path such as
# `C:\a\_temp` is not one of them: `tar -C 'C:\a\_temp'` fails with "Cannot
# open", and a redirect to `C:\a\_temp\file` creates a file whose name holds
# a backslash.
#
# The runner itself exposes `RUNNER_TEMP` as a Windows path, so every step
# that writes into it has to convert the path first. `aivo_runner_temp` does
# the conversion, and every other step uses it.
#
# The helpers are sourced, not executed:
#
#   source .github/scripts/runner-env.sh
#
# The file is sourced from the root of the repository, so it uses the path of
# the environment of the runner and never depends on the working directory.

# The directory the runner uses for the temporary files of a job.
#
# `RUNNER_TEMP` is a Windows path on the Windows runner and a POSIX path on
# the macOS and Linux runners. `cygpath` converts it into a POSIX path, and
# the fallback covers a runner that has no `cygpath`, which is every runner
# that is not Windows.
aivo_runner_temp() {
  if [ -n "${RUNNER_TEMP:-}" ]; then
    if command -v cygpath > /dev/null 2>&1; then
      cygpath -u "$RUNNER_TEMP"
      return 0
    fi

    printf '%s' "$RUNNER_TEMP"
    return 0
  fi

  # A local run has no `RUNNER_TEMP`. The temporary directory of the system
  # is the closest equivalent.
  printf '%s' "${TMPDIR:-${TMP:-/tmp}}"
}

# The directory the runner caches the tools it installs in.
#
# The tool cache survives the jobs of a runner, so a tool is downloaded once
# and every later job finds it in place. It is a Windows path on the Windows
# runner, exactly like the temporary directory, so it is converted the same
# way.
aivo_runner_tool_cache() {
  if [ -n "${RUNNER_TOOL_CACHE:-}" ]; then
    if command -v cygpath > /dev/null 2>&1; then
      cygpath -u "$RUNNER_TOOL_CACHE"
      return 0
    fi

    printf '%s' "$RUNNER_TOOL_CACHE"
    return 0
  fi

  aivo_runner_temp
}

# The operating system the job runs on.
#
# The value is one of `macos`, `windows` or `linux`. The gate decides a few
# things from it: the archive of gitleaks, the flags of the browser of
# Playwright and the way a temporary path is written.
aivo_runner_os() {
  case "${RUNNER_OS:-}" in
    Windows) printf 'windows' ;;
    macOS) printf 'macos' ;;
    Linux) printf 'linux' ;;
  esac

  # `RUNNER_OS` is absent in a local run, so the platform is read from the
  # kernel instead.
  case "$(uname -s 2> /dev/null || echo unknown)" in
    Darwin) printf 'macos' ;;
    MINGW* | MSYS* | CYGWIN*) printf 'windows' ;;
    Linux) printf 'linux' ;;
    *) printf 'unknown' ;;
  esac
}

# The architecture of the runner.
#
# The value is one of `arm64`, `x64` or `unknown`. It decides the archive of
# gitleaks and the archive of the GitHub CLI.
aivo_runner_arch() {
  case "${RUNNER_ARCH:-}" in
    ARM64) printf 'arm64' ;;
    X64) printf 'x64' ;;
  esac

  case "$(uname -m 2> /dev/null || echo unknown)" in
    arm64 | aarch64) printf 'arm64' ;;
    x86_64 | amd64) printf 'x64' ;;
    *) printf 'unknown' ;;
  esac
}

# The checksum of a file, as SHA-256 in hexadecimal.
#
# `shasum` exists on macOS and `sha256sum` exists on Linux, but the bash of
# Git for Windows ships `sha256sum` and no `shasum`.
#
# The file is read through the standard input on purpose: `sha256sum` of a
# path that holds a Windows path prefixes the hash with a backslash, because
# the path is treated as a text file with a line ending. The hash of the
# standard input is the hash of the bytes of the file, on every platform.
aivo_sha256() {
  if command -v sha256sum > /dev/null 2>&1; then
    sha256sum < "$1" | awk '{print $1}'
    return 0
  fi

  shasum -a 256 < "$1" | awk '{print $1}'
}

# Extract an archive into a directory.
#
# The archive is either a `.tar.gz` or a `.zip`. The Windows release of
# gitleaks is a `.zip`, because a Windows release of a binary is a `.zip` on
# every platform.
#
# The first argument is the archive, the second one is the directory the
# archive is extracted into.
aivo_extract() {
  local archive="$1"
  local destination="$2"

  mkdir -p "$destination"

  case "$archive" in
    *.zip)
      unzip -o -q "$archive" -d "$destination"
      ;;
    *.tar.gz | *.tgz)
      tar -xzf "$archive" -C "$destination"
      ;;
    *)
      echo "::error::Unsupported archive: $archive"
      return 1
      ;;
  esac
}
