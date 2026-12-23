/** Remembers what `find` gives for each key, so that a page someone comes back to does not work it out again. */
export function once<Key, Found>(find: (key: Key) => Found) {
  const known = new Map<Key, Found>();
  return (key: Key) => {
    if (!known.has(key)) known.set(key, find(key));
    return known.get(key)!;
  };
}
