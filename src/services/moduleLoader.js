/**
 * Module Loader Service
 * Fetches and caches module JSON files. The module registry (modules.json)
 * lists all modules; individual module data is lazy-loaded on demand.
 */

const cache = new Map();

async function fetchJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  const data = await response.json();
  cache.set(url, data);
  return data;
}

export const ModuleLoader = {
  /** Load the module registry (modules.json). */
  async loadRegistry() {
    const data = await fetchJSON('./data/modules.json');
    return data.modules || [];
  },

  /** Load a full module data file by its registry entry. */
  async loadModule(registryEntry) {
    return fetchJSON(`./data/${registryEntry.file}`);
  },

  /** Load all modules eagerly. Returns array of full module objects. */
  async loadAll() {
    const registry = await this.loadRegistry();
    return Promise.all(registry.map(entry => this.loadModule(entry)));
  },

  /** Find a registry entry by module id. */
  async findRegistryEntry(id) {
    const registry = await this.loadRegistry();
    return registry.find(m => m.id === id) || null;
  },

  /** Load a single full module by id. */
  async loadById(id) {
    const entry = await this.findRegistryEntry(id);
    if (!entry) throw new Error(`Module not found: ${id}`);
    return this.loadModule(entry);
  },

  clearCache() {
    cache.clear();
  }
};
