// Main application entry point

// Global managers
let canvasManager;
let cursorCanvasManager;
let toolManager;
let wsManager;
let uiManager;
let performanceMonitor; // Phase 7: Performance monitoring

// Store remote user drawing states
const remoteDrawingStates = new Map(); // userId -> { isDrawing, lastPosition, style, strokeId }

// Track active stroke ID for current user
let currentStrokeId = null;

// Track if canvas is being cleared to prevent drawing conflicts
let isClearing = false;

// Track page visibility to handle inactive tabs
let isPageVisible = true;

// Phase 7: Drawing event batching for better performance
let drawingEventBatch = [];
let batchTimer = null;

// Throttle function for cursor movement
function throttle(func, delay) {
    let lastCall = 0;
    return function(...args) {
        const now = Date.now();
        if (now - lastCall >= delay) {
            lastCall = now;
            func(...args);
        }
    };
}

// Initialize application
function init() {
    console.log('Initializing Real-Time Collaborative Canvas...');
    
    // Show username modal first
    showUsernameModal();
}

// Show username modal and wait for user input
function showUsernameModal() {
    const modal = document.getElementById('usernameModal');
    const input = document.getElementById('usernameInput');
    const joinBtn = document.getElementById('joinBtn');
    
    // Focus input
    setTimeout(() => input.focus(), 100);
    
    // Handle enter key
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && input.value.trim()) {
            startApplication(input.value.trim());
        }
    });
    
    // Handle join button
    joinBtn.addEventListener('click', () => {
        const username = input.value.trim();
        if (username) {
            startApplication(username);
        }
    });
    
    // Enable/disable button based on input
    input.addEventListener('input', () => {
        joinBtn.disabled = !input.value.trim();
    });
}

// Start application after username is provided
function startApplication(username) {
    console.log('Starting application with username:', username);
    
    // Hide modal
    const modal = document.getElementById('usernameModal');
    modal.classList.add('hidden');
    
    // Initialize canvas
    const mainCanvas = document.getElementById('mainCanvas');
    const cursorCanvas = document.getElementById('cursorCanvas');
    canvasManager = new CanvasManager(mainCanvas);
    cursorCanvasManager = new CursorCanvasManager(cursorCanvas);
    
    // Initialize tool manager
    toolManager = new ToolManager();
    
    // Initialize WebSocket manager with username
    wsManager = new WebSocketManager();
    wsManager.username = username; // Store username
    wsManager.connect();
    
    // Initialize UI manager
    uiManager = new UIManager(toolManager, wsManager);
    
    // Phase 7: Initialize performance monitor
    performanceMonitor = new PerformanceMonitor();
    // Show performance monitor with Shift+P
    
    // Setup event listeners
    setupCanvasEvents();
    setupWebSocketEvents();
    setupSaveHandler();
    setupPageVisibilityHandler();
    
    console.log('Application initialized successfully!');
    console.log('💡 Tip: Press Shift+P to toggle performance monitor');
}

// Setup canvas drawing event listeners
function setupCanvasEvents() {
    const canvas = canvasManager.canvas;
    
    // Mouse events
    canvas.addEventListener('mousedown', handleDrawStart);
    canvas.addEventListener('mousemove', handleDrawMove);
    canvas.addEventListener('mouseup', handleDrawEnd);
    canvas.addEventListener('mouseleave', handleDrawEnd);
    
    // Touch events for mobile support
    canvas.addEventListener('touchstart', handleDrawStart, { passive: false });
    canvas.addEventListener('touchmove', handleDrawMove, { passive: false });
    canvas.addEventListener('touchend', handleDrawEnd);
    canvas.addEventListener('touchcancel', handleDrawEnd);
    
    // Cursor movement tracking (throttled)
    const throttledCursorMove = throttle((e) => {
        const pos = canvasManager.getCanvasCoordinates(e);
        wsManager.emitCursorMove(pos.x, pos.y);
    }, CONFIG.CURSOR_UPDATE_THROTTLE);
    
    canvas.addEventListener('mousemove', throttledCursorMove);
}

// Handle drawing start
function handleDrawStart(e) {
    e.preventDefault();
    
    console.log('handleDrawStart called');
    console.log('wsManager.isConnected():', wsManager.isConnected());
    console.log('isPageVisible:', isPageVisible);
    console.log('isClearing:', isClearing);
    
    // Edge case: Prevent drawing when disconnected or page hidden (Phase 6)
    if (!wsManager.isConnected() || !isPageVisible || isClearing) {
        console.warn('Drawing prevented:', {
            connected: wsManager.isConnected(),
            pageVisible: isPageVisible,
            clearing: isClearing
        });
        return;
    }
    
    const pos = canvasManager.getCanvasCoordinates(e);
    console.log('Drawing position:', pos);
    
    // Validate coordinates (Phase 6)
    if (!wsManager.validateDrawingData(pos)) {
        console.warn('Invalid drawing coordinates:', pos);
        return;
    }
    
    const style = toolManager.getCurrentStyle();
    console.log('Current style:', style);
    
    canvasManager.startDrawing(pos.x, pos.y);
    
    // Emit drawing start event
    wsManager.emitDrawingStart({
        x: pos.x,
        y: pos.y,
        style: style
    });
    
    console.log('Drawing started successfully');
}

// Handle drawing movement
function handleDrawMove(e) {
    e.preventDefault();
    
    // Edge case: Stop drawing if disconnected or page hidden (Phase 6)
    if (!wsManager.isConnected() || !isPageVisible || isClearing) {
        if (canvasManager.isDrawing) {
            canvasManager.stopDrawing();
            currentStrokeId = null;
        }
        return;
    }
    
    if (!canvasManager.isDrawing) return;
    
    const pos = canvasManager.getCanvasCoordinates(e);
    
    // Validate coordinates (Phase 6)
    if (!wsManager.validateDrawingData(pos)) {
        return;
    }
    
    const style = toolManager.getCurrentStyle();
    const lastPos = canvasManager.lastPosition;
    
    // Phase 7: Draw locally immediately (client-side prediction)
    canvasManager.draw(pos.x, pos.y, style);
    
    // Phase 7: Batch drawing events for better network performance
    if (lastPos) {
        batchDrawingEvent({
            start: { x: lastPos.x, y: lastPos.y },
            end: { x: pos.x, y: pos.y },
            style: style
        });
    }
}

// Phase 7: Batch drawing events to reduce network overhead
function batchDrawingEvent(drawData) {
    drawingEventBatch.push(drawData);
    
    // Send batch if it reaches threshold or after short delay
    if (drawingEventBatch.length >= CONFIG.DRAWING_BATCH_SIZE) {
        flushDrawingBatch();
    } else if (!batchTimer) {
        batchTimer = setTimeout(flushDrawingBatch, CONFIG.DRAWING_BATCH_DELAY);
    }
}

// Phase 7: Flush batched drawing events
function flushDrawingBatch() {
    if (drawingEventBatch.length === 0) return;
    
    // Send all batched events
    drawingEventBatch.forEach(data => {
        wsManager.emitDrawingStep(data);
    });
    
    drawingEventBatch = [];
    if (batchTimer) {
        clearTimeout(batchTimer);
        batchTimer = null;
    }
}

// Handle drawing end
function handleDrawEnd(e) {
    if (e) e.preventDefault();
    
    if (canvasManager.isDrawing) {
        // Phase 7: Flush any remaining batched events
        flushDrawingBatch();
        
        canvasManager.stopDrawing();
        
        // Emit drawing end event
        wsManager.emitDrawingEnd({
            timestamp: Date.now()
        });
    }
}

// Setup WebSocket event listeners
function setupWebSocketEvents() {
    // Connection status (Phase 6: Enhanced with reconnection handling)
    wsManager.on('connectionChange', (status) => {
        const connected = status.connected || status === true;
        uiManager.updateConnectionStatus(connected);
        
        if (status.reconnected) {
            uiManager.showNotification('✓ Reconnected to server', '#52B788');
            // Request canvas state after reconnection
            setTimeout(() => {
                if (wsManager.isConnected()) {
                    console.log('Requesting canvas state after reconnection...');
                }
            }, 100);
        } else if (status.reconnecting) {
            uiManager.showNotification(
                `Reconnecting... (Attempt ${status.attempt}/${wsManager.maxReconnectAttempts})`,
                '#FFA07A'
            );
        } else if (!connected && status.reason) {
            if (status.reason === 'io server disconnect') {
                uiManager.showNotification('Disconnected by server', '#FF6B6B');
            } else if (status.reason === 'transport close') {
                uiManager.showNotification('Connection lost', '#FF6B6B');
            }
        }
        
        console.log('Connection status:', connected ? 'Connected' : 'Disconnected');
    });
    
    // Error handling (Phase 6)
    wsManager.on('error', (error) => {
        console.error('WebSocket error:', error);
        if (error.type === 'reconnect_failed') {
            uiManager.showNotification('⚠ ' + error.message, '#FF6B6B');
        }
    });
    
    // User joined
    wsManager.on('userJoined', (user) => {
        uiManager.addUser(user);
        
        // Show notification for other users (not yourself)
        const currentUser = wsManager.getCurrentUser();
        if (currentUser && user.id !== currentUser.id) {
            uiManager.showNotification(
                `<span class="username">${user.username}</span> joined the canvas`,
                user.color
            );
        }
    });
    
    // User left
    wsManager.on('userLeft', (data) => {
        const user = Array.from(uiManager.users.values()).find(u => u.id === data.userId);
        if (user) {
            uiManager.showNotification(
                `<span class="username">${user.username}</span> left the canvas`,
                user.color
            );
        }
        
        uiManager.removeUser(data.userId);
        cursorCanvasManager.removeCursor(data.userId);
        remoteDrawingStates.delete(data.userId);
    });
    
    // User list
    wsManager.on('userList', (users) => {
        uiManager.setUserList(users);
        
        // Phase 7: Update performance monitor with connection count
        if (performanceMonitor) {
            performanceMonitor.updateConnections(users.length);
        }
    });
    
    // Remote drawing start
    wsManager.on('drawingStart', (data) => {
        console.log('Remote drawing start:', data);
        
        // Validate data (Phase 6: Edge case handling)
        if (!wsManager.validateDrawingData(data) || !data.style || !data.strokeId) {
            console.warn('Invalid drawingStart data:', data);
            return;
        }
        
        console.log(`User ${data.userId} started drawing with style:`, data.style);
        
        remoteDrawingStates.set(data.userId, {
            isDrawing: true,
            lastPosition: { x: data.x, y: data.y },
            style: data.style,
            strokeId: data.strokeId
        });
    });
    
    // Remote drawing step
    wsManager.on('drawingStep', (data) => {
        // Validate data (Phase 6: Edge case handling)
        if (!data.start || !data.end || !wsManager.validateDrawingData(data.start) || !wsManager.validateDrawingData(data.end)) {
            console.warn('Invalid drawingStep data:', data);
            return;
        }
        
        const state = remoteDrawingStates.get(data.userId);
        if (!state) {
            console.warn(`No drawing state for user ${data.userId}, ignoring step`);
            return;
        }
        
        if (state.isDrawing) {
            // Use the style from the data or fall back to stored state style
            const style = data.style || state.style;
            
            if (!style) {
                console.warn('No style available for remote drawing step');
                return;
            }
            
            // Draw the line segment with proper style
            canvasManager.drawLine(
                data.start.x,
                data.start.y,
                data.end.x,
                data.end.y,
                style
            );
            
            // Update state
            state.lastPosition = data.end;
            if (data.style) {
                state.style = data.style; // Update style if provided
            }
        }
    });
    
    // Remote drawing end
    wsManager.on('drawingEnd', (data) => {
        const state = remoteDrawingStates.get(data.userId);
        if (state) {
            state.isDrawing = false;
            state.lastPosition = null;
        }
    });
    
    // Canvas state synchronization (for new users)
    wsManager.on('canvasState', (data) => {
        console.log('Received canvas state:', data);
        console.log(`Canvas state contains ${data.strokes?.length || 0} strokes`);
        
        // Redraw canvas from complete stroke history
        if (data.strokes && Array.isArray(data.strokes) && data.strokes.length > 0) {
            console.log(`Restoring ${data.strokes.length} strokes from history`);
            
            // Log first few strokes for debugging
            data.strokes.slice(0, 3).forEach((stroke, i) => {
                console.log(`Stroke ${i}:`, {
                    id: stroke.id,
                    segments: stroke.segments?.length || 0,
                    style: stroke.style,
                    undone: stroke.undone
                });
            });
            
            canvasManager.redrawFromHistory(data.strokes);
        } else {
            console.log('No strokes to restore - canvas is empty');
        }
    });
    
    // Remote cursor movement
    wsManager.on('cursorMove', (data) => {
        // Get user info to display cursor
        const user = Array.from(uiManager.users.values()).find(u => u.id === data.userId);
        if (user) {
            cursorCanvasManager.updateCursor(
                data.userId,
                data.x,
                data.y,
                user.username,
                user.color
            );
        }
    });
    
    // Clear canvas
    wsManager.on('clearCanvas', (data) => {
        // Prevent drawing conflicts during clear (Phase 6: Edge case)
        isClearing = true;
        
        // End any active drawing
        if (canvasManager.isDrawing) {
            canvasManager.stopDrawing();
            currentStrokeId = null;
        }
        
        // Clear all remote drawing states
        remoteDrawingStates.clear();
        
        canvasManager.clearCanvas();
        console.log('Canvas cleared by user:', data.userId);
        
        // Allow drawing again after a short delay
        setTimeout(() => {
            isClearing = false;
        }, 100);
    });
    
    // Undo event (Phase 5)
    wsManager.on('undo', (data) => {
        console.log('Undo event received:', data);
        if (data.strokes) {
            // Redraw entire canvas from updated stroke history
            canvasManager.redrawFromHistory(data.strokes);
            
            // Show notification
            const currentUser = wsManager.getCurrentUser();
            const message = data.userId === currentUser?.id
                ? 'You undid your last stroke' 
                : `<span class="username">${data.username || 'Someone'}</span> undid their stroke`;
            uiManager.showNotification(message);
        }
    });
    
    // Redo event (Phase 5)
    wsManager.on('redo', (data) => {
        console.log('Redo event received:', data);
        if (data.strokes) {
            // Redraw entire canvas from updated stroke history
            canvasManager.redrawFromHistory(data.strokes);
            
            // Show notification
            const currentUser = wsManager.getCurrentUser();
            const message = data.userId === currentUser?.id
                ? 'You redid your last stroke' 
                : `<span class="username">${data.username || 'Someone'}</span> redid their stroke`;
            uiManager.showNotification(message);
        }
    });
}

// Setup page visibility handler (Phase 6: Handle inactive tabs)
function setupPageVisibilityHandler() {
    document.addEventListener('visibilitychange', () => {
        isPageVisible = !document.hidden;
        
        if (!isPageVisible) {
            // Tab became inactive - end any active drawing
            if (canvasManager.isDrawing) {
                canvasManager.stopDrawing();
                if (currentStrokeId) {
                    wsManager.emitDrawingEnd({ strokeId: currentStrokeId });
                    currentStrokeId = null;
                }
            }
        }
    });
}

// Setup save handler
function setupSaveHandler() {
    document.addEventListener('saveCanvas', () => {
        const canvas = document.getElementById('mainCanvas');
        
        // Create download link
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
            link.download = `canvas-${timestamp}.png`;
            link.href = url;
            link.click();
            
            // Clean up
            setTimeout(() => URL.revokeObjectURL(url), 100);
            
            uiManager.showNotification('Canvas saved successfully!');
        }, 'image/png');
    });
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Expose managers to window for debugging
window.debugCanvas = {
    get canvasManager() { return canvasManager; },
    get wsManager() { return wsManager; },
    get toolManager() { return toolManager; },
    get uiManager() { return uiManager; },
    get isConnected() { return wsManager?.isConnected(); },
    get isPageVisible() { return isPageVisible; },
    get isClearing() { return isClearing; }
};
