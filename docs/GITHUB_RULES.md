# Recommended GitHub repository rules

These are repository-owner settings to configure in GitHub Settings. Committing this document does not activate server-side branch protection or rulesets.

## Main branch ruleset

Create an active branch ruleset targeting `main`:

- Require a pull request before merging.
- Require the `verify` status check from the CI workflow.
- Require branches to be up to date before merging.
- Require conversation resolution.
- Block force pushes and branch deletion.
- Require linear history (use squash or rebase merge).
- Do not permit routine bypasses; keep administrator emergency bypass limited.
- Require signed commits only if all contributors and automation are configured to sign commits.

## Status check name

The workflow job is named `verify`. Select the exact check name shown by GitHub after a successful workflow run. Do not guess a check name before GitHub has published it.

## Pull request settings

- Enable squash merging; optionally enable rebase merging.
- Disable merge commits if linear history is required.
- Enable automatic deletion of merged head branches.
- Use the pull request template and issue forms in `.github/`.

## Security settings

- Enable Dependabot alerts and security updates.
- Enable secret scanning and push protection where available.
- Review CodeQL results.
- Keep Actions permissions read-only by default.
- Pin third-party Actions to full commit SHAs before high-assurance production use.

## Configure in GitHub

Open Settings → Rules → Rulesets → New branch ruleset, target `main`, add the rules above, then save as Active. Repository administrators are required to change these settings. GitHub Free supports rulesets for public repositories; availability differs for private repositories and plans.

Reference: [GitHub rulesets documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets).
