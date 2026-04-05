/** @format */

const os = require("os");
const path = require("path");

// Dynamically get the current user's home directory (e.g., /Users/username)
const HOME = os.homedir();

// Define your portable paths
const AGENTS_PATH = path.join(HOME, ".agents");
const MCP_PATH = path.join(HOME, ".mcp");
const PROJECT_PATH = path.join(HOME, "github-revrebel");

// Reference your local node binary relative to the home folder
const NODE_PATH = path.join(HOME, ".nvm/current/bin/node");
const OP_SA_PATH = "op://AI/1Password/OP_SA_PATH";

// Used for the Google Workspace MCP, uncomment to define ths here or add it in .zshrc file, i.e. export WORK_EMAIL=yourname@emailaddress.com
// const WORK_EMAIL =

module.exports = {
  apps: [
    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  AGENTIC TOOLS (Port 6511) ---
    {
      name: "mcp-agentic-tools",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6511 --stdio '${NODE_PATH} ./node_modules/@pimzino/agentic-tools-mcp/dist/index.js'`,
      env: {
        WORKING_DIRECTORY: PROJECT_PATH,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  BIGQUERY (Port 6512) ---
    {
      name: "mcp-bigquery",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6512 --stdio '${NODE_PATH} ./node_modules/@toolbox-sdk/server/dist/index.js --prebuilt bigquery --stdio --user-agent-metadata gemini-cli'`,
      env: {
        BIGQUERY_LOCATION: "us-central1",
        BIGQUERY_PROJECT: "devrebel-big-query-database",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CHROME DEVTOOLS (Port 6513) ---
    {
      name: "mcp-chrome-devtools",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6513 --stdio '${NODE_PATH} ./node_modules/chrome-devtools-mcp/dist/index.js --autoConnect --browser-url http://127.0.0.1:9222'`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CONTEXT7 (Port 6514) ---
    {
      name: "mcp-context7",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      // We use 1Password Service Account to resolve the API Key silently
      args: `--port 6514 --stdio '${NODE_PATH} ./node_modules/@upstash/context7-mcp/dist/index.js --api-key $(/usr/local/bin/op read "op://AI/Context7/API_Key")'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP (Port 6515) ---
    {
      name: "mcp-documcp",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6515 --stdio '${NODE_PATH} ./node_modules/documcp/dist/index.js'`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP SERVER (Port 6516) ---
    {
      name: "mcp-documcp-server",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6516 --stdio '${NODE_PATH} ./node_modules/@myjungle/docu-mcp-server/dist/index.js'`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  FILESYSTEM (Port 6517) ---
    {
      name: "mcp-filesystem",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6517 --stdio '${NODE_PATH} ./node_modules/@modelcontextprotocol/server-filesystem/dist/index.js ${PROJECT_PATH} ${MCP_PATH} ${AGENTS_PATH}'`,
      env: {
        MCP_FILESYSTEM_INCLUDE_HIDDEN: "true",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GIT (Port 6518) ---
    {
      name: "mcp-git",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      // Using uv directly for the mcp-server-git python-based tool
      args: `--port 6518 --stdio '/usr/local/bin/uvx mcp-server-git'`,
    },
    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  OPEN WEB SEARCH (Port 6519) ---
    {
      name: "mcp-open-web-search",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6519 --stdio '${NODE_PATH} ./node_modules/open-websearch/dist/index.js'`,
      env: {
        MODE: "stdio",
        DEFAULT_SEARCH_ENGINE: "brave",
        ALLOWED_SEARCH_ENGINES: "bing,baidu,duckduckgo,exa,brave",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SHADCN (Port 6520) ---
    {
      name: "mcp-shadcn",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6520 --stdio '${NODE_PATH} ./node_modules/shadcn/dist/index.js mcp'`,
      env: {
        COMPONENTS_JSON_PATH: `${PROJECT_PATH}/Shadcn/main_project/revrebel-metrics/components.json`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GOOGLE WORKSPACE (Port 6522) ---
    {
      name: "mcp-workspace",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6522 --stdio '${NODE_PATH} ./node_modules/@aaronsb/google-workspace-mcp/dist/index.js'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
        GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON:
          "$(/usr/local/bin/op read 'op://AI/GCP/GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON.json')",
        GOOGLE_WORKSPACE_CLI_IMPERSONATED_USER:
          process.env.WORK_EMAIL || "fallback@email.com",
        NODE_OPTIONS: "--dns-result-order=ipv4first",
      },
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. NPM BASED SERVERS (Local Modules) >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GITHUB (Port 6510) ---
    {
      name: "mcp-github",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: "--port 6510 --stdio './mcp-git-repos/github-mcp-server/github-mcp-server'",
      env: {
        GITHUB_PERSONAL_ACCESS_TOKEN:
          "op://AI/Github/GITHUB_PERSONAL_ACCESS_TOKEN",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  FILESYSTEM (Port 6502) ---
    {
      name: "mcp-filesystem",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6502 --stdio '${NODE_PATH} ./node_modules/@modelcontextprotocol/server-filesystem/dist/index.js ${PROJECT_PATH} ${MCP_PATH} ${AGENTS_PATH}'`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  N8N (Port 6504) ---
    {
      name: "mcp-n8n",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6504 --stdio '${NODE_PATH} ./node_modules/n8n-mcp/dist/index.js'`,
      env: {
        N8N_API_URL: "https://n8n.revrebel.io/",
        N8N_API_KEY: "op://AI/N8N/N8N_API_KEY",
        MCP_MODE: "stdio",
        LOG_LEVEL: "error",
        NODE_OPTIONS: `--dns-result-order='ipv4first'`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  TERMINAL (Port 6503) ---
    {
      name: "mcp-terminal",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6503 --stdio '${NODE_PATH} ./mcp-server-terminal/dist/index.js'`,
      env: { CWD: AGENTS_PATH },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GIT CLONED REPOS (Pointing to build folders) ---
    {
      name: "mcp-1password-repo",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6505 --stdio '${NODE_PATH} ./mcp-git-repos/mcp-1password/dist/index.js'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  AGENT MEMORY (Port 6506)
    // --- AGENT MEMORY (Port 6506) ---
    {
      name: "mcp-agent-memory",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6506 --stdio '${NODE_PATH} ./mcp-git-repos/mcp-agent-memory/dist/index.js'`,
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. PYTHON SERVERS (ENV Specific Paths) >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DUCKDUCKGO (Port 6507) ---
    {
      name: "mcp-duckduckgo",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6507 --stdio '${MCP_PATH}/mcp_python/mcp_duckduckgo/.venv/bin/python3 ${MCP_PATH}/mcp_python/mcp_duckduckgo/server.py'`,
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. DATABASE SERVERS >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  STRATEGY DB  (Port 6508) ---
    {
      name: "postgres-strategy",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6508 --stdio '${NODE_PATH} ./node_modules/enhanced-postgres-mcp-server/dist/index.js $(/usr/local/bin/op read "op://AI/PostgresSQL/StrategyDB")'`,
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SURVEJS DB (Port 6509) ---
    {
      name: "postgres-strategy",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6509 --stdio '${NODE_PATH} ./node_modules/enhanced-postgres-mcp-server/dist/index.js $(/usr/local/bin/op read "op://AI/PostgresSQL/SurveyJSDB")'`,
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. WEBFLOW SITES >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL PRODUCTION (Port 6521) ---
    {
      name: "mcp-webflow-revrebel-production",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6521 --stdio '${NODE_PATH} ./node_modules/webflow-mcp-server/dist/index.js'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
        WEBFLOW_TOKEN:
          "$(/usr/local/bin/op read 'op://AI/Webflow API/REVREBEL_PRODUCTION')",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REBEL STYLE LIBRARY DEV (Port 6523) ---
    {
      name: "mcp-webflow-style-guide",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6523 --stdio '${NODE_PATH} ./node_modules/webflow-mcp-server/dist/index.js'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
        WEBFLOW_TOKEN:
          "$(/usr/local/bin/op read 'op://AI/Webflow API/REBEL_STYLE_LIBRARY')",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL DEV (Port 6524) ---
    {
      name: "mcp-webflow-revrebel-dev",
      script: "./node_modules/.bin/supergateway",
      interpreter: "bash",
      args: `--port 6524 --stdio '${NODE_PATH} ./node_modules/webflow-mcp-server/dist/index.js'`,
      env: {
        OP_SERVICE_ACCOUNT_TOKEN: `$(/usr/local/bin/op read "${OP_SA_PATH}")`,
        WEBFLOW_TOKEN:
          "$(/usr/local/bin/op read 'op://AI/Webflow API/REVREBEL_DEV')",
      },
    },
  ],
};
