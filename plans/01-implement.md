# Plan: Build godaddy-cli

## Overview

A TypeScript CLI wrapping the GoDaddy REST API for managing domains and DNS records. Auth via `sso-key {key}:{secret}` header. Base URL: `https://api.godaddy.com`.

## Scope

Primary use case: managing DNS records for Trigg Watson's domains (adding SPF/DKIM/DMARC for cold email sending domains, pointing domains to landing pages, etc.). Secondary: listing domains, checking availability.

## Architecture

Follow the TypeScript tool template from `~/tools/agent-toolkit/BEST_PRACTICES.md`:

```
godaddy-cli/
├── bin/godaddy-cli.js      # #!/usr/bin/env node → import "../dist/cli.js"
├── src/
│   ├── cli.ts              # Commander program definition
│   ├── config.ts           # dotenv loading + env var validation
│   └── commands/
│       ├── domains.ts      # domains list, get, available
│       └── dns.ts          # dns list, get, add, replace, delete, verify-email
├── package.json            # "type": "module", bin field, build/dev scripts
├── tsconfig.json           # ES2022, Node16 module resolution, strict
├── .env.example            # GODADDY_API_KEY=, GODADDY_API_SECRET=
├── .gitignore              # .env, node_modules/, dist/
├── AGENTS.md               # LLM-facing terse command reference
├── README.md               # Human-facing docs
└── plans/                  # This directory
```

Global access via `npm link` (adds `godaddy-cli` to PATH automatically).

## API Endpoints to Implement

All endpoints use `Authorization: sso-key {KEY}:{SECRET}` header.

### Domains

| Command | Method | Endpoint | Description |
|---------|--------|----------|-------------|
| `domains list` | GET | `/v1/domains` | List all domains in account |
| `domains get <domain>` | GET | `/v1/domains/{domain}` | Get domain details (expiry, status, nameservers) |
| `domains available <domain>` | GET | `/v1/domains/available?domain={domain}` | Check domain availability |

### DNS Records

| Command | Method | Endpoint | Description |
|---------|--------|----------|-------------|
| `dns list <domain>` | GET | `/v1/domains/{domain}/records` | List all DNS records |
| `dns list <domain> --type TXT` | GET | `/v1/domains/{domain}/records/{type}` | Filter by record type |
| `dns get <domain> --type A --name @` | GET | `/v1/domains/{domain}/records/{type}/{name}` | Get specific record(s) |
| `dns add <domain> --type TXT --name @ --data "v=spf1..."` | PATCH | `/v1/domains/{domain}/records` | Add a DNS record |
| `dns replace <domain> --type TXT --name @` | PUT | `/v1/domains/{domain}/records/{type}/{name}` | Replace record(s) for type+name |
| `dns delete <domain> --type TXT --name _dmarc` | DELETE | `/v1/domains/{domain}/records/{type}/{name}` | Delete record(s) by type+name |

### Convenience Commands

| Command | Description |
|---------|-------------|
| `dns verify-email <domain>` | Check if SPF, DKIM, DMARC records exist for a domain |

## Output Format

Standard JSON envelope per BEST_PRACTICES.md:

```json
{"ok": true, "data": {"domains": [...]}}
{"ok": false, "error": "Domain not found", "code": "NOT_FOUND"}
```

## Implementation Steps

1. **Scaffold files**: Create `package.json`, `tsconfig.json`, `bin/godaddy-cli.js`, `src/cli.ts`, `src/config.ts`, `.env.example`, `.gitignore`
2. **HTTP helpers**: Shared `apiFetch` function with auth header in `src/config.ts`
3. **Implement domain commands**: `src/commands/domains.ts` — `list`, `get`, `available`
4. **Implement DNS commands**: `src/commands/dns.ts` — `list`, `get`, `add`, `replace`, `delete`
5. **Implement convenience**: `dns verify-email` in `src/commands/dns.ts`
6. **Write AGENTS.md and README.md**
7. **Build and link**: `npm install && npm run build && npm link`
8. **Register**: Add to `~/tools/sync.sh` and `~/tools/AGENTS.md`

## Testing

```bash
# After implementation, test with Trigg's credentials:
godaddy-cli domains list
godaddy-cli dns list triggmagic.com
godaddy-cli dns verify-email triggmagic.com
```

## Rate Limits

GoDaddy API: 60 requests/minute. No pagination needed for domains (most accounts have <100). DNS record lists are not paginated.

## Reference

- API docs: https://developer.godaddy.com/doc/endpoint/domains
- Auth: `Authorization: sso-key {API_KEY}:{API_SECRET}`
- Base URL: `https://api.godaddy.com`
