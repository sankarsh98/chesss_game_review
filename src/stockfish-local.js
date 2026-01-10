/**
 * Stockfish Worker - Local WASM Version
 * Uses locally served Stockfish files for reliable loading
 */

// Configure Module to use local files
var Module = {
    locateFile: function (file) {
        return '/lib/' + file;
    },
    print: function (text) {
        postMessage(text);
    },
    printErr: function (text) {
        console.error('Stockfish:', text);
    }
};

// Import the local stockfish script
importScripts('/lib/stockfish.js');
