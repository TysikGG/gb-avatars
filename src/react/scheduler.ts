type Subscriber = {
  element: Element;
  pauseHidden: boolean;
  pauseOffscreen: boolean;
  frame: (now: number, resumed: boolean) => void;
  pointer?: (event: PointerEvent | null) => void;
};

const subscribers = new Map<Element, Subscriber>();
const active = new Set<Subscriber>();
const outside = new Set<Element>();
const resumed = new Set<Subscriber>();
let observer: IntersectionObserver | undefined;
let raf: number | undefined;

function tick(now: number) {
  raf = undefined;
  for (const sub of active) {
    try {
      sub.frame(now, resumed.delete(sub));
    } catch (error) {
      // Keep other avatars running if a custom animation or callback fails.
      console.error('Avatar frame failed', error);
    }
  }
  schedule();
}

function schedule() {
  if (active.size && raf === undefined) raf = requestAnimationFrame(tick);
  if (!active.size && raf !== undefined) {
    cancelAnimationFrame(raf);
    raf = undefined;
  }
}

function update(sub: Subscriber) {
  if ((sub.pauseHidden && document.hidden) || outside.has(sub.element)) {
    active.delete(sub);
  } else if (!active.has(sub)) {
    active.add(sub);
    resumed.add(sub);
  }
  schedule();
}

function visibility() {
  subscribers.forEach(update);
}

type PointerListener = NonNullable<Subscriber['pointer']>;
const listeners = new Set<PointerListener>();
function move(event: PointerEvent) {
  listeners.forEach(fn => fn(event));
}
function leave() {
  listeners.forEach(fn => fn(null));
}
export function watchPointer(fn: PointerListener) {
  if (!listeners.size) {
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerleave', leave);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerleave', leave);
    }
  };
}

export function subscribe(sub: Subscriber) {
  if (!subscribers.size) document.addEventListener('visibilitychange', visibility);
  subscribers.set(sub.element, sub);
  if (sub.pauseOffscreen && typeof IntersectionObserver !== 'undefined') {
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        const target = subscribers.get(entry.target);
        if (!target?.pauseOffscreen) continue;
        if (entry.isIntersecting) outside.delete(entry.target);
        else outside.add(entry.target);
        update(target);
      }
    });
    observer.observe(sub.element);
  }
  const stopPointer = sub.pointer && watchPointer(event => {
    if (active.has(sub)) sub.pointer?.(event);
  });
  update(sub);
  return () => {
    stopPointer?.();
    observer?.unobserve(sub.element);
    outside.delete(sub.element);
    subscribers.delete(sub.element);
    active.delete(sub);
    resumed.delete(sub);
    if (!subscribers.size) {
      document.removeEventListener('visibilitychange', visibility);
      observer?.disconnect();
      observer = undefined;
    }
    schedule();
  };
}
