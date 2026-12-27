# Plan: Build godaddy-cli

## Overview

A TypeScript CLI wrapping the GoDaddy REST API for managing domains and DNS records. Auth via `sso-key {key}:{secret}` header. Base URL: `https://api.godaddy.com`.

## Scope

Primary use case: managing DNS records for a client's domains (adding SPF/DKIM/DMARC for cold email sending domains, pointing domains to landing pages, etc.). Secondary: listing domains, checking availability.

## Architecture

Follow the TypeScript tool template from `~/tools/agent-toolkit/BEST_PRACTICES.md`:

```
godaddy-cli/
├── bin/
│   └── godaddy-cli.js    # #!/usr/bin/env node → import "../dist/cli.js"
├── src/
│   ├── cli.ts             # Commander program definition
│   ├── config.ts          # dotenv loading + env var validation
│   └── commands/
│       ├── domains.ts     # domains list, get, available
│       └── dns.ts         # dns list, get, add, replace, delete, verify-email
├── package.json           # "type": "module", bin field
├── tsconfig.json          # ES2022, Node16 module resolution, strict
├── .env.example
├── .gitignore             # .env, node_modules/, dist/
├── AGENTS.md
├── README.md
└── plans/
```

Global access via `npm link` which creates the `godaddy-cli` command from `package.json` bin field.

## Authentication

Simple API key auth — every request includes:
```
Authorization: sso-key {GODADDY_API_KEY}:{GODADDY_API_SECRET}
```

No OAuth, no token refresh. Simplest possible auth.

## Environment Variables

```env
GODADDY_API_KEY=
GODADDY_API_SECRET=
```

## Commands to Implement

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

`--pretty` flag for human-readable tables.

## Dependencies

```json
{
  "dependencies": {
    "commander": "^14.0.0",
    "dotenv": "^17.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "tsx": "^4.21.0",
    "typescript": "^5.9.0"
  }
}
```

No SDK needed — the GoDaddy API is simple REST. Use native `fetch` (Node 18+).

## Implementation Steps

1. **Scaffold project**: `package.json`, `tsconfig.json`, `.env.example`, `.gitignore`, `bin/godaddy-cli.js`
2. **Implement `config.ts`**: Load and validate `GODADDY_API_KEY` and `GODADDY_API_SECRET`
3. **Implement HTTP helper**: `apiRequest(method, path, body?)` with auth header and JSON envelope
4. **Implement `domains` commands**: list, get, available
5. **Implement `dns` commands**: list, get, add, replace, delete
6. **Implement `dns verify-email`**: Check SPF/DKIM/DMARC records
7. **Write AGENTS.md and README.md**
8. **Build, npm link, test**
9. **Register**: Add to `~/tools/sync.sh` and `~/tools/AGENTS.md`

## Testing

```bash
# After implementation, test with the client's credentials:
cd ~/projects/acme

# List domains
bin/godaddy-cli domains list

# List DNS for example.com
bin/godaddy-cli dns list example.com

# Check email DNS setup
bin/godaddy-cli dns verify-email example.com
```

## Key Considerations

- **Rate limits**: 60 requests/minute. Not an issue for CLI use.
- **No pagination**: Domain lists and DNS record lists are not paginated.
- **TTL**: DNS add/replace commands should accept an optional `--ttl` flag (default 600).
- **Production vs OTE**: Use `api.godaddy.com` for production (not `api.ote-godaddy.com`).

## Reference

- API docs: https://developer.godaddy.com/doc/endpoint/domains
- Auth: `Authorization: sso-key {API_KEY}:{API_SECRET}`
- Base URL: `https://api.godaddy.com`
