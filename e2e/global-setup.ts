import { execSync } from "node:child_process";

// Restores the demo data before every E2E run so tests start from a known state.
export default function globalSetup() {
  execSync("pnpm seed", { stdio: "inherit" });
}
