import { defineConfig } from 'vite';
import { voicePlugin } from './tools/voice-plugin.ts';

// Relative paths, so the game also works in a subfolder like github.io/kidun/.
export default defineConfig({ base: './', plugins: [voicePlugin()] });
