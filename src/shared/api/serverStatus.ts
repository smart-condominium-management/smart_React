const WAKING_THRESHOLD_MS = 4000;

type Listener = (isWaking: boolean) => void;

const listeners = new Set<Listener>();
const slowRequests = new Set<symbol>();
const timers = new Map<symbol, ReturnType<typeof setTimeout>>();

let currentWaking = false;

function updateState(): void {
  const nextWaking = slowRequests.size > 0;
  if (nextWaking !== currentWaking) {
    currentWaking = nextWaking;
    for (const listener of listeners) {
      listener(currentWaking);
    }
  }
}

export function trackRequestStart(): symbol {
  const id = Symbol('request');
  const timer = setTimeout(() => {
    timers.delete(id);
    slowRequests.add(id);
    updateState();
  }, WAKING_THRESHOLD_MS);
  timers.set(id, timer);
  return id;
}

export function trackRequestEnd(id: symbol | undefined): void {
  if (!id) {
    return;
  }
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
  if (slowRequests.delete(id)) {
    updateState();
  }
}

export function getServerWaking(): boolean {
  return currentWaking;
}

export function subscribeServerWaking(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
