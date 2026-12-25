# Contributing to CashVault

Thank you for your interest in contributing to CashVault.

CashVault is a personal finance application. Contributions should prioritize correctness, privacy, security, accessibility, and a consistent user experience. This guide explains how to propose changes.

> **Project status:** CashVault is developed and maintained by its project owner. Submitting a contribution does not guarantee that it will be accepted or merged.

## Ways to contribute

You can help by:

- Reporting reproducible bugs.
- Suggesting improvements through GitHub Discussions or Issues.
- Improving documentation and the Wiki.
- Adding or improving tests.
- Fixing bugs or implementing an agreed feature.
- Reviewing proposed changes and testing releases.

For substantial changes, open an Issue or Discussion first so the scope can be discussed before you spend time implementing it.

## Before you start

1. Read the README and relevant Wiki pages.
2. Search existing Issues and Discussions to avoid duplicates.
3. For a significant change, describe the problem and proposed solution before opening a pull request.
4. Do not begin work on an issue unless it is open for contribution or the maintainer has agreed that the work is welcome.

## Development workflow

1. Fork the repository.
2. Clone your fork.
3. Create a focused branch from the repository's current default branch.
4. Install dependencies using the package manager and lockfile already used by the project.
5. Make the smallest coherent change that solves the problem.
6. Run the relevant checks available in the project, including tests and lint/build checks where applicable.
7. Commit your changes and push the branch to your fork.
8. Open a pull request against the project's default branch.

Suggested branch names:

- `fix/short-description`
- `feat/short-description`
- `docs/short-description`
- `test/short-description`

Follow the repository's existing conventions if they differ.

## Code and design expectations

- Follow the patterns and architecture already present in the codebase.
- Prefer focused changes over unrelated refactoring.
- Preserve existing behavior unless the change intentionally modifies it.
- Avoid adding dependencies unless they provide clear value; explain new dependencies in the pull request.
- Do not introduce secrets, credentials, private keys, tokens, or real user data.
- Do not weaken security rules, tests, validation, or error handling to make a change pass.
- Do not change production behavior solely to satisfy a test without explaining why the behavior should change.
- Keep UI changes consistent with the existing CashVault design.
- Add or update tests when behavior changes, where practical.
- Update documentation when a change affects setup, configuration, behavior, or user-facing workflows.

## Pull request expectations

A pull request should:

- Explain the problem and the proposed solution.
- Link the related Issue or Discussion, if one exists.
- Describe user-visible behavior changes.
- List the checks you ran and their results.
- Include screenshots or a short recording for meaningful UI changes.
- Identify migrations, compatibility concerns, or configuration changes.
- Be limited to one main purpose whenever possible.

The maintainer may request changes, ask for clarification, or close a pull request that is out of scope, incomplete, unsafe, or inconsistent with the project's direction.

## Tests and checks

Run the checks defined by the repository's current `package.json` and CI workflow. Do not assume a command exists: inspect the available scripts first.

If you cannot run a check, say so in your pull request and explain why. Never claim that tests passed if they were not run.

## Security and privacy

CashVault handles financial information. Treat security and privacy issues with extra care.

- Never include real financial records, personal information, production database exports, or user credentials in issues, pull requests, screenshots, fixtures, or tests.
- Use synthetic test data.
- Do not publicly disclose an exploitable vulnerability. Follow [SECURITY.md](SECURITY.md).
- Do not add analytics, telemetry, external requests, or data collection without prior discussion and maintainer approval.
- Do not change authentication, authorization, Firebase Security Rules, data handling, encryption, or recovery behavior without prior discussion and explicit maintainer approval.

## Communication

Be respectful, constructive, and open to feedback. Explain technical trade-offs and keep discussions focused on the project and its users.

## License and contribution terms

By submitting a contribution, you confirm that you have the right to submit it and that it does not knowingly infringe another person's rights.

Your contribution will be distributed under the license that applies to the repository. Check the repository's `LICENSE` file before contributing. If the repository does not yet contain a license, ask the maintainer to clarify the applicable terms before submitting work intended for distribution.

Thank you for helping improve CashVault.
