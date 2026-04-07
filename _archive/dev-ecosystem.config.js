/** @format */
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

const HOME = os.homedir();
const MCP_PATH = path.join(HOME, ".mcp");
const NODE_PATH = path.join(HOME, ".nvm/current/bin/node");
const OP_PATH = "/usr/local/bin/op";
const SUPERGATEWAY_JS = path.join(
  MCP_PATH,
  "node_modules/supergateway/dist/index.js",
);

// --- SELF-PRIMING LOGIC ---
// This fetches the token once when the config file is loaded by PM2.
let saToken = "";
try {
  saToken = execSync(`${OP_PATH} read "op://AI/1Password/OP_SA_PATH"`)
    .toString()
    .trim();
  console.log("✅ 1Password Service Account token primed successfully.");
} catch (e) {
  console.error(
    "❌ Failed to fetch 1Password token. You may need to run 'op signin'.",
  );
}

module.exports = {
  apps: [
    {
      name: "mcp-1password-repo",
      cwd: MCP_PATH,
      script: NODE_PATH,
      // We run the JS file directly to bypass the SyntaxError shell-wrapper issue
      args: `${SUPERGATEWAY_JS} --port 6505 --stdio "${NODE_PATH} ./mcp-git-repos/mcp-1password/dist/index.js"`,
      env: { OP_SERVICE_ACCOUNT_TOKEN: saToken },
    },
    {
      name: "mcp-github",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6510 --stdio "./mcp-git-repos/mcp-github/github-mcp-server stdio --toolsets all"`,
      env: {
        // GitHub usually needs a PAT, but we can fetch it here too if needed
        GITHUB_PERSONAL_ACCESS_TOKEN: execSync(
          `${OP_PATH} read "op://AI/Github/GITHUB_PERSONAL_ACCESS_TOKEN"`,
        )
          .toString()
          .trim(),
      },
    },
    {
      name: "postgres-strategy",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6508 --stdio "${NODE_PATH} ./node_modules/enhanced-postgres-mcp-server/dist/index.js ${execSync(`${OP_PATH} read 'op://AI/PostgresSQL/StrategyDB'`).toString().trim()}"`,
    },
    {
      name: "postgres-surveyjs",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6509 --stdio "${NODE_PATH} ./node_modules/enhanced-postgres-mcp-server/dist/index.js ${execSync(`${OP_PATH} read 'op://AI/PostgresSQL/SurveyJSDB'`).toString().trim()}"`,
    },
  ],
};
