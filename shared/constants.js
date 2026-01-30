// Shared constants and event types between client and server

const EVENTS = {
    // Connection events
    CONNECTION: 'connection',
    DISCONNECT: 'disconnect',
    
    // Drawing events
    DRAWING_START: 'drawing_start',
    DRAWING_STEP: 'drawing_step',
    DRAWING_END: 'drawing_end',
    
    // Cursor events
    CURSOR_MOVE: 'cursor_move',
    
    // User events
    USER_JOINED: 'user_joined',
    USER_LEFT: 'user_left',
    USER_LIST: 'user_list',
    
    // Canvas control events
    CLEAR_CANVAS: 'clear_canvas',
    UNDO: 'undo',
    REDO: 'redo',
    
    // State sync events
    CANVAS_STATE: 'canvas_state',
    REQUEST_STATE: 'request_state',
};

const COLORS = [
    '#FF6B6B', // Red
    '#4ECDC4', // Teal
    '#45B7D1', // Blue
    '#FFA07A', // Light Salmon
    '#98D8C8', // Mint
    '#F7DC6F', // Yellow
    '#BB8FCE', // Purple
    '#85C1E2', // Sky Blue
    '#F8B400', // Orange
    '#52B788', // Green
];

const TOOL_TYPES = {
    BRUSH: 'brush',
    ERASER: 'eraser',
};

const CONFIG = {
    DEFAULT_STROKE_WIDTH: 5,
    MIN_STROKE_WIDTH: 1,
    MAX_STROKE_WIDTH: 20,
    DEFAULT_COLOR: '#000000',
    CANVAS_WIDTH: 1920,
    CANVAS_HEIGHT: 1080,
    CURSOR_UPDATE_THROTTLE: 16, // ~60fps
    
    // Phase 7: Performance Optimizations
    DRAWING_BATCH_SIZE: 5, // Batch drawing events
    DRAWING_BATCH_DELAY: 10, // ms
    MAX_HISTORY_SIZE: 1000, // Maximum strokes to keep in memory
    MAX_UNDO_STACK: 50, // Maximum undos per user
    CLEANUP_INTERVAL: 300000, // Clean up old data every 5 minutes
    FPS_UPDATE_INTERVAL: 1000, // Update FPS counter every second
    LATENCY_SAMPLE_SIZE: 10, // Number of samples for latency calculation
};

const ADJECTIVES = [
    'Creative', 'Swift', 'Bright', 'Clever', 'Nimble',
    'Bold', 'Vibrant', 'Daring', 'Eager', 'Graceful',
    'Happy', 'Jolly', 'Kind', 'Lively', 'Mighty',
    'Noble', 'Playful', 'Quick', 'Radiant', 'Stellar'
];

const NOUNS = [
    'Artist', 'Painter', 'Sketcher', 'Doodler', 'Creator',
    'Designer', 'Illustrator', 'Drawer', 'Crafter', 'Maker',
    'Visionary', 'Dreamer', 'Explorer', 'Pioneer', 'Innovator'
];

// For Node.js environment
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        EVENTS,
        COLORS,
        TOOL_TYPES,
        CONFIG,
        ADJECTIVES,
        NOUNS,
    };
}
