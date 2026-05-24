import { registerRootComponent } from 'expo';
import App from './src/app/App';
import { registerWakeWordRunner } from './src/features/voice-wakeword';

// Register the background-listening foreground-service runner at the entry point
// (notifee requirement) so Android can re-attach it when it restarts the service.
registerWakeWordRunner();

registerRootComponent(App);
