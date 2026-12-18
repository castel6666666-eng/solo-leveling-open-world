// Paramètres (sensibilité, volume, qualité) et sauvegarde des réglages.

export default {
  toggleQuality() {
    this.settings.lowQuality = !this.settings.lowQuality;
    this.applySettings();
    this.saveSettings();
    this.setMessage(this.settings.lowQuality ? 'Qualité: basse (perf)' : 'Qualité: haute', 1.5);
  },

  loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('solo-leveling-settings-v1') || '{}') || {}; } catch (e) { s = {}; }
    this.settings = {
      sensitivity: typeof s.sensitivity === 'number' ? s.sensitivity : 1,
      volume: typeof s.volume === 'number' ? s.volume : 70,
      lowQuality: !!s.lowQuality,
    };
    this.applySettings();
    this.syncSettingsUI();
  },

  saveSettings() {
    try { localStorage.setItem('solo-leveling-settings-v1', JSON.stringify(this.settings)); } catch (e) {}
  },

  applySettings() {
    this.input.sensitivity = this.settings.sensitivity;
    this.audio.setVolume(this.settings.volume / 100);
    const low = !!this.settings.lowQuality;
    this._lowQuality = low;
    const pr = low ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = !low;
    if (this.composer) this.composer.setPixelRatio(pr);
    if (this.world && this.world.sun) this.world.sun.castShadow = !low;
  },

  syncSettingsUI() {
    if (this.setSensInput) this.setSensInput.value = this.settings.sensitivity;
    if (this.setSensVal) this.setSensVal.textContent = Number(this.settings.sensitivity).toFixed(1);
    if (this.setVolInput) this.setVolInput.value = this.settings.volume;
    if (this.setVolVal) this.setVolVal.textContent = this.settings.volume + ' %';
    if (this.btnQuality) this.btnQuality.textContent = this.settings.lowQuality ? 'Basse' : 'Haute';
  },

  openSettings() {
    if (this.state !== 'paused' || !this.settingsEl) return;
    this.settingsOpen = true;
    this.pause.classList.add('hidden');
    this.settingsEl.classList.remove('hidden');
    this.syncSettingsUI();
    if (document.pointerLockElement) document.exitPointerLock();
  },

  closeSettings() {
    if (!this.settingsOpen) return;
    this.settingsOpen = false;
    if (this.settingsEl) this.settingsEl.classList.add('hidden');
    if (this.state === 'paused') this.pause.classList.remove('hidden');
  }
};
