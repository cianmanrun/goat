# BidBrick

**Every bid lays a brick.**

[@UseBidBrick](https://x.com/UseBidBrick) · [Open the marketplace](https://cianmanrun.github.io/goat/) · [Guide](https://cianmanrun.github.io/goat/guide/) · [Public record](https://github.com/cianmanrun/goat/tree/market-data)

First the meme. Then the product. Developers propose products and existing communities compete to fund them. Inspired by [Anatoly Yakovenko's Reverse ICO idea](https://x.com/toly/status/1810289097849651667). Independent project. The planned ticker is $BIDBRICK. The token has not launched.

## Use

1. Draft a project with acceptance criteria and percentage milestones. Choose a bidding window and requested USDC grant.
2. Submit a public issue using the form's prefilled link. Keep the title and JSON intact. The GitHub account that opens the issue owns the proposal. Check the [workflow](https://github.com/cianmanrun/goat/actions/workflows/records.yml) if a record is missing. After processing, refresh the board. GitHub caching may delay updates.
3. Community representatives can make competing offers citing a Solana mint, proof of their mandate, amount, terms and expiry. Builders can choose any still-valid offer, even after bidding closes.
4. The builder submits work. The selected sponsor approves or requests changes. For each approved milestone the sponsor pays directly and posts a transaction signature. The builder can flag a mistake or acknowledge receipt.

This is a public coordination board. It does not escrow, send or verify funds. A GitHub account does not establish community authority. A syntactically valid address or transaction is not evidence of a transfer. Verify identities, links, voting authority, token, recipient and terms independently. Report spam via GitHub. Never publish sensitive data. Drafts and bookmarks use localStorage, visible to scripts on the same origin.

## Development

Use Python 3.10+ and Node 24. No package installation or credentials required. From a fresh checkout:

    node --test tests/*.test.mjs
    python -B pages/publish.py
    python -m http.server 8080 --bind 127.0.0.1 --directory _site

Open http://127.0.0.1:8080/ . Local builds read the same public data. Do not submit test issues against the public repository. Use an empty staging directory on each build.

Pages deploys on pushes to main via .github/workflows/pages.yml. The original archive supplies only typography and CSS. Legacy scripts, pages, market data and addresses are excluded from the build. The new frontend lives in market/. The official X URL is configured in config.mjs. Set the mint there only after launch.

## Record processing

Enable GitHub Issues and Actions. The market-data branch starts with market.json containing an empty array. The records workflow needs write access to that branch. Each qualifying issues.opened event is processed as data only by pages/record.mjs. No user-provided code runs. The protocol uses a fenced JSON object with bidbrick set to 1, event type t and payload d. Issue numbers determine order. GitHub numeric user IDs authorize actions. Timestamps determine bidding and offer expiry.

The shared validator in market/core.mjs rejects duplicate active bids by the same account, self-bids, expired offers, unauthorized transitions and reused transaction signatures. The log stores normalized opening events. Editing, deleting or closing issues does not retract them. Use withdrawal, closure or termination events. Maintainers control the repository and can change records. Use Git history for review. Re-run failed jobs after dependencies are accepted. Monitor Actions and ledger growth, and migrate to an indexed backend before exceeding the GitHub file or bandwidth limits.

## Scene artwork

The crane, sign and coin rim use a monospaced character grid. Both builder appearances use the same local SVG. The coin center is rendered in ASCII using the proportions and colors of the [Solana Foundation logomark](https://github.com/solana-foundation/solana-com/blob/main/apps/web/public/src/img/branding/solanaLogoMark.svg) from the [official brand kit](https://solana.com/branding). The crane game moves no funds.
