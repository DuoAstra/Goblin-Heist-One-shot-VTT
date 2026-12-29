export const DISPLAY_SYNC_KEY = 'goblin-heist-vtt:display-sync';
export const DISPLAY_CHANNEL_NAME = 'goblin-heist-vtt:display';

export function readDisplayEnvelope(storage) {
  try {
    const raw = storage.getItem(DISPLAY_SYNC_KEY);
    if (!raw) return null;
    const envelope = JSON.parse(raw);
    if (envelope?.type !== 'state' || !Number.isFinite(envelope.revision) || !envelope.state || typeof envelope.state !== 'object') return null;
    return envelope;
  } catch {
    return null;
  }
}

export function createDisplayBridge({ watchOnly, sender, storage, channel, eventTarget, getState, onState }) {
  const initial = readDisplayEnvelope(storage);
  let revision = initial?.revision ?? 0;
  let lastRevision = watchOnly && initial ? revision : -1;

  const post = (envelope) => {
    try {
      channel?.postMessage(envelope);
    } catch {}
  };
  const currentEnvelope = () => ({ type: 'state', revision, state: getState(), sender });
  const receive = (candidate) => {
    if (!watchOnly || candidate?.type !== 'state' || !Number.isFinite(candidate.revision) || candidate.revision <= lastRevision || !candidate.state || typeof candidate.state !== 'object') return false;
    lastRevision = candidate.revision;
    onState(candidate.state, candidate);
    return true;
  };
  const broadcast = () => {
    if (watchOnly) return null;
    const envelope = currentEnvelope();
    post(envelope);
    return envelope;
  };
  const publish = () => {
    if (watchOnly) return null;
    revision = Math.max(Date.now(), revision + 1);
    const envelope = currentEnvelope();
    try {
      storage.setItem(DISPLAY_SYNC_KEY, JSON.stringify(envelope));
    } finally {
      post(envelope);
    }
    return envelope;
  };
  const request = () => {
    if (!watchOnly) return;
    post({ type: 'request-display-state', sender });
  };

  channel?.addEventListener('message', (event) => {
    if (watchOnly) receive(event.data);
    else if (event.data?.type === 'request-display-state') broadcast();
  });
  eventTarget.addEventListener('storage', (event) => {
    if (!watchOnly || event.key !== DISPLAY_SYNC_KEY || !event.newValue) return;
    try {
      receive(JSON.parse(event.newValue));
    } catch {}
  });

  return {
    publish,
    broadcast,
    request,
    receive,
    get revision() {
      return revision;
    },
  };
}
