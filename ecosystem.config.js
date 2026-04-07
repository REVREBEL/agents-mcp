/** @format ecosystem.config.js */

const os = require("os");
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");

// --- CONFIGURATION VARIABLES ---
const HOME = os.homedir();
const WORK_EMAIL = process.env.WORK_EMAIL || "fallback@email.com";
const AGENTS_PATH = path.join(HOME, ".agents");
const MCP_PATH = path.join(HOME, ".mcp");
const PROJECT_PATH = path.join(HOME, "github-revrebel");
const BIGQUERY_PROJECT = process.env.BIGQUERY_PROJECT || "devrebel-big-query-database";
const BIGQUERY_LOCATION = process.env.BIGQUERY_LOCATION || "us-central1";

// --- NON-FATAL ROBUST HELPERS ---
function fileExists(p) {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

function resolveBinary({ envVar, candidates = [], fallback }) {
  const envPath = process.env[envVar];
  if (envPath && fileExists(envPath)) return envPath;

  for (const candidate of candidates) {
    if (candidate && fileExists(candidate)) return candidate;
  }

  return fallback;
}

const NODE_PATH = resolveBinary({
  envVar: "NODE_BINARY",
  candidates: [
    "/usr/local/bin/node",
    "/opt/homebrew/bin/node",
    path.join(HOME, ".nvm/current/bin/node"),
    process.execPath,
  ],
  fallback: "/usr/local/bin/node",
});

const OP_PATH = resolveBinary({
  envVar: "OP_BINARY",
  candidates: ["/usr/local/bin/op", "/opt/homebrew/bin/op"],
  fallback: "op",
});

const UVX_PATH = resolveBinary({
  envVar: "UVX_BINARY",
  candidates: ["/usr/local/bin/uvx", "/opt/homebrew/bin/uvx"],
  fallback: "uvx",
});

function findPackageRoot(startPath) {
  if (!startPath) return null;

  let current = path.dirname(startPath);
  const root = path.parse(current).root;

  while (current && current !== root) {
    const pkgJson = path.join(current, "package.json");
    if (fileExists(pkgJson)) return current;
    current = path.dirname(current);
  }

  return null;
}

function resolvePackageEntry(pkgName, options = {}) {
  const { subPath = null, preferBin = true } = options;

  const resolveFromMcp = (specifier) => {
    try {
      return require.resolve(specifier, { paths: [MCP_PATH] });
    } catch {
      return null;
    }
  };

  try {
    const entryPath = resolveFromMcp(pkgName);
    const pkgJsonPath = resolveFromMcp(`${pkgName}/package.json`);
    const pkgRoot = pkgJsonPath ? path.dirname(pkgJsonPath) : findPackageRoot(entryPath);
    const pkgJsonFile = pkgRoot ? path.join(pkgRoot, "package.json") : null;
    const pkgJson = pkgJsonFile && fileExists(pkgJsonFile) ? JSON.parse(fs.readFileSync(pkgJsonFile, "utf8")) : null;

    if (subPath) {
      const subSpecifier = `${pkgName}/${subPath.replace(/^\.?\//, "")}`;
      const resolvedSubPath = resolveFromMcp(subSpecifier);
      if (resolvedSubPath && fileExists(resolvedSubPath)) return resolvedSubPath;

      if (pkgRoot) {
        const explicitPath = path.join(pkgRoot, subPath);
        if (fileExists(explicitPath)) return explicitPath;
      }
    }

    if (preferBin && pkgJson?.bin && pkgRoot) {
      const binValue = typeof pkgJson.bin === "string" ? pkgJson.bin : Object.values(pkgJson.bin)[0];
      const binPath = path.join(pkgRoot, binValue);
      if (fileExists(binPath)) return binPath;
    }

    if (entryPath && fileExists(entryPath)) return entryPath;

    if (pkgJson?.main && pkgRoot) {
      const mainPath = path.join(pkgRoot, pkgJson.main);
      if (fileExists(mainPath)) return mainPath;
    }

    const fallbackPath = path.join(MCP_PATH, "node_modules", pkgName, subPath || "dist/index.js");
    if (fileExists(fallbackPath)) return fallbackPath;

    return null;
  } catch (err) {
    console.warn(`⚠️ Warning: Could not resolve ${pkgName}.`);
    return null;
  }
}

// --- RESOLVE SUPERGATEWAY ---
const SUPERGATEWAY_JS = resolvePackageEntry("supergateway", {
  subPath: "dist/index.js",
});
const SHADCN_ENTRY = resolvePackageEntry("shadcn");

if (!SHADCN_ENTRY) {
  console.warn("⚠️ Warning: mcp-shadcn disabled because 'shadcn' could not be resolved.");
}

// --- SELF-PRIMING SECRETS ---
const getSecret = (vaultPath) => {
  try {
    return execSync(`${OP_PATH} read "${vaultPath}"`).toString().trim();
  } catch (e) {
    return "SECRET_NOT_FOUND";
  }
};

console.log("🚀 Igniting MCP Mothership... Resolving secrets from 1Password.");

const SA_TOKEN = getSecret("op://AI/1Password/OP_SA_PATH");
const GITHUB_TOKEN = getSecret("op://AI/Github/GITHUB_PERSONAL_ACCESS_TOKEN");
const CONTEXT7_KEY = getSecret("op://AI/Context7/API_Key");
const N8N_KEY = getSecret("op://AI/N8N/N8N_API_KEY");
const N8N_URL = process.env.N8N_API_URL || "http://192.168.8.105:5678";
const GOOGLE_CREDS = getSecret("op://AI/GCP/GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON.json");
const GOOGLE_CLIENT_ID = getSecret("op://AI/GCP Oauth/GOOGLE_CLIENT_ID");
const GOOGLE_CLIENT_SECRET = getSecret("op://AI/GCP Oauth/GOOGLE_CLIENT_SECRET");
const STRATEGY_DB = getSecret("op://AI/PostgresSQL/StrategyDB");
const SURVEYJS_DB = getSecret("op://AI/PostgresSQL/SurveyJSDB");
const WF_PROD_TOKEN = getSecret("op://AI/Webflow API/REVREBEL_PRODUCTION");
const WF_STYLE_TOKEN = getSecret("op://AI/Webflow API/REBEL_STYLE_LIBRARY");
const WF_DEV_TOKEN = getSecret("op://AI/Webflow API/REVREBEL_DEV");

// --- HELPER FOR BUILDING STANDARDIZED STREAMABLE HTTP GATEWAY ARG STRINGS
const mcpArgs = (port, cmd) =>
  `${SUPERGATEWAY_JS} --outputTransport streamableHttp --stateful --port ${port} --streamableHttpPath /mcp --cors --stdio "${cmd}"`;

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
      args: mcpArgs(6511, `${NODE_PATH} ${resolvePackageEntry("@pimzino/agentic-tools-mcp")}`),
      env: { WORKING_DIRECTORY: PROJECT_PATH },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  BIGQUERY (Port 6512) ---
    {
      name: "mcp-bigquery",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(
        6512,
        `${NODE_PATH} ${resolvePackageEntry("@toolbox-sdk/server")} --prebuilt bigquery --stdio --user-agent-metadata gemini-cli`,
      ),
      env: {
        BIGQUERY_LOCATION: BIGQUERY_LOCATION,
        BIGQUERY_PROJECT: BIGQUERY_PROJECT,
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CHROME DEVTOOLS (Port 6513) ---
    {
      name: "mcp-chrome-devtools",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(
        6513,
        `${NODE_PATH} ${resolvePackageEntry("chrome-devtools-mcp")} --autoConnect --browser-url http://127.0.0.1:9222`,
      ),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  CONTEXT7 (Port 6514) ---
    {
      name: "mcp-context7",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6514, `${NODE_PATH} ${resolvePackageEntry("@upstash/context7-mcp")} --api-key ${CONTEXT7_KEY}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP (Port 6515) ---
    {
      name: "mcp-documcp",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6515, `${NODE_PATH} ${resolvePackageEntry("documcp")}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DOCUMCP SERVER (Port 6516) ---
    {
      name: "mcp-documcp-server",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6516, `${NODE_PATH} ${resolvePackageEntry("@myjungle/docu-mcp-server")}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  FILESYSTEM (Port 6517) ---
    {
      name: "mcp-filesystem",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(
        6517,
        `${NODE_PATH} ${resolvePackageEntry("@modelcontextprotocol/server-filesystem")} ${PROJECT_PATH} ${MCP_PATH} ${AGENTS_PATH}`,
      ),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GIT (Port 6518) ---
    {
      name: "mcp-git",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6518, `${UVX_PATH} mcp-server-git`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  OPEN WEB SEARCH (Port 6519) ---
    {
      name: "mcp-open-web-search",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6519, `${NODE_PATH} ${resolvePackageEntry("open-websearch")}`),
      env: {
        MODE: "stdio",
        DEFAULT_SEARCH_ENGINE: "brave",
        ALLOWED_SEARCH_ENGINES: "bing,baidu,duckduckgo,exa,brave",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SEQUENTIAL THINKING (Port 6525) ---
    {
      name: "mcp-sequential-thinking",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(
        6525,
        `${NODE_PATH} ${resolvePackageEntry("@modelcontextprotocol/server-sequential-thinking")} ${PROJECT_PATH} ${MCP_PATH} ${AGENTS_PATH}`,
      ),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SHADCN (Port 6520) ---
    ...(SHADCN_ENTRY
      ? [
          {
            name: "mcp-shadcn",
            cwd: MCP_PATH,
            script: NODE_PATH,
            args: mcpArgs(6520, `${NODE_PATH} ${SHADCN_ENTRY} mcp`),
            env: {
              COMPONENTS_JSON_PATH: `${PROJECT_PATH}/Shadcn/main_project/revrebel-metrics/components.json`,
            },
          },
        ]
      : []),

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  GOOGLE WORKSPACE (Port 6522) ---
    {
      name: "mcp-workspace",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6522, `${NODE_PATH} ${resolvePackageEntry("@aaronsb/google-workspace-mcp")}`),
      env: {
        GOOGLE_WORKSPACE_CLI_CREDENTIALS_JSON: GOOGLE_CREDS,
        GOOGLE_WORKSPACE_CLI_IMPERSONATED_USER: WORK_EMAIL,
        GOOGLE_CLIENT_ID: GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: GOOGLE_CLIENT_SECRET,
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
      args: mcpArgs(6510, `${path.join(MCP_PATH, "mcp-git-repos/mcp-github/github-mcp-server")} stdio --toolsets all`),
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: GITHUB_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  N8N (Port 6504) ---
    {
      name: "mcp-n8n",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6504, `${NODE_PATH} ${resolvePackageEntry("n8n-mcp")}`),
      env: {
        N8N_API_URL: N8N_URL,
        N8N_API_KEY: N8N_KEY,
        NODE_OPTIONS: "--dns-result-order=ipv4first",
      },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  TERMINAL (Port 6503) ---
    {
      name: "mcp-terminal",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6503, `${NODE_PATH} ${resolvePackageEntry("mcp-server-terminal")}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  1PASSWORD REPO (Port 6505) ---
    {
      name: "mcp-1password",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6505, `${NODE_PATH} ${path.join(MCP_PATH, "mcp-git-repos/mcp-1password/dist/index.js")}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  AGENT MEMORY (Port 6506) ---
    {
      name: "mcp-agent-memory",
      cwd: path.join(MCP_PATH, "mcp-git-repos/mcp-agent-memory"),
      script: NODE_PATH,
      args: mcpArgs(6506, `${NODE_PATH} ./out/mcp-server/server.js`),
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. PYTHON SERVERS (ENV Specific Paths) >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  DUCKDUCKGO (Port 6507) ---
    {
      name: "mcp-duckduckgo",
      cwd: path.join(MCP_PATH, "mcp-python/mcp_duckduckgo"),
      script: NODE_PATH,
      args: mcpArgs(
        6507,
        `${path.join(MCP_PATH, "mcp-python/mcp_duckduckgo/.venv/bin/python3")} ${path.join(MCP_PATH, "mcp-python/mcp_duckduckgo/.venv/bin/duckduckgo-mcp-server")}`,
      ),
      env: { DDG_SAFE_SEARCH: "OFF", DDG_REGION: "us-en" },
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. DATABASE SERVERS >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  STRATEGY DB  (Port 6508) ---
    {
      name: "mcp-postgres-strategy",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6508, `${NODE_PATH} ${resolvePackageEntry("enhanced-postgres-mcp-server")} ${STRATEGY_DB}`),
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  SURVEJS DB (Port 6509) ---
    {
      name: "mcp-postgres-surveyjs",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6509, `${NODE_PATH} ${resolvePackageEntry("enhanced-postgres-mcp-server")} ${SURVEYJS_DB}`),
    },

    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // MMMMM. WEBFLOW SITES >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>
    // >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL PRODUCTION (Port 6521) ---
    {
      name: "mcp-webflow-revrebel-production",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6521, `${NODE_PATH} ${resolvePackageEntry("webflow-mcp-server")}`),
      env: { WEBFLOW_TOKEN: WF_PROD_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REBEL STYLE LIBRARY (Port 6523) ---
    {
      name: "mcp-webflow-style-guide",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6523, `${NODE_PATH} ${resolvePackageEntry("webflow-mcp-server")}`),
      env: { WEBFLOW_TOKEN: WF_STYLE_TOKEN },
    },

    // MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  WEBFLOW REVREBEL DEV (Port 6524) ---
    {
      name: "mcp-webflow-revrebel-dev",
      cwd: MCP_PATH,
      script: NODE_PATH,
      args: mcpArgs(6524, `${NODE_PATH} ${resolvePackageEntry("webflow-mcp-server")}`),
      env: { WEBFLOW_TOKEN: WF_DEV_TOKEN },
    },
  ],
};
