import { useEffect } from 'react';
import { Linking } from 'react-native';
import { ENTRY_TYPES, type EntryTypeId } from '@entities/transaction';
import { useRegisterStore } from '@features/register-transaction';

type RegisterAction = 'voice' | EntryTypeId;

function findEntryType(id: EntryTypeId) {
  return ENTRY_TYPES.find((t) => t.id === id) ?? null;
}

function parseRegisterUrl(url: string | null): RegisterAction | null {
  if (!url) return null;
  const match = url.match(/^fincoach:\/\/register\/([a-z]+)/i);
  if (!match) return null;
  const action = match[1].toLowerCase();
  if (action === 'voice') return 'voice';
  if (action === 'gasto' || action === 'venta' || action === 'casa' || action === 'mercaderia') {
    return action;
  }
  if (action === 'ingreso') return 'venta';
  return null;
}

function dispatch(action: RegisterAction) {
  const entryType = action === 'voice' ? null : findEntryType(action);
  useRegisterStore.getState().open('voice', entryType ? { entryType } : undefined);
}

export function useDeepLinkBoot(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let active = true;

    Linking.getInitialURL().then((url) => {
      if (!active) return;
      const action = parseRegisterUrl(url);
      if (action) dispatch(action);
    });

    const sub = Linking.addEventListener('url', ({ url }) => {
      const action = parseRegisterUrl(url);
      if (action) dispatch(action);
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, [enabled]);
}
