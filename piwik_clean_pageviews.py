#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import re
import sys
from urllib.parse import urlsplit, urlunsplit

import pandas as pd


# ----------------------------
# Konfig: extra städregler
# ----------------------------
# Lägg till fler rader vid behov. Varje regel är (pattern, replacement).
# Exempel: slå ihop driftinformation/*/typ/* => driftinformation/*/typ
URL_REWRITE_RULES = [
    (r"^(https?://[^/]+/driftinformation/[^/]+/typ)(?:/.*)?$", r"\1"),
]


def read_csv_auto(path: str) -> pd.DataFrame:
    """
    Läser CSV och försöker auto-detektera separator (',' eller ';').
    Hanterar även BOM (utf-8-sig).
    """
    try:
        return pd.read_csv(path, encoding="utf-8-sig")
    except Exception:
        return pd.read_csv(path, encoding="utf-8-sig", sep=";")


def find_column(df: pd.DataFrame, candidates: list[str]) -> str:
    """
    Hitta första kolumn som matchar någon kandidat (case-insensitive).
    """
    cols_lower = {c.lower(): c for c in df.columns}
    for cand in candidates:
        if cand.lower() in cols_lower:
            return cols_lower[cand.lower()]
    raise ValueError(f"Kunde inte hitta någon av kolumnerna: {candidates}. Finns: {list(df.columns)}")


def strip_query_and_fragment(url: str) -> str:
    """
    Tar bort query (?...) och fragment (#...) men behåller schema, host och path.
    """
    parts = urlsplit(url)
    path = parts.path if parts.path else "/"
    return urlunsplit((parts.scheme, parts.netloc, path, "", ""))


def collapse_multiple_slashes_in_path(url: str) -> str:
    """
    Normaliserar // i path till / (rör inte 'https://').
    """
    parts = urlsplit(url)
    norm_path = re.sub(r"/{2,}", "/", parts.path or "/")
    return urlunsplit((parts.scheme, parts.netloc, norm_path, "", ""))


def apply_rewrite_rules(url: str) -> str:
    """
    Applicerar regex-regler för att slå ihop 'liknande' URL:er.
    """
    for pattern, repl in URL_REWRITE_RULES:
        if re.match(pattern, url):
            return re.sub(pattern, repl, url)
    return url


def normalize_url(url: str) -> str:
    """
    1) trim
    2) bort med query + fragment
    3) städa path (dubbel-slash)
    4) valfria rewrite-regler
    """
    if url is None:
        return ""
    url = str(url).strip()
    if not url:
        return ""

    url = strip_query_and_fragment(url)
    url = collapse_multiple_slashes_in_path(url)
    url = apply_rewrite_rules(url)
    return url


def main(in_path: str, out_path: str) -> None:
    df = read_csv_auto(in_path)

    url_col = find_column(df, ["Page URL", "Page Url", "PageURL"])
    views_col = find_column(df, ["Page views", "Page Views", "Pageviews"])

    work = df[[url_col, views_col]].copy()
    work[views_col] = pd.to_numeric(work[views_col], errors="coerce").fillna(0).astype(int)

    work["Normalized URL"] = work[url_col].map(normalize_url)
    work = work[work["Normalized URL"] != ""]

    out = (
        work.groupby("Normalized URL", as_index=False)[views_col]
        .sum()
        .rename(columns={views_col: "Page views (sum)"})
        .sort_values("Page views (sum)", ascending=False)
    )

    out.to_csv(out_path, sep=";", index=False, encoding="utf-8-sig")
    print(f"✅ Klar: {out_path} ({len(out)} rader)")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Användning:")
        print("  python piwik_clean_pageviews.py INPUT.csv OUTPUT.csv")
        sys.exit(1)

    main(sys.argv[1], sys.argv[2])
