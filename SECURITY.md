# Security policy

NyayAI handles advocates' client matters, so we take security reports seriously.

## Reporting a vulnerability

Please do **not** open a public issue. Email the maintainers privately (see the GitHub profile of
@Keshav-behl) with a description, steps to reproduce and the impact. We aim to reply within 72 hours.

## Rules for contributors

- Never commit `.env` files, API keys, tokens or real client data. CI runs gitleaks on every push.
- Run `pre-commit install` once after cloning.
- Secrets live only in the hosting provider's environment settings.
