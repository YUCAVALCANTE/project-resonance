import argparse
import json
from pathlib import Path

from .simulation import run


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["demo"])
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.seed < 0:
        parser.error("seed deve ser não negativa")
    data = json.dumps(run(args.seed), indent=2, allow_nan=False)
    if args.output:
        args.output.write_text(data + "\n", encoding="utf8")
    else:
        print(data)


if __name__ == "__main__":
    main()
