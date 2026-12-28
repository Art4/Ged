# Working on Ged

Ged is an Electron app that is still in use on Windows. It gets no new features and no new releases; changes are refactoring and maintenance.

## Rules

- **Keep the behaviour.** What a user sees, types or finds on disk stays the same: the input formats, the commands, the settings and their stored keys, the Windows paths. A change that needs different behaviour is not made; describe it in an issue for a human.
- **Keep the end-of-life guard.** `isGedEol` in `main.js` stops the update check from 2025-10-01 on. It is always true today, but neither it, its date nor the update code behind it is dead code: leave them as they are.
- **No tags and no releases.** Never create a Git tag or a GitHub release, and never run `npm run publish` or `npm run deploy`. Do not raise the version in `package.json`.
- **Pull requests only.** Every change to `main` goes through a pull request, merged with a merge commit once the test jobs on Ubuntu and Windows are green. No force-push to `main`.

**Refactoring ideas.** When you come across a possible refactoring while doing other work, post it as a comment on the open Housekeeping ticket (`docs/agents/issue-tracker.md`, **Housekeeping**), without asking first: where it is, what would change, and why. One comment per idea, and only for a change to the structure of the code that keeps its behaviour. Leave out what a ticket names already or a human turned down, closed tickets included. Bugs, security weaknesses and credentials do not go there: tell the human. When two Housekeeping tickets are open, take the younger.

## Commands

**Node.js, npm and every tool run only in Docker, never on the host.** That holds for `npm`, `npx` and `node`, for each tool from `node_modules/`, and for a quick check too. Wherever a text of this project or a tool's own help names such a command, put `docker compose run --rm node` in front of it:

| Command | What it does |
| --- | --- |
| `docker compose build node` | builds the image, once and after a change under `.docker/` |
| `docker compose run --rm node npm ci` | installs the dependencies |
| `docker compose run --rm node npm test` | runs the type check and the Jasmine tests; they have to pass on Linux and on Windows |
| `docker compose run --rm node npm run coverage` | runs the same tests and fails below the floor in `.c8rc.json` |
| `docker compose run --rm node npx eslint .` | runs ESLint |
| `docker compose run --rm node npm run webpack` | builds the assets of the pages into `pages/dist/` |
| `docker compose run --rm electron` | starts the app on a virtual screen, fails when it does not come up or reports an error, and leaves a picture in `dist/app-start.png`; needs the assets of the pages, and `docker compose build electron` once |
| `docker compose run --rm windows` | builds the assets and the installer for Windows into `dist/`, with Wine; the first call downloads an image of about 5 GB. It publishes nothing. Only for a change to Electron, electron-builder or the packaging, or when a human asks |

- The `Makefile` has short forms of these commands, such as `make test`; `make` alone lists them.
- The container sees this folder alone, as `/app`. For a copy of the repository elsewhere, a Git worktree say, run the command in that folder: it has the same `docker-compose.yml`. Temporary files a tool has to read go into a folder Git ignores.
- It runs as the user `1000:1000`. Set `DOCKER_UID` and `DOCKER_GID` where yours differs; `make` does that by itself.
- The GitHub workflow runs without Docker, since it tests on Windows too. Its `node-version` and the version in `.docker/Dockerfile` are raised together; the image of `windows` brings a Node.js of its own.
