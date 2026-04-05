#!/usr/bin/env python3
"""
Small CLI for the open-source Butler runtime.
"""
from __future__ import annotations

import argparse
import json

from runtime.engine import ButlerRuntime


def _print(data) -> None:
    print(json.dumps(data, indent=2, default=str))


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="aiButler runtime CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    create_session = sub.add_parser("session-create")
    create_session.add_argument("--user-id", default="local-user")
    create_session.add_argument("--surface", default="local")
    create_session.add_argument("--metadata", default="{}")

    list_sessions = sub.add_parser("session-list")
    list_sessions.add_argument("--limit", type=int, default=20)

    close_session = sub.add_parser("session-close")
    close_session.add_argument("session_id")

    permission_get = sub.add_parser("permission-get")
    permission_get.add_argument("session_id")

    permission_set = sub.add_parser("permission-set")
    permission_set.add_argument("session_id")
    permission_set.add_argument("mode", choices=["locked", "standard", "full-access"])
    permission_set.add_argument("--actor", default="user")
    permission_set.add_argument("--note", default="")
    permission_set.add_argument("--duration-minutes", type=int)
    permission_set.add_argument("--arm-token")

    full_access_arm = sub.add_parser("full-access-arm")
    full_access_arm.add_argument("--actor", default="user")
    full_access_arm.add_argument("--note", default="")
    full_access_arm.add_argument("--duration-minutes", type=int)

    create_task = sub.add_parser("task-create")
    create_task.add_argument("session_id")
    create_task.add_argument("title")
    create_task.add_argument("--kind", default="general")
    create_task.add_argument("--payload", default="{}")

    list_tasks = sub.add_parser("task-list")
    list_tasks.add_argument("--session-id")
    list_tasks.add_argument("--limit", type=int, default=50)

    memory_add = sub.add_parser("memory-add")
    memory_add.add_argument("session_id")
    memory_add.add_argument("kind")
    memory_add.add_argument("content")
    memory_add.add_argument("--tags", default="")
    memory_add.add_argument("--metadata", default="{}")

    memory_list = sub.add_parser("memory-list")
    memory_list.add_argument("--session-id")
    memory_list.add_argument("--limit", type=int, default=50)

    approval_list = sub.add_parser("approval-list")
    approval_list.add_argument("--session-id")
    approval_list.add_argument("--status")

    approval_resolve = sub.add_parser("approval-resolve")
    approval_resolve.add_argument("approval_id")
    approval_resolve.add_argument("--approved", action="store_true")
    approval_resolve.add_argument("--actor", default="user")
    approval_resolve.add_argument("--note", default="")

    tool_list = sub.add_parser("tool-list")

    tool_run = sub.add_parser("tool-run")
    tool_run.add_argument("--session-id", default="cli-session")
    tool_run.add_argument("--tool-name", required=True)
    tool_run.add_argument("--args", default="{}")
    tool_run.add_argument("--approved", action="store_true")
    tool_run.add_argument("--actor", default="runtime")
    tool_run.add_argument("--note", default="")

    agentic_run = sub.add_parser("agentic-run")
    agentic_run.add_argument("--objective", required=True)
    agentic_run.add_argument("--max-iterations", type=int, default=8)

    receipt_list = sub.add_parser("receipt-list")
    receipt_list.add_argument("--session-id")
    receipt_list.add_argument("--limit", type=int, default=50)

    security_events = sub.add_parser("security-events")
    security_events.add_argument("--limit", type=int, default=50)

    return parser


def main() -> int:
    parser = _build_parser()
    args = parser.parse_args()
    runtime = ButlerRuntime()

    if args.command == "session-create":
        result = runtime.create_session(
            user_id=args.user_id,
            surface=args.surface,
            metadata=json.loads(args.metadata),
        ).to_dict()
    elif args.command == "session-list":
        result = [session.to_dict() for session in runtime.list_sessions(limit=args.limit)]
    elif args.command == "session-close":
        session = runtime.close_session(args.session_id)
        result = session.to_dict() if session else {"error": "not found"}
    elif args.command == "permission-get":
        result = runtime.get_permission_state(args.session_id)
    elif args.command == "permission-set":
        try:
            session = runtime.set_permission_mode(
                args.session_id,
                args.mode,
                actor=args.actor,
                note=args.note,
                duration_minutes=args.duration_minutes,
                arm_token=args.arm_token,
            )
            result = session.to_dict() if session else {"error": "not found"}
        except Exception as exc:
            result = {"ok": False, "error": str(exc)}
    elif args.command == "full-access-arm":
        result = runtime.arm_full_access(
            actor=args.actor,
            note=args.note,
            duration_minutes=args.duration_minutes,
        )
    elif args.command == "task-create":
        result = runtime.create_task(
            session_id=args.session_id,
            title=args.title,
            kind=args.kind,
            payload=json.loads(args.payload),
        ).to_dict()
    elif args.command == "task-list":
        result = [task.to_dict() for task in runtime.list_tasks(session_id=args.session_id, limit=args.limit)]
    elif args.command == "memory-add":
        tags = [tag for tag in args.tags.split(",") if tag]
        result = runtime.write_memory(
            session_id=args.session_id,
            kind=args.kind,
            content=args.content,
            tags=tags,
            metadata=json.loads(args.metadata),
        ).to_dict()
    elif args.command == "memory-list":
        result = [memory.to_dict() for memory in runtime.list_memories(session_id=args.session_id, limit=args.limit)]
    elif args.command == "approval-list":
        result = [approval.to_dict() for approval in runtime.list_approvals(session_id=args.session_id, status=args.status)]
    elif args.command == "approval-resolve":
        approval = runtime.resolve_approval(
            args.approval_id,
            approved=args.approved,
            actor=args.actor,
            note=args.note,
        )
        result = approval.to_dict() if approval else {"error": "not found"}
    elif args.command == "tool-list":
        result = [spec.to_dict() for spec in runtime.tool_specs.values()]
    elif args.command == "tool-run":
        session_id = getattr(args, "session_id", None) or getattr(args, "session-id", "cli-session")
        tool_name = getattr(args, "tool_name", None) or getattr(args, "tool-name", "")
        session = runtime.get_or_create_session(session_id=session_id, user_id="local-user", surface="cli")
        result = runtime.execute_tool(
            session_id=session.id,
            tool_name=tool_name,
            args=json.loads(args.args),
            approved=args.approved,
            actor=args.actor,
            note=args.note,
        )
    elif args.command == "agentic-run":
        import asyncio
        from runtime.agentic import AgenticOrchestrator
        orchestrator = AgenticOrchestrator(runtime)
        result = asyncio.run(orchestrator.run(args.objective, args.max_iterations))
    elif args.command == "receipt-list":
        result = [receipt.to_dict() for receipt in runtime.list_receipts(session_id=args.session_id, limit=args.limit)]
    elif args.command == "security-events":
        result = runtime.list_security_events(limit=args.limit)
    else:
        result = {"error": f"Unknown command: {args.command}"}

    _print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
