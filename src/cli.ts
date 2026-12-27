#!/usr/bin/env node

import { parseArgs } from "node:util";
import { build } from "./build.js";
import { dev, preview } from "./server.js";
import { getErrorMessage } from "./utils/error.utils.js";

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      mode: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, path] = positionals;
  if (values.help || !command) {
    console.log("docupress build docs\ndocupress build docs --mode portable");
    return;
  }
  if (positionals.length > 2) throw new Error("Expected one documentation directory");
  if (values.mode !== undefined && (command !== "build" || values.mode !== "portable")) {
    throw new Error("Use --mode portable only for portable builds.");
  }
  switch (command) {
    case "build": return build(path, { mode: values.mode ?? "static" });
    case "dev": return dev(path);
    case "preview": return preview(path);
    default: throw new Error(`Unknown command: ${command}`);
  }
}

main().catch(error => {
  console.error("Program exception:", getErrorMessage(error));
  process.exitCode = 1;
});
