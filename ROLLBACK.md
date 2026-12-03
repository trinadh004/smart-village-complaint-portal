# Version Rollback Guide

The deployed application uses Git for source-code history and Vercel deployment history.

## Return to a released GitHub version

```bash
git fetch --tags origin
git checkout main
git reset --hard v1.0.0-full-stack-baseline
git push --force-with-lease origin main
```

For a safer temporary review, use:

```bash
git switch --detach v1.0.0-full-stack-baseline
```

Restore a specific commit:

```bash
git checkout <commit-id>
```

## Roll back the live Vercel deployment

1. Open the Vercel project dashboard.
2. Open **Deployments**.
3. Find the known-working deployment.
4. Open its menu and select **Promote to Production** or **Rollback**.

Vercel production rollback does not remove the Neon database records.

## Future updates

Create a branch before changing the application:

```bash
git switch -c feature/<change-name>
```

After testing and merging:

```bash
git tag -a v1.x.x -m "Release v1.x.x"
git push origin main --tags
```
