# Contributing

Thanks for taking a look at Jmeet. It's a school project, so changes are small and reviewed by hand. Open an issue first for anything bigger than a small fix.

## Ground rules

- Be kind and keep feedback about the work. The [Code of Conduct](CODE_OF_CONDUCT.md) applies everywhere in this project.
- Report security problems privately, as described in [SECURITY.md](SECURITY.md), never in a public issue.

## Reporting a bug or asking for a feature

Use the issue templates on the [Issues](https://github.com/Jevoel16/ITE183_Lab3_Google-OAuth-and-WebRTC--videocall-/issues/new/choose) tab. For a bug, include the steps to reproduce it, what you expected and what happened. For anything else, email me at [sprucetrap16@gmail.com](mailto:sprucetrap16@gmail.com).

## Setup

Follow Getting Started in the [README](README.md#getting-started).

## Branches and commits

- Branch from `main` as `feat/short-description` or `fix/short-description`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat: add CSV export` or `fix: keep the timer running after a reload`.
- The version (SemVer) is bumped once per release with `chore: release vX.Y.Z` and a tag, not in normal commits.

## Before you open a pull request

- Run the checks and make sure they pass:

  ```bash
  npm test
  ```

- Add a test for every bug fix and every new function with logic.
- Update the README in the same pull request if your change affects it (setup, features, screenshots, tech stack).
- Keep the pull request to one change, and fill in the pull request template.

## Project notes

- Also go through the [manual checklist](docs/testing.md#manual-checklist) before opening a pull request.
- Every key belongs in `config.bzg` and the certificate in `cert/`. Both are gitignored: never commit them, not even once, because they stay in the history.

## License

Jmeet uses the [Sprucetrap Source-Available License](LICENSE). By submitting a contribution, you agree to its section 6: the maintainer may use, change and relicense your contribution as part of the project.
