/**
 * Lichess API Integration
 * Fetches games from Lichess public API
 */

const LICHESS_API_BASE = 'https://lichess.org/api';

/**
 * Fetch games for a Lichess user
 * @param {string} username - Lichess username
 * @param {Object} options - Fetch options
 * @param {number} options.max - Maximum games to fetch
 * @param {Function} options.onProgress - Progress callback
 * @returns {Promise<Object[]>} Array of normalized game objects
 */
export async function fetchUserGames(username, options = {}) {
    const { max = 50, onProgress = null } = options;

    const params = new URLSearchParams({
        max: max.toString(),
        pgnInJson: 'true',
        clocks: 'false',
        evals: 'false',
        opening: 'true',
    });

    const response = await fetch(`${LICHESS_API_BASE}/games/user/${username}?${params}`, {
        headers: {
            'Accept': 'application/x-ndjson',
        },
    });

    if (!response.ok) {
        if (response.status === 404) {
            throw new Error(`Player "${username}" not found on Lichess`);
        }
        throw new Error(`Failed to fetch games: ${response.status}`);
    }

    const games = [];
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
            if (line.trim()) {
                try {
                    const game = JSON.parse(line);
                    games.push(normalizeLichessGame(game, username));

                    if (onProgress) {
                        onProgress(`Fetching games... (${games.length}/${max})`);
                    }
                } catch (e) {
                    console.warn('Failed to parse game:', e);
                }
            }
        }
    }

    // Handle remaining buffer
    if (buffer.trim()) {
        try {
            const game = JSON.parse(buffer);
            games.push(normalizeLichessGame(game, username));
        } catch (e) {
            console.warn('Failed to parse final game:', e);
        }
    }

    return games;
}

/**
 * Normalize Lichess game format to our standard format
 * @param {Object} game - Raw Lichess game object
 * @param {string} username - The player's username
 * @returns {Object} Normalized game object
 */
function normalizeLichessGame(game, username) {
    const isWhite = game.players.white.user?.name?.toLowerCase() === username.toLowerCase() ||
        game.players.white.userId?.toLowerCase() === username.toLowerCase();

    const player = isWhite ? game.players.white : game.players.black;
    const opponent = isWhite ? game.players.black : game.players.white;

    // Determine result from player's perspective
    let result;
    if (game.winner === undefined) {
        result = 'draw';
    } else if ((game.winner === 'white' && isWhite) || (game.winner === 'black' && !isWhite)) {
        result = 'win';
    } else {
        result = 'loss';
    }

    // Parse time control
    const timeControl = parseTimeControl(game.speed, game.clock);

    return {
        id: game.id,
        source: 'lichess',
        url: `https://lichess.org/${game.id}`,
        pgn: game.pgn,
        white: {
            username: game.players.white.user?.name || game.players.white.userId || 'Anonymous',
            rating: game.players.white.rating,
        },
        black: {
            username: game.players.black.user?.name || game.players.black.userId || 'Anonymous',
            rating: game.players.black.rating,
        },
        playerColor: isWhite ? 'white' : 'black',
        result: result,
        resultReason: game.status,
        timeControl: timeControl,
        rated: game.rated,
        date: new Date(game.createdAt),
        eco: game.opening?.eco || '',
        opening: game.opening?.name || '',
    };
}

/**
 * Parse time control from Lichess format
 * @param {string} speed - Speed category
 * @param {Object} clock - Clock settings
 * @returns {Object} Time control info
 */
function parseTimeControl(speed, clock) {
    let display;

    switch (speed) {
        case 'ultraBullet':
            display = 'UltraBullet';
            break;
        case 'bullet':
            display = 'Bullet';
            break;
        case 'blitz':
            display = 'Blitz';
            break;
        case 'rapid':
            display = 'Rapid';
            break;
        case 'classical':
            display = 'Classical';
            break;
        case 'correspondence':
            display = 'Daily';
            break;
        default:
            display = speed || 'Unknown';
    }

    let time = '';
    if (clock) {
        const minutes = Math.floor(clock.initial / 60);
        const increment = clock.increment;
        time = increment > 0 ? `${minutes}+${increment}` : `${minutes} min`;
    }

    return {
        category: speed === 'correspondence' ? 'daily' : speed,
        display,
        time,
    };
}

/**
 * Fetch a specific game by ID
 * @param {string} gameId - Lichess game ID
 * @returns {Promise<Object>} Game object with PGN
 */
export async function fetchGameById(gameId) {
    const response = await fetch(`${LICHESS_API_BASE}/game/${gameId}?pgnInJson=true`, {
        headers: {
            'Accept': 'application/json',
        },
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch game: ${response.status}`);
    }

    return response.json();
}

export default {
    fetchUserGames,
    fetchGameById,
};
