# GOAT · Greatest Of All Tokens

[Open the read-only site](https://cianmanrun.github.io/goat/) · [Original site](https://goatofalltech.fun/)

This is an independent archive captured on 2026-12-26. Public metrics, feeds and accounts are snapshots, including sections originally labelled live. No private backend, live trading, sign-in, wallet operations or on-chain actions are provided by GitHub Pages. Two recipient wallet identifiers are withheld in the published copy. The corresponding amounts, timestamps and transaction signatures remain available.

## Run

Python 3.10+ and no additional packages are required. Run `python -B verify.py` to verify archived files, then `python -B server.py --offline --open` to browse locally. The root index is a thumbnail for the desktop catalog. See the included local instructions for the optional online reader.

## Deploy

The Pages workflow verifies the archive and runs `python3 pages/build.py`. Only the resulting `_site` directory is deployed. The builder targets the repository path `/goat/`. The adapter maps requests for read-only data to bundled files and routes network and registration queries to their corresponding static pages. The 65 recorded routes are listed in `routes.json`.
