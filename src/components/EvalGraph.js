/**
 * Evaluation Graph Component
 * SVG graph showing evaluation over the game
 */

export class EvalGraph {
    constructor(svgId) {
        this.svg = document.getElementById(svgId);
        this.evaluations = [];
        this.currentMove = 0;
        this.onClick = null;

        this.width = 400;
        this.height = 100;
        this.padding = { top: 5, bottom: 5, left: 5, right: 5 };

        this.init();
    }

    init() {
        if (this.svg) {
            this.svg.addEventListener('click', (e) => this.handleClick(e));
        }
    }

    /**
     * Set evaluation data
     * @param {Object[]} evals - Array of {score, mate} objects
     */
    setEvaluations(evals) {
        this.evaluations = evals.map(e => {
            if (e.mate !== null && e.mate !== undefined) {
                return e.mate > 0 ? 10 : -10;
            }
            // Clamp score to [-10, 10] range
            return Math.max(-10, Math.min(10, e.score || 0));
        });
        this.render();
    }

    /**
     * Set current move index
     */
    setCurrentMove(index) {
        this.currentMove = index;
        this.render();
    }

    /**
     * Add a single evaluation
     */
    addEvaluation(score, mate) {
        let value;
        if (mate !== null && mate !== undefined) {
            value = mate > 0 ? 10 : -10;
        } else {
            value = Math.max(-10, Math.min(10, score || 0));
        }
        this.evaluations.push(value);
        this.render();
    }

    /**
     * Clear all evaluations
     */
    clear() {
        this.evaluations = [];
        this.currentMove = 0;
        this.render();
    }

    /**
     * Render the graph
     */
    render() {
        if (!this.svg) return;

        this.svg.innerHTML = '';

        const graphWidth = this.width - this.padding.left - this.padding.right;
        const graphHeight = this.height - this.padding.top - this.padding.bottom;
        const midY = this.padding.top + graphHeight / 2;

        // Background gradient
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

        // White side gradient
        const whiteGradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        whiteGradient.setAttribute('id', 'whiteGradient');
        whiteGradient.setAttribute('x1', '0%');
        whiteGradient.setAttribute('y1', '0%');
        whiteGradient.setAttribute('x2', '0%');
        whiteGradient.setAttribute('y2', '100%');
        whiteGradient.innerHTML = `
            <stop offset="0%" style="stop-color:rgba(255,255,255,0.4);stop-opacity:1" />
            <stop offset="100%" style="stop-color:rgba(255,255,255,0);stop-opacity:1" />
        `;
        defs.appendChild(whiteGradient);

        // Black side gradient
        const blackGradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        blackGradient.setAttribute('id', 'blackGradient');
        blackGradient.setAttribute('x1', '0%');
        blackGradient.setAttribute('y1', '100%');
        blackGradient.setAttribute('x2', '0%');
        blackGradient.setAttribute('y2', '0%');
        blackGradient.innerHTML = `
            <stop offset="0%" style="stop-color:rgba(0,0,0,0.4);stop-opacity:1" />
            <stop offset="100%" style="stop-color:rgba(0,0,0,0);stop-opacity:1" />
        `;
        defs.appendChild(blackGradient);

        this.svg.appendChild(defs);

        // Draw center line
        const centerLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        centerLine.setAttribute('x1', '0');
        centerLine.setAttribute('y1', midY);
        centerLine.setAttribute('x2', this.width);
        centerLine.setAttribute('y2', midY);
        centerLine.setAttribute('stroke', 'rgba(128, 128, 128, 0.5)');
        centerLine.setAttribute('stroke-width', '1');
        centerLine.setAttribute('stroke-dasharray', '4,4');
        this.svg.appendChild(centerLine);

        if (this.evaluations.length < 2) return;

        const numPoints = this.evaluations.length;
        const stepX = graphWidth / Math.max(numPoints - 1, 1);

        // Create path for the evaluation line
        const points = this.evaluations.map((score, i) => {
            const x = this.padding.left + i * stepX;
            // Invert Y because SVG Y increases downward
            const normalizedScore = score / 10; // Normalize to [-1, 1]
            const y = midY - (normalizedScore * graphHeight / 2);
            return { x, y };
        });

        // Create area path for white advantage
        const whiteAreaPath = `M${this.padding.left},${midY} ` +
            points.map(p => `L${p.x},${Math.min(p.y, midY)}`).join(' ') +
            ` L${points[points.length - 1].x},${midY} Z`;

        const whiteArea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        whiteArea.setAttribute('d', whiteAreaPath);
        whiteArea.setAttribute('fill', 'url(#whiteGradient)');
        this.svg.appendChild(whiteArea);

        // Create area path for black advantage
        const blackAreaPath = `M${this.padding.left},${midY} ` +
            points.map(p => `L${p.x},${Math.max(p.y, midY)}`).join(' ') +
            ` L${points[points.length - 1].x},${midY} Z`;

        const blackArea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        blackArea.setAttribute('d', blackAreaPath);
        blackArea.setAttribute('fill', 'url(#blackGradient)');
        this.svg.appendChild(blackArea);

        // Create the main line path
        const linePath = `M${points[0].x},${points[0].y} ` +
            points.slice(1).map(p => `L${p.x},${p.y}`).join(' ');

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.setAttribute('d', linePath);
        line.setAttribute('fill', 'none');
        line.setAttribute('stroke', '#58a6ff');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('stroke-linecap', 'round');
        line.setAttribute('stroke-linejoin', 'round');
        this.svg.appendChild(line);

        // Draw current position marker
        if (this.currentMove >= 0 && this.currentMove < points.length) {
            const current = points[this.currentMove];

            // Vertical line at current position
            const vLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            vLine.setAttribute('x1', current.x);
            vLine.setAttribute('y1', this.padding.top);
            vLine.setAttribute('x2', current.x);
            vLine.setAttribute('y2', this.height - this.padding.bottom);
            vLine.setAttribute('stroke', 'rgba(88, 166, 255, 0.5)');
            vLine.setAttribute('stroke-width', '2');
            this.svg.appendChild(vLine);

            // Circle at current point
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', current.x);
            circle.setAttribute('cy', current.y);
            circle.setAttribute('r', '5');
            circle.setAttribute('fill', '#58a6ff');
            circle.setAttribute('stroke', 'white');
            circle.setAttribute('stroke-width', '2');
            this.svg.appendChild(circle);
        }
    }

    /**
     * Handle click on graph
     */
    handleClick(e) {
        if (!this.onClick || this.evaluations.length === 0) return;

        const rect = this.svg.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const scaleX = this.width / rect.width;
        const graphX = x * scaleX;

        const graphWidth = this.width - this.padding.left - this.padding.right;
        const stepX = graphWidth / Math.max(this.evaluations.length - 1, 1);

        const moveIndex = Math.round((graphX - this.padding.left) / stepX);
        const clampedIndex = Math.max(0, Math.min(this.evaluations.length - 1, moveIndex));

        this.onClick(clampedIndex);
    }
}

export default EvalGraph;
