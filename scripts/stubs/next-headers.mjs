const request = () => globalThis.__abiiRequest;

export async function cookies() {
  const jar = request().jar;
  return {
    get: name => jar.has(name) ? { name, value: jar.get(name) } : undefined,
    has: name => jar.has(name),
    set: (name, value) => { if (value) jar.set(name, value); else jar.delete(name); },
  };
}

export async function headers() { return request().headers; }
