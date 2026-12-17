import gzip
import json
import re
import sqlite3
import sys
import unicodedata
from pathlib import Path

PARQUET_RESULTS = Path(sys.argv[1])
OPENFOOTBALL_RESULTS = Path(sys.argv[2])
OUTPUT = Path(sys.argv[3] if len(sys.argv) > 3 else "coverage/merged-historical-results.jsonl.gz")
REPORT = OUTPUT.with_name("merge-report.json")
CONFLICTS = OUTPUT.with_name("source-score-conflicts.jsonl")

def slug(value):
    value = unicodedata.normalize("NFKD", str(value)).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")

def team_key(value):
    value = unicodedata.normalize("NFKD", str(value)).encode("ascii", "ignore").decode("ascii").lower()
    value = re.sub(r"[^a-z0-9]+", " ", value).strip()
    parts = value.split()
    while parts and parts[-1] in {"fc", "afc", "cf", "sc", "ac", "club"}:
        parts.pop()
    return " ".join(parts)

def seasonless_competition_key(value):
    # OpenFootball competition labels include season suffixes; strip them so
    # the same cup remains one longitudinal competition across seasons.
    name = re.sub(r"\s+\d{4}(?:/\d{2,4})?\s*=?$", "", str(value).strip())
    return slug(name or "unknown")


def competition_key(row):
    source = row.get("source", "")
    if source == "schochastics/football-data":
        return slug(row.get("competition", "unknown"))
    source_file = row.get("sourceFile", "")
    parts = source_file.split("/")
    filename = parts[-1] if parts else ""
    if source == "openfootball/worldcup":
        return "worldcup"
    if source == "openfootball/england":
        # Cup filenames have no numbered division prefix. Do not silently
        # fold them into the Premier League key.
        if "cup" in filename.lower():
            competition = seasonless_competition_key(row.get("competition", "unknown"))
            if "efl-cup" in competition or "league-cup" in competition:
                return "england-efl-cup"
            if "fa-cup" in competition or "challenge-cup" in competition:
                return "england-fa-cup"
            return f"england-{competition}"
        division = re.match(r"(\d+)-", filename)
        if not division or division.group(1) == "1":
            return "england"
        return f"england-division-{division.group(1)}"
    if source == "openfootball/europe":
        country = slug(parts[1]) if len(parts) > 1 else slug(row.get("competition", "unknown"))
        # Country cup files (e.g. *_frcup.txt) otherwise fall through to the
        # country's league key and contaminate league-level model state.
        if "cup" in filename.lower():
            return seasonless_competition_key(row.get("competition", "unknown"))
        division = re.search(r"_[a-z]{2}(\d)\b", filename)
        if division and division.group(1) != "1":
            return f"{country}-{division.group(1)}"
        return country
    if source == "openfootball/south-america":
        country = slug(parts[1]) if len(parts) > 1 else slug(row.get("competition", "unknown"))
        if "cup" in filename.lower():
            return seasonless_competition_key(row.get("competition", "unknown"))
        return country
    if source == "openfootball/world":
        country = slug(parts[2]) if len(parts) > 2 else slug(row.get("competition", "unknown"))
        if "cup" in filename.lower():
            return seasonless_competition_key(row.get("competition", "unknown"))
        division = re.search(r"_([a-z]{2})(\d)\.txt$", filename)
        if country == "nigeria" and division and division.group(2) == "2":
            return "nigeria-national-league"
        if division and division.group(2) != "1":
            return f"{country}-{division.group(2)}"
        return country
    return slug(row.get("competition", "unknown"))


def validate_competition_key_mappings():
    cases = [
        ({"source": "openfootball/england", "sourceFile": "england/2024-25/eflcup.txt", "competition": "English EFL Cup 2024/25"}, "england-efl-cup"),
        ({"source": "openfootball/england", "sourceFile": "england/2024-25/facup.txt", "competition": "English FA Cup 2024/25"}, "england-fa-cup"),
        ({"source": "openfootball/england", "sourceFile": "england/2024-25/1-premierleague.txt", "competition": "English Premier League 2024/25"}, "england"),
        ({"source": "openfootball/europe", "sourceFile": "europe/france/2024-25_frcup.txt", "competition": "French Coupe de France 2024/25"}, "french-coupe-de-france"),
        ({"source": "openfootball/europe", "sourceFile": "europe/ireland/2025_ie1.txt", "competition": "Irish Premier Division 2025"}, "ireland"),
        ({"source": "openfootball/world", "sourceFile": "world/middle-east/israel/2024-25_ilcup.txt", "competition": "Israel State Cup 2024/25"}, "israel-state-cup"),
        ({"source": "openfootball/world", "sourceFile": "world/central-america/costa-rica/2024-25_cr1.txt", "competition": "Costa Rica Primera División 2024/25"}, "costa-rica"),
        ({"source": "openfootball/south-america", "sourceFile": "south-america/brazil/2025_brcup.txt", "competition": "Copa do Brasil 2025"}, "copa-do-brasil")
    ]
    for row, expected in cases:
        actual = competition_key(row)
        if actual != expected:
            raise AssertionError(f"Competition mapping mismatch for {row['sourceFile']}: expected {expected}, got {actual}")


def rows_from_gzip(path):
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        for line in handle:
            if line.strip():
                yield json.loads(line)

def rows_from_jsonl(path):
    with open(path, "r", encoding="utf-8") as handle:
        for line in handle:
            if line.strip():
                yield json.loads(line)

def main():
    validate_competition_key_mappings()
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    db_path = OUTPUT.with_suffix(".sqlite")
    if db_path.exists():
        db_path.unlink()
    connection = sqlite3.connect(db_path)
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("PRAGMA synchronous=NORMAL")
    connection.execute("""
        CREATE TABLE staging (
            fixture_key TEXT NOT NULL,
            competition TEXT NOT NULL,
            date TEXT NOT NULL,
            home TEXT NOT NULL,
            away TEXT NOT NULL,
            home_display TEXT NOT NULL,
            away_display TEXT NOT NULL,
            home_goals INTEGER NOT NULL,
            away_goals INTEGER NOT NULL,
            season TEXT,
            source TEXT NOT NULL,
            licence TEXT NOT NULL,
            source_file TEXT
        )
    """)
    batch = []
    source_counts = {}
    total = 0

    for iterator in (rows_from_gzip(PARQUET_RESULTS), rows_from_jsonl(OPENFOOTBALL_RESULTS)):
        for row in iterator:
            comp = competition_key(row)
            home_display = str(row.get("home", "")).strip()
            away_display = str(row.get("away", "")).strip()
            home = team_key(home_display)
            away = team_key(away_display)
            date = str(row.get("date", "")).strip()
            if not comp or not home or not away or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
                continue
            home_goals = int(row.get("homeGoals", row.get("gh", -1)))
            away_goals = int(row.get("awayGoals", row.get("ga", -1)))
            if home_goals < 0 or away_goals < 0:
                continue
            source = str(row.get("source", "unknown"))
            licence = str(row.get("licence", "unknown"))
            key = "\x1f".join((comp, date, home, away))
            batch.append((key, comp, date, home, away, home_display, away_display,
                          home_goals, away_goals, str(row.get("season", "")), source, licence,
                          str(row.get("sourceFile", ""))))
            source_counts[source] = source_counts.get(source, 0) + 1
            total += 1
            if len(batch) >= 10000:
                connection.executemany("INSERT INTO staging VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", batch)
                connection.commit()
                batch.clear()
    if batch:
        connection.executemany("INSERT INTO staging VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", batch)
        connection.commit()

    connection.execute("CREATE INDEX staging_fixture_key ON staging(fixture_key)")
    connection.execute("""
        CREATE TABLE conflict_keys AS
        SELECT fixture_key FROM staging
        GROUP BY fixture_key
        HAVING COUNT(DISTINCT printf('%d:%d', home_goals, away_goals)) > 1
    """)
    conflict_count = connection.execute("SELECT COUNT(*) FROM conflict_keys").fetchone()[0]
    unique_count = connection.execute("""
        SELECT COUNT(*) FROM (
            SELECT fixture_key FROM staging
            WHERE fixture_key NOT IN (SELECT fixture_key FROM conflict_keys)
            GROUP BY fixture_key
        )
    """).fetchone()[0]
    duplicate_rows = total - unique_count - connection.execute("SELECT COUNT(*) FROM staging WHERE fixture_key IN (SELECT fixture_key FROM conflict_keys)").fetchone()[0]

    with open(CONFLICTS, "w", encoding="utf-8") as conflict_file:
        cursor = connection.execute("""
            SELECT fixture_key, competition, date, home_display, away_display,
                   home_goals, away_goals, source, licence, source_file
            FROM staging WHERE fixture_key IN (SELECT fixture_key FROM conflict_keys)
            ORDER BY fixture_key
        """)
        for row in cursor:
            conflict_file.write(json.dumps({
                "fixtureKey": row[0], "competition": row[1], "date": row[2],
                "home": row[3], "away": row[4], "homeGoals": row[5], "awayGoals": row[6],
                "source": row[7], "licence": row[8], "sourceFile": row[9]
            }, ensure_ascii=False) + "\n")

    with gzip.open(OUTPUT, "wt", encoding="utf-8") as output_file:
        cursor = connection.execute("""
            SELECT s.fixture_key, s.competition, s.date, s.home, s.away,
                   MIN(s.home_display), MIN(s.away_display), MIN(s.home_goals), MIN(s.away_goals),
                   MIN(s.season), GROUP_CONCAT(DISTINCT s.source), GROUP_CONCAT(DISTINCT s.licence)
            FROM staging s
            WHERE s.fixture_key NOT IN (SELECT fixture_key FROM conflict_keys)
            GROUP BY s.fixture_key
            ORDER BY s.competition, s.date, s.home, s.away
        """)
        for row in cursor:
            output_file.write(json.dumps({
                "competition": row[1], "date": row[2], "home": row[3], "away": row[4],
                "homeDisplayName": row[5], "awayDisplayName": row[6],
                "homeGoals": row[7], "awayGoals": row[8], "season": row[9],
                "sources": row[10].split(",") if row[10] else [],
                "licences": row[11].split(",") if row[11] else []
            }, ensure_ascii=False) + "\n")

    report = {
        "sourceRowsAcceptedForReconciliation": total,
        "sourceRowsByRepository": source_counts,
        "uniqueFixturesAfterExactIdentityDedup": unique_count,
        "duplicateSourceRowsCollapsed": duplicate_rows,
        "conflictingFixtureIdentitiesQuarantined": conflict_count,
        "conflictRowsWritten": str(CONFLICTS),
        "mergedResults": str(OUTPUT),
        "teamIdentityPolicy": "Unicode/punctuation normalization and common club suffix removal only; no fuzzy or inferred team merges.",
        "competitionMappingPolicy": "Explicit repository/path/division mapping; unmatched source competitions remain separately keyed.",
        "attributionPolicy": "Source and licence provenance retained on every merged fixture."
    }
    REPORT.write_text(json.dumps(report, indent=2), encoding="utf-8")
    connection.close()
    db_path.unlink(missing_ok=True)
    Path(str(db_path) + "-wal").unlink(missing_ok=True)
    Path(str(db_path) + "-shm").unlink(missing_ok=True)
    print(json.dumps(report, indent=2))

if __name__ == "__main__":
    main()
