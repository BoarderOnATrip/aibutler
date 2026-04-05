#!/usr/bin/env python3
"""
aiButler Life-Data Tools — deep macOS/iOS life integration.

Read-only by default. All write operations require explicit approval.

Capabilities:
  - Calendar events (via AppleScript → Calendar.app)
  - Contacts search (via AppleScript → Contacts.app)
  - Recent photos metadata (via mdls)
  - Reminders (via AppleScript → Reminders.app)
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path


# ──────────────────────────────────────────────────────────────────────────────
# Calendar
# ──────────────────────────────────────────────────────────────────────────────

def calendar_list_events(days: int = 7) -> dict:
    """List upcoming calendar events using AppleScript."""
    script = f"""
    tell application "Calendar"
        set eventList to {{}}
        set endDate to (current date) + ({days} * days)
        repeat with aCal in calendars
            set calEvents to (every event of aCal whose start date >= (current date) and start date <= endDate)
            repeat with e in calEvents
                set eventList to eventList & {{{{summary: (summary of e), startDate: ((start date of e) as string), calName: (name of aCal)}}}}
            end repeat
        end repeat
        return eventList
    end tell
    """
    try:
        result = subprocess.run(
            ["osascript", "-e", script],
            capture_output=True, text=True, timeout=15,
        )
        if result.returncode != 0:
            return {"ok": False, "output": "", "error": result.stderr.strip()}
        lines = [l.strip() for l in result.stdout.strip().split(",") if l.strip()]
        return {"ok": True, "output": lines, "error": None}
    except subprocess.TimeoutExpired:
        return {"ok": False, "output": "", "error": "Calendar query timed out"}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


def calendar_create_event(title: str, start: str, duration_minutes: int = 60,
                           notes: str = "", calendar: str = "Calendar") -> dict:
    """Create a calendar event. Requires explicit approval (write operation)."""
    script = f"""
    tell application "Calendar"
        tell calendar "{calendar}"
            make new event with properties {{summary:"{title}", start date:(date "{start}"), end date:(date "{start}") + {duration_minutes * 60} seconds, description:"{notes}"}}
        end tell
    end tell
    """
    try:
        result = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return {"ok": False, "output": "", "error": result.stderr.strip()}
        return {"ok": True, "output": f"Event '{title}' created", "error": None}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


# ──────────────────────────────────────────────────────────────────────────────
# Contacts
# ──────────────────────────────────────────────────────────────────────────────

def contacts_search(query: str) -> dict:
    """Search contacts by name using AppleScript."""
    script = f"""
    tell application "Contacts"
        set matches to people whose name contains "{query}"
        set result to {{}}
        repeat with p in matches
            set pName to name of p
            set pPhone to ""
            if (count of phones of p) > 0 then
                set pPhone to value of item 1 of phones of p
            end if
            set pEmail to ""
            if (count of emails of p) > 0 then
                set pEmail to value of item 1 of emails of p
            end if
            set result to result & {{pName & " | " & pPhone & " | " & pEmail}}
        end repeat
        return result
    end tell
    """
    try:
        result = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return {"ok": False, "output": "", "error": result.stderr.strip()}
        lines = [l.strip() for l in result.stdout.strip().split(",") if l.strip()]
        return {"ok": True, "output": lines, "error": None}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


# ──────────────────────────────────────────────────────────────────────────────
# Photos
# ──────────────────────────────────────────────────────────────────────────────

def photos_recent(limit: int = 10) -> dict:
    """Get metadata of recent photos using mdls on the Photos library."""
    library = Path.home() / "Pictures" / "Photos Library.photoslibrary"
    if not library.exists():
        return {"ok": False, "output": "", "error": "Photos library not found"}
    try:
        result = subprocess.run(
            ["mdls", "-name", "kMDItemFSName", "-name", "kMDItemContentCreationDate", str(library)],
            capture_output=True, text=True, timeout=10,
        )
        return {"ok": True, "output": result.stdout.strip(), "error": None}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


# ──────────────────────────────────────────────────────────────────────────────
# Reminders
# ──────────────────────────────────────────────────────────────────────────────

def reminders_list(list_name: str = "Reminders") -> dict:
    """List incomplete reminders from a Reminders list."""
    script = f"""
    tell application "Reminders"
        set theList to list "{list_name}"
        set incompleteReminders to (reminders of theList whose completed is false)
        set result to {{}}
        repeat with r in incompleteReminders
            set result to result & {{name of r}}
        end repeat
        return result
    end tell
    """
    try:
        result = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return {"ok": False, "output": "", "error": result.stderr.strip()}
        items = [i.strip() for i in result.stdout.strip().split(",") if i.strip()]
        return {"ok": True, "output": items, "error": None}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


def reminders_add(title: str, list_name: str = "Reminders", due_date: str = "") -> dict:
    """Add a reminder. Requires explicit approval."""
    due_part = f", due date:(date \"{due_date}\")" if due_date else ""
    script = f"""
    tell application "Reminders"
        tell list "{list_name}"
            make new reminder with properties {{name:"{title}"{due_part}}}
        end tell
    end tell
    """
    try:
        result = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=10)
        if result.returncode != 0:
            return {"ok": False, "output": "", "error": result.stderr.strip()}
        return {"ok": True, "output": f"Reminder '{title}' added", "error": None}
    except Exception as e:
        return {"ok": False, "output": "", "error": str(e)}


# ──────────────────────────────────────────────────────────────────────────────
# Tool Registry
# ──────────────────────────────────────────────────────────────────────────────

TOOLS = {
    "calendar_list_events": {
        "fn": calendar_list_events,
        "description": "List upcoming calendar events from macOS Calendar.app.",
        "params": {"days": "int=7"},
    },
    "calendar_create_event": {
        "fn": calendar_create_event,
        "description": "Create a calendar event in macOS Calendar.app. Requires approval.",
        "params": {"title": "str", "start": "str (e.g. 'April 5, 2026 at 10:00 AM')", "duration_minutes": "int=60", "notes": "str=''", "calendar": "str='Calendar'"},
    },
    "contacts_search": {
        "fn": contacts_search,
        "description": "Search contacts by name in macOS Contacts.app.",
        "params": {"query": "str"},
    },
    "photos_recent": {
        "fn": photos_recent,
        "description": "Get metadata of recent photos from the Photos library.",
        "params": {"limit": "int=10"},
    },
    "reminders_list": {
        "fn": reminders_list,
        "description": "List incomplete reminders from a Reminders list.",
        "params": {"list_name": "str='Reminders'"},
    },
    "reminders_add": {
        "fn": reminders_add,
        "description": "Add a reminder to macOS Reminders.app. Requires approval.",
        "params": {"title": "str", "list_name": "str='Reminders'", "due_date": "str=''"},
    },
}
