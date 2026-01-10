/**
 * Move List Component
 * Displays game moves with classifications
 */

export class MoveList {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.moves = [];
        this.analyses = [];
        this.currentMove = -1;
        this.onMoveClick = null;
    }

    /**
     * Set moves from chess.js history
     * @param {Object[]} history - Verbose history from chess.js
     */
    setMoves(history) {
        this.moves = history;
        this.render();
    }

    /**
     * Set analysis data
     * @param {Object[]} analyses - Analysis results with classifications
     */
    setAnalyses(analyses) {
        this.analyses = analyses;
        this.render();
    }

    /**
     * Update analysis for a specific move
     */
    updateMoveAnalysis(moveIndex, analysis) {
        if (moveIndex >= 0 && moveIndex < this.analyses.length) {
            this.analyses[moveIndex] = analysis;
        } else {
            this.analyses[moveIndex] = analysis;
        }
        this.render();
    }

    /**
     * Set current move
     */
    setCurrentMove(index) {
        this.currentMove = index;
        this.updateCurrentHighlight();
        this.scrollToMove(index);
    }

    /**
     * Update current move highlight without full re-render
     */
    updateCurrentHighlight() {
        const moveEls = this.container.querySelectorAll('.move');
        moveEls.forEach((el, i) => {
            el.classList.toggle('current', parseInt(el.dataset.moveIndex) === this.currentMove);
        });
    }

    /**
     * Scroll to current move
     */
    scrollToMove(index) {
        const moveEl = this.container.querySelector(`[data-move-index="${index}"]`);
        if (moveEl) {
            moveEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    /**
     * Render the move list
     */
    render() {
        if (!this.container) return;

        this.container.innerHTML = '';

        for (let i = 0; i < this.moves.length; i += 2) {
            // Move number
            const moveNum = document.createElement('div');
            moveNum.className = 'move-number';
            moveNum.textContent = Math.floor(i / 2) + 1 + '.';
            this.container.appendChild(moveNum);

            // White move
            const whiteMove = this.createMoveElement(i);
            this.container.appendChild(whiteMove);

            // Black move (if exists)
            if (i + 1 < this.moves.length) {
                const blackMove = this.createMoveElement(i + 1);
                this.container.appendChild(blackMove);
            } else {
                // Empty placeholder
                const placeholder = document.createElement('div');
                placeholder.className = 'move';
                this.container.appendChild(placeholder);
            }
        }
    }

    /**
     * Create move element
     */
    createMoveElement(index) {
        const move = this.moves[index];
        const analysis = this.analyses[index + 1]; // +1 because analyses[0] is starting position

        const moveEl = document.createElement('div');
        moveEl.className = 'move';
        moveEl.dataset.moveIndex = index;

        if (index === this.currentMove) {
            moveEl.classList.add('current');
        }

        // Add classification badge
        if (analysis && analysis.classification) {
            const badge = document.createElement('span');
            badge.className = `move-classification ${analysis.classification.type}`;
            badge.textContent = analysis.classification.symbol || '';
            badge.title = analysis.classification.label;
            moveEl.appendChild(badge);
        }

        // Move SAN
        const san = document.createElement('span');
        san.className = 'move-san';
        san.textContent = move.san;
        moveEl.appendChild(san);

        // Click handler
        moveEl.addEventListener('click', () => {
            if (this.onMoveClick) {
                this.onMoveClick(index);
            }
        });

        return moveEl;
    }

    /**
     * Clear the list
     */
    clear() {
        this.moves = [];
        this.analyses = [];
        this.currentMove = -1;
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}

export default MoveList;
