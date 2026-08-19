'use strict';

const START_LEVEL_KEY = 'tetris.startLevel';
const MIN_LEVEL = 1;
const MAX_LEVEL = 15;

function loadStartLevel() {
  try {
    const raw = localStorage.getItem(START_LEVEL_KEY);
    const n = parseInt(raw, 10);
    if (Number.isInteger(n) && n >= MIN_LEVEL && n <= MAX_LEVEL) return n;
  } catch (err) {
    // localStorage unavailable (e.g. private mode) - fall back to default
  }
  return 1;
}

function saveStartLevel(n) {
  try {
    localStorage.setItem(START_LEVEL_KEY, String(n));
  } catch (err) {
    // localStorage unavailable - selection just won't persist
  }
}

let selectedLevel = loadStartLevel();
let menuOpen = false;
let resumeHandler = null;
let restartHandler = null;

const pauseOverlay = document.getElementById('pause-overlay');
const pauseMain = document.getElementById('pause-main');
const pauseControls = document.getElementById('pause-controls');
const levelValueEl = document.getElementById('level-value');
const levelDownBtn = document.getElementById('level-down-btn');
const levelUpBtn = document.getElementById('level-up-btn');
const resumeBtn = document.getElementById('resume-btn');
const restartMenuBtn = document.getElementById('restart-menu-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsBackBtn = document.getElementById('controls-back-btn');

function renderLevel() {
  levelValueEl.textContent = String(selectedLevel);
}

function changeLevel(delta) {
  selectedLevel = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, selectedLevel + delta));
  saveStartLevel(selectedLevel);
  renderLevel();
}

function showMainView() {
  pauseMain.classList.remove('hidden');
  pauseControls.classList.add('hidden');
}

function showControlsView() {
  pauseMain.classList.add('hidden');
  pauseControls.classList.remove('hidden');
}

function getStartLevel() {
  return selectedLevel;
}

function openPauseMenu(handlers) {
  resumeHandler = (handlers && handlers.onResume) || null;
  restartHandler = (handlers && handlers.onRestart) || null;
  menuOpen = true;
  renderLevel();
  showMainView();
  pauseOverlay.classList.remove('hidden');
}

function closePauseMenu() {
  menuOpen = false;
  pauseOverlay.classList.add('hidden');
}

function isPauseMenuOpen() {
  return menuOpen;
}

function isShowingControls() {
  return menuOpen && !pauseControls.classList.contains('hidden');
}

levelDownBtn.addEventListener('click', () => changeLevel(-1));
levelUpBtn.addEventListener('click', () => changeLevel(1));
controlsBtn.addEventListener('click', showControlsView);
controlsBackBtn.addEventListener('click', showMainView);

resumeBtn.addEventListener('click', () => {
  if (resumeHandler) resumeHandler();
});

restartMenuBtn.addEventListener('click', () => {
  if (restartHandler) restartHandler();
});

// Exposed for game.js
window.getStartLevel = getStartLevel;
window.openPauseMenu = openPauseMenu;
window.closePauseMenu = closePauseMenu;
window.isPauseMenuOpen = isPauseMenuOpen;
window.isShowingControls = isShowingControls;
window.showMainView = showMainView;
