#!/usr/bin/env python3
"""
Automated codemod that swaps `EMERGENT_LLM_KEY` (Emergent-only) for
direct Anthropic SDK calls (`ANTHROPIC_API_KEY`). Run this once after
moving the codebase outside the Emergent platform.

USAGE:
  cd /path/to/repo
  python3 scripts/swap_to_anthropic.py            # dry-run (shows diff)
  python3 scripts/swap_to_anthropic.py --apply    # actually writes changes
  python3 scripts/swap_to_anthropic.py --revert   # restores .bak files

WHAT IT DOES:
  · Replaces `os.environ.get("EMERGENT_LLM_KEY")` → `os.environ.get("ANTHROPIC_API_KEY")`
  · Replaces `from emergentintegrations.llm.chat import LlmChat, UserMessage`
            → `from anthropic import AsyncAnthropic` + adapter shim
  · Adds a minimal `LlmChat` / `UserMessage` compatibility shim at the top
    of any file that imports from `emergentintegrations` so call sites
    don't need to be rewritten one-by-one.
  · Backs up each modified file as `<file>.bak` before writing.

TARGETED FILES (auto-discovered):
  backend/routers/cerebro.py
  backend/routers/cerebro_news.py
  (any other file containing 'EMERGENT_LLM_KEY' or 'emergentintegrations')
"""
from __future__ import annotations

import argparse
import os
import pathlib
import re
import shutil
import sys

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
BACKEND = REPO_ROOT / "backend"

SHIM = '''
# ── Auto-injected by scripts/swap_to_anthropic.py ──────────────────
# Compatibility shim: keeps `LlmChat(api_key=...).with_model(...).send_message(UserMessage(text=...))`
# call sites working using the direct Anthropic SDK. Drop this whole
# block once you refactor cerebro.py / cerebro_news.py to call
# `AsyncAnthropic` directly.
from dataclasses import dataclass
from anthropic import AsyncAnthropic


@dataclass
class UserMessage:
    text: str


class LlmChat:
    """Thin shim that mirrors emergentintegrations.LlmChat surface."""
    def __init__(self, api_key: str, session_id: str = "", system_message: str = ""):
        self._client = AsyncAnthropic(api_key=api_key)
        self._system = system_message
        self._session_id = session_id
        # Default to Sonnet 4.5; .with_model overrides.
        self._model = "claude-sonnet-4-5-20250409"
        self._max_tokens = 2048
        self._history: list[dict] = []

    def with_model(self, provider: str, model_name: str) -> "LlmChat":
        # Accept legacy aliases.
        m = model_name.lower().strip()
        if "sonnet-4-6" in m:
            self._model = "claude-sonnet-4-5-20250409"  # latest GA Sonnet 4.5
        elif "sonnet-4-5" in m or "sonnet-4-5" in m or "sonnet" in m:
            self._model = "claude-sonnet-4-5-20250409"
        elif "opus" in m:
            self._model = "claude-opus-4-5-20251030"
        elif "haiku" in m:
            self._model = "claude-haiku-4-5-20250930"
        elif model_name:
            self._model = model_name
        return self

    def with_max_tokens(self, n: int) -> "LlmChat":
        self._max_tokens = int(n)
        return self

    async def send_message(self, msg: UserMessage) -> str:
        text = msg.text if isinstance(msg, UserMessage) else str(msg)
        self._history.append({"role": "user", "content": text})
        resp = await self._client.messages.create(
            model=self._model,
            max_tokens=self._max_tokens,
            system=self._system or None,
            messages=self._history,
        )
        # Anthropic SDK returns a list of content blocks
        out = ""
        for block in resp.content:
            if getattr(block, "type", None) == "text":
                out += block.text
        self._history.append({"role": "assistant", "content": out})
        return out
# ── End auto-injected shim ─────────────────────────────────────────


'''

# ── Substitutions (compiled top → bottom). Tuple of (pattern, replacement). ──
REPLACEMENTS: list[tuple[str, str]] = [
    (r'os\.environ\.get\(\s*[\'"]EMERGENT_LLM_KEY[\'"]\s*\)',
     'os.environ.get("ANTHROPIC_API_KEY")'),
    (r'os\.environ\[\s*[\'"]EMERGENT_LLM_KEY[\'"]\s*\]',
     'os.environ["ANTHROPIC_API_KEY"]'),
    (r'EMERGENT_LLM_KEY not configured',
     'ANTHROPIC_API_KEY not configured'),
    # Replace bare import with empty marker line we can detect for shim injection
    (r'from\s+emergentintegrations\.llm\.chat\s+import\s+LlmChat\s*,\s*UserMessage\s*(?:#.*)?',
     '# (shim injected above replaces emergentintegrations.llm.chat)'),
    (r'from\s+emergentintegrations\.llm\.chat\s+import\s+UserMessage\s*,\s*LlmChat\s*(?:#.*)?',
     '# (shim injected above replaces emergentintegrations.llm.chat)'),
    (r'from\s+emergentintegrations\.llm\.chat\s+import\s+[^\n]+',
     '# (shim injected above replaces emergentintegrations.llm.chat)'),
    (r'from\s+emergentintegrations[^\n]+',
     '# (emergentintegrations import auto-stripped)'),
]


def find_targets():
    out = []
    for p in BACKEND.rglob("*.py"):
        if "/__pycache__/" in str(p) or p.name.endswith(".bak"):
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        if "EMERGENT_LLM_KEY" in text or "emergentintegrations" in text:
            out.append(p)
    return out


def patch_text(text: str) -> tuple[str, bool]:
    new = text
    changed = False
    for pat, rep in REPLACEMENTS:
        new2, n = re.subn(pat, rep, new)
        if n:
            changed = True
            new = new2
    # Inject the shim immediately after the module docstring + first import
    # block if we see any sign the file uses LlmChat/UserMessage
    needs_shim = ("LlmChat" in new) and ("AsyncAnthropic" not in new)
    if needs_shim:
        # Insert after the last `from ... import ...` line in the top 60 lines
        lines = new.splitlines(keepends=True)
        insert_at = 0
        for i, ln in enumerate(lines[:60]):
            if ln.startswith(("import ", "from ")):
                insert_at = i + 1
        lines.insert(insert_at, SHIM)
        new = "".join(lines)
        changed = True
    return new, changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="Write changes (otherwise dry-run)")
    ap.add_argument("--revert", action="store_true", help="Restore .bak backups")
    args = ap.parse_args()

    if args.revert:
        restored = 0
        for bak in BACKEND.rglob("*.py.bak"):
            target = bak.with_suffix("")  # strips ".bak"
            shutil.copyfile(bak, target)
            bak.unlink()
            restored += 1
            print(f"↩  restored {target}")
        print(f"\n✓ reverted {restored} file(s).")
        return 0

    targets = find_targets()
    if not targets:
        print("Nothing to do — no files reference EMERGENT_LLM_KEY or emergentintegrations.")
        return 0

    print(f"Found {len(targets)} target file(s):\n")
    total_changed = 0
    for p in targets:
        text = p.read_text(encoding="utf-8", errors="ignore")
        new, changed = patch_text(text)
        if not changed:
            print(f"  · {p.relative_to(REPO_ROOT)}  (no changes needed)")
            continue
        print(f"  ✎ {p.relative_to(REPO_ROOT)}  (will modify)")
        if args.apply:
            shutil.copyfile(p, p.with_suffix(p.suffix + ".bak"))
            p.write_text(new, encoding="utf-8")
            total_changed += 1

    if not args.apply:
        print(f"\nDry-run complete. {len([1 for p in targets if patch_text(p.read_text())[1]])} file(s) would change.")
        print("Run again with --apply to write changes. .bak backups will be created.")
    else:
        print(f"\n✓ Applied changes to {total_changed} file(s). .bak backups written next to each.")
        print(f"  Next: pip install anthropic && pip freeze > backend/requirements.txt")
        print(f"  Then set ANTHROPIC_API_KEY in your host's env vars and restart the service.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
