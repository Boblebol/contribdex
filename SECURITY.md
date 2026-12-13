# 🔒 Security Policy

## Supported Versions

Security fixes are shipped on the latest `1.x` release and back-aligned to the floating `@v1` GitHub Action tag.

| Version | Supported |
| :--- | :--- |
| `1.x` (`@v1`, `latest` on npm) | ✅ Yes |
| `< 1.0` | ❌ No |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, report them privately using one of these channels:

1. **GitHub Private Vulnerability Reporting** *(preferred)*: open a draft advisory at https://github.com/Boblebol/contribdex/security/advisories/new
2. **Email**: send details to **alexandre.enouf@gmail.com** with `[SECURITY] contribdex` in the subject line.

Please include:
- Affected version or commit SHA
- Reproduction steps or proof-of-concept (CLI command, workflow YAML, or crafted input)
- Potential impact (e.g. HTML/SVG injection, command injection in `git` provider, token exposure in CI workflows)

You will receive an acknowledgment within **72 hours** and a remediation timeline once confirmed.
