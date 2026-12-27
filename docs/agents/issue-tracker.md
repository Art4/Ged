# Issue tracker: GitHub

Tickets are issues of the GitHub repository `Art4/Ged`, the remote `origin`.

## Refactoring operations

Used by `/continuous-refactoring-run`.

- **Search**: `gh issue list --state all --search "<words>" --json number,title,state,labels,updatedAt` searches title and text, open and closed together; `--state open` narrows it to the open ones. Raise `--limit` when the default of 30 cuts the list.
- **Done**: an issue closed as completed: `gh api repos/{owner}/{repo}/issues/<n> --jq .state_reason` gives `completed`. Mark one finished with `gh issue close <n> --reason completed`.
- **Merge requests**: pull requests on this GitHub repository, via `gh pr`.
- **Candidate**: the label `refactoring`, set with `gh issue edit <n> --add-label refactoring` or `--label refactoring` on `gh issue create`. List the open ones with `gh issue list --state open --label refactoring --json number,title,labels,updatedAt`. Missing on the repository → `gh label create refactoring --description "Worked by the skill suite"` once.
- **Linked merge request**: the pull request's description carries `Closes #<issue>`. From the issue: `gh issue view <n> --json closedByPullRequestsReferences`.
- **Claim**: `gh issue edit <n> --add-assignee @me`.
- **Rejected**: an issue closed as not planned, the reason in its closing comment: `gh issue close <n> --reason "not planned" --comment "<reason>"`. Found again with **Search**, its query extended by `reason:"not planned"`.
- **Blocked by**: a line `Blocked by: #<n>, #<n>` in the issue's description. The issue is unblocked when every issue on that line is done.
- **Housekeeping**: the list is `docs/refactoring/housekeeping.md`. The Housekeeping ticket is made with `gh issue create --title "Housekeeping <YYYY-MM-DD>" --body "<text>"`: a title that names Housekeeping and the date it was opened, a text that says the ticket collects refactoring ideas as comments, and the line `<!-- continuous-refactoring:housekeeping-ticket -->`. It carries no Candidate mark: runs find it through this bullet. The open one is listed with `gh issue list --state open --search "Housekeeping in:title" --json number,title`.
