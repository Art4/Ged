# Housekeeping

Recurring maintenance for this project. Each run of the suite's Housekeeping checks every entry and works the
first one that has something to do, in one merge request. Ideas for a refactoring go on the open Housekeeping
ticket as comments.

Limit: 3 open Housekeeping merge requests

Every `npm` and `npx` command below runs in Docker, with `docker compose run --rm node` in front of it (`AGENTS.md`, *Commands*).

## Entries

- Security: `npm audit`. Check: it reports an advisory that no open issue names. Brought up with `npm audit fix`, run again until it changes nothing, never with `--force`, which also installs older versions. For what is left, per package of `package.json`: a newer major version without the advisories is installed with `npm install <package>@<version>`; where there is none, the package gets an issue that names the advisories. A version that needs a newer Node.js than the test workflow uses (npm warns with `EBADENGINE`) is not taken: the range of the package that brings it is narrowed in `package.json` to releases that fit, for example `~26.0.12` instead of `^26.0.12`, and the command is run again. The package gets an issue that names the Node.js version it waits for, the range to restore and the advisories that stay. Cut: one merge request for all of them.
- Updates: `npm update --dry-run`. Check: it lists a line that starts with `change`; lines with `add` alone may stay although the lock file is up to date. Brought up with `npm update`, run again until it changes nothing. A version that needs a newer Node.js than the test workflow uses (npm warns with `EBADENGINE`) is not taken: the range of the package that brings it is narrowed in `package.json` to releases that fit, for example `~26.0.12` instead of `^26.0.12`, and the command is run again. The package gets an issue that names the Node.js version it waits for and the range to restore. Cut: one merge request for all of them.
- Major upgrades: `npm outdated --json`. Check: it lists a package whose `latest` version has a higher major number than its `wanted` one. Cut: one merge request per package and major version.
- Re-check the project's quality tooling: is every tool set up so far still in place and running, and is there a further one to set up? File a ticket for each gap. Check: none, on every run with nothing else to do.
- ESLint's record of known errors (`eslint-suppressions.json`): `npx eslint .`. Check: it says that suppressions are left that do not occur anymore. Brought up with `npx eslint . --prune-suppressions`; only the record changes, never the code. Cut: one merge request.

## Left out

- Nothing so far.
