#!/usr/bin/env node
// clean-principles — SubagentStart hook
// Gives every spawned subagent the same one-line reminder and the skills directory.

'use strict';

const path = require('path');
const { CORE_REMINDER } = require('./lib/reminders.cjs');

const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || path.resolve(__dirname, '..');
const skillsDirectory = path.join(pluginRoot, 'skills');

const output = {
  hookSpecificOutput: {
    hookEventName: 'SubagentStart',
    additionalContext: `${CORE_REMINDER} Skills directory: ${skillsDirectory}.`,
  },
};

process.stdout.write(JSON.stringify(output));
