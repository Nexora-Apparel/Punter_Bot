# Deprecated: 5DollarFootballAPI acceptance

PUNTER AI no longer requires 5DollarFootballAPI, an API key, account activation, or a country-pack selection.

The old key-based acceptance workflow and its diagnostic script have been retired. The active no-key provider strategy is documented in [KEYLESS_PROVIDER_AUDIT.md](KEYLESS_PROVIDER_AUDIT.md), and the public SportScore adapter is implemented under `src/lib/providers/sportScore/`.

Do not add `FOOTBALL_API_KEY` to any active workflow or runtime path.
