# AI Game of the Day

This site hosts several small HTML games and can optionally collect star ratings using Cloudflare Pages Functions and a D1 database.

## Arcade front end

The landing page and the About, Contact, Privacy, and Leaderboard pages share
`src/arcade.css`. The landing page uses static, directly navigable game cards;
`src/arcade.js` adds genre filters, search, a random game button, and accessible
ratings using the existing Cloudflare endpoints. Individual game interfaces are
independent of this stylesheet.

The featured game is defined in the `.featured` article in `index.html`. When
rotating it, update its artwork, description, game and leaderboard links, and
rating `data-id` together. Catalog cards carry their genre and searchable text in
`data-category` and `data-search`. Keep `GAME_CATALOG` in `leaderboard.html` in sync
so each game has a display name and Play Again link.

Generated illustrations, the brand mark, and the full image-generation prompts
are in [`images/arcade`](images/arcade/README.md). Game illustrations are labeled
as cover art rather than gameplay screenshots.

For a static front-end preview, run `python -m http.server 4173 --bind 127.0.0.1`
and open `http://127.0.0.1:4173`. Ratings and leaderboard data require the Wrangler
setup below; the static preview displays an unavailable state for those APIs.

The redesign was checked in headless Edge at 320, 390, 768, 1024, and 1440 CSS
pixels, including search/filter/reset behavior, game links, random navigation,
keyboard rating submission, synchronized ratings, failed/offline requests, and
the four supporting pages. API responses were mocked and advertising requests
blocked for those checks; they do not verify production API or ad delivery.

## Local development and Pages publishing

Install Wrangler and the project's npm dependencies. Stage the public assets with
`npm run build`. The build copies tracked browser assets to `.site` and excludes
development tools, migrations and local D1 state. Add new public assets to Git
before building. Configure Pages to run this build and publish `.site`;
keep the Pages Functions source in the repository root's `functions` directory.

For an isolated local database and the actual Pages endpoints, run:

```sh
wrangler d1 migrations apply gameday_ratings --local
wrangler pages dev .site
```

## Privacy operations

- **Database cutover.** Use a separate D1 binding for preview. Verify the target
  database and temporarily pause old vote writers before applying the D1 migration
  to that database and switching traffic to this version. Old code can otherwise
  recreate the old table. The migration combines valid votes for arcade games
  from either historical schema and drops the individual rows, timestamps, IPs
  and indexes. Compare counts and star sums by game before and after. Review
  D1 recovery windows and expire historical exports containing personal data.
  Document reapplication of erasures after restoring a backup.
- **Public scores.** Keep a board only while operating the competition. Remove
  its D1 entries when retiring it. Entries displaced from the top 20 are deleted
  in the same transaction as the new submission. Public responses expose UTC
  dates. Use the precise internal time to resolve ties and locate entries.
- **Rights requests.** Monitor the published privacy mailbox. Record the request
  and deadline, search D1 and correspondence as applicable, and verify identity
  proportionately. Public leaderboard details alone do not prove ownership.
  Do not ask for identity documents as a default. For a verified entry, use
  the internal row ID and game ID to export, correct or erase only that row.
  For a restriction, take the entry out of public results and retain only what
  the restriction requires in restricted storage. Inform applicable recipients
  and respond within one month, or explain a permitted extension within that
  month. Close the request and apply the mailbox retention policy.
- **Processors and transfers.** Confirm which Cloudflare and Google mail terms
  cover the operator's accounts, processor/subprocessor roles, processing
  locations and applicable international transfer mechanisms. Verify retention
  for logs, email and backups (including historical Google advertising data),
  record the actual settings and amend the public notice with the details.
  Confirm the controller's contact and any required EU representative or DPO,
  document the legitimate-interest assessments and the audience/children's
  data assessment. Restrict administrative access, document incident response
  and assess breach notification deadlines, including the 72-hour supervisory
  authority notification requirement where applicable.
- **Cloudflare settings.** Check the actual Pages project for injected Web
  Analytics, Zaraz tags, Apps, beacon scripts, forwarding and logging. Disable
  optional tracking there. Use the Network and Storage panels on the deployed
  site to verify first visits, direct game entry, opt-in and withdrawal.
- **Advertising.** This build blocks third-party subresources via `_headers`.
  There is no deployed consent-management tag or conversion tracking in source.
  The dormant homepage AdSense integration requires the publisher's Google
  Privacy & messaging CMP. Before enabling it, publish the correct site's
  message, configure equally accessible accept/reject choices and the vendor
  disclosures, verify age-appropriate handling and update the notice. Install
  only the consent-message tag on the homepage and privacy page, update the CSP
  for the reviewed integration, and test rejection, granular choices,
  withdrawal, repeat visits and unavailable CMP. Loading a general ad tag as
  the CMP bootstrap would contact advertising servers before permission.
  [Google's CMP requirements](https://support.google.com/adsense/answer/13554116)
  and [Google Privacy & messaging API](https://developers.google.com/funding-choices/fc-api-docs).
