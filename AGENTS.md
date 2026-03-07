# godaddy-cli

Manage GoDaddy domains and DNS records.

## Commands

```bash
# Domains
godaddy-cli domains list                                    # List all domains
godaddy-cli domains get <domain>                            # Domain details (expiry, status, nameservers)
godaddy-cli domains available <domain>                      # Check availability

# DNS records
godaddy-cli dns list <domain>                               # List all records
godaddy-cli dns list <domain> --type TXT                    # Filter by type
godaddy-cli dns list <domain> --type TXT --name @           # Filter by type+name
godaddy-cli dns get <domain> --type A --name @              # Get specific record(s)
godaddy-cli dns add <domain> --type TXT --name @ --data "v=spf1 include:_spf.google.com ~all"
godaddy-cli dns add <domain> --type MX --name @ --data "mail.example.com" --priority 10
godaddy-cli dns replace <domain> --type A --name @ --data "1.2.3.4"
godaddy-cli dns replace <domain> --type TXT --name @ --data "val1" --data "val2"  # Multiple values
godaddy-cli dns delete <domain> --type TXT --name _dmarc

# Email verification
godaddy-cli dns verify-email <domain>                       # Check SPF, DKIM, DMARC
```

## Examples

```bash
# Add email authentication records
godaddy-cli dns add example.com --type TXT --name @ --data "v=spf1 include:_spf.google.com ~all"
godaddy-cli dns add example.com --type TXT --name _dmarc --data "v=DMARC1; p=none; rua=mailto:dmarc@example.com"
godaddy-cli dns add example.com --type TXT --name default._domainkey --data "v=DKIM1; k=rsa; p=MIGf..."

# Point domain to IP
godaddy-cli dns replace example.com --type A --name @ --data "123.45.67.89"

# Add CNAME
godaddy-cli dns add example.com --type CNAME --name www --data "@"
```

Requires `.env` with `GODADDY_API_KEY`, `GODADDY_API_SECRET`. See `.env.example`.
