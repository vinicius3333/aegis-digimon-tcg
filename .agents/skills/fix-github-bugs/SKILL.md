---
name: fix-github-bugs
description: Investigate and fix open Aegis GitHub bug reports in a new worktree, using private feedback evidence, exact replays and guarded Oracle VPS diagnostics. Use for a GitHub bug sweep or a specific GitHub bug; route release and feedback closure to aegis-release-feedback-closeout.
---

# Fix GitHub bugs

Read repository instructions and the development, replay and testing guidance. List open issues with `gh issue list --state open --limit 100 --json number,title,labels,body,url`; paginate when necessary. Read each bug's full body, comments and attachments with `gh issue view`. Exclude feature and card-set trackers from a bug sweep. Identify duplicate symptoms without assuming identical causes.

Create a fresh `fix/` worktree from current `origin/develop`, preserving existing checkouts. Use the public Orca CLI when the repository is Orca-managed. Use the Node and pnpm versions in `package.json`, install with the frozen lockfile, build shared contracts, and start with `pnpm dev`. Restart compiled API processes after API changes.

## Recover evidence

Match GitHub references to `feedback_reports` through the authorized admin interface or a bounded read-only database query. Read `docs/FEEDBACK.md` and `COLLECTIONS.md` for current fields. Public issues can omit private diagnostic context and replay references. Retrieve only the rows and diagnostic fields needed; keep secrets out of output and private evidence in ignored `.local/` or `replays/`.

For any replay or match ID, follow [replay guidance](../../../internal-docs/ai/replays.md) before constructing a synthetic reproduction. Resolve earlier divergence before relying on the result. If exact evidence is unavailable, say so and distinguish a synthetic regression from reproduction of the original match.

The user may authorize the configured Oracle SSH alias for investigation. Read the remote host's `AGENTS.md` first. Run every ad-hoc log read or analysis through `aegis-safe`, narrow by time and match/error ID, stream bounded results, and run one heavy command at a time. Do not bypass resource guards, restart containers, or modify production as part of an investigation.

### Read votes, comments and replays

Players vote on each report and comment on it. Read both before you judge the report, and treat them as claims to check, not as verdicts.

[feedback-evidence.sql](feedback-evidence.sql) returns the report, votes, comments, status history and saved replay for each issue number. It is read-only, stops after 20 seconds and leaves out account IDs and diagnostics. The host rules forbid `docker exec` unless the user asks for it, so name the issues and get an explicit yes before each run.

Find the Postgres container with `ssh oracle-vps 'docker ps --format "{{.Names}}"'`, then run one query for all the issues:

```sh
ISSUES=<number>,<number>
CONTAINER=<postgres-container>
mkdir -p .local/feedback replays
ssh oracle-vps "aegis-safe sg docker -c 'docker exec -i $CONTAINER sh -c \"psql -X -q -v ON_ERROR_STOP=1 -v issues=$ISSUES -U \\\"\\\$POSTGRES_USER\\\" -d \\\"\\\$POSTGRES_DB\\\"\"'" \
  < .agents/skills/fix-github-bugs/feedback-evidence.sql > .local/feedback/evidence.json
jq -r '.[] | select(.replay) | .feedback.id' .local/feedback/evidence.json | while read -r id; do
  jq --argjson id "$id" '.[] | select(.feedback.id == $id) | .replay' .local/feedback/evidence.json > "replays/report-$id.json"
done
```

`aegis-safe` drops the Docker group and `sg docker` restores it inside the same resource limits. `attached_replay` holds the player's own replay file as base64 gzip.

When a replay runs without divergence and the engine refuses the reported action, look for a legal reason in the state at that input. Change only that condition and confirm that the engine now offers the action. If it does, report "not a bug" with that evidence.

## Correct and prove

Use `verify-card-implementation` for card/rules defects and `fix-discord-bug` when evidence originates in Discord. Check printed text and official rulings. Build a behavior-named regression that fails on the reported symptom before fixing the authoritative product code. Resolve all decisions and assert final zones, costs and turn progression. Sweep callers/cards sharing the faulty mechanism and distinguish same-root defects from unrelated findings.

Apply `coding-style`, `enums` when relevant, and `quality-gate`. Synchronize changed card IR snapshots. Run API suites with one worker and no file parallelism. Run relevant regressions, type checking, the full style gate and `git diff --check`; report baseline failures and unrun checks accurately.

## Record before and after

Do this when the user asks for a PR and the defect shows in the browser. If nothing is visible, put the failing and passing test output in the PR instead.

1. Create a detached worktree at the unfixed base with `git worktree add --detach <path> "$(git merge-base HEAD origin/develop)"` and install there. In both worktrees, run `pnpm --filter @aegis/shared build` and `pnpm --filter @aegis/api build`, because the browser suite runs the compiled API.
2. Put the same temporary `apps/web/e2e/tmp-recording.spec.ts` in both worktrees. Build its fixture from the behavior, with no player names or replay data. Drive the real UI through `ScenarioPage`, and assert the wrong result for `before` and the right one for `after`:

   ```ts
   const size = { width: 1440, height: 900 };
   test.use({ viewport: size, video: { mode: "on", size } });

   test("recording", async ({ scenario, page }, info) => {
     await scenario.openFixture(fixture, "normal", "none");
     await scenario.idle();
     await scenario.resolveUntil(isResolved, async (decision) => {
       await page.waitForTimeout(1500);
       await page.screenshot({ path: info.outputPath(`${decision.kind}.png`) });
       return answerFor(decision);
     });
     await page.waitForTimeout(2500);
     await page.screenshot({ path: info.outputPath("result.png") });
     expect(isDefectVisible).toBe(process.env.RECORD_PHASE === "before");
   });
   ```

   Pass `"none"` when seat 0 has no egg and no raising Digimon, because the game then skips Breeding. The fixed pauses are only for the viewer; never copy them into a committed test.

3. Record each worktree on its own three free ports. If a port is busy, choose another one; do not stop a process you did not start.

   ```sh
   cd apps/web && RECORD_PHASE=before AEGIS_E2E_WEB_PORT=4205 AEGIS_E2E_EDGE_PORT=2599 AEGIS_E2E_SERVER_PORT=2600 \
     pnpm exec playwright test tmp-recording.spec.ts --output=../../.local/recording
   ```

4. Look at the screenshots and video frames. Confirm that both runs show the same board and action, that only the defect differs, and that no private data appears.
5. Cut the loading time and convert each video: `ffmpeg -ss <seconds> -i video.webm -an -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart before.mp4`.
6. Upload with `gh image --repo <owner>/<repo> before.mp4 after.mp4 before.png after.png`. It needs the `drogers0/gh-image` extension and a GitHub session in the browser. An upload is public and cannot be undone here. If some files fail with `uploadToken not found` while `gh image check-token` passes, retry only those files, one at a time.
7. Delete the temporary spec from both worktrees and remove the detached worktree before you push.

Fill in the PR template with base `develop`. Under Validation, put each video URL alone on its own line so that GitHub shows a player; images can go side by side in a table. Refer to the issue with `Refs #<number>`, and keep votes, comments, player names and replay records out of the PR.

## Connection incidents

For connection incidents, correlate the report's timestamp, client/server revisions and private diagnostic IDs with bounded server evidence. A current healthy endpoint does not disprove an earlier interruption. Keep an incident unconfirmed when no reliable reproduction or root cause exists.

## Delivery and closure

Report every in-scope issue separately with evidence, root cause or uncertainty, fix, tests and delivery state. Keep local corrections distinct from deployed repairs. Do not infer authorization to publish, deploy, message players or close reports from a request to investigate and fix locally.

For authorized release and closure, continue with the installed `aegis-release-feedback-closeout` skill. Pass issue numbers, feedback IDs, regression commands and verified findings without exposing private records. That workflow verifies deployment, localized feedback replies, idempotent confirmed-bug points and independent GitHub closure. Leave reports open until the authorized delivery and closure conditions are met.
