// Use the same task definitions and Markdown as the scaffold. No network during site builds.
export { tasks, guide } from '../../../../.agents/skills/xiaohongshu-mini-tool-dev/scripts/guide-tasks.mjs';
import container from '../../../../.agents/skills/xiaohongshu-mini-tool-dev/references/container-capabilities.md?raw';
import apis from '../../../../.agents/skills/xiaohongshu-mini-tool-dev/references/native-apis.md?raw';
import management from '../../../../.agents/skills/xiaohongshu-mini-tool-dev/references/agent-management.md?raw';
import release from '../../../../.agents/skills/xiaohongshu-mini-tool-dev/references/release-checklist.md?raw';

export const references = {
  'container-capabilities': container,
  'native-apis': apis,
  'agent-management': management,
  'release-checklist': release,
};
