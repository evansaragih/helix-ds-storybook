# Cleanup: untrack `src/*` except `src/data`

**Delete this file once done.**

## Why
`.gitignore` now ignores everything in `src/` except `src/data`, but gitignore only blocks *new* untracked files — it does not remove files already tracked by git. 111 tracked files under `src/` (excluding `src/data`) are still in the repo and will still be on remote until explicitly untracked.

## Steps

1. Untrack the files (keeps them on disk locally, just removes from git tracking):
   ```
   git rm -r --cached src -- ':!src/data'
   ```

2. Stage the `.gitignore` change:
   ```
   git add .gitignore
   ```

3. Commit:
   ```
   git commit -m "chore: untrack src/* except src/data"
   ```

4. Push:
   ```
   git push
   ```

## After merging to main
Anyone with a local clone who pulls/merges this will have these files auto-deleted from their working tree (git removes tracked files that were deleted in the merged commit, as long as they have no uncommitted local changes to those files).

## Then
Delete this file (`CLEANUP_SRC_GITIGNORE.md`) — it's a one-time instruction doc, not meant to stay in the repo.
