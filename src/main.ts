import { Game } from './core/Game';

/**
 * Main entry point
 */
async function main() {
  // Show loading screen
  const loadingScreen = document.getElementById('loading-screen');
  const loadingText = document.getElementById('loading-text');

  try {
    if (loadingText) loadingText.textContent = 'Initializing game...';

    // Get canvas
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    if (!canvas) {
      throw new Error('Canvas element not found');
    }

    // Create game instance
    const game = new Game(canvas);

    // Initialize
    if (loadingText) loadingText.textContent = 'Loading resources...';
    await game.initialize();

    // Try to load saved game
    if (loadingText) loadingText.textContent = 'Loading world...';
    const loaded = await game.load();

    if (loaded) {
      console.log('Loaded saved game');
    } else {
      console.log('Starting new game');
    }

    // Hide loading screen
    if (loadingScreen) {
      loadingScreen.style.opacity = '0';
      setTimeout(() => {
        loadingScreen.style.display = 'none';
      }, 500);
    }

    // Start game
    game.start();

    // Show controls
    showControls();

    // Auto-save every 30 seconds
    setInterval(() => {
      game.save();
      console.log('Auto-saved');
    }, 30000);

  } catch (error) {
    console.error('Failed to initialize game:', error);
    if (loadingText) {
      loadingText.textContent = 'Error: Failed to load game. Please refresh.';
    }
  }
}

function showControls() {
  const controlsDiv = document.createElement('div');
  controlsDiv.id = 'controls-info';
  controlsDiv.innerHTML = `
    <h3>Controls</h3>
    <ul>
      <li><strong>WASD</strong> - Move</li>
      <li><strong>Space</strong> - Jump</li>
      <li><strong>Shift</strong> - Sneak</li>
      <li><strong>Ctrl</strong> - Sprint</li>
      <li><strong>Mouse</strong> - Look around</li>
      <li><strong>Left Click</strong> - Break block</li>
      <li><strong>Right Click</strong> - Place block</li>
      <li><strong>1-9</strong> - Select hotbar slot</li>
      <li><strong>Mouse Wheel</strong> - Scroll hotbar</li>
      <li><strong>ESC</strong> - Pause</li>
      <li><strong>F3</strong> - Toggle debug info</li>
      <li><strong>F5</strong> - Save game</li>
    </ul>
    <button id="close-controls">Got it!</button>
  `;

  document.body.appendChild(controlsDiv);

  document.getElementById('close-controls')?.addEventListener('click', () => {
    controlsDiv.remove();
  });

  // Auto-hide after 10 seconds
  setTimeout(() => {
    if (controlsDiv.parentElement) {
      controlsDiv.style.opacity = '0';
      setTimeout(() => controlsDiv.remove(), 500);
    }
  }, 10000);
}

// Start the game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
