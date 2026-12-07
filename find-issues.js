const fs = require("fs");
const path = require("path");

const REPO = "fork-commit-merge/fork-commit-merge";
const LABELS = ["css", "html", "javascript", "typescript"];
const TARGET_MIN = 2;
const TARGET_MAX = 4;
const SEEN_FILE = path.join(__dirname, "seen-issues.json");

function loadSeen() {
  if (!fs.existsSync(SEEN_FILE)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(SEEN_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveSeen(list) {
  fs.writeFileSync(SEEN_FILE, JSON.stringify(list, null, 2), "utf8");
}

async function fetchIssuesByLabel(label) {
  const url = `https://api.github.com/repos/${REPO}/issues?state=open&labels=${encodeURIComponent(label)}&per_page=20`;
  const res = await fetch(url);
  if (!res.ok) {
    console.log(`[${label}] boýunça jogap alynmady: ${res.status}`);
    return [];
  }
  const data = await res.json();
  return data.filter((item) => !item.pull_request);
}

async function main() {
  const seen = new Set(loadSeen());
  const picked = [];

  for (const label of LABELS) {
    const issues = await fetchIssuesByLabel(label);
    for (const issue of issues) {
      if (seen.has(issue.number)) continue;
      if (picked.some((p) => p.number === issue.number)) continue;

      picked.push({
        number: issue.number,
        title: issue.title,
        url: issue.html_url,
        label,
      });

      if (picked.length >= TARGET_MAX) break;
    }
    if (picked.length >= TARGET_MAX) break;
  }

  console.log("========================================");
  console.log("   GÜNDELIK ISSUE HABARÇYSY (2-4 SANY)");
  console.log("========================================\n");

  if (picked.length === 0) {
    console.log("Täze açyk issue tapylmady (hemmesi öň görkezilipdir).\n");
    return;
  }

  if (picked.length < TARGET_MIN) {
    console.log(`Üns beriň: diňe ${picked.length} sany täze issue tapyldy (maksat 2-4).\n`);
  }

  picked.forEach((item, index) => {
    console.log(`${index + 1}. #${item.number} [${item.label.toUpperCase()}] — ${item.title}`);
    console.log(`   Salgy: ${item.url}\n`);
  });

  const updatedSeen = Array.from(new Set([...seen, ...picked.map((p) => p.number)]));
  saveSeen(updatedSeen);
}

main();
