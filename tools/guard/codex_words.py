#!/usr/bin/env python3
"""Codex UserPromptSubmit hook: adds the steps of a keyword in the user's message. Adds text only, never blocks."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
try:
    from agent_guard import code_word_steps
    steps = code_word_steps(json.load(sys.stdin).get('prompt'))
except Exception:
    steps = ''
print(json.dumps({'hookSpecificOutput': {'hookEventName': 'UserPromptSubmit', 'additionalContext': steps}}) if steps else '{}')
