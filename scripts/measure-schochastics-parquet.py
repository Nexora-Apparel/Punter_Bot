import gzip
import json
import os
import sys
from pathlib import Path

import pandas as pd

parquet_path = Path(sys.argv[1])
output_dir = Path(sys.argv[2] if len(sys.argv) > 2 else "coverage")
output_dir.mkdir(parents=True, exist_ok=True)

df = pd.read_parquet(parquet_path)
required = {"home", "away", "date", "gh", "ga", "full_time", "competition"}
missing = sorted(required.difference(df.columns))
if missing:
    raise SystemExit(f"Parquet archive missing required columns: {missing}")

df["date"] = pd.to_datetime(df["date"], errors="coerce", utc=True)
df["full_time"] = df["full_time"].astype(str).str.strip().str.upper()
df["gh"] = pd.to_numeric(df["gh"], errors="coerce")
df["ga"] = pd.to_numeric(df["ga"], errors="coerce")

valid = df[
    df["date"].notna()
    & df["home"].notna()
    & df["away"].notna()
    & df["competition"].notna()
    & df["gh"].notna()
    & df["ga"].notna()
    & df["gh"].ge(0)
    & df["ga"].ge(0)
    & df["gh"].mod(1).eq(0)
    & df["ga"].mod(1).eq(0)
    & df["full_time"].eq("F")
].copy()

excluded_non_regulation = int((df["full_time"].isin(["E", "P"])).sum())
excluded_other_status = int((~df["full_time"].isin(["F", "E", "P"])).sum())
valid["season"] = valid["date"].dt.year.astype(str)
valid["date"] = valid["date"].dt.strftime("%Y-%m-%d")
valid["home"] = valid["home"].astype(str)
valid["away"] = valid["away"].astype(str)
valid["competition"] = valid["competition"].astype(str)

coverage = (
    valid.groupby("competition", dropna=False)
    .agg(
        accepted_regulation_results=("competition", "size"),
        earliest_date=("date", "min"),
        latest_date=("date", "max"),
        seasons=("season", "nunique"),
    )
    .reset_index()
    .sort_values("competition")
    .to_dict(orient="records")
)

output_file = output_dir / "schochastics-results.jsonl.gz"
with gzip.open(output_file, "wt", encoding="utf-8") as handle:
    columns = ["date", "season", "competition", "home", "away", "gh", "ga"]
    for row in valid[columns].itertuples(index=False, name=None):
        date, season, competition, home, away, gh, ga = row
        handle.write(json.dumps({
            "source": "schochastics/football-data",
            "licence": "ODC-By-1.0",
            "date": date,
            "season": season,
            "competition": competition,
            "home": home,
            "away": away,
            "homeGoals": int(gh),
            "awayGoals": int(ga),
        }, ensure_ascii=False) + "\n")

summary = {
    "source": "schochastics/football-data",
    "sourceUrl": "https://github.com/schochastics/football-data",
    "licence": "ODC-By-1.0",
    "sourceRows": int(len(df)),
    "acceptedRegulationResults": int(len(valid)),
    "excludedExtraTimeOrPenaltyRows": excluded_non_regulation,
    "excludedOtherStatusRows": excluded_other_status,
    "invalidOrIncompleteRows": int(len(df) - len(valid) - excluded_non_regulation - excluded_other_status),
    "competitionCount": int(valid["competition"].nunique()),
    "earliestDate": str(valid["date"].min()) if len(valid) else None,
    "latestDate": str(valid["date"].max()) if len(valid) else None,
    "competitionCoverage": coverage,
    "outputFile": str(output_file),
    "attribution": "schochastics, football-data dataset, Open Data Commons Attribution License (ODC-By) 1.0",
}
(output_dir / "schochastics-coverage.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
print(json.dumps({k: v for k, v in summary.items() if k != "competitionCoverage"}, indent=2))
