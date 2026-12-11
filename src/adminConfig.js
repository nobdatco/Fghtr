export async function loadAdminConfig() {
  try {
    const response = await fetch('./api/game-config', { cache: 'no-store' });
    if (!response.ok) return null;
    const config = await response.json();
    window.gameAdminConfig = config;
    if (config.gameTitle) document.title = config.gameTitle;
    if (config.accentColor) document.documentElement.style.setProperty('--accent', config.accentColor);
    if (typeof config.controlOpacity === 'number') {
      document.documentElement.style.setProperty('--control-opacity', String(Math.max(0.15, Math.min(1, config.controlOpacity))));
    }
    if (typeof config.controlScale === 'number') {
      document.documentElement.style.setProperty('--control-scale', String(Math.max(0.5, Math.min(2, config.controlScale))));
    }
    if (config.showTouchControls === false) document.documentElement.classList.add('hide-touch-controls');
    if (config.showPlayerTwoControls === true) document.documentElement.classList.add('show-player-two-controls');
    return config;
  } catch (error) {
    console.warn('Game configuration could not be loaded:', error);
    return null;
  }
}
