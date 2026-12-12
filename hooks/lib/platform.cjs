'use strict';

const PLATFORM = Object.freeze({
  CLAUDE: 'claude',
  CODEX: 'codex',
  COPILOT: 'copilot',
});

// Hosts are told apart by the environment variables the hooks have always relied on
// (COPILOT_PLUGIN_DATA, PLUGIN_DATA); anything else is treated as Claude Code.
function detectPlatform(env = process.env) {
  if (env.COPILOT_PLUGIN_DATA) return PLATFORM.COPILOT;
  if (env.PLUGIN_DATA) return PLATFORM.CODEX;
  return PLATFORM.CLAUDE;
}

module.exports = { PLATFORM, detectPlatform };
