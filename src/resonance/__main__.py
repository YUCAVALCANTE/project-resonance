import argparse
import json
from pathlib import Path

from .simulation import run


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    demo = commands.add_parser("demo")
    demo.add_argument("--seed", type=int, default=42)
    refresh_parser = commands.add_parser("refresh")
    refresh_parser.add_argument("--profile", choices=["research_us"], required=True)
    refresh_parser.add_argument("--folder", type=Path, default=Path("private/us"))
    refresh_parser.add_argument("--online", action="store_true")
    research = commands.add_parser("validate")
    research.add_argument("--folder", type=Path, default=Path("private/us"))
    research.add_argument("--directory", type=Path, default=Path("private/research"))
    for command in (demo, refresh_parser):
        command.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.command == "demo":
        if args.seed < 0:
            parser.error("seed deve ser não negativa")
        result = run(args.seed)
    elif args.command == "validate":
        from .research import validate
        report = validate(args.folder, args.directory)
        print(json.dumps({s: report[s]["aggregate"] for s in ("A", "B")}, indent=2))
        return
    else:
        from .french import refresh
        result = refresh(args.folder, args.online)
    data = json.dumps(result, indent=2, allow_nan=False)
    if args.output:
        args.output.write_text(data + "\n", encoding="utf8")
    else:
        print(data)


if __name__ == "__main__":
    main()
