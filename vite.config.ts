import { defineConfig } from 'vite';
import { voicePlugin } from './tools/voice-plugin.ts';

export default defineConfig({ plugins: [voicePlugin()] });
