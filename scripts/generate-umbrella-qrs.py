#!/usr/bin/env python3
"""Generate local umbrella QR PNGs without putting active tokens in Git."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import qrcode


DEFAULT_BASE_URL = (
    "https://terasotelmenugo-beach-test.up.railway.app/menu/beach?spot="
)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--tokens-file",
        default="umbrella-qr.tokens.json",
        help="Local JSON array containing {name, token} entries.",
    )
    parser.add_argument(
        "--base-url",
        default=DEFAULT_BASE_URL,
        help="Menu URL prefix ending with ?spot=.",
    )
    parser.add_argument(
        "--output-dir",
        default="local-test-qrs",
        help="Directory for generated PNG files (Git-ignored by default).",
    )
    args = parser.parse_args()

    tokens_path = Path(args.tokens_file)
    if not tokens_path.is_file():
        raise SystemExit(f"Token file not found: {tokens_path}")

    try:
        entries = json.loads(tokens_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Invalid JSON in {tokens_path}: {exc}") from exc

    if not isinstance(entries, list) or not entries:
        raise SystemExit("Token file must contain a non-empty JSON array.")

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    for entry in entries:
        if not isinstance(entry, dict):
            raise SystemExit("Each entry must be an object with name and token.")

        name = str(entry.get("name", "")).strip()
        token = str(entry.get("token", "")).strip()
        if not name or not token or "PASTE_RAW_TOKEN_HERE" in token:
            raise SystemExit("Each entry needs a real name and raw token.")

        safe_name = "".join(
            char.lower() if char.isalnum() or char in "-_" else "-"
            for char in name
        ).strip("-")
        if not safe_name:
            raise SystemExit("Location name must contain letters or digits.")

        qr = qrcode.QRCode(
            version=None,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=12,
            border=4,
        )
        qr.add_data(f"{args.base_url}{token}")
        qr.make(fit=True)
        image = qr.make_image(fill_color="black", back_color="white")
        image.save(output_dir / f"{safe_name}.png")
        print(f"Generated: {output_dir / (safe_name + '.png')}")

    print(f"Done. Keep {tokens_path} and {output_dir}/ out of version control.")


if __name__ == "__main__":
    main()
