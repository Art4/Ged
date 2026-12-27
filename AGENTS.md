# Working on Ged

Ged is an Electron app that is still in use on Windows. It gets no new features and no new releases; changes are refactoring and maintenance.

## Rules

- **Keep the behaviour.** What a user sees, types or finds on disk stays the same: the input formats, the commands, the settings and their stored keys, the Windows paths. A change that needs different behaviour is not made; describe it in an issue for a human.
- **Keep the end-of-life guard.** `isGedEol` in `main.js` stops the update check from 2025-10-01 on. It is always true today, but neither it, its date nor the update code behind it is dead code: leave them as they are.
- **No tags and no releases.** Never create a Git tag or a GitHub release, and never run `npm run publish` or `npm run deploy`. Do not raise the version in `package.json`.
- **Pull requests only.** Every change to `main` goes through a pull request, merged with a merge commit once the test jobs on Ubuntu and Windows are green. No force-push to `main`.

**Refactoring ideas.** When you come across a possible refactoring while doing other work, post it as a comment on the open Housekeeping ticket (`docs/agents/issue-tracker.md`, **Housekeeping**), without asking first: where it is, what would change, and why. One comment per idea, and only for a change to the structure of the code that keeps its behaviour. Leave out what a ticket names already or a human turned down, closed tickets included. Bugs, security weaknesses and credentials do not go there: tell the human. When two Housekeeping tickets are open, take the younger.

## Commands

- `npm ci` installs the dependencies.
- `npm test` runs the type check and the Jasmine tests. It has to pass on Linux and on Windows.
- `npm run webpack` builds the assets of the pages into `pages/dist/`.
