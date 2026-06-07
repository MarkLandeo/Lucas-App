export {
  startWakeWordService,
  stopWakeWordService,
  ensureMicPermission,
  registerWakeWordRunner,
} from './model/wakeWordService';
export { useWakeWordStore } from './model/settingsStore';
export { parseWakeCommand, type WakeCommand } from './model/parseWakeCommand';
export { parseSpanishAmount } from './model/parseSpanishAmount';
export { normalizePhonetics } from './model/phoneticDictionary';
