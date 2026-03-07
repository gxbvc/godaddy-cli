import { program } from "commander";
import { registerDomains } from "./commands/domains.js";
import { registerDns } from "./commands/dns.js";

program
  .name("godaddy-cli")
  .description("CLI for managing GoDaddy domains and DNS records")
  .version("1.0.0");

registerDomains(program);
registerDns(program);

program.parse();
