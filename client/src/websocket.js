// WebSocket client management

class WebSocketManager {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.connected = false;
        this.username = null; // Store custom username
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        this.isReconnecting = false;
        this.callbacks = {
            userJoined: [],
            userLeft: [],
            userList: [],
            drawingStart: [],
            drawingStep: [],
            drawingEnd: [],
            cursorMove: [],
            clearCanvas: [],
            canvasState: [],
            undo: [],
            redo: [],
            connectionChange: [],
            error: [],
        };
    }
    
    connect() {
        const connectTime = Date.now();
        
        this.socket = io({
            reconnection: true,
            reconnectionAttempts: this.maxReconnectAttempts,
            reconnectionDelay: this.reconnectDelay,
            reconnectionDelayMax: 5000,
            timeout: 10000
        });
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.connected = true;
            this.reconnectAttempts = 0;
            this.isReconnecting = false;
            
            // Phase 7: Measure connection latency
            const latency = Date.now() - connectTime;
            window.dispatchEvent(new CustomEvent('latencyUpdate', { detail: { latency } }));
            
            // Send custom username to server if available
            if (this.username) {
                this.socket.emit('setUsername', this.username);
            }
            
            this.trigger('connectionChange', { connected: true, reconnected: this.reconnectAttempts > 0 });
        });
        
        this.socket.on('disconnect', (reason) => {
            console.log('Disconnected from server:', reason);
            this.connected = false;
            this.trigger('connectionChange', { connected: false, reason });
        });
        
        this.socket.on('reconnect_attempt', (attemptNumber) => {
            console.log(`Reconnection attempt ${attemptNumber}/${this.maxReconnectAttempts}`);
            this.isReconnecting = true;
            this.reconnectAttempts = attemptNumber;
            this.trigger('connectionChange', { connected: false, reconnecting: true, attempt: attemptNumber });
        });
        
        this.socket.on('reconnect_failed', () => {
            console.error('Failed to reconnect after maximum attempts');
            this.isReconnecting = false;
            this.trigger('error', { 
                type: 'reconnect_failed', 
                message: 'Unable to reconnect to server. Please refresh the page.' 
            });
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.trigger('error', { type: 'connect_error', message: error.message });
        });
        
        // User events
        this.socket.on(EVENTS.USER_JOINED, (user) => {
            console.log('User joined:', user);
            if (user.id === this.socket.id) {
                this.currentUser = user;
            }
            this.trigger('userJoined', user);
        });
        
        this.socket.on(EVENTS.USER_LEFT, (data) => {
            console.log('User left:', data.userId);
            this.trigger('userLeft', data);
        });
        
        this.socket.on(EVENTS.USER_LIST, (users) => {
            console.log('User list:', users);
            this.trigger('userList', users);
        });
        
        // Drawing events
        this.socket.on(EVENTS.DRAWING_START, (data) => {
            this.trigger('drawingStart', data);
        });
        
        this.socket.on(EVENTS.DRAWING_STEP, (data) => {
            this.trigger('drawingStep', data);
        });
        
        this.socket.on(EVENTS.DRAWING_END, (data) => {
            this.trigger('drawingEnd', data);
        });
        
        // Cursor events
        this.socket.on(EVENTS.CURSOR_MOVE, (data) => {
            this.trigger('cursorMove', data);
        });
        
        // Canvas control events
        this.socket.on(EVENTS.CLEAR_CANVAS, (data) => {
            this.trigger('clearCanvas', data);
        });
        
        // Canvas state sync
        this.socket.on(EVENTS.CANVAS_STATE, (data) => {
            this.trigger('canvasState', data);
        });
        
        // Undo/Redo events (Phase 5)
        this.socket.on(EVENTS.UNDO, (data) => {
            this.trigger('undo', data);
        });
        
        this.socket.on(EVENTS.REDO, (data) => {
            this.trigger('redo', data);
        });
    }
    
    // Register callback for events
    on(event, callback) {
        if (this.callbacks[event]) {
            this.callbacks[event].push(callback);
        }
    }
    
    // Trigger callbacks for an event
    trigger(event, data) {
        if (this.callbacks[event]) {
            this.callbacks[event].forEach(callback => callback(data));
        }
    }
    
    // Emit drawing events
    emitDrawingStart(data) {
        this.socket.emit(EVENTS.DRAWING_START, data);
    }
    
    emitDrawingStep(data) {
        this.socket.emit(EVENTS.DRAWING_STEP, data);
    }
    
    // Emit undo (Phase 5)
    emitUndo() {
        this.socket.emit(EVENTS.UNDO);
    }
    
    // Emit redo (Phase 5)
    emitRedo() {
        this.socket.emit(EVENTS.REDO);
    }
    
    // Request full canvas state from server (for undo/redo)
    emitRequestCanvasState() {
        this.socket.emit(EVENTS.REQUEST_CANVAS_STATE);
    }
    
    emitDrawingEnd(data) {
        this.socket.emit(EVENTS.DRAWING_END, data);
    }
    
    // Emit cursor movement (with throttling handled by caller)
    emitCursorMove(x, y) {
        this.socket.emit(EVENTS.CURSOR_MOVE, { x, y });
    }
    
    // Emit clear canvas
    emitClearCanvas() {
        this.socket.emit(EVENTS.CLEAR_CANVAS);
    }
    
    getCurrentUser() {
        return this.currentUser;
    }
    
    isConnected() {
        return this.connected;
    }
    
    isReconnecting() {
        return this.isReconnecting;
    }
    
    getReconnectAttempts() {
        return this.reconnectAttempts;
    }
    
    /**
     * Validate drawing data before emitting (Phase 6: Edge case handling)
     */
    validateDrawingData(data) {
        if (!data || typeof data !== 'object') return false;
        if (typeof data.x !== 'number' || typeof data.y !== 'number') return false;
        if (isNaN(data.x) || isNaN(data.y)) return false;
        if (!isFinite(data.x) || !isFinite(data.y)) return false;
        return true;
    }
    
    /**
     * Safely emit events with validation
     */
    safeEmit(event, data) {
        if (!this.connected) {
            console.warn(`Cannot emit ${event}: not connected`);
            return false;
        }
        try {
            this.socket.emit(event, data);
            return true;
        } catch (error) {
            console.error(`Error emitting ${event}:`, error);
            this.trigger('error', { type: 'emit_error', event, message: error.message });
            return false;
        }
    }
}
