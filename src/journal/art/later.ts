// Drawing code that most visits never need, fetched the first time something asks for it.

/** Null until it has arrived; asking starts the download, and after a failed one, tries again a little later. */
function later<T>(load: () => Promise<T>): () => T | null {
  let have: T | null = null;
  let asked = false;
  return () => {
    if (have || asked) return have;
    asked = true;
    load().then(
      (m) => (have = m),
      () => setTimeout(() => (asked = false), 4000),
    );
    return null;
  };
}

/** Where insects spend the winter, and the plants under the snow. */
export const hides = later(() => import('./hides.ts'));
/** Eggs, caterpillars, pupae. */
export const stages = later(() => import('./stages.ts'));
