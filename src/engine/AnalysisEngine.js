/**
 * Analysis Engine
 * High-level API for chess analysis using Stockfish
 */

export class AnalysisEngine {
    constructor() {
        this.worker = null;
        this.isReady = false;
        this.onAnalysis = null;
        this.onReady = null;
        this.onError = null;
        this.analysisQueue = [];
        this.isAnalyzing = false;
    }

    /**
     * Initialize the engine
     * @returns {Promise<void>}
     */
    async init() {
        return new Promise((resolve, reject) => {
            try {
                // Create worker with inline blob to avoid CORS issues
                const workerUrl = new URL('./stockfish-worker.js', import.meta.url);
                this.worker = new Worker(workerUrl, { type: 'classic' });

                this.worker.onmessage = (e) => this.handleMessage(e);
                this.worker.onerror = (e) => {
                    console.error('Worker error:', e);
                    if (this.onError) this.onError(e.message);
                    reject(e);
                };

                this.onReady = resolve;
                this.worker.postMessage({ type: 'init' });
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Handle messages from worker
     */
    handleMessage(e) {
        const { type, data, error } = e.data;

        switch (type) {
            case 'ready':
                this.isReady = true;
                if (this.onReady) {
                    this.onReady();
                    this.onReady = null;
                }
                break;
            case 'analysis':
                if (this.onAnalysis) {
                    this.onAnalysis(data);
                }
                if (data.complete) {
                    this.isAnalyzing = false;
                    this.processQueue();
                }
                break;
            case 'error':
                console.error('Engine error:', error);
                if (this.onError) {
                    this.onError(error);
                }
                break;
        }
    }

    /**
     * Analyze a single position
     * @param {string} fen - FEN string of position
     * @param {number} depth - Analysis depth
     * @returns {Promise<Object>} Analysis result
     */
    analyzePosition(fen, depth = 18) {
        return new Promise((resolve) => {
            const handler = (data) => {
                if (data.complete) {
                    this.onAnalysis = null;
                    resolve(data);
                }
            };

            this.onAnalysis = handler;
            this.worker.postMessage({
                type: 'analyze',
                data: { fen, depth, multiPv: 3 },
            });
        });
    }

    /**
     * Analyze a full game
     * @param {Object} chess - chess.js instance with loaded game
     * @param {Object} options - Analysis options
     * @returns {AsyncGenerator} Yields analysis for each position
     */
    async *analyzeGame(chess, options = {}) {
        const { depth = 18, onProgress = null } = options;

        const history = chess.history({ verbose: true });
        const moves = [];
        const analyses = [];

        // Go back to start
        chess.reset();
        const startFen = chess.fen();

        // Analyze starting position
        const startAnalysis = await this.analyzePosition(startFen, depth);
        analyses.push({
            fen: startFen,
            moveIndex: -1,
            ...startAnalysis,
        });

        if (onProgress) onProgress(0, history.length);
        yield analyses[0];

        // Analyze each position after a move
        for (let i = 0; i < history.length; i++) {
            const move = history[i];
            chess.move(move);

            const fen = chess.fen();
            const analysis = await this.analyzePosition(fen, depth);

            // Classify the move based on evaluation change
            const prevEval = analyses[analyses.length - 1].lines[0]?.score || 0;
            const currEval = analysis.lines[0]?.score || 0;

            // Invert evaluation for black's moves
            const isWhiteMove = i % 2 === 0;
            const evalChange = isWhiteMove ?
                (currEval - (-prevEval)) :
                ((-currEval) - prevEval);

            const classification = classifyMove(evalChange, prevEval, currEval, isWhiteMove, analysis);

            const moveAnalysis = {
                fen,
                moveIndex: i,
                move: move,
                classification,
                evalChange,
                ...analysis,
            };

            analyses.push(moveAnalysis);
            moves.push(moveAnalysis);

            if (onProgress) onProgress(i + 1, history.length);
            yield moveAnalysis;
        }
    }

    /**
     * Stop current analysis
     */
    stop() {
        if (this.worker) {
            this.worker.postMessage({ type: 'stop' });
        }
        this.isAnalyzing = false;
    }

    /**
     * Process queued analysis requests
     */
    processQueue() {
        if (this.analysisQueue.length > 0 && !this.isAnalyzing) {
            const next = this.analysisQueue.shift();
            this.isAnalyzing = true;
            this.worker.postMessage(next);
        }
    }

    /**
     * Cleanup the engine
     */
    dispose() {
        if (this.worker) {
            this.worker.postMessage({ type: 'quit' });
            this.worker.terminate();
            this.worker = null;
        }
        this.isReady = false;
    }
}

/**
 * Classify a move based on evaluation change
 * @param {number} evalChange - Change in evaluation (negative = worse)
 * @param {number} prevEval - Previous position evaluation
 * @param {number} currEval - Current position evaluation  
 * @param {boolean} isWhiteMove - Whether this was white's move
 * @param {Object} analysis - Full analysis object
 * @returns {Object} Move classification
 */
function classifyMove(evalChange, prevEval, currEval, isWhiteMove, analysis) {
    const absChange = Math.abs(evalChange);

    // Check for mate
    if (analysis.lines[0]?.mate !== null && analysis.lines[0]?.mate !== undefined) {
        const mateIn = analysis.lines[0].mate;
        if ((isWhiteMove && mateIn > 0) || (!isWhiteMove && mateIn < 0)) {
            return { type: 'brilliant', symbol: '!!', label: 'Brilliant' };
        }
    }

    // Was this the best move?
    const bestMove = analysis.bestMove;
    const playedMove = analysis.move;
    const isBestMove = playedMove && bestMove &&
        playedMove.from + playedMove.to === bestMove.substring(0, 4);

    // Classify based on centipawn loss
    if (evalChange >= 0) {
        // Move improved or maintained position
        if (isBestMove && absChange < 10) {
            return { type: 'best', symbol: '✓', label: 'Best' };
        }
        return { type: 'good', symbol: '', label: 'Good' };
    } else if (absChange < 25) {
        return { type: 'good', symbol: '', label: 'Good' };
    } else if (absChange < 50) {
        return { type: 'good', symbol: '', label: 'Good' };
    } else if (absChange < 100) {
        return { type: 'inaccuracy', symbol: '?!', label: 'Inaccuracy' };
    } else if (absChange < 200) {
        return { type: 'mistake', symbol: '?', label: 'Mistake' };
    } else if (absChange < 500) {
        return { type: 'blunder', symbol: '??', label: 'Blunder' };
    } else {
        return { type: 'blunder', symbol: '??', label: 'Blunder' };
    }
}

/**
 * Calculate accuracy percentage from classifications
 * @param {Object[]} analyses - Array of move analyses
 * @param {string} color - 'white' or 'black'
 * @returns {number} Accuracy percentage
 */
export function calculateAccuracy(analyses, color) {
    const colorMoves = analyses.filter((a, i) => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return false;
        return color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
    });

    if (colorMoves.length === 0) return 0;

    // Weight each classification
    const weights = {
        brilliant: 100,
        great: 95,
        best: 100,
        good: 85,
        book: 90,
        inaccuracy: 60,
        mistake: 30,
        blunder: 0,
        missed: 0,
    };

    const total = colorMoves.reduce((sum, move) => {
        const type = move.classification?.type || 'good';
        return sum + (weights[type] ?? 70);
    }, 0);

    return Math.round(total / colorMoves.length);
}

/**
 * Count move classifications
 * @param {Object[]} analyses - Array of move analyses
 * @param {string} color - 'white' or 'black'
 * @returns {Object} Classification counts
 */
export function countClassifications(analyses, color) {
    const counts = {
        brilliant: 0,
        great: 0,
        best: 0,
        good: 0,
        book: 0,
        inaccuracy: 0,
        mistake: 0,
        blunder: 0,
    };

    analyses.forEach((a, i) => {
        if (a.moveIndex === undefined || a.moveIndex < 0) return;
        const isCorrectColor = color === 'white' ? a.moveIndex % 2 === 0 : a.moveIndex % 2 === 1;
        if (!isCorrectColor) return;

        const type = a.classification?.type || 'good';
        if (counts[type] !== undefined) {
            counts[type]++;
        }
    });

    return counts;
}

export default AnalysisEngine;
