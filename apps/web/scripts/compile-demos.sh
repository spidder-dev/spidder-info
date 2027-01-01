#!/usr/bin/env bash
# Compile the site's live demos with the real spidder compiler.
#
# The output in public/live/ is committed, so the site builds without Rust.
# Run this after changing anything in spidder/ or after a compiler change.
#
#   SPIDDER_REPO=/path/to/spidder ./scripts/compile-demos.sh
#
# SPIDDER_REPO is a checkout of github.com/spidder-dev/spidder, the compiler.
# Without it, the script looks for one in a folder named spidder beside this
# repository, where `git clone` puts it.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
repo="${SPIDDER_REPO:-$(cd "$here/../../.." && pwd)/spidder}"
out="$here/public/live"

if [[ ! -f "$repo/Cargo.toml" ]]; then
  echo "error: no spidder compiler checkout at $repo" >&2
  echo "Set SPIDDER_REPO to a checkout of github.com/spidder-dev/spidder." >&2
  exit 1
fi

# The components pages: one preview per spidder.ui component. The previews are
# developed with the components in github.com/spidder-dev/components; they are
# taken at the commit the compiler's built-in spidder.ui was copied from (named
# in the first line of crates/spidder-compiler/library/spidder_ui.py, or of
# python/spidder/ui.py in compilers before spidder-ui was a package), so each
# page shows the components as this compiler ships them. COMPONENTS_REPO=<checkout> uses a local copy as it
# is instead, to try previews that are not in the compiler yet.
if [[ -n "${COMPONENTS_REPO:-}" ]]; then
  components="$COMPONENTS_REPO"
  components_ref="local checkout $(git -C "$components" describe --always --dirty 2>/dev/null || echo "$components")"
else
  built_in="$repo/crates/spidder-compiler/library/spidder_ui.py"
  [[ -f "$built_in" ]] || built_in="$repo/python/spidder/ui.py"
  components_ref="$(sed -n '1s|^# Generated from https://github.com/spidder-dev/components (\([0-9a-f]*\)).*|\1|p' "$built_in")"
  if [[ -z "$components_ref" ]]; then
    echo "error: $built_in does not name the spidder-dev/components commit it was" >&2
    echo "copied from. Use a compiler checkout that takes spidder.ui from that repository," >&2
    echo "or set COMPONENTS_REPO to a checkout of it." >&2
    exit 1
  fi
  components="$(mktemp -d)"
  trap 'rm -rf "$components"' EXIT
  git clone --quiet https://github.com/spidder-dev/components.git "$components"
  git -C "$components" -c advice.detachedHead=false checkout --quiet "$components_ref"
fi

cargo build --quiet --manifest-path "$repo/Cargo.toml" --bins
mkdir -p "$out"
for src in "$here"/spidder/*.py; do
  "$repo/target/debug/spidderc" "$src" --out-dir "$out"
done

# What each demo's values write, as `spidderc explain` prints it.
explain_dir() {
  local from="$1" to="$2"
  mkdir -p "$to"
  for src in "$from"/*.py; do
    local name
    name="$(basename "$src" .py)"
    # Run from the demo folder so the report names the file as a learner would see it.
    (cd "$from" && "$repo/target/debug/spidderc" explain "$name.py") >"$to/$name.txt"
  done
}
explain_dir "$here/spidder" "$out/explain"

# The tutorial's demos, under plain names (counter.py, not learn_counter.py), in their own folder.
for src in "$here"/spidder/learn/*.py; do
  "$repo/target/debug/spidderc" "$src" --out-dir "$out/learn"
done
explain_dir "$here/spidder/learn" "$out/learn/explain"

# The components pages: their previews, taken above.
rm -rf "$out/components"
# A preview imports each component from its file (from components.button import
# Button); the site shows and compiles it as an app writes it, from spidder.ui.
previews="$(mktemp -d)"
python3 - "$components/previews" "$previews" <<'PY'
import re, sys
from pathlib import Path

src, dest = Path(sys.argv[1]), Path(sys.argv[2])
line = re.compile(r"^from components\.\w+ import (.+)\n", re.M)
for path in sorted(src.glob("*.py")):
    text = path.read_text()
    names = sorted({n.strip() for m in line.finditer(text) for n in m.group(1).split(",")})
    if not names:
        sys.exit(f"error: previews/{path.name} imports no component from components/")
    first = line.search(text).start()
    text = line.sub("", text)
    text = text[:first] + f"from spidder.ui import {', '.join(names)}\n" + text[first:]
    if "components." in text or re.search(r"^from \.", text, re.M):
        sys.exit(f"error: previews/{path.name} imports in a way the site cannot rewrite")
    (dest / path.name).write_text(text)
PY
# JavaScript a preview brings, beside it: DataTable's pretend server.
find "$components/previews" -maxdepth 1 -name '*.js' -exec cp {} "$previews/" \;
for src in "$previews"/*.py; do
  "$repo/target/debug/spidderc" "$src" --out-dir "$out/components"
  cp "$src" "$out/components/"                 # the code the page shows
done
rm -rf "$previews"
# Files a preview fetches, at the same paths as on the playground.
(cd "$components/public" && find . -type f -exec cp --parents {} "$here/public/" \;)
echo "$components_ref" >"$out/components/SOURCE"
# The site's own demos: the components docs' (className=, merge_classes), and
# previews the components repository doesn't have (file_thumbnail).
for src in "$here"/spidder/components/*.py; do
  "$repo/target/debug/spidderc" "$src" --out-dir "$out/components"
  cp "$src" "$out/components/"                 # the code a component page shows
done
# A demo that changes the page it is on can't run in the site's page: ThemeToggle, or a dark mode switch, would turn
# the site dark, and a DataTable that keeps its view in the page's link would change the site's address and take over
# its back button. These are built the way an app is shipped, with `spidder build`, from spidder/<path>.py, or from
# the components repository's preview, into public/live/<path>/, and the page shows each in a frame (FramedExample),
# set as the cookbook sets its recipes (below). Each is a path, the title of its tab and, where a preview needs the
# width, the space around it (24px).
framed=(
  "components/theme_toggle|ThemeToggle · spidder.ui"   # framed in lib/components.ts
  "components/data_table|DataTable · spidder.ui|24px 12px"  # framed in lib/components.ts
  "components/data_chart|DataChart · spidder.ui|24px 12px"  # framed in lib/components.ts
  "learn/article|Field Notes · spidder tutorial"       # the Dark mode chapter
)
for entry in "${framed[@]}"; do
  IFS="|" read -r path title padding <<<"$entry"
  scratch="$(mktemp -d)"
  if [ -f "$here/spidder/$path.py" ]; then
    cp "$here/spidder/$path.py" "$scratch/app.py"
  else
    cp "$out/$path.py" "$scratch/app.py"       # a preview, with the JavaScript it brings
    sed -nE 's/^@js\("\.\/([^"]+)".*/\1/p' "$scratch/app.py" | while read -r js; do cp "$out/${path%/*}/$js" "$scratch/"; done
  fi
  rm -rf "${out:?}/$path"
  (cd "$scratch" && "$repo/target/debug/spidder" build app.py --out-dir "$out/$path") >/dev/null
  rm -rf "$scratch"
  rm -f "$out/$path/.spidder-files" "$out/$path/404.html"
  python3 - "$out/$path/index.html" "$title" "${padding:-24px}" <<'PY'
import sys
page = open(sys.argv[1]).read()
font = ('@font-face{font-family:Geist;src:url(/fonts/geist-latin.woff2) format("woff2");font-weight:100 900;'
        'font-display:swap}:root{--font-sans:Geist,ui-sans-serif,system-ui,sans-serif;'
        '--default-font-family:var(--font-sans)}')
style = (f"<style>{font}body{{margin:0;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:{sys.argv[3]};"
         "box-sizing:border-box;background:#fafafa}body>*{max-width:100%}html[data-theme=dark] body{background:#09090b}</style>")
start, end = page.index("<title>"), page.index("</title>") + len("</title>")
page = page[:start] + f"<title>{sys.argv[2]}</title>\n    {style}" + page[end:]
# The theme the site's previews are switched to, from the first paint, as in a recipe.
hook = page.index("window.__spidderTheme")
after = page.index("</script>", hook) + len("</script>")
page = (page[:after] + '\n    <script>try{if(parent!==window)__spidderTheme(localStorage.getItem("spidder-site-preview-theme")'
        '==="dark"?"dark":"light")}catch(e){}</script>' + page[after:])
open(sys.argv[1], "w").write(page)
PY
done

# The multi-file tracker: a development build keeps one module per file, with real imports.
spidderc() { "$repo/target/debug/spidderc" "$@"; }
tracker="$here/spidder/learn/tracker"
rm -rf "$out/learn/tracker"
spidderc "$tracker/app.py" --out-dir "$out/learn/tracker"
(cd "$tracker" && spidderc explain app.py) >"$out/learn/explain/tracker_app.txt"
(cd "$tracker" && spidderc explain ui.py) >"$out/learn/explain/tracker_ui.txt"

# The FastAPI chapter: a page for the backend in learn/fastapi/backend. Its api.py must be what the backend's saved
# description gives. The chapter also shows what spidder says once the backend has renamed a field, and what it says
# of a few mistakes, each a file that would stand beside api.py.
fastapi="$out/learn/fastapi"
rm -rf "$fastapi"
mkdir -p "$fastapi"
scratch="$(mktemp -d)"
cp -r "$here/spidder/learn/fastapi/." "$scratch/"
cp "$scratch"/mistakes/*.py "$scratch/web/"
(cd "$scratch" && "$repo/target/debug/spidder" api openapi.json --out web/api.py --check) >/dev/null
spidderc "$here/spidder/learn/fastapi/web/app.py" --out-dir "$fastapi" >/dev/null
check_page() {
  local name="$1" file="$2" want="$3" got=0
  (cd "$scratch/web" && "$repo/target/debug/spidder" check "$file") >"$fastapi/$name.txt" 2>&1 || got=$?
  if [[ $got -ne $want ]]; then
    echo "error: spidder check $file exited with $got, not $want:" >&2
    cat "$fastapi/$name.txt" >&2
    exit 1
  fi
}
check_page current app.py 0
for mistake in import_api wrong_name no_id; do check_page "$mistake" "$mistake.py" 1; done
for mistake in untyped typed; do check_page "$mistake" "$mistake.py" 0; done
python3 - "$scratch/openapi.json" <<'PY'
import json, sys

description = json.load(open(sys.argv[1]))
book = description["components"]["schemas"]["Book"]
book["properties"] = {("copies_left" if name == "copies" else name): field for name, field in book["properties"].items()}
book["required"] = ["copies_left" if name == "copies" else name for name in book["required"]]
json.dump(description, open(sys.argv[1], "w"))
PY
(cd "$scratch" && "$repo/target/debug/spidder" api openapi.json --out web/api.py) >/dev/null
check_page renamed app.py 0
rm -rf "$scratch"

# Release bundles, and how much smaller they are. Sizes are gzipped, the way a server sends them.
# "Development" is every module of the app plus the full runtime, as a development build ships it.
release="$out/learn/release"
rm -rf "$release"
mkdir -p "$release"
gz() { cat "$@" | gzip -c | wc -c | tr -d ' '; }
sizes="$release/sizes.json"
echo "{" >"$sizes"
first=1
for entry in counter list tasks tracker/app one_button settings; do
  name="${entry%%/*}"
  dev_dir="$out/learn"
  [[ "$entry" == tracker/app ]] && dev_dir="$out/learn/tracker"
  spidderc "$here/spidder/learn/$entry.py" --release --out-dir "$release/$name" >/dev/null
  bundle="$release/$name/$(basename "$entry").js"
  if [[ "$entry" == tracker/app ]]; then
    dev_files=("$dev_dir"/*.js "$dev_dir"/widgets/*.js)
  elif [[ "$entry" == one_button || "$entry" == settings ]]; then
    # These import spidder.ui, which a development build writes beside them.
    dev_files=("$dev_dir/$name.js" "$dev_dir/runtime.js" "$dev_dir/spidder/ui.js")
  else
    dev_files=("$dev_dir/$name.js" "$dev_dir/runtime.js")
  fi
  [[ $first == 1 ]] || echo "," >>"$sizes"
  first=0
  printf '  "%s": { "development": %s, "release": %s, "releaseRaw": %s }' \
    "$name" "$(gz "${dev_files[@]}")" "$(gz "$bundle")" "$(wc -c <"$bundle" | tr -d ' ')" >>"$sizes"
done
spidderc runtime --out-dir "$release/runtime-dev" >/dev/null
spidderc runtime --release --out-dir "$release/runtime-release" >/dev/null
printf ',\n  "runtime": { "development": %s, "release": %s }\n}\n' \
  "$(gz "$release/runtime-dev/runtime.js")" "$(gz "$release/runtime-release/runtime.js")" >>"$sizes"
rm -rf "$release/runtime-dev" "$release/runtime-release"

# Real error messages, shown on the site. These files are meant to fail.
mkdir -p "$out/errors"
for src in "$here"/spidder/errors/*.py; do
  name="$(basename "$src" .py)"
  # Report paths relative to the demo folder, as a user would see them.
  if (cd "$here/spidder/errors" && "$repo/target/debug/spidderc" "$name.py" --out-dir /tmp/spidder-ui-should-not-exist) \
      >/dev/null 2>"$out/errors/$name.txt"; then
    echo "error: spidder/errors/$name.py compiled, but it is meant to fail" >&2
    exit 1
  fi
done

# Mistakes that span files: each folder is a small project whose entry file is app.py.
mkdir -p "$out/errors/imports"
for dir in "$here"/spidder/errors/imports/*/; do
  name="$(basename "$dir")"
  if (cd "$dir" && "$repo/target/debug/spidderc" app.py --out-dir /tmp/spidder-ui-should-not-exist) \
      >/dev/null 2>"$out/errors/imports/$name.txt"; then
    echo "error: spidder/errors/imports/$name compiled, but it is meant to fail" >&2
    exit 1
  fi
done
rm -rf /tmp/spidder-ui-should-not-exist

# What `spidder build` prints for a real project, and the page it writes.
build="$out/learn/build"
rm -rf "$build"
mkdir -p "$build"
scratch="$(mktemp -d)"
cp -r "$here/spidder/learn/tracker/." "$scratch/"
(cd "$scratch" && "$repo/target/debug/spidder" build app.py) >"$build/tracker.txt"
# The page the chapter reads whole is built with --no-inline, which keeps styles.css and app.js apart: as built above,
# a page this small holds them both (from 0.20.7), and would be mostly minified CSS and code.
(cd "$scratch" && "$repo/target/debug/spidder" build app.py --no-inline --out-dir apart >/dev/null)
cp "$scratch/apart/index.html" "$build/index.html.txt"
rm -rf "$scratch"

# The pages chapter's apps, each built as a site in a folder of its own, the way `spidder build --base` makes one. They
# run in iframes: a Router takes over the clicks and the address of the page it is in, so it can't share one with the
# docs. This site has no rewrite rule, so a frame opens frame.html#/path. Its first script, which is the site's and not
# spidder's, puts /live/learn/<app>/path in the address bar before the app reads it, as a host's rewrite would, and
# tells the page around the frame about every change of address.
for app in pages_first pages_hello pages pages_errors pages_url; do
  dir="$out/learn/$app"
  rm -rf "$dir"
  scratch="$(mktemp -d)"
  cp "$here/spidder/learn/$app.py" "$scratch/"
  (cd "$scratch" && "$repo/target/debug/spidder" build "$app.py" --base "/live/learn/$app/" --host cloudflare) \
    >"$build/$app.txt"
  # The page shown in the chapter, with its files apart, as above. The demo itself is the build as it is.
  (cd "$scratch" && "$repo/target/debug/spidder" build "$app.py" --base "/live/learn/$app/" --host cloudflare \
    --no-inline --out-dir apart >/dev/null)
  cp "$scratch/apart/index.html" "$build/$app-index.html.txt"
  cp -r "$scratch/dist" "$dir"
  # The list of the files the build wrote, for the next build to remove: this folder is made anew each time.
  rm -f "$dir/.spidder-files"
  rm -rf "$scratch"
  python3 - "$dir/index.html" "$dir/frame.html" "/live/learn/$app" <<'PY'
import sys
page = open(sys.argv[1]).read()
glue = """<head>
    <script>
      (function () {
        var base = "BASE";
        history.replaceState(null, "", base + (location.hash.slice(1) || "/"));
        function tell(kind, state) {
          var at = location.pathname.slice(base.length) + location.search + location.hash;
          parent.dispatchEvent(new CustomEvent("pages-frame", { detail: { base: base, kind: kind, key: state && state.spidder, at: at } }));
        }
        var push = history.pushState, replace = history.replaceState;
        history.pushState = function (state) { push.apply(history, arguments); tell("push", state); };
        history.replaceState = function (state) { replace.apply(history, arguments); tell("replace", state); };
        addEventListener("popstate", function (event) { tell("pop", event.state); });
        tell("load", null);
      })();
    </script>""".replace("BASE", sys.argv[3])
assert page.count("<head>") == 1
open(sys.argv[2], "w").write(page.replace("<head>", glue))
PY
done

# The testing chapter's tests, as `spidder test` prints them. They run in a browser on this machine: Chrome, Chromium,
# Edge or Firefox, or the program SPIDDER_BROWSER names. Each test file imports the chapter's components from beside
# it, so they are put together in a scratch folder. test_mistakes.py fails on purpose, one test at a time.
testing="$out/learn/testing"
rm -rf "$testing"
mkdir -p "$testing"
scratch="$(mktemp -d)"
cp "$here/spidder/learn/counter.py" "$here/spidder/learn/sending.py" "$here/spidder/learn/todos.py" \
  "$here"/spidder/learn/testing/*.py "$scratch/"
run_tests() {
  local name="$1" want="$2" got=0
  shift 2
  (cd "$scratch" && "$repo/target/debug/spidder" test "$@") >"$testing/$name.txt" 2>&1 || got=$?
  if [[ $got -ne $want ]]; then
    echo "error: spidder test $* exited with $got, not $want:" >&2
    cat "$testing/$name.txt" >&2
    exit 1
  fi
}
run_tests counter 0 test_counter.py
run_tests all 0 test_counter.py test_todos.py
for mistake in off_by_one too_many placeholder no_mock; do
  run_tests "$mistake" 1 test_mistakes.py -k "$mistake"
done
# A test compiles too: the chapter shows one.
"$repo/target/debug/spidderc" "$scratch/test_counter.py" --out-dir "$scratch/compiled" >/dev/null
cp "$scratch/compiled/test_counter.js" "$testing/"
rm -rf "$scratch"

# The "Testing your app" chapter: the habit tracker's tests, run as the chapter runs them. Its mistakes run
# against the habit tracker as the project chapter built it, before the chapter gave each Done button a name.
testing_app="$out/learn/testing-app"
rm -rf "$testing_app"
mkdir -p "$testing_app"
scratch="$(mktemp -d)"
mkdir -p "$scratch/app" "$scratch/before"
cp "$here"/spidder/learn/testing-app/*.py "$scratch/app/"
cp "$here/spidder/learn/habits.py" "$here"/spidder/learn/testing-app/mistakes/*.py "$scratch/before/"
run_app_tests() {
  local folder="$1" name="$2" want="$3" got=0
  shift 3
  (cd "$scratch/$folder" && "$repo/target/debug/spidder" test "$@") >"$testing_app/$name.txt" 2>&1 || got=$?
  if [[ $got -ne $want ]]; then
    echo "error: spidder test $* exited with $got, not $want:" >&2
    cat "$testing_app/$name.txt" >&2
    exit 1
  fi
}
run_app_tests before done_buttons 1 test_mistakes.py
run_app_tests before a_list 2 test_a_list.py
run_app_tests app first 0 test_habits.py -k shows_todays_habits
run_app_tests app habits 0 test_habits.py
run_app_tests app row 0 test_habit_row.py
run_app_tests app streak 0 -k streak
run_app_tests app all 0
rm -rf "$scratch"

# The streaming chapter's tests, run as the chapter runs them: beside the assistant they test.
streaming="$out/learn/streaming"
rm -rf "$streaming"
mkdir -p "$streaming"
scratch="$(mktemp -d)"
cp "$here/spidder/learn/assistant.py" "$here/spidder/learn/streaming/test_assistant.py" "$scratch/"
if ! (cd "$scratch" && "$repo/target/debug/spidder" test) >"$streaming/test.txt" 2>&1; then
  echo "error: the tests of spidder/learn/streaming failed:" >&2
  cat "$streaming/test.txt" >&2
  exit 1
fi
rm -rf "$scratch"

# What `spidder deploy` prints, for the deploy chapter. A bare repository in a folder stands in for GitHub: git's
# url.<folder>.insteadOf sends the push there, while spidder reads the remote's address as written,
# https://github.com/you/notes.git. git's "To" line names the folder it really pushed to, so the transcript names the
# address it stands in for. Fixed names and dates make the same commits, and the same transcripts, on every run.
deploy="$out/learn/deploy"
rm -rf "$deploy"
mkdir -p "$deploy"
scratch="$(mktemp -d)"
git init --quiet --bare "$scratch/github/notes.git"
mkdir "$scratch/notes"
cp "$here/spidder/learn/counter.py" "$scratch/notes/app.py"
printf 'dist/\n' >"$scratch/notes/.gitignore"
(
  cd "$scratch/notes"
  export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
  export GIT_AUTHOR_NAME=You GIT_AUTHOR_EMAIL=you@example.com GIT_COMMITTER_NAME=You GIT_COMMITTER_EMAIL=you@example.com
  export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
  git init --quiet -b main
  git remote add origin https://github.com/you/notes.git
  git config "url.$scratch/github/.insteadOf" https://github.com/you/
  git add app.py .gitignore
  git commit --quiet -m "A counter"
  run() { "$repo/target/debug/spidder" deploy "$@" 2>&1 | sed "s|$scratch/github/notes.git|https://github.com/you/notes.git|"; }
  run --dry-run >"$deploy/dry-run.txt"
  run >"$deploy/first.txt"
  run >"$deploy/unchanged.txt"
  sed 's/"Click me"/"Press me"/' app.py >app.py.new && mv app.py.new app.py
  git commit --quiet -am "Say press"
  export GIT_COMMITTER_DATE="2026-01-05T11:00:00Z"
  run >"$deploy/changed.txt"
  git ls-tree -r --name-only gh-pages >"$deploy/branch.txt"
  git log --format='%h %s' gh-pages >"$deploy/log.txt"
  # Each other host's command, without the build's lines before it.
  for host in netlify vercel cloudflare surge; do
    printf '$ spidder deploy --host %s --dry-run\n' "$host"
    run --host "$host" --dry-run | tail -n 1
  done >"$deploy/hosts.txt"
  # The errors of the deploy chapter's mistakes, as deploy prints them: a remote that isn't GitHub, and a host's
  # tool that isn't installed (found on no PATH).
  git remote set-url origin https://gitlab.com/you/notes.git
  { "$repo/target/debug/spidder" deploy --dry-run 2>&1 >/dev/null || true; } >"$deploy/not-github.txt"
  { PATH="$scratch/nowhere" "$repo/target/debug/spidder" deploy --host netlify 2>&1 >/dev/null || true; } \
    >"$deploy/not-installed.txt"
)
# A folder that isn't in a git repository, shown as the reader's own.
mkdir -p "$scratch/loose/notes"
cp "$here/spidder/learn/counter.py" "$scratch/loose/notes/app.py"
{ (cd "$scratch/loose/notes" && "$repo/target/debug/spidder" deploy --dry-run 2>&1 >/dev/null) || true; } \
  | sed "s|$scratch/loose|/home/you|" >"$deploy/not-git.txt"
rm -rf "$scratch"
for name in not-github not-installed not-git; do
  if ! grep -q "^error:" "$deploy/$name.txt"; then
    echo "error: spidder deploy gave no error for $name; see $deploy/$name.txt" >&2
    exit 1
  fi
done
if ! grep -q "^Pushed dist/" "$deploy/changed.txt" || ! grep -q "^Nothing changed" "$deploy/unchanged.txt"; then
  echo "error: spidder deploy did not push as expected; see $deploy" >&2
  exit 1
fi

# The guides: an app for each, and what spidder prints for them. The lunch vote's page is built beside its FastAPI
# backend, as the guide does; the bill splitter is deployed to a bare repository that stands in for GitHub, as above.
guides="$out/guides"
rm -rf "$guides"
mkdir -p "$guides"
scratch="$(mktemp -d)"
cp -r "$here/spidder/guides/." "$scratch/"
mkdir "$scratch/named"                         # one folder of compiled pages, which share one runtime.js
for entry in lunch/web bill words counter; do
  cp "$scratch/$entry/app.py" "$scratch/named/${entry%%/*}.py"
  spidderc "$scratch/named/${entry%%/*}.py" --out-dir "$guides" >/dev/null
done
(cd "$scratch/lunch/web" && "$repo/target/debug/spidder" build) >"$guides/lunch-build.txt"
(cd "$scratch/counter" && "$repo/target/debug/spidder" build) >/dev/null
gz "$scratch/counter/dist/app.js" >"$guides/counter-size.txt"
if (cd "$scratch/numpy" && "$repo/target/debug/spidder" check app.py) >"$guides/numpy.txt" 2>&1; then
  echo "error: spidder/guides/numpy/app.py passed spidder check, but it is meant to fail" >&2
  exit 1
fi
git init --quiet --bare "$scratch/github/bill.git"
(
  cd "$scratch/bill"
  export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
  export GIT_AUTHOR_NAME=You GIT_AUTHOR_EMAIL=you@example.com GIT_COMMITTER_NAME=You GIT_COMMITTER_EMAIL=you@example.com
  export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
  printf 'dist/\n' >.gitignore
  git init --quiet -b main
  git remote add origin https://github.com/you/bill.git
  git config "url.$scratch/github/.insteadOf" https://github.com/you/
  git add app.py .gitignore
  git commit --quiet -m "Split the bill"
  "$repo/target/debug/spidder" deploy 2>&1 | sed "s|$scratch/github/bill.git|https://github.com/you/bill.git|"
) >"$guides/bill-deploy.txt"
rm -rf "$scratch"
if ! grep -q "^Pushed dist/" "$guides/bill-deploy.txt"; then
  echo "error: spidder deploy did not push the guide's app; see $guides/bill-deploy.txt" >&2
  exit 1
fi

# The warning `spidder build` gives for a class name put together from pieces.
scratch="$(mktemp -d)"
(cd "$here/spidder/warnings" && "$repo/target/debug/spidder" build status.py --no-css --out-dir "$scratch") \
  >/dev/null 2>"$build/warning.txt"
rm -rf "$scratch"
if ! grep -q "^warning:" "$build/warning.txt"; then
  echo "error: spidder/warnings/status.py gave no warning" >&2
  exit 1
fi

# The examples page's full apps: the compiler repo's examples/, copied in as they are, so the site
# shows exactly what the repo has. Edit them there, not here. Each one is compiled with the files it
# imports, and its release bundle is measured.
examples=(dashboard team gallery projects uploads)
src="$repo/examples"
dest="$here/spidder/examples"
rm -rf "$dest" "$out/examples"
mkdir -p "$dest/widgets" "$out/examples"
for name in "${examples[@]}"; do cp "$src/$name.py" "$dest/"; done
cp "$src/parts.py" "$dest/"                    # dashboard.py imports it
cp "$src/widgets/stat.py" "$dest/widgets/"     # and this
mkdir -p "$dest/api"
cp "$src/api/photo_server.py" "$dest/api/"     # uploads.py sends to it; the site's stand-in server plays it
# team.py fetches /team.json and /team/<id>.json, which spidder dev serves from examples/public/.
# The site serves them from its own public/ at the same paths.
rm -rf "$here/public/team"
cp -r "$src/public/team" "$src/public/team.json" "$here/public/"
sizes="$out/examples/sizes.json"
echo "{" >"$sizes"
first=1
for name in "${examples[@]}"; do
  spidderc "$dest/$name.py" --out-dir "$out/examples" >/dev/null
  scratch="$(mktemp -d)"
  spidderc "$dest/$name.py" --release --out-dir "$scratch" >/dev/null
  [[ $first -eq 1 ]] || echo "," >>"$sizes"
  first=0
  printf '  "%s": %s' "$name" "$(gz "$scratch/$name.js")" >>"$sizes"
  rm -rf "$scratch"
done
printf '\n}\n' >>"$sizes"

# The changelog page shows the compiler repo's CHANGELOG.md, copied in as it is.
cp "$repo/CHANGELOG.md" "$here/spidder/CHANGELOG.md"

# The examples page's practice apps, written for the site in spidder/practice/. books.py fetches
# /practice/books.json and /practice/books/<id>.json, which are in public/practice/.
practice="$here/spidder/practice"
rm -rf "$out/practice"
mkdir -p "$out/practice"
sizes="$out/practice/sizes.json"
echo "{" >"$sizes"
first=1
for src in "$practice"/*.py; do
  name="$(basename "$src" .py)"
  spidderc "$src" --out-dir "$out/practice" >/dev/null
  scratch="$(mktemp -d)"
  spidderc "$src" --release --out-dir "$scratch" >/dev/null
  [[ $first -eq 1 ]] || echo "," >>"$sizes"
  first=0
  printf '  "%s": %s' "$name" "$(gz "$scratch/$name.js")" >>"$sizes"
  rm -rf "$scratch"
done
printf '\n}\n' >>"$sizes"

# The cookbook: one folder per recipe in spidder/cookbook/, each an app.py with its tests beside it, and
# mistakes/ holding versions of it that are meant to fail. Each recipe is built the way an app is shipped,
# with `spidder build`, into public/live/cookbook/<recipe>/app/: the page shows it in a frame, so it runs
# with its own styles and at a phone's width as well as a desktop's. Beside it go its tests' output, the
# errors its mistakes give, a picture of it for the cookbook's front page, and the size of what it sends, in
# size.json: a file of its own, so recipes added side by side don't change the same file.
cookbook="$out/cookbook"
rm -rf "$cookbook"
mkdir -p "$cookbook"
for dir in "$here"/spidder/cookbook/*/; do
  id="$(basename "$dir")"
  dest="$cookbook/$id"
  mkdir -p "$dest"
  scratch="$(mktemp -d)"
  cp "$dir"/*.py "$scratch/"
  # A recipe with types from its server: api.py must be what the server's saved description gives.
  if [[ -f "$dir/openapi.json" ]]; then
    (cd "$dir" && "$repo/target/debug/spidder" api openapi.json --out api.py --check) >/dev/null
  fi
  # A recipe with a Router is built as a site in a folder of its own, as the pages chapter's apps are, since a
  # Router reads the address of the page it is in. The cookbook frames its frame.html, made below.
  base=""
  if grep -q "Router(" "$dir/app.py"; then base="/live/cookbook/$id/app"; fi
  (cd "$scratch" && "$repo/target/debug/spidder" build app.py --out-dir "$dest/app" ${base:+--base "$base/"}) >/dev/null
  # The list of the files the build wrote, for the next build to remove: this folder is made anew each time. And
  # the 404.html a Router app gets for GitHub Pages: the frame opens frame.html, so this site has no use for it.
  rm -f "$dest/app/.spidder-files" "$dest/app/404.html"
  # A recipe that talks to a server answers from a stand-in in its own page, written in standin.js to do what
  # its server.py does. It goes first, so it is in place before the app's first request.
  if [[ -f "$dir/standin.js" ]]; then
    cat "$here/spidder/cookbook/_standin.js" "$dir/standin.js" >"$dest/app/standin.js"
  fi
  cp "$dir/app.py" "$dest/app.py"              # the page's Download button
  # The page's title is the first line of the recipe's docstring. The recipe sits in the middle of a
  # plain page, as the cookbook shows it; an app of your own lays out its own page.
  python3 - "$dir/app.py" "$dest/app/index.html" "$base" <<'PY'
import ast, os, sys
doc = ast.get_docstring(ast.parse(open(sys.argv[1]).read()))
if not doc:
    sys.exit(f"error: {sys.argv[1]} needs a docstring; its first line is the recipe's title")
title = doc.splitlines()[0].rstrip(".")
page = open(sys.argv[2]).read()
# One column as wide as the page, so a recipe that is w-full max-w-md takes the width it has and no more. A Router
# recipe is a whole app, with its own sidebar or header: it fills the frame, edge to edge. Every recipe is set in
# Geist, the site's own typeface (public/fonts, with its licence); an app of your own uses the system's, or yours.
font = ('@font-face{font-family:Geist;src:url(/fonts/geist-latin.woff2) format("woff2");font-weight:100 900;'
        'font-display:swap}:root{--font-sans:Geist,ui-sans-serif,system-ui,sans-serif;'
        '--default-font-family:var(--font-sans)}')
if sys.argv[3]:
    style = (f"<style>{font}body{{margin:0;min-height:100dvh}}html[data-theme=dark] body{{background:#09090b}}"
             "#app{min-height:100dvh;display:flex}</style>")
else:
    style = (f"<style>{font}body{{margin:0;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);"
             "place-items:center;padding:24px;box-sizing:border-box;background:#fafafa}"
             "html[data-theme=dark] body{background:#09090b}"
             "#app{width:100%;display:flex;justify-content:center}</style>")
start, end = page.index("<title>"), page.index("</title>") + len("</title>")
page = page[:start] + f"<title>{title} · spidder cookbook</title>\n    {style}" + page[end:]
# In the cookbook's frame, the recipe shows the theme the site's previews are switched to (lib/preview-theme.ts), from
# its first paint: this line, the site's, comes right after spidder's head script and calls the __spidderTheme it
# makes, which also keeps it for the recipe: opened in a tab of its own, it starts in the theme it was last shown in.
hook = page.index("window.__spidderTheme")
after = page.index("</script>", hook) + len("</script>")
page = (page[:after] + '\n    <script>try{if(parent!==window)__spidderTheme(localStorage.getItem("spidder-site-preview-theme")'
        '==="dark"?"dark":"light")}catch(e){}</script>' + page[after:])
# The stand-in is named from the site's root: a Router app's frame puts the app's path in the address before
# this script loads, and a relative ./standin.js would then be looked for under it, as at /products/standin.js.
if os.path.exists(os.path.join(os.path.dirname(sys.argv[2]), "standin.js")):
    recipe = os.path.basename(os.path.dirname(os.path.dirname(sys.argv[2])))
    page = page.replace("</head>", f'  <script src="/live/cookbook/{recipe}/app/standin.js"></script>\n  </head>', 1)
open(sys.argv[2], "w").write(page)
# A Router app opens at frame.html#/path. Its first script, the site's and not spidder's, puts BASE/path in the
# address before the app reads it, as a host's rewrite would, and tells the page around the frame about every
# change of address, so the cookbook can show an address bar with Back and Forward.
if sys.argv[3]:
    glue = """<head>
    <script>
      (function () {
        var base = "BASE";
        history.replaceState(null, "", base + (location.hash.slice(1) || "/"));
        function tell(kind, state) {
          if (parent === window) return;
          var at = location.pathname.slice(base.length) + location.search + location.hash;
          parent.postMessage({ routerAt: { kind: kind, key: (state && state.spidder) || null, at: at } }, location.origin);
        }
        var push = history.pushState, replace = history.replaceState;
        history.pushState = function (state) { push.apply(history, arguments); tell("push", state); };
        history.replaceState = function (state) { replace.apply(history, arguments); tell("replace", state); };
        addEventListener("popstate", function (event) { tell("pop", event.state); });
        tell("load", null);
      })();
    </script>""".replace("BASE", sys.argv[3])
    assert page.count("<head>") == 1
    open(os.path.join(os.path.dirname(sys.argv[2]), "frame.html"), "w").write(page.replace("<head>", glue))
PY
  printf '{ "js": %s, "css": %s }\n' "$(gz "$dest/app/app.js")" "$(gz "$dest/app/styles.css")" >"$dest/size.json"
  # Its tests, as `spidder test` prints them. They must pass.
  if ! (cd "$scratch" && "$repo/target/debug/spidder" test) >"$dest/test.txt" 2>&1; then
    echo "error: the tests of spidder/cookbook/$id failed:" >&2
    cat "$dest/test.txt" >&2
    exit 1
  fi
  rm -rf "$scratch"
  # Its mistakes, and the error each one gives.
  if [[ -d "$dir/mistakes" ]]; then
    mkdir -p "$dest/mistakes"
    for src in "$dir"/mistakes/*.py; do
      name="$(basename "$src" .py)"
      scratch="$(mktemp -d)"
      # Beside the recipe's own files, so a mistake can import them as app.py does.
      mkdir "$scratch/src"
      cp "$dir"/*.py "$src" "$scratch/src/"
      if (cd "$scratch/src" && "$repo/target/debug/spidderc" "$name.py" --out-dir "$scratch/out") \
          >/dev/null 2>"$dest/mistakes/$name.txt"; then
        echo "error: spidder/cookbook/$id/mistakes/$name.py compiled, but it is meant to fail" >&2
        exit 1
      fi
      rm -rf "$scratch"
    done
  fi
done

# A picture of each recipe for the cookbook's front page, taken in a browser from a server on this machine: the
# page loads its code as a module, which a browser won't do from a file. SPIDDER_BROWSER names the browser, as for
# `spidder test`; it must be Chrome, Chromium or Edge, which can take a picture from the command line.
browser="${SPIDDER_BROWSER:-$(command -v google-chrome || command -v chromium || command -v chromium-browser || command -v microsoft-edge || true)}"
if [[ -z "$browser" ]]; then
  echo "error: no Chrome, Chromium or Edge for the cookbook's pictures; set SPIDDER_BROWSER" >&2
  exit 1
fi
port_file="$(mktemp)"
python3 - "$here/public" "$port_file" <<'PY' &
import functools, http.server, sys
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=sys.argv[1]))
open(sys.argv[2], "w").write(str(server.server_address[1]))
server.serve_forever()
PY
server=$!
for _ in $(seq 50); do [[ -s "$port_file" ]] && break; python3 -c "import time; time.sleep(0.1)"; done
port="$(cat "$port_file")"
profile="$(mktemp -d)"
for dir in "$here"/spidder/cookbook/*/; do
  id="$(basename "$dir")"
  # Served from public/, so a recipe built with --base finds its files where the site has them.
  url="http://127.0.0.1:$port/live/cookbook/$id/app/index.html"
  [[ -f "$cookbook/$id/app/frame.html" ]] && url="http://127.0.0.1:$port/live/cookbook/$id/app/frame.html#/"
  # 800 px wide: as close as the recipes allow (above the md breakpoint, so a recipe keeps its desktop layout),
  # at 1.8x, so the picture is 1440 by 1080 as before.
  "$browser" --headless=new --disable-gpu --no-first-run --user-data-dir="$profile" --hide-scrollbars \
    --window-size=800,600 --force-device-scale-factor=1.8 --virtual-time-budget=3000 \
    --screenshot="$cookbook/$id/thumbnail.png" "$url" >/dev/null 2>&1
  [[ -s "$cookbook/$id/thumbnail.png" ]] || { echo "error: no picture of spidder/cookbook/$id" >&2; kill "$server"; exit 1; }
done
kill "$server"
rm -rf "$profile" "$port_file"
