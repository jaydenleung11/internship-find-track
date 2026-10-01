#!/usr/bin/env python3
"""
Read-only gateway to Jayden's Gmail for the daily scan.

The Multiple Email Accounts repo's gmail.py can also send, archive and trash, because its
tokens carry gmail.modify. This wrapper is the only way this project calls it, and it
refuses every subcommand except the four read-only ones. That is what makes it safe to
pre-approve in .claude/settings.json: the permission covers this file, not gmail.py.

    python tools/mail.py whoami professional
    python tools/mail.py linkedin-jobs professional --days 2 --out scans/raw/li.json
    python tools/mail.py search stern "from:joinhandshake.com newer_than:2d" --max 100
    python tools/mail.py read stern <thread_id>

--out paths are resolved to absolute Windows paths before handing over, so the Git Bash
/c/Users/... form can never make a pull look like it failed. Standard library only.
"""

import os
import subprocess
import sys

REPO = r"C:\Users\jayde\Desktop\Claude\Projects\Multiple Email Accounts"
PYTHON = os.path.join(REPO, ".venv", "Scripts", "python.exe")
GMAIL = os.path.join(REPO, "shared-tools", "email", "gmail.py")
ALLOWED = ("whoami", "search", "read", "linkedin-jobs")
ACCOUNTS = ("professional", "stern", "main")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    args = sys.argv[1:]
    if not args or args[0] not in ALLOWED:
        sys.exit("refused: only %s are allowed from this project" % ", ".join(ALLOWED))
    if len(args) < 2 or args[1] not in ACCOUNTS:
        sys.exit("refused: second argument must be one of %s" % ", ".join(ACCOUNTS))
    if "--out" in args:
        i = args.index("--out")
        if i + 1 >= len(args):
            sys.exit("refused: --out needs a path")
        out = os.path.abspath(os.path.join(ROOT, args[i + 1]))
        raw = os.path.join(ROOT, "scans", "raw")
        if not out.startswith(raw + os.sep):
            sys.exit("refused: --out must be inside scans/raw/ (gitignored, holds raw email)")
        os.makedirs(raw, exist_ok=True)
        args[i + 1] = out
    for path in (PYTHON, GMAIL):
        if not os.path.exists(path):
            sys.exit("error: %s not found — is the Multiple Email Accounts repo still there?" % path)
    sys.exit(subprocess.call([PYTHON, GMAIL] + args, cwd=ROOT))


if __name__ == "__main__":
    main()
