// Drawing tools and style management

class ToolManager {
    constructor() {
        this.currentTool = TOOL_TYPES.BRUSH;
        this.currentColor = CONFIG.DEFAULT_COLOR;
        this.currentStrokeWidth = CONFIG.DEFAULT_STROKE_WIDTH;
    }
    
    setTool(tool) {
        this.currentTool = tool;
    }
    
    setColor(color) {
        this.currentColor = color;
        // If eraser is active, switch back to brush
        if (this.currentTool === TOOL_TYPES.ERASER) {
            this.currentTool = TOOL_TYPES.BRUSH;
        }
    }
    
    setStrokeWidth(width) {
        this.currentStrokeWidth = Math.max(
            CONFIG.MIN_STROKE_WIDTH,
            Math.min(CONFIG.MAX_STROKE_WIDTH, width)
        );
    }
    
    getCurrentStyle() {
        return {
            color: this.currentColor,
            width: this.currentStrokeWidth,
            tool: this.currentTool
        };
    }
    
    isBrush() {
        return this.currentTool === TOOL_TYPES.BRUSH;
    }
    
    isEraser() {
        return this.currentTool === TOOL_TYPES.ERASER;
    }
}
