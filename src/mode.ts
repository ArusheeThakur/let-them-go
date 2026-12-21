export type AppMode = 'public' | 'dev' | 'capture';

/** `?mode=dev` shows development controls; `?mode=capture` is for frame export. */
export function readMode(search: string = window.location.search): AppMode {
  const mode = new URLSearchParams(search).get('mode');
  return mode === 'dev' || mode === 'capture' ? mode : 'public';
}
