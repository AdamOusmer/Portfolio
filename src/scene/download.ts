const waits = [400, 1500];

async function request(src: string, options?: RequestInit): Promise<Blob> {
  for (let tries = 0; ; tries++) {
    try {
      const response = await fetch(src, options);
      if (!response.ok) throw new Error(`${src} failed to load: ${response.status}`);
      return await response.blob();
    } catch (error) {
      if (tries === waits.length) throw error;
      await new Promise(resolve => setTimeout(resolve, waits[tries]));
    }
  }
}

const kept = new Map<string, Promise<Blob>>();
/** Downloads a file once and keeps it for the whole visit. Tries twice more when that fails, and does not keep a failure. */
export function download(src: string, options?: RequestInit) {
  let file = kept.get(src);
  if (!file) {
    file = request(src, options);
    kept.set(src, file);
    file.catch(() => kept.delete(src));
  }
  return file;
}
