/**
 * Chess Board Component
 * SVG-based interactive chess board
 */

// Unicode chess pieces
const PIECES = {
    'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
    'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟',
};

// Piece images from a CDN (for better appearance)
const PIECE_IMAGES = {
    'K': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wk.png',
    'Q': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wq.png',
    'R': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wr.png',
    'B': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wb.png',
    'N': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wn.png',
    'P': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/wp.png',
    'k': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bk.png',
    'q': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bq.png',
    'r': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/br.png',
    'b': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bb.png',
    'n': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bn.png',
    'p': 'https://images.chesscomfiles.com/chess-themes/pieces/neo/150/bp.png',
};

export class ChessBoard {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.flipped = false;
        this.position = null;
        this.lastMove = null;
        this.highlightedSquares = [];
        this.arrows = [];
        this.onSquareClick = null;

        this.init();
    }

    /**
     * Initialize the board
     */
    init() {
        this.render();
    }

    /**
     * Render the chess board
     */
    render() {
        this.container.innerHTML = '';

        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

        // Reverse if flipped
        const displayFiles = this.flipped ? [...files].reverse() : files;
        const displayRanks = this.flipped ? [...ranks].reverse() : ranks;

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const file = displayFiles[col];
                const rank = displayRanks[row];
                const square = file + rank;
                const isLight = (row + col) % 2 === 0;

                const squareEl = document.createElement('div');
                squareEl.className = `square ${isLight ? 'light' : 'dark'}`;
                squareEl.dataset.square = square;

                // Add coordinate labels
                if (col === 7) {
                    const rankLabel = document.createElement('span');
                    rankLabel.className = 'square-label rank';
                    rankLabel.textContent = rank;
                    squareEl.appendChild(rankLabel);
                }

                if (row === 7) {
                    const fileLabel = document.createElement('span');
                    fileLabel.className = 'square-label file';
                    fileLabel.textContent = file;
                    squareEl.appendChild(fileLabel);
                }

                // Check for last move highlight
                if (this.lastMove) {
                    if (square === this.lastMove.from || square === this.lastMove.to) {
                        squareEl.classList.add('last-move');
                    }
                }

                // Check for highlighted squares
                if (this.highlightedSquares.includes(square)) {
                    squareEl.classList.add('highlighted');
                }

                // Click handler
                squareEl.addEventListener('click', () => {
                    if (this.onSquareClick) {
                        this.onSquareClick(square);
                    }
                });

                this.container.appendChild(squareEl);
            }
        }

        // Render pieces if position exists
        if (this.position) {
            this.renderPieces();
        }

        // Render arrows
        this.renderArrows();
    }

    /**
     * Render pieces on the board
     */
    renderPieces() {
        if (!this.position) return;

        const board = this.parseFen(this.position);

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (!piece) continue;

                const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
                const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
                const square = files[col] + ranks[row];

                const squareEl = this.container.querySelector(`[data-square="${square}"]`);
                if (!squareEl) continue;

                const pieceEl = document.createElement('div');
                pieceEl.className = 'piece';
                pieceEl.dataset.piece = piece;

                // Use images if available
                if (PIECE_IMAGES[piece]) {
                    const img = document.createElement('img');
                    img.src = PIECE_IMAGES[piece];
                    img.alt = piece;
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'contain';
                    img.draggable = false;
                    pieceEl.appendChild(img);
                } else {
                    pieceEl.textContent = PIECES[piece] || piece;
                }

                // Add check highlight to king's square
                if ((piece === 'K' || piece === 'k') && this.isKingInCheck(piece === 'K' ? 'white' : 'black')) {
                    squareEl.classList.add('check');
                }

                squareEl.appendChild(pieceEl);
            }
        }
    }

    /**
     * Parse FEN string to 2D array
     */
    parseFen(fen) {
        const parts = fen.split(' ');
        const position = parts[0];
        const rows = position.split('/');
        const board = [];

        for (const row of rows) {
            const boardRow = [];
            for (const char of row) {
                if (/\d/.test(char)) {
                    for (let i = 0; i < parseInt(char); i++) {
                        boardRow.push(null);
                    }
                } else {
                    boardRow.push(char);
                }
            }
            board.push(boardRow);
        }

        return board;
    }

    /**
     * Check if king is in check (simplified)
     */
    isKingInCheck(color) {
        // This is a simplified check - the actual check detection
        // should use chess.js in_check() method
        return false;
    }

    /**
     * Set position from FEN
     */
    setPosition(fen) {
        this.position = fen;
        this.render();
    }

    /**
     * Set last move highlight
     */
    setLastMove(from, to) {
        this.lastMove = from && to ? { from, to } : null;
        this.render();
    }

    /**
     * Highlight squares
     */
    highlightSquares(squares) {
        this.highlightedSquares = squares || [];
        this.render();
    }

    /**
     * Draw arrows
     */
    setArrows(arrows) {
        this.arrows = arrows || [];
        this.renderArrows();
    }

    /**
     * Render arrows overlay
     */
    renderArrows() {
        // Remove existing arrow SVG
        let arrowSvg = this.container.parentElement.querySelector('.arrow-overlay');
        if (arrowSvg) {
            arrowSvg.remove();
        }

        if (this.arrows.length === 0) return;

        arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        arrowSvg.classList.add('arrow-overlay');
        arrowSvg.setAttribute('viewBox', '0 0 8 8');

        // Add arrow marker definition
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', 'arrowhead');
        marker.setAttribute('markerWidth', '3');
        marker.setAttribute('markerHeight', '3');
        marker.setAttribute('refX', '2');
        marker.setAttribute('refY', '1.5');
        marker.setAttribute('orient', 'auto');

        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', '0 0, 3 1.5, 0 3');
        polygon.setAttribute('fill', 'rgba(0, 150, 0, 0.8)');

        marker.appendChild(polygon);
        defs.appendChild(marker);
        arrowSvg.appendChild(defs);

        for (const arrow of this.arrows) {
            const from = this.squareToCoords(arrow.from);
            const to = this.squareToCoords(arrow.to);

            if (!from || !to) continue;

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', from.x + 0.5);
            line.setAttribute('y1', from.y + 0.5);
            line.setAttribute('x2', to.x + 0.5);
            line.setAttribute('y2', to.y + 0.5);
            line.setAttribute('stroke', arrow.color || 'rgba(0, 150, 0, 0.8)');
            line.setAttribute('stroke-width', '0.15');
            line.setAttribute('marker-end', 'url(#arrowhead)');

            arrowSvg.appendChild(line);
        }

        this.container.parentElement.appendChild(arrowSvg);
    }

    /**
     * Convert square notation to coordinates
     */
    squareToCoords(square) {
        if (!square || square.length !== 2) return null;

        const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
        const rank = 8 - parseInt(square[1]);

        if (this.flipped) {
            return { x: 7 - file, y: 7 - rank };
        }

        return { x: file, y: rank };
    }

    /**
     * Flip the board
     */
    flip() {
        this.flipped = !this.flipped;
        this.render();
    }

    /**
     * Set board orientation
     */
    setOrientation(color) {
        this.flipped = color === 'black';
        this.render();
    }
}

export default ChessBoard;
