/**
 * Create a UI panel manager.
 * Uses only textContent/createElement -- zero innerHTML.
 * @returns {{ init, update, bindButtons }}
 */
export function createUI() {
  let els = {};

  /**
   * Initialize DOM references.
   */
  function init() {
    els = {
      level: document.getElementById('level-display'),
      score: document.getElementById('score-display'),
      timer: document.getElementById('timer-display'),
      combo: document.getElementById('combo-display'),
      hintsLeft: document.getElementById('hints-left'),
      shufflesLeft: document.getElementById('shuffles-left'),
      btnHint: document.getElementById('btn-hint'),
      btnShuffle: document.getElementById('btn-shuffle'),
      btnPause: document.getElementById('btn-pause'),
      btnReset: document.getElementById('btn-reset'),
    };
  }

  /**
   * Update the UI panel from a game snapshot.
   * @param {object} snapshot
   * @param {string} fsmState
   */
  function update(snapshot, fsmState) {
    if (!snapshot) {
      if (els.level) els.level.textContent = '1';
      if (els.score) els.score.textContent = '0';
      if (els.timer) els.timer.textContent = '180';
      if (els.combo) els.combo.textContent = '0';
      if (els.hintsLeft) els.hintsLeft.textContent = 'Hints: 3';
      if (els.shufflesLeft) els.shufflesLeft.textContent = 'Shuffles: 2';
      if (els.btnHint) els.btnHint.disabled = false;
      if (els.btnShuffle) els.btnShuffle.disabled = false;
      return;
    }

    if (els.level) els.level.textContent = String(snapshot.level);
    if (els.score) els.score.textContent = String(snapshot.score);
    if (els.timer) els.timer.textContent = String(Math.ceil(snapshot.timeLeft));
    if (els.combo) els.combo.textContent = String(snapshot.combo);
    if (els.hintsLeft) els.hintsLeft.textContent = 'Hints: ' + snapshot.hintsLeft;
    if (els.shufflesLeft) els.shufflesLeft.textContent = 'Shuffles: ' + snapshot.shufflesLeft;

    // Disable buttons when no uses left or not playing
    const isPlaying = fsmState === 'PLAYING';
    if (els.btnHint) els.btnHint.disabled = !isPlaying || snapshot.hintsLeft <= 0;
    if (els.btnShuffle) els.btnShuffle.disabled = !isPlaying || snapshot.shufflesLeft <= 0;
  }

  /**
   * Bind button click handlers to game actions.
   * @param {object} game - game controller with processAction
   */
  function bindButtons(game) {
    if (els.btnHint) {
      els.btnHint.addEventListener('click', () => game.processAction('HINT'));
    }
    if (els.btnShuffle) {
      els.btnShuffle.addEventListener('click', () => game.processAction('SHUFFLE'));
    }
    if (els.btnPause) {
      els.btnPause.addEventListener('click', () => game.processAction('PAUSE'));
    }
    if (els.btnReset) {
      els.btnReset.addEventListener('click', () => game.processAction('RESET'));
    }
  }

  return {
    init,
    update,
    bindButtons,
  };
}
