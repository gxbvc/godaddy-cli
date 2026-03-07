import { Command } from "commander";
import { apiFetch, ok } from "../config.js";

export function registerDomains(program: Command) {
  const domains = program.command("domains").description("Manage domains");

  domains
    .command("list")
    .description("List all domains in account")
    .action(async () => {
      const data = await apiFetch("/v1/domains");
      ok({ domains: data });
    });

  domains
    .command("get <domain>")
    .description("Get domain details")
    .action(async (domain: string) => {
      const data = await apiFetch(`/v1/domains/${domain}`);
      ok(data);
    });

  domains
    .command("available <domain>")
    .description("Check domain availability")
    .action(async (domain: string) => {
      const data = await apiFetch(
        `/v1/domains/available?domain=${encodeURIComponent(domain)}`
      );
      ok(data);
    });
}
