# Housekeeping

Recurring maintenance for this project. Each run of the suite's Housekeeping checks every entry and works the
first one that has something to do, in one merge request. Ideas for a refactoring go on the open Housekeeping
ticket as comments.

Limit: 3 open Housekeeping merge requests

## Entries

- Security: `npm audit --json`. Check: it reports an advisory. Brought up with `npm update <package>`, or with `npm install <package>@<version>` where the range in `package.json` allows no fixed version. Cut: one merge request for all of them.
- Updates: `npm outdated --all --json`. Check: it lists a package whose `wanted` version is newer than its `current` one. Brought up with `npm update`. Cut: one merge request for all of them.
- Major upgrades: `npm outdated --json`. Check: it lists a package whose `latest` version has a higher major number than its `wanted` one. Cut: one merge request per package and major version.
- Re-check the project's quality tooling: is every tool set up so far still in place and running, and is there a further one to set up? File a ticket for each gap. Check: none, on every run with nothing else to do.
- ESLint's record of known errors (`eslint-suppressions.json`): `npx eslint .`. Check: it says that suppressions are left that do not occur anymore. Brought up with `npx eslint . --prune-suppressions`; only the record changes, never the code. Cut: one merge request.

## Left out

- Nothing so far.
