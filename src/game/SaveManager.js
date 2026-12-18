export class SaveManager {
  static save(data) {
    try { localStorage.setItem('solo-leveling-save-v1', JSON.stringify(data)); } catch (e) {}
  }
  static load() {
    try {
      const raw = localStorage.getItem('solo-leveling-save-v1');
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }
  static clear() { try { localStorage.removeItem('solo-leveling-save-v1'); } catch (e) {} }
}
