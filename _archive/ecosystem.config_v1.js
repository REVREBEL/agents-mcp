/** @format ecosystem.config.js */

const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

// --- CONFIGURATION VARIABLES (NO PII) ---
const HOME = os.homedir();
// Prioritizes your 'export WORK_EMAIL=...' from .zshrc, otherwise uses generic fallback
const WORK_EMAIL = process.env.WORK_EMAIL || "fallback@email.com";

const AGENTS_PATH = path.join(HOME, ".agents");
const MCP_PATH = path.join(HOME, ".mcp");
const PROJECT_PATH = path.join(HOME, "github-revrebel");
const NODE_PATH = path.join(HOME, ".nvm/current/bin/node");
const OP_PATH = "/usr/local/bin/op";
const SUPERGATEWAY_JS = path.join(
  MCP_PATH,
  "node_modules/supergateway/dist/index.js",
);

// --- SELF-PRIMING SECRETS ---
const getSecret = (vaultPath) => {
  try {
    return execSync(`${OP_PATH} read "${vaultPath}"`).toString().trim();
  } catch (e) {
    console.error(`❌ Failed to fetch secret: ${vaultPath}`);
    return "SECRET_NOT_FOUND";
  }
};

console.log("🚀 Igniting MCP Mothership... Resolving secrets from 1Password.");

const SA_TOKEN = getSecret("op://AI/1Password/OP_SA_PATH");
const GITHUB_TOKEN = getSecret("op://AI/Github/GITHUB_PERSONAL_ACCESS_TOKEN");
const CONTEXT7_KEY = getSecret("op://AI/Context7/API_Key");
const N8N_KEY = getSecret("op://AI/N8N/N8N_API_KEY");
const GOOGLE_CREDS = getSecret(
  "op://AI/GCP/GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON.json",
);
const STRATEGY_DB = getSecret("op://AI/PostgresSQL/StrategyDB");
const SURVEYJS_DB = getSecret("op://AI/PostgresSQL/SurveyJSDB");
const WF_PROD_TOKEN = getSecret("op://AI/Webflow API/REVREBEL_PRODUCTION");
const WF_STYLE_TOKEN = getSecret("op://AI/Webflow API/REBEL_STYLE_LIBRARY");
const WF_DEV_TOKEN = getSecret("op://AI/Webflow API/REVREBEL_DEV");

// HELPER: Resolves the actual path to a node module's entry point
const resolveModule = (moduleName) => {
  try {
    return require.resolve(moduleName, { paths: [MCP_PATH] });
  } catch (e) {
    console.error(`⚠️ Could not resolve module: ${moduleName}`);
    return null;
  }
};

console.log(`✅ Secrets resolved for ${WORK_EMAIL}. Launching fleet.`);

module.exports = {
  apps: [
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. NPM BASED SERVERS (Local Modules) >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  AGENTIC TOOLS (Port 6511) ---
    {
      name: "mcp-agentic-tools",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6511 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/@pimzino/agentic-tools-mcp/dist/index.js")}"`,
      env: { WORKING_DIRECTORY: PROJECT_PATH },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  BIGQUERY (Port 6512) ---
    {
      name: "mcp-bigquery",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6512 --stdio "${NODE_PATH} ${getModulePath("@toolbox-sdk/server", "dist/index.js")} --prebuilt bigquery --stdio --user-agent-metadata gemini-cli"`,
      env: {
        BIGQUERY_LOCATION: "us-central1",
        BIGQUERY_PROJECT: "devrebel-big-query-database",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CHROME DEVTOOLS (Port 6513) ---
    {
      name: "mcp-chrome-devtools",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6513 --stdio "${NODE_PATH} ${getModulePath("chrome-devtools-mcp", "dist/index.js")} --autoConnect --browser-url http://127.0.0.1:9222"`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CONTEXT7 (Port 6514) ---
    {
      name: "mcp-context7",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6514 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/@upstash/context7-mcp/dist/index.js")} --api-key ${CONTEXT7_KEY}"`,
      env: { OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP (Port 6515) ---
    {
      name: "mcp-documcp",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6515 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/documcp/dist/index.js")}"`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP SERVER (Port 6516) ---
    {
      name: "mcp-documcp-server",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6516 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/@myjungle/docu-mcp-server/dist/index.js")}"`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  FILESYSTEM (Port 6517) ---
    {
      name: "mcp-filesystem",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6517 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/@modelcontextprotocol/server-filesystem/dist/index.js")} ${PROJECT_PATH} ${MCP_PATH} ${AGENTS_PATH}"`,
      env: { MCP_FILESYSTEM_INCLUDE_HIDDEN: "true" },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GIT (Port 6518) ---
    {
      name: "mcp-git",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6518 --stdio "/usr/local/bin/uvx mcp-server-git"`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  OPEN WEB SEARCH (Port 6519) ---
    {
      name: "mcp-open-web-search",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6519 --stdio "${NODE_PATH} ${resolveModule("open-websearch")}"`,
      env: {
        MODE: "stdio",
        DEFAULT_SEARCH_ENGINE: "brave",
        ALLOWED_SEARCH_ENGINES: "bing,baidu,duckduckgo,exa,brave",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SHADCN (Port 6520) ---
    {
      name: "mcp-shadcn",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6520 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/shadcn/dist/index.js")} mcp"`,
      env: {
        COMPONENTS_JSON_PATH: `${PROJECT_PATH}/Shadcn/main_project/revrebel-metrics/components.json`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GOOGLE WORKSPACE (Port 6522) ---
    {
      name: "mcp-workspace",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6522 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/@aaronsb/google-workspace-mcp/dist/index.js")}"`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN,
        GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON: GOOGLE_CREDS,
        GOOGLE_WORKSPACE_CLI_IMPERSONATED_USER: WORK_EMAIL,
        NODE_OPTIONS: "--dns-result-order=ipv4first",
      },
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. GIT CLONED REPOS (Pointing to build folders) --- >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GITHUB (Port 6510) ---
    {
      name: "mcp-github",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6510 --stdio "${path.join(MCP_PATH, "mcp-git-repos/mcp-github/github-mcp-server")} stdio --toolsets all"`,
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: GITHUB_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  N8N (Port 6504) ---
    {
      name: "mcp-n8n",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6504 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/n8n-mcp/dist/index.js")}"`,
      env: {
        N8N_API_URL: "https://n8n.revrebel.io/",
        N8N_API_KEY: N8N_KEY,
        MCP_MODE: "stdio",
        LOG_LEVEL: "error",
        DISABLE_CONSOLE_OUTPUT: true,
        NODE_OPTIONS: `--dns-result-order='ipv4first'`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  TERMINAL (Port 6503) ---
    {
      name: "mcp-terminal",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6503 --stdio "${NODE_PATH} ${getModulePath("mcp-server-terminal", "dist/index.js")}"`,
      env: { CWD: AGENTS_PATH },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  1PASSWORD REPO (Port 6505) ---
    {
      name: "mcp-1password-repo",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6505 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "mcp-git-repos/mcp-1password/dist/index.js")}"`,
      env: { OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  AGENT MEMORY (Port 6506) ---
    {
      name: "mcp-agent-memory",
      cwd: path.join(MCP_PATH, "mcp-git-repos/mcp-agent-memory"),
      script: NODE_PATH,
      // Change 'dist/index.js' to 'out/mcp-server/server.js'
      args: `${SUPERGATEWAY_JS} --port 6506 --stdio "${NODE_PATH} ./out/mcp-server/server.js"`,
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. PYTHON SERVERS (ENV Specific Paths) >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DUCKDUCKGO (Port 6507) ---

    {
      name: "mcp-duckduckgo",
      cwd: path.join(MCP_PATH, "mcp-python/mcp_duckduckgo"),
      script: NODE_PATH,
      // We point directly to the executable script found in the .venv/bin folder
      args: `${SUPERGATEWAY_JS} --port 6507 --stdio "${path.join(MCP_PATH, "mcp-python/mcp_duckduckgo/.venv/bin/duckduckgo-mcp-server")}"`,
      env: {
        DDG_SAFE_SEARCH: "OFF",
        DDG_REGION: "us-en",
      },
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. DATABASE SERVERS >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  STRATEGY DB  (Port 6508) ---
    {
      name: "postgres-strategy",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6508 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/enhanced-postgres-mcp-server/dist/index.js")} ${STRATEGY_DB}"`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SURVEJS DB (Port 6509) ---
    {
      name: "postgres-surveyjs",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6509 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/enhanced-postgres-mcp-server/dist/index.js")} ${SURVEYJS_DB}"`,
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. WEBFLOW SITES >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL PRODUCTION (Port 6521) ---
    {
      name: "mcp-webflow-revrebel-production",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6521 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/webflow-mcp-server/dist/index.js")}"`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN,
        WEBFLOW_TOKEN: WF_PROD_TOKEN,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REBEL STYLE LIBRARY DEV (Port 6523) ---
    {
      name: "mcp-webflow-style-guide",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6523 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/webflow-mcp-server/dist/index.js")}"`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN,
        WEBFLOW_TOKEN: WF_STYLE_TOKEN,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL DEV (Port 6524) ---
    {
      name: "mcp-webflow-revrebel-dev",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: `${SUPERGATEWAY_JS} --port 6524 --stdio "${NODE_PATH} ${path.join(MCP_PATH, "node_modules/webflow-mcp-server/dist/index.js")}"`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: SA_TOKEN,
        WEBFLOW_TOKEN: WF_DEV_TOKEN,
      },
    },
  ],
};
