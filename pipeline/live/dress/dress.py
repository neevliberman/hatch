#!/usr/bin/env python3
"""Dress rehearsal of the nightly forecast: runs the steps in .github/workflows/live-forecast.yml themselves, in order,
on this machine, for days that haven't come yet. Nothing leaves it: GitHub is a bare repository in the work folder, `gh`
is a stub that writes down what it was asked, and the weather and sightings are last season's (sitecustomize.py).

  pip install pyyaml
  python3 pipeline/live/dress/dress.py --work /tmp/dress --real 2026 2027-03-01 2027-03-02 2027-03-03
  python3 pipeline/live/dress/dress.py --work /tmp/dress --real 2026 --down inat 2027-03-04       # a service is out
Each night builds on the one before, kept in the work folder. Add --keep-going to rehearse past a failed night.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
REPO = "neevliberman/hatch"
GH = """#!/usr/bin/env python3
import json, os, sys
from pathlib import Path
log = Path(os.environ["DRESS_GH"]); a = sys.argv[1:]
past = [json.loads(x) for x in log.read_text().splitlines()] if log.exists() else []
made = [x["args"] for x in past if x["args"][:2] == ["issue", "create"]]
with log.open("a") as f: f.write(json.dumps({"now": os.environ["HATCH_NOW"], "args": a}) + "\\n")
if a[:2] == ["issue", "list"]:
    want = a[a.index("--search") + 1].replace("in:title", "").strip(' "')
    hit = [k + 1 for k, m in enumerate(made) if want in m[m.index("--title") + 1]]
    if "--jq" in a: print(hit[0] if hit else "")
    else: print(json.dumps([{"number": n, "title": made[n - 1][made[n - 1].index("--title") + 1]} for n in hit]))
elif a[:2] == ["issue", "create"]: print(f"https://github.com/dress/rehearsal/issues/{len(made) + 1}")
"""


def expression(text, values, failed):
    """The few GitHub expressions the workflow uses."""
    text = re.sub(r"\b(steps|inputs|github|secrets|runner)\.([\w.]+)", lambda m: repr(values.get(m[0], "")), text)
    text = text.replace("&&", " and ").replace("||", " or ")
    return eval(text, {"always": lambda: True, "failure": lambda: failed, "success": lambda: not failed})  # noqa: S307


def night(now, work, real, down):
    """Runs one night. Returns [(step, "ok" | "failed" | "skipped", seconds)]."""
    if (work / "space").exists() and not (work / "github.git").exists():
        raise SystemExit(f"{work} already has a 'space' folder this tool did not make; pick an empty --work folder")
    shutil.rmtree(work / "space", ignore_errors=True)
    temp, space = work / "temp", work / "space"
    shutil.rmtree(temp, ignore_errors=True)
    temp.mkdir(parents=True)
    space.mkdir()
    files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    subprocess.run(["cp", "--parents", *[f for f in files if f and (ROOT / f).exists()], str(space)], cwd=ROOT, check=True)
    (work / "daymet").mkdir(exist_ok=True)
    (space / "notebooks" / "data").mkdir(exist_ok=True)
    (space / "notebooks" / "data" / "daymet").symlink_to(work / "daymet")
    tools = work / "tools"
    tools.mkdir(exist_ok=True)
    (tools / "gh").write_text(GH)
    (tools / "date").write_text('#!/bin/bash\nif [ "$1" = -u ]; then shift; fi\nexec /usr/bin/date -u -d "$HATCH_NOW" "$@"\n')
    (tools / "python3").write_text(f'#!/bin/bash\nexec {sys.executable} "$@"\n')
    for t in tools.iterdir():
        t.chmod(0o755)
    remote = work / "github.git"
    if not remote.exists():
        subprocess.run(["git", "init", "-q", "--bare", str(remote)], check=True)
    (work / "gitconfig").write_text("".join(
        f'[url "file://{remote}"]\n\tinsteadOf = {u}\n' for u in (f"https://github.com/{REPO}.git", f"https://x-access-token:stub@github.com/{REPO}.git")))
    base = {k: v for k, v in os.environ.items() if not k.startswith(("GIT_", "GH_", "GITHUB_"))} | {
        "GIT_CONFIG_GLOBAL": str(work / "gitconfig"), "PATH": f"{tools}:{os.environ['PATH']}", "PYTHONPATH": str(HERE),
        "HATCH_NOW": now, "HATCH_REAL_YEAR": str(real), "HATCH_CACHE": str(work / "cache"), "HATCH_DOWN": down,
        "RUNNER_TEMP": str(temp), "GITHUB_WORKSPACE": str(space), "GITHUB_REPOSITORY": REPO, "GITHUB_RUN_ID": "0",
        "GITHUB_SERVER_URL": "https://github.com", "DRESS_GH": str(work / "gh.jsonl")}
    subprocess.run("git init -q && git remote add origin https://github.com/" + REPO + ".git", shell=True, cwd=space, env=base, check=True)
    values = {"github.event_name": "schedule", "github.repository": REPO, "secrets.GITHUB_TOKEN": "stub"}

    def fill(s):
        return re.sub(r"\$\{\{(.*?)\}\}", lambda m: str(expression(m[1].strip(), values, failed)), str(s))
    job = yaml.safe_load((ROOT / ".github/workflows/live-forecast.yml").read_text())["jobs"]["build"]
    failed, done = False, []
    log = (work / f"{now[:10]}{'-' + down if down else ''}.log").open("w")
    for step in job["steps"]:
        name = step.get("name") or step.get("uses") or step["run"].split("\n")[0]
        cond = step.get("if", "True")
        if not re.search(r"\b(always|failure|success)\(\)", cond):
            cond = f"success() and ({cond})"
        if "uses" in step or step["run"].startswith("pip install") or not expression(cond, values, failed):
            done.append((name, "skipped", 0))
            continue
        out, t0 = temp / "output", time.time()
        out.write_text("")
        env = base | {k: fill(v) for k, v in step.get("env", {}).items()} | {"GITHUB_OUTPUT": str(out)}
        log.write(f"\n##### {name}\n")
        log.flush()
        code = subprocess.run(["bash", "-e", "-c", fill(step["run"])], cwd=space, env=env, stdout=log, stderr=subprocess.STDOUT).returncode
        for line in out.read_text().splitlines():
            k, v = line.split("=", 1)
            values[f"steps.{step.get('id')}.outputs.{k}"] = v
        done.append((name, "ok" if code == 0 else "failed", round(time.time() - t0)))
        failed = failed or (code != 0 and not step.get("continue-on-error"))
    return done


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("days", nargs="+", help="YYYY-MM-DD, or YYYY-MM-DDTHH:MM (UTC; default 19:00, when GitHub really starts it)")
    ap.add_argument("--work", type=Path, required=True)
    ap.add_argument("--real", type=int, required=True, help="the finished season that stands in")
    ap.add_argument("--down", default="", help="services that are out: acis, meteo, inat, stall (comma separated)")
    ap.add_argument("--keep-going", action="store_true")
    a = ap.parse_args()
    a.work = a.work.resolve()
    a.work.mkdir(parents=True, exist_ok=True)
    bad = 0
    for d in a.days:
        steps = night(d if "T" in d else f"{d}T19:00", a.work, a.real, a.down)
        broken = [n for n, s, _ in steps if s == "failed"]
        bad += bool(broken)
        print(f"{d}: {'FAILED at ' + ', '.join(broken) if broken else 'ok'}   "
              + ", ".join(f"{n} {t}s" for n, s, t in steps if s != "skipped"), flush=True)
        if broken and not a.keep_going:
            break
    return int(bad > 0)


if __name__ == "__main__":
    sys.exit(main())
