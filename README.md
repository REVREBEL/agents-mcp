# MCP Mothership

A centralized, high-performance hub for Model Context Protocol (MCP) servers. This setup uses **PM2** to run servers as background services and **Supergateway** to bridge Stdio-based servers into **SSE (Server-Sent Events)** for use across multiple AI clients (Gemini CLI, VS Code, AntiGravity).

## Quick Start
From the `~/.mcp` directory, use these commands:

* **Start the Mothership:** `pnpm start`
* **Check Status:** `pnpm status`
* **View Real-time Logs:** `pnpm logs`
* **Stop All Servers:** `pnpm stop`

---

## Architecture
- **Package Manager:** `pnpm` (Monorepo style)
- **Process Manager:** `pm2`
- **Transport Bridge:** `supergateway` (Converts Stdio to SSE)
- **Secrets Management:** `1Password CLI (op)` via Service Account tokens.

### Folder Structure
- `/node_modules`: Standard NPM-based MCP servers.
- `/mcp-git-repos`: Cloned GitHub repositories (managed as submodules).
- `/mcp-python`: Python-based MCP servers with isolated `.venv` environments.
- `ecosystem.config.js`: The master configuration file mapping servers to local ports (3001+).

```text
├── _archive
├── dev-ecosystem.config.js
├── ecosystem.config.js
├── mcp-git-repos
│   ├── mcp-1password
│   ├── mcp-agent-memory
│   ├── mcp-github
│   └── mcp-wikijs
├── mcp-python
│   ├── mcp_duckduckgo
│   └── mcp-zilliz
├── node_modules
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── README.md
```
---

## Common PM2 Operations (via pnpm)

| Command | Action |
| :--- | :--- |
| `pnpm start` | Launches all servers defined in `ecosystem.config.js`. |
| `pnpm restart` | Restarts all servers (use this after editing the config). |
| `pnpm status` | Displays a table of all running servers and their uptimes. |
| `pnpm monit` | Opens a dashboard showing CPU and RAM usage per server. |
| `pnpm logs` | Streams combined output/errors from all servers. |
| `pnpm save` | Freezes the current process list for auto-start on reboot. |
| `pnpm cleanup` | Wipes the PM2 process list and clears old log files. |

---
## Bulk Management Commands
Use these commands to manage the entire "Mothership" at once.

| pnpm Command | Direct PM2 Command | Description |
| :--- | :--- | :--- |
| `pnpm start` | `pm2 start ecosystem.config.js` | **Cold Start:** Launches all servers defined in the config file. |
| `pnpm restart` | `pm2 restart ecosystem.config.js` | **Hard Reset:** Re-reads the config file and restarts every process. |
| `pnpm stop-all` | `pm2 stop all` | **Pause:** Stops all running processes but keeps them in the list. |
| `pnpm start-all` | `pm2 start all` | **Resume:** Restarts all processes currently in the 'stopped' state. |

## Direct PM2 CLI Reference
While `pnpm` aliases are recommended for daily use, these direct commands provide granular control over individual servers.

| Command | Purpose |
| :--- | :--- |
| `pm2 list` | View the status table of all MCP processes. |
| `pm2 stop <name>` | Stop a specific server (e.g., `pm2 stop mcp-github`). |
| `pm2 restart <name>` | Restart a specific server after a crash or config change. |
| `pm2 logs <name> --lines 50` | View the last 50 lines of logs for one specific server. |
| `pm2 describe <name>` | View detailed stats, paths, and env vars for a specific process. |
| `pm2 delete <name>` | Remove a server from the PM2 list entirely. |
| `pm2 startup` | Generates the command to freeze PM2 into your Mac's system launch. |

---

### Troubleshooting a Single Server
If one server is showing 'errored' while the others are 'online':
1. Identify the name: `pm2 list`
2. Check its specific error: `pm2 logs <name> --err`
3. Restart just that server: `pm2 restart <name>`

---

## Security & Secrets
This repository is configured to use the **1Password Service Account**. 

The `ecosystem.config.js` is "Self-Priming." It uses Node's `execSync` to fetch the `OP_SERVICE_ACCOUNT_TOKEN` the moment it starts. This allows the servers to run in total silence without biometric prompts.

- **Environment Variables:** Secrets are resolved at runtime using `$(op read "op://vault/item/field")`.
- **Zero-Prompt:** Because a Service Account token is used, no biometric or master password prompts will appear during server startup.

---

## Connecting Clients
Point your AI clients to the following local SSE endpoints:
- **GitHub:** `http://localhost:3001/sse`
- **Filesystem:** `http://localhost:3002/sse`
- **Terminal:** `http://localhost:3003/sse`
- *(See ecosystem.config.js for full port mappings)*