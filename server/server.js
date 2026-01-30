const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { EVENTS, COLORS, ADJECTIVES, NOUNS } = require('../shared/constants');
const StateManager = require('./state-manager');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Store connected users
const users = new Map();
let userColorIndex = 0;

// Initialize state manager for canvas history
const stateManager = new StateManager();

// Track active strokes per user
const activeStrokes = new Map(); // userId -> strokeId

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));
app.use('/public', express.static(path.join(__dirname, '../client/public')));
app.use('/src', express.static(path.join(__dirname, '../client/src')));

// Serve index.html at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/public/index.html'));
});

// Serve shared constants to client
app.get('/shared/constants.js', (req, res) => {
    res.sendFile(path.join(__dirname, '../shared/constants.js'));
});

// Socket.io connection handling
io.on(EVENTS.CONNECTION, (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    // Assign user color and create user object
    const userColor = COLORS[userColorIndex % COLORS.length];
    userColorIndex++;
    
    // Generate default creative username (will be replaced if user sends custom name)
    const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const defaultUsername = `${adjective}${noun}`;
    
    const user = {
        id: socket.id,
        username: defaultUsername,
        color: userColor,
        joinedAt: Date.now(),
    };
    
    users.set(socket.id, user);
    
    // Listen for custom username
    socket.on('setUsername', (customUsername) => {
        if (customUsername && customUsername.trim()) {
            const updatedUser = users.get(socket.id);
            if (updatedUser) {
                updatedUser.username = customUsername.trim();
                users.set(socket.id, updatedUser);
                
                // Notify all users of the username update
                io.emit(EVENTS.USER_LIST, Array.from(users.values()));
                console.log(`User ${socket.id} set username to: ${customUsername}`);
            }
        }
    });
    
    // Send user their info
    socket.emit(EVENTS.USER_JOINED, user);
    
    // Send current user list to new user
    const userList = Array.from(users.values());
    socket.emit(EVENTS.USER_LIST, userList);
    
    // Send current canvas state to new user
    const canvasState = stateManager.getCanvasState();
    socket.emit(EVENTS.CANVAS_STATE, canvasState);
    
    // Notify others about new user
    socket.broadcast.emit(EVENTS.USER_JOINED, user);
    
    // Handle disconnect
    socket.on(EVENTS.DISCONNECT, () => {
        console.log(`User disconnected: ${socket.id}`);
        
        // Complete any active stroke for this user
        if (activeStrokes.has(socket.id)) {
            const strokeId = activeStrokes.get(socket.id);
            stateManager.completeStroke(strokeId);
            activeStrokes.delete(socket.id);
        }
        
        users.delete(socket.id);
        io.emit(EVENTS.USER_LEFT, { userId: socket.id });
    });
    
    // Validation helper (Phase 6: Edge case handling)
    function validateDrawingData(data) {
        if (!data || typeof data !== 'object') return false;
        if (typeof data.x !== 'number' || typeof data.y !== 'number') return false;
        if (isNaN(data.x) || isNaN(data.y)) return false;
        if (!isFinite(data.x) || !isFinite(data.y)) return false;
        if (data.x < 0 || data.y < 0 || data.x > 10000 || data.y > 10000) return false;
        return true;
    }
    
    // Handle drawing events with state management
    socket.on(EVENTS.DRAWING_START, (data) => {
        // Validate input (Phase 6)
        if (!validateDrawingData(data) || !data.style) {
            console.warn('Invalid drawing start data from', socket.id);
            return;
        }
        
        // Start a new stroke in state manager
        const strokeId = stateManager.startStroke(socket.id, data);
        activeStrokes.set(socket.id, strokeId);
        
        // Broadcast to other users
        socket.broadcast.emit(EVENTS.DRAWING_START, {
            ...data,
            userId: socket.id,
            strokeId: strokeId,
        });
    });
    
    socket.on(EVENTS.DRAWING_STEP, (data) => {
        // Validate input (Phase 6)
        if (!data.start || !data.end || !validateDrawingData(data.start) || !validateDrawingData(data.end)) {
            console.warn('Invalid drawing step data from', socket.id);
            return;
        }
        
        // Add segment to the active stroke
        const strokeId = activeStrokes.get(socket.id);
        if (strokeId) {
            stateManager.addStrokeSegment(strokeId, data);
        }
        
        // Broadcast to other users with complete data including style
        socket.broadcast.emit(EVENTS.DRAWING_STEP, {
            start: data.start,
            end: data.end,
            style: data.style, // Ensure style is included
            userId: socket.id,
            strokeId: strokeId,
        });
    });
    
    socket.on(EVENTS.DRAWING_END, (data) => {
        // Complete the stroke
        const strokeId = activeStrokes.get(socket.id);
        if (strokeId) {
            stateManager.completeStroke(strokeId);
            activeStrokes.delete(socket.id);
        }
        
        // Broadcast to other users
        socket.broadcast.emit(EVENTS.DRAWING_END, {
            ...data,
            userId: socket.id,
            strokeId: strokeId,
        });
        
        // Log statistics
        console.log('Canvas state:', stateManager.getStats());
    });
    
    // Handle cursor movement
    socket.on(EVENTS.CURSOR_MOVE, (data) => {
        socket.broadcast.emit(EVENTS.CURSOR_MOVE, {
            ...data,
            userId: socket.id,
        });
    });
    
    // Handle clear canvas
    socket.on(EVENTS.CLEAR_CANVAS, () => {
        stateManager.clearCanvas();
        io.emit(EVENTS.CLEAR_CANVAS, { userId: socket.id });
        console.log('Canvas cleared by user:', socket.id);
    });
    
    // Handle undo (Phase 5 - full implementation with canvas redraw)
    socket.on(EVENTS.UNDO, () => {
        const strokeId = stateManager.undoUserStroke(socket.id);
        if (strokeId) {
            const user = users.get(socket.id);
            // Broadcast undo with complete stroke history for canvas redraw
            io.emit(EVENTS.UNDO, { 
                userId: socket.id,
                username: user?.username,
                strokeId: strokeId,
                strokes: stateManager.getActiveStrokes()
            });
            console.log(`Undo by user ${user?.username} (${socket.id}): strokeId ${strokeId}`);
        }
    });
    
    // Handle redo (Phase 5 - full implementation with canvas redraw)
    socket.on(EVENTS.REDO, () => {
        const strokeId = stateManager.redoUserStroke(socket.id);
        if (strokeId) {
            const user = users.get(socket.id);
            // Broadcast redo with complete stroke history for canvas redraw
            io.emit(EVENTS.REDO, { 
                userId: socket.id,
                username: user?.username,
                strokeId: strokeId,
                strokes: stateManager.getActiveStrokes()
            });
            console.log(`Redo by user ${user?.username} (${socket.id}): strokeId ${strokeId}`);
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
