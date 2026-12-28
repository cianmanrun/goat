# BidBrick

**Every bid lays a brick.**

[@UseBidBrick](https://x.com/UseBidBrick) · [Open the marketplace](https://cianmanrun.github.io/goat/) · [Guide](https://cianmanrun.github.io/goat/guide/) · [Public record](https://github.com/cianmanrun/goat/tree/market-data)

First the meme. Then the product. Developers propose products and existing communities compete to fund them. Inspired by [Anatoly Yakovenko's Reverse ICO idea](https://x.com/toly/status/1810289097849651667). Independent project. The planned ticker is $BIDBRICK. The current release pointer lives in the market-data branch.

## Use

1. Draft a project with acceptance criteria and percentage milestones. Choose a bidding window and requested USDC grant.
2. Connect the receiving wallet or sponsoring wallet, review the form and sign the free ownership message for your GitHub username. Submit a public issue using the form's prefilled link. Keep the title and JSON intact. The GitHub account that opens the issue owns the proposal. Check the [workflow](https://github.com/cianmanrun/goat/actions/workflows/records.yml) if a record is missing. After processing, refresh the board. GitHub caching may delay updates.
3. Community representatives can make competing offers citing a Solana mint, proof of their mandate, amount, terms and expiry. Builders can choose any still-valid offer, even after bidding closes.
4. The builder submits work. The selected sponsor approves or requests changes. For each approved milestone the sponsor pays directly and posts a transaction signature. The builder can flag a mistake or acknowledge receipt.

This is a public coordination board. It verifies approved direct USDC receipts using finalized Solana mainnet data. BidBrick never holds funds or signs a payment. A GitHub account does not establish community authority. A syntactically valid address or transaction is not evidence of a transfer. Verify identities, links, voting authority, token, recipient and terms independently. Report spam via GitHub. Never publish sensitive data. Drafts and bookmarks use localStorage, visible to scripts on the same origin.

## Development

Use Python 3.10+ and Node 24. No credentials required to build. From a fresh checkout:

    npm ci --ignore-scripts
    npm test
    python -B pages/publish.py
    python -m http.server 8080 --bind 127.0.0.1 --directory _site

Open http://127.0.0.1:8080/ . Local builds read the same public data. Do not submit test issues against the public repository. Use an empty staging directory on each build.

Pages deploys on pushes to main via .github/workflows/pages.yml. The original archive supplies only typography and CSS. Legacy scripts, pages, market data and addresses are excluded from the build. The new frontend lives in market/. The official X URL is configured in config.mjs. The mint comes from token.json in the market-data branch. Run the following from a trusted machine with GitHub CLI write access. The public page contains no publishing credentials.

    python -B pages/contract.py STATUS
    python -B pages/contract.py <MAINNET_MINT>
    python -B pages/contract.py TBA

The last command clears the pointer. Publishing checks the network and initialized SPL mint, then performs a conditional GitHub write and checks public visibility. Confirm the exact official address independently. A valid mint does not establish project ownership. Active tabs listen for an invalidation via ntfy.sh and re-read the GitHub API. Only GitHub can provide the address. The relay sees client IPs and carries only a refresh signal. A periodic check and a check when returning to the tab cover missed notifications. GitHub cache and network delays vary. Hidden tabs check again on return. No Pages redeployment is needed.

## Wallet integration

Use a Solana Wallet Standard browser extension or mobile wallet browser. Connecting shares the selected address. The client does not request a key or seed. Disconnect using the address button. A previously granted account can be restored in this tab when the extension already exposes it. Switches clear the current session.

New proposals and bids require a message signature. The canonical message covers the project origin, GitHub numeric ID and login, wallet, action, a SHA-256 digest of the normalized submission, nonce and 30-minute expiry. The public workflow verifies the signature against the actual issue author and rejects replayed nonces. This proves wallet control at signing time. Check community representation and available funds independently.

The Pay with wallet flow requires solana:signTransaction. It verifies the latest published approval, checks recent sponsor memos, previews a mainnet transaction and checks the exact wallet-signed bytes before broadcasting. The sponsor pays network fees and any explicitly listed USDC account setup cost. The transaction signature is saved locally before sending to help recover after interruption. After finality, use Attach transaction and publish the GitHub record. A duplicate check covers the last 100 wallet signatures and local pending transfers. It cannot prevent independent transfers on other devices. Always check wallet history before retrying. Solana Pay remains a separate option.

## Payments and operations

Use standard Solana owner addresses, with a dedicated signing wallet for the sponsor. Review the public addresses before publishing. After approval the sponsor can open a Solana Pay request or scan the QR. Check the recipient, sender, USDC mint, amount and memo before approving. Only direct SPL transfers with the exact milestone memo immediately before the transfer are accepted. The action verifies finality, signer, token program, instruction, timestamp, amounts and balance deltas. It checks the signature has never been used in the ledger. It cannot enforce delivery, guarantee funds or reverse payments. Read the full terms and review community authority before working or paying.

Look up the GitHub issue number in Workspace to see the result and workflow link. For delays, wait for finalization and retry the same signature. Never send another transfer to resolve a lookup failure. A flagged receipt pauses the project until the builder acknowledges the original receipt or a participant ends the partnership. If RPC capacity is limited, set the optional SOLANA_RPC_URL repository Actions secret to a trusted HTTPS mainnet provider. Running the records workflow manually tests the ledger, mint pointer, dependencies and mainnet connection and writes health.json only. Public RPC and GitHub services have rate limits and no guaranteed response time.

## Record processing

Enable GitHub Issues and Actions. The market-data branch starts with market.json containing an empty array. The records workflow needs write access to that branch. Each qualifying issues.opened event is processed as data only by pages/record.mjs. No user-provided code runs. The protocol uses a fenced JSON object with bidbrick set to 1, event type t and payload d. Issue numbers determine order. GitHub numeric user IDs authorize actions. Timestamps determine bidding and offer expiry.

The shared validator in market/core.mjs rejects duplicate active bids by the same account, self-bids, expired offers, unauthorized transitions and reused transaction signatures. The log stores normalized opening events. Editing, deleting or closing issues does not retract them. Use withdrawal, closure or termination events. Maintainers control the repository and can change records. Use Git history for review. Re-run failed jobs after dependencies are accepted. Monitor Actions and ledger growth, and migrate to an indexed backend before exceeding the GitHub file or bandwidth limits.

## Scene artwork

The crane, sign and coin rim use a monospaced character grid. Both builder appearances use the same local SVG. The coin center is rendered in ASCII using the proportions and colors of the [Solana Foundation logomark](https://github.com/solana-foundation/solana-com/blob/main/apps/web/public/src/img/branding/solanaLogoMark.svg) from the [official brand kit](https://solana.com/branding). The crane game moves no funds.

## Coin launches

[Launch](https://cianmanrun.github.io/goat/launch/) and [Coins](https://cianmanrun.github.io/goat/coins/) use Solana mainnet. A new coin is optional. A fee share does not commit a builder to work, replace a USDC grant, or constitute an endorsement.

1. Use a wallet with Solana Wallet Standard message and v0 transaction signing. Choose a square image, a name and ticker, optional links, and a first buy in SOL. Zero means no swap. Network and account costs still apply.
2. Optionally choose an open project with a signed recipient. The chosen percentage is a fraction of creator fees, in basis points. No share is selected by default. Treat any allocation as permanent.
3. Authorize public metadata with a free message and paste the signed record into the linked GitHub issue. A GitHub account is required. Do not include secrets. The browser stores a non-exportable mint key in IndexedDB until finalization or discard. Use the same profile and creator wallet to resume. Discarding an unsigned launch cannot remove a public issue or asset.
4. The records workflow verifies both signatures, recipient proof and image, normalizes the JPEG, and writes assets and launches.json to market-data. Keep the repository name, visibility, branch and asset paths stable. Metadata is repository-hosted and depends on GitHub availability. Uploaded records alone do not enter the market.
5. The browser checks the published files and simulates the Pump creation, optional fee sharing and optional exact-input SOL purchase. A second simulation sets a 99% output floor for purchases. Check the estimate and approve the single transaction. The app verifies both signatures and the exact message and saves the expected signature before submitting. An uncertain broadcast is checked for finality instead of blindly repeated.
6. Coins checks finalized Token-2022 metadata, the Pump curve and any fee configuration. The active curve supplies SOL estimates. Dexscreener and GeckoTerminal provide additional market data when indexed. The live chart fallback consists of observations in this tab only. Public RPC or API delays can temporarily affect results.

Run npm ci --ignore-scripts, npm test and python pages/publish.py from a clean checkout with Node 24 and Python 3. For release testing use an isolated Solana validator with the deployed Pump, PumpSwap, Mayhem and Pump Fees programs, their global configuration accounts, address tables and funded synthetic accounts. Check zero-buy, buy, partial and full-share paths and a rejected wallet request. Do not publish test issues or run funded mainnet launches as CI tests.

Reference instructions are in [Pump public docs](https://github.com/pump-fun/pump-public-docs). Recheck the IDL, public lookup table availability, current fee recipients, instruction sizes and simulated debits before changing the program integration. Keep the market-data branch backed up and restrict its writers.

## Launch desk and receipts

Unsigned coin forms (including compressed artwork) are stored in this browser. Use Clear draft to remove them. A pending signed upload is separate. Keep that browser profile until finality. The optional Estimate cost action runs an unsigned simulation using a disposable mint. The actual transaction is independently simulated and reviewed later. A wallet and SOL for account creation and network fees are required even with a zero first buy.

Workspace keeps up to 100 finalized launch receipts on this device. JSON exports contain only mint, creator, ticker, project ID, fee basis points, requested buy in lamports and transaction signature. A local export is a convenience copy. Verify the signature and current fee configuration on Solana. The watchlist is local too. My launches instead filters verified onchain records by connected creator address. Market cap and volume sorting use available USD values only, with missing quotes placed last.
