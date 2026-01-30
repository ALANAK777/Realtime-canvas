// Canvas drawing logic module

class CanvasManager {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.isDrawing = false;
        this.lastPosition = null;
        
        // Phase 7: Performance optimization - use requestAnimationFrame
        this.pendingDrawOperations = [];
        this.isRendering = false;
        
        // Phase 7: FPS monitoring
        this.fps = 0;
        this.frameCount = 0;
        this.lastFpsUpdate = Date.now();
        
        // Set canvas size to match display size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Initialize canvas with white background
        this.clearCanvas();
        
        // Start FPS monitoring
        this.startFpsMonitoring();
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        // Store the current canvas content
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        
        // Set canvas dimensions
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        // Restore the canvas content
        this.ctx.putImageData(imageData, 0, 0);
        
        // Redraw white background if canvas was empty
        if (this.canvas.width > imageData.width || this.canvas.height > imageData.height) {
            this.ctx.fillStyle = 'white';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
    
    /**
     * Get normalized canvas coordinates from mouse/touch event
     */
    getCanvasCoordinates(event) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        let clientX, clientY;
        
        if (event.touches && event.touches.length > 0) {
            // Touch event
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        } else {
            // Mouse event
            clientX = event.clientX;
            clientY = event.clientY;
        }
        
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }
    
    /**
     * Start drawing
     */
    startDrawing(x, y) {
        this.isDrawing = true;
        this.lastPosition = { x, y };
    }
    
    /**
     * Draw a line segment from last position to current position
     */
    drawLine(x1, y1, x2, y2, style = {}) {
        const {
            color = '#000000',
            width = 5,
            tool = 'brush'
        } = style;
        
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        
        if (tool === 'eraser') {
            this.ctx.globalCompositeOperation = 'destination-out';
            this.ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.strokeStyle = color;
        }
        
        this.ctx.lineWidth = width;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.stroke();
    }
    
    /**
     * Continue drawing - called on mouse/touch move
     */
    draw(x, y, style) {
        if (!this.isDrawing) return;
        
        if (this.lastPosition) {
            this.drawLine(
                this.lastPosition.x,
                this.lastPosition.y,
                x,
                y,
                style
            );
        }
        
        this.lastPosition = { x, y };
    }
    
    /**
     * Stop drawing
     */
    stopDrawing() {
        this.isDrawing = false;
        this.lastPosition = null;
    }
    
    /**
     * Clear the entire canvas
     */
    clearCanvas() {
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    /**
     * Redraw entire canvas from stroke history (Phase 5: Undo/Redo)
     */
    redrawFromHistory(strokes) {
        console.log(`Redrawing canvas from ${strokes.length} strokes`);
        
        // Clear canvas first
        this.clearCanvas();
        
        let segmentCount = 0;
        
        // Redraw each stroke in order
        strokes.forEach((stroke, index) => {
            if (stroke.undone) {
                console.log(`Skipping undone stroke ${index}`);
                return; // Skip undone strokes
            }
            
            if (!stroke.segments || stroke.segments.length === 0) {
                console.log(`Skipping stroke ${index} - no segments`);
                return;
            }
            
            const style = stroke.style || { color: '#000000', width: 5, tool: 'brush' };
            
            // Draw each segment of the stroke
            stroke.segments.forEach(segment => {
                if (segment.start && segment.end) {
                    this.drawLine(
                        segment.start.x,
                        segment.start.y,
                        segment.end.x,
                        segment.end.y,
                        style
                    );
                    segmentCount++;
                }
            });
        });
        
        console.log(`Redrawn ${segmentCount} segments from ${strokes.length} strokes`);
    }
    
    /**
     * Get canvas as data URL (for saving/exporting)
     */
    getCanvasDataURL() {
        return this.canvas.toDataURL('image/png');
    }
    
    /**
     * Phase 7: Queue drawing operation for batched rendering with requestAnimationFrame
     */
    queueDrawOperation(operation) {
        this.pendingDrawOperations.push(operation);
        if (!this.isRendering) {
            this.scheduleRender();
        }
    }
    
    /**
     * Phase 7: Schedule render using requestAnimationFrame
     */
    scheduleRender() {
        this.isRendering = true;
        requestAnimationFrame(() => this.processPendingDrawOperations());
    }
    
    /**
     * Phase 7: Process all pending draw operations in one frame
     */
    processPendingDrawOperations() {
        if (this.pendingDrawOperations.length === 0) {
            this.isRendering = false;
            return;
        }
        
        // Process all pending operations
        this.pendingDrawOperations.forEach(operation => {
            operation();
        });
        
        this.pendingDrawOperations = [];
        this.frameCount++;
        this.isRendering = false;
    }
    
    /**
     * Phase 7: FPS monitoring
     */
    startFpsMonitoring() {
        setInterval(() => {
            const now = Date.now();
            const elapsed = now - this.lastFpsUpdate;
            this.fps = Math.round((this.frameCount * 1000) / elapsed);
            this.frameCount = 0;
            this.lastFpsUpdate = now;
            
            // Dispatch FPS update event
            window.dispatchEvent(new CustomEvent('fpsUpdate', { detail: { fps: this.fps } }));
        }, 1000);
    }
    
    /**
     * Phase 7: Get current FPS
     */
    getFPS() {
        return this.fps;
    }
}

// Cursor Canvas Manager for rendering remote cursors
class CursorCanvasManager {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');
        this.cursors = new Map(); // userId -> {x, y, color, username}
        
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Polyfill for roundRect if not available
        if (!this.ctx.roundRect) {
            this.ctx.roundRect = function(x, y, width, height, radius) {
                this.beginPath();
                this.moveTo(x + radius, y);
                this.lineTo(x + width - radius, y);
                this.quadraticCurveTo(x + width, y, x + width, y + radius);
                this.lineTo(x + width, y + height - radius);
                this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
                this.lineTo(x + radius, y + height);
                this.quadraticCurveTo(x, y + height, x, y + height - radius);
                this.lineTo(x, y + radius);
                this.quadraticCurveTo(x, y, x + radius, y);
            };
        }
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    
    updateCursor(userId, x, y, username, color) {
        this.cursors.set(userId, { x, y, username, color });
        this.render();
    }
    
    removeCursor(userId) {
        this.cursors.delete(userId);
        this.render();
    }
    
    render() {
        // Clear the cursor canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw each cursor
        this.cursors.forEach((cursor) => {
            // Draw cursor outer glow
            this.ctx.beginPath();
            this.ctx.arc(cursor.x, cursor.y, 10, 0, Math.PI * 2);
            this.ctx.fillStyle = cursor.color + '40'; // 25% opacity
            this.ctx.fill();
            
            // Draw cursor circle
            this.ctx.beginPath();
            this.ctx.arc(cursor.x, cursor.y, 6, 0, Math.PI * 2);
            this.ctx.fillStyle = cursor.color;
            this.ctx.fill();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            // Draw username label with better styling
            this.ctx.font = 'bold 11px Arial';
            const textWidth = this.ctx.measureText(cursor.username).width;
            const padding = 6;
            const labelX = cursor.x + 12;
            const labelY = cursor.y + 12;
            
            // Draw label background
            this.ctx.fillStyle = cursor.color;
            this.ctx.beginPath();
            this.ctx.roundRect(labelX, labelY, textWidth + padding * 2, 18, 4);
            this.ctx.fill();
            
            // Draw label text
            this.ctx.fillStyle = 'white';
            this.ctx.fillText(cursor.username, labelX + padding, labelY + 13);
        });
    }
    
    clear() {
        this.cursors.clear();
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
