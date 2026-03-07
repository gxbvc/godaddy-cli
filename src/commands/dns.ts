import { Command } from "commander";
import { apiFetch, ok, fail } from "../config.js";

export function registerDns(program: Command) {
  const dns = program.command("dns").description("Manage DNS records");

  dns
    .command("list <domain>")
    .description("List DNS records (optionally filter by type)")
    .option("--type <type>", "Record type (A, AAAA, CNAME, MX, TXT, NS, SRV, etc.)")
    .option("--name <name>", "Record name filter")
    .action(async (domain: string, opts: { type?: string; name?: string }) => {
      let path = `/v1/domains/${domain}/records`;
      if (opts.type) {
        path += `/${opts.type}`;
        if (opts.name) {
          path += `/${opts.name}`;
        }
      }
      const data = await apiFetch(path);
      ok({ records: data });
    });

  dns
    .command("get <domain>")
    .description("Get specific DNS record(s) by type and name")
    .requiredOption("--type <type>", "Record type")
    .requiredOption("--name <name>", "Record name (use @ for root)")
    .action(async (domain: string, opts: { type: string; name: string }) => {
      const data = await apiFetch(
        `/v1/domains/${domain}/records/${opts.type}/${opts.name}`
      );
      ok({ records: data });
    });

  dns
    .command("add <domain>")
    .description("Add a DNS record")
    .requiredOption("--type <type>", "Record type")
    .requiredOption("--name <name>", "Record name (use @ for root)")
    .requiredOption("--data <data>", "Record data/value")
    .option("--ttl <ttl>", "TTL in seconds", "3600")
    .option("--priority <priority>", "Priority (for MX, SRV)")
    .action(
      async (
        domain: string,
        opts: {
          type: string;
          name: string;
          data: string;
          ttl: string;
          priority?: string;
        }
      ) => {
        const record: Record<string, unknown> = {
          type: opts.type,
          name: opts.name,
          data: opts.data,
          ttl: parseInt(opts.ttl, 10),
        };
        if (opts.priority !== undefined) {
          record.priority = parseInt(opts.priority, 10);
        }
        await apiFetch(`/v1/domains/${domain}/records`, {
          method: "PATCH",
          body: [record],
        });
        ok({ added: record });
      }
    );

  dns
    .command("replace <domain>")
    .description("Replace all records for a given type+name")
    .requiredOption("--type <type>", "Record type")
    .requiredOption("--name <name>", "Record name (use @ for root)")
    .requiredOption("--data <data...>", "Record data/value(s)")
    .option("--ttl <ttl>", "TTL in seconds", "3600")
    .option("--priority <priority>", "Priority (for MX, SRV)")
    .action(
      async (
        domain: string,
        opts: {
          type: string;
          name: string;
          data: string[];
          ttl: string;
          priority?: string;
        }
      ) => {
        const records = opts.data.map((d) => {
          const rec: Record<string, unknown> = {
            data: d,
            ttl: parseInt(opts.ttl, 10),
          };
          if (opts.priority !== undefined) {
            rec.priority = parseInt(opts.priority, 10);
          }
          return rec;
        });
        await apiFetch(`/v1/domains/${domain}/records/${opts.type}/${opts.name}`, {
          method: "PUT",
          body: records,
        });
        ok({ replaced: { type: opts.type, name: opts.name, records } });
      }
    );

  dns
    .command("delete <domain>")
    .description("Delete record(s) by type and name")
    .requiredOption("--type <type>", "Record type")
    .requiredOption("--name <name>", "Record name")
    .action(async (domain: string, opts: { type: string; name: string }) => {
      await apiFetch(`/v1/domains/${domain}/records/${opts.type}/${opts.name}`, {
        method: "DELETE",
      });
      ok({ deleted: { type: opts.type, name: opts.name } });
    });

  dns
    .command("verify-email <domain>")
    .description("Check if SPF, DKIM, DMARC records exist")
    .action(async (domain: string) => {
      const results: Record<string, unknown> = {};

      // SPF — TXT record on @ containing v=spf1
      const spfRecords = (await apiFetch(
        `/v1/domains/${domain}/records/TXT/@`
      )) as Array<{ data: string }>;
      const spf = spfRecords?.find((r) => r.data.includes("v=spf1"));
      results.spf = spf ? { found: true, value: spf.data } : { found: false };

      // DMARC — TXT record on _dmarc
      try {
        const dmarcRecords = (await apiFetch(
          `/v1/domains/${domain}/records/TXT/_dmarc`
        )) as Array<{ data: string }>;
        const dmarc = dmarcRecords?.find((r) => r.data.includes("v=DMARC1"));
        results.dmarc = dmarc
          ? { found: true, value: dmarc.data }
          : { found: false };
      } catch {
        results.dmarc = { found: false };
      }

      // DKIM — look for common DKIM selector TXT records
      const selectors = [
        "default._domainkey",
        "google._domainkey",
        "k1._domainkey",
        "s1._domainkey",
        "s2._domainkey",
        "mail._domainkey",
        "smtp._domainkey",
      ];
      const dkimResults: Array<{ selector: string; value: string }> = [];
      for (const sel of selectors) {
        try {
          const dkimRecords = (await apiFetch(
            `/v1/domains/${domain}/records/TXT/${sel}`
          )) as Array<{ data: string }>;
          if (dkimRecords?.length > 0) {
            for (const r of dkimRecords) {
              dkimResults.push({ selector: sel, value: r.data });
            }
          }
        } catch {
          // selector not found, skip
        }
      }
      // Also check for CNAME DKIM records
      for (const sel of selectors) {
        try {
          const dkimCnames = (await apiFetch(
            `/v1/domains/${domain}/records/CNAME/${sel}`
          )) as Array<{ data: string }>;
          if (dkimCnames?.length > 0) {
            for (const r of dkimCnames) {
              dkimResults.push({ selector: `${sel} (CNAME)`, value: r.data });
            }
          }
        } catch {
          // not found
        }
      }
      results.dkim =
        dkimResults.length > 0
          ? { found: true, records: dkimResults }
          : { found: false };

      ok(results);
    });
}
