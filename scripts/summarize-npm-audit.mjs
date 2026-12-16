import fs from "node:fs";

const path = process.argv[2] ?? "npm-audit.json";
const report = JSON.parse(fs.readFileSync(path, "utf8"));
if (report.error) {
  console.error("npm audit could not complete:", report.error.summary ?? report.error.code ?? "unknown error");
  process.exit(1);
}
const counts = report.metadata?.vulnerabilities ?? {};
console.log("Production dependency audit:", JSON.stringify(counts));
for (const [name, issue] of Object.entries(report.vulnerabilities ?? {})) {
  console.log(JSON.stringify({
    package: name,
    severity: issue.severity,
    direct: issue.isDirect,
    range: issue.range,
    fixAvailable: issue.fixAvailable,
    advisories: (issue.via ?? []).map((item) => typeof item === "string" ? item : item.title)
  }));
}
if ((counts.critical ?? 0) > 0 || (counts.high ?? 0) > 0) {
  console.error("High or critical production dependency vulnerabilities block deployment.");
  process.exit(1);
}
