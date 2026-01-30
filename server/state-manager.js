// Canvas state and stroke history management

class StateManager {
    constructor() {
        this.strokes = []; // Complete stroke history
        this.strokeIdCounter = 0;
        this.undoneStrokes = []; // For redo functionality (Phase 5)
        
        // Phase 7: Performance optimization - memory management
        this.maxHistorySize = 1000; // Maximum strokes to keep
        this.maxUndoStackSize = 50; // Maximum undone strokes per user
        this.userUndoStacks = new Map(); // Track undo stack size per user
        
        // Start periodic cleanup
        this.startCleanupInterval();
    }
    
    /**
     * Generate unique stroke ID
     */
    generateStrokeId() {
        return `stroke-${++this.strokeIdCounter}-${Date.now()}`;
    }
    
    /**
     * Start a new stroke
     */
    startStroke(userId, data) {
        const strokeId = this.generateStrokeId();
        const stroke = {
            id: strokeId,
            userId: userId,
            type: 'stroke',
            segments: [],
            style: data.style,
            startTime: Date.now(),
            completed: false,
            undone: false
        };
        
        // Add initial point
        stroke.segments.push({
            start: { x: data.x, y: data.y },
            end: { x: data.x, y: data.y }
        });
        
        this.strokes.push(stroke);
        return strokeId;
    }
    
    /**
     * Add a segment to an ongoing stroke
     */
    addStrokeSegment(strokeId, data) {
        const stroke = this.strokes.find(s => s.id === strokeId && !s.completed);
        if (stroke) {
            stroke.segments.push({
                start: data.start,
                end: data.end
            });
            return true;
        }
        return false;
    }
    
    /**
     * Mark a stroke as completed
     */
    completeStroke(strokeId) {
        const stroke = this.strokes.find(s => s.id === strokeId);
        if (stroke) {
            stroke.completed = true;
            stroke.endTime = Date.now();
            return true;
        }
        return false;
    }
    
    /**
     * Get all active (non-undone) strokes
     */
    getActiveStrokes() {
        return this.strokes.filter(s => !s.undone);
    }
    
    /**
     * Get canvas state for new users - includes all strokes even incomplete ones
     */
    getCanvasState() {
        const activeStrokes = this.getActiveStrokes();
        console.log(`Sending canvas state: ${activeStrokes.length} active strokes`);
        return {
            strokes: activeStrokes,
            timestamp: Date.now()
        };
    }
    
    /**
     * Clear all strokes
     */
    clearCanvas() {
        this.strokes = [];
        this.undoneStrokes = [];
        this.strokeIdCounter = 0;
    }
    
    /**
     * Undo last stroke by a specific user (Phase 5)
     */
    undoUserStroke(userId) {
        // Find the last completed, non-undone stroke by this user
        for (let i = this.strokes.length - 1; i >= 0; i--) {
            if (this.strokes[i].userId === userId && 
                this.strokes[i].completed && 
                !this.strokes[i].undone) {
                this.strokes[i].undone = true;
                this.undoneStrokes.push(this.strokes[i]);
                return this.strokes[i].id;
            }
        }
        return null;
    }
    
    /**
     * Redo last undone stroke by a specific user (Phase 5)
     */
    redoUserStroke(userId) {
        // Find the most recent undone stroke by this user
        for (let i = this.undoneStrokes.length - 1; i >= 0; i--) {
            if (this.undoneStrokes[i].userId === userId) {
                const stroke = this.undoneStrokes[i];
                stroke.undone = false;
                this.undoneStrokes.splice(i, 1);
                return stroke.id;
            }
        }
        return null;
    }
    
    /**
     * Get statistics about the canvas state
     */
    getStats() {
        return {
            totalStrokes: this.strokes.length,
            activeStrokes: this.getActiveStrokes().length,
            undoneStrokes: this.strokes.filter(s => s.undone).length,
            totalSegments: this.strokes.reduce((sum, s) => sum + s.segments.length, 0)
        };
    }
    
    /**
     * Phase 7: Periodic cleanup to prevent memory leaks
     */
    startCleanupInterval() {
        // Clean up old data every 5 minutes
        this.cleanupTimer = setInterval(() => {
            this.cleanupOldStrokes();
        }, 300000); // 5 minutes
    }
    
    /**
     * Phase 7: Clean up old strokes beyond history limit
     */
    cleanupOldStrokes() {
        // Only keep the most recent maxHistorySize strokes
        if (this.strokes.length > this.maxHistorySize) {
            const toRemove = this.strokes.length - this.maxHistorySize;
            this.strokes.splice(0, toRemove);
            console.log(`Cleaned up ${toRemove} old strokes. Current total: ${this.strokes.length}`);
        }
        
        // Limit undone strokes
        if (this.undoneStrokes.length > this.maxUndoStackSize) {
            const toRemove = this.undoneStrokes.length - this.maxUndoStackSize;
            this.undoneStrokes.splice(0, toRemove);
            console.log(`Cleaned up ${toRemove} undone strokes`);
        }
    }
    
    /**
     * Phase 7: Manual cleanup trigger
     */
    cleanup() {
        this.cleanupOldStrokes();
    }
    
    /**
     * Phase 7: Destroy state manager and clean up timers
     */
    destroy() {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
        }
    }
}

module.exports = StateManager;
