/**
 * Chess.com API Integration
 * Fetches games from Chess.com public API
 */

const CHESS_COM_API_BASE = 'https://api.chess.com/pub';

/**
 * Fetch a player's monthly game archives list
 * @param {string} username - Chess.com username
 * @returns {Promise<string[]>} Array of archive URLs
 */
export async function fetchPlayerArchives(username) {
    const response = await fetch(`${CHESS_COM_API_BASE}/player/${username.toLowerCase()}/games/archives`);
    
    if (!response.ok) {
        if (response.status === 404) {
            throw new Error(`Player "${username}" not found on Chess.com`);
        }
        throw new Error(`Failed to fetch archives: ${response.status}`);
    }
    
    const data = await response.json();
    return data.archives || [];
}

/**
 * Fetch games from a specific monthly archive
 * @param {string} archiveUrl - Full archive URL
 * @returns {Promise<Object[]>} Array of game objects
 */
export async function fetchMonthlyGames(archiveUrl) {
    const response = await fetch(archiveUrl);
    
    if (!response.ok) {
        throw new Error(`Failed to fetch games: ${response.status}`);
    }
    
    const data = await response.json();
    return data.games || [];
}

/**
 * Fetch recent games for a player
 * @param {string} username - Chess.com username
 * @param {number} limit - Maximum number of games to fetch
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Object[]>} Array of normalized game objects
 */
export async function fetchRecentGames(username, limit = 50, onProgress = null) {
    const archives = await fetchPlayerArchives(username);
    
    if (archives.length === 0) {
        return [];
    }
    
    // Get most recent archives first
    const recentArchives = archives.slice().reverse();
    const games = [];
    
    for (let i = 0; i < recentArchives.length && games.length < limit; i++) {
        if (onProgress) {
            onProgress(`Fetching games... (${games.length}/${limit})`);
        }
        
        try {
            const monthlyGames = await fetchMonthlyGames(recentArchives[i]);
            
            // Add games in reverse order (most recent first)
            for (let j = monthlyGames.length - 1; j >= 0 && games.length < limit; j--) {
                games.push(normalizeChessComGame(monthlyGames[j], username));
            }
        } catch (error) {
            console.warn(`Failed to fetch archive ${recentArchives[i]}:`, error);
        }
    }
    
    return games;
}

/**
 * Normalize Chess.com game format to our standard format
 * @param {Object} game - Raw Chess.com game object
 * @param {string} username - The player's username
 * @returns {Object} Normalized game object
 */
function normalizeChessComGame(game, username) {
    const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
    const player = isWhite ? game.white : game.black;
    const opponent = isWhite ? game.black : game.white;
    
    // Determine result from player's perspective
    let result;
    if (player.result === 'win') {
        result = 'win';
    } else if (opponent.result === 'win') {
        result = 'loss';
    } else {
        result = 'draw';
    }
    
    // Parse time control
    const timeControl = parseTimeControl(game.time_control);
    
    return {
        id: game.uuid || game.url,
        source: 'chesscom',
        url: game.url,
        pgn: game.pgn,
        white: {
            username: game.white.username,
            rating: game.white.rating,
        },
        black: {
            username: game.black.username,
            rating: game.black.rating,
        },
        playerColor: isWhite ? 'white' : 'black',
        result: result,
        resultReason: player.result,
        timeControl: timeControl,
        timeControlRaw: game.time_control,
        rated: game.rated,
        date: new Date(game.end_time * 1000),
        eco: game.eco || '',
        opening: extractOpeningFromPgn(game.pgn),
    };
}

/**
 * Parse time control string to category
 * @param {string} timeControl - Time control string (e.g., "600", "180+2")
 * @returns {Object} Time control info
 */
function parseTimeControl(timeControl) {
    if (!timeControl) return { category: 'unknown', display: '?' };
    
    // Handle daily games
    if (timeControl.includes('/')) {
        return { category: 'daily', display: 'Daily' };
    }
    
    // Parse base time and increment
    const parts = timeControl.split('+');
    const baseTime = parseInt(parts[0]);
    const increment = parts[1] ? parseInt(parts[1]) : 0;
    
    // Calculate estimated game time (base + 40 moves * increment)
    const estimatedTime = baseTime + (40 * increment);
    
    let category, display;
    
    if (estimatedTime < 180) {
        category = 'bullet';
        display = 'Bullet';
    } else if (estimatedTime < 600) {
        category = 'blitz';
        display = 'Blitz';
    } else if (estimatedTime < 1800) {
        category = 'rapid';
        display = 'Rapid';
    } else {
        category = 'classical';
        display = 'Classical';
    }
    
    // Format display string
    const minutes = Math.floor(baseTime / 60);
    const displayTime = increment > 0 ? `${minutes}+${increment}` : `${minutes} min`;
    
    return { category, display, time: displayTime };
}

/**
 * Extract opening name from PGN
 * @param {string} pgn - PGN string
 * @returns {string} Opening name
 */
function extractOpeningFromPgn(pgn) {
    if (!pgn) return '';
    
    const match = pgn.match(/\[ECOUrl\s+"[^"]*\/([^"]+)"\]/);
    if (match) {
        return match[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    const openingMatch = pgn.match(/\[Opening\s+"([^"]+)"\]/);
    return openingMatch ? openingMatch[1] : '';
}

export default {
    fetchPlayerArchives,
    fetchMonthlyGames,
    fetchRecentGames,
};
