// Phase 7: Performance monitoring module

class PerformanceMonitor {
    constructor() {
        this.latencySamples = [];
        this.maxSamples = 10;
        this.fps = 0;
        this.activeConnections = 0;
        this.startTime = Date.now();
        
        // Create performance display element
        this.createDisplayElement();
        
        // Listen for FPS updates
        window.addEventListener('fpsUpdate', (e) => {
            this.fps = e.detail.fps;
            this.updateDisplay();
        });
        
        // Phase 7: Listen for latency updates
        window.addEventListener('latencyUpdate', (e) => {
            this.recordLatency(e.detail.latency);
        });
    }
    
    /**
     * Create performance display UI
     */
    createDisplayElement() {
        const display = document.createElement('div');
        display.id = 'performance-monitor';
        display.style.cssText = `
            position: fixed;
            bottom: 16px;
            left: 16px;
            background: rgba(0, 0, 0, 0.8);
            color: #00ff00;
            padding: 12px 16px;
            border-radius: 8px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            z-index: 10000;
            min-width: 200px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: none;
        `;
        
        display.innerHTML = `
            <div style="margin-bottom: 6px; font-weight: bold; color: #fff;">Performance Monitor</div>
            <div id="fps-display">FPS: --</div>
            <div id="latency-display">Latency: -- ms</div>
            <div id="connections-display">Users: --</div>
            <div id="uptime-display">Uptime: --</div>
        `;
        
        document.body.appendChild(display);
        this.displayElement = display;
        
        // Toggle display with keyboard shortcut (Shift+P)
        document.addEventListener('keydown', (e) => {
            if (e.shiftKey && e.key === 'P') {
                this.toggle();
            }
        });
    }
    
    /**
     * Toggle performance monitor visibility
     */
    toggle() {
        if (this.displayElement.style.display === 'none') {
            this.displayElement.style.display = 'block';
            this.startUptimeTimer();
        } else {
            this.displayElement.style.display = 'none';
            this.stopUptimeTimer();
        }
    }
    
    /**
     * Show performance monitor
     */
    show() {
        this.displayElement.style.display = 'block';
        this.startUptimeTimer();
    }
    
    /**
     * Hide performance monitor
     */
    hide() {
        this.displayElement.style.display = 'none';
        this.stopUptimeTimer();
    }
    
    /**
     * Record latency sample
     */
    recordLatency(latency) {
        this.latencySamples.push(latency);
        if (this.latencySamples.length > this.maxSamples) {
            this.latencySamples.shift();
        }
        this.updateDisplay();
    }
    
    /**
     * Get average latency
     */
    getAverageLatency() {
        if (this.latencySamples.length === 0) return 0;
        const sum = this.latencySamples.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.latencySamples.length);
    }
    
    /**
     * Update active connections count
     */
    updateConnections(count) {
        this.activeConnections = count;
        this.updateDisplay();
    }
    
    /**
     * Update display with current metrics
     */
    updateDisplay() {
        if (this.displayElement.style.display === 'none') return;
        
        const fpsElement = document.getElementById('fps-display');
        const latencyElement = document.getElementById('latency-display');
        const connectionsElement = document.getElementById('connections-display');
        
        if (fpsElement) {
            const fpsColor = this.fps >= 50 ? '#00ff00' : this.fps >= 30 ? '#ffff00' : '#ff0000';
            fpsElement.innerHTML = `FPS: <span style="color: ${fpsColor}">${this.fps}</span>`;
        }
        
        if (latencyElement) {
            const avgLatency = this.getAverageLatency();
            const latencyColor = avgLatency <= 50 ? '#00ff00' : avgLatency <= 150 ? '#ffff00' : '#ff0000';
            latencyElement.innerHTML = `Latency: <span style="color: ${latencyColor}">${avgLatency} ms</span>`;
        }
        
        if (connectionsElement) {
            connectionsElement.innerHTML = `Users: <span style="color: #00bfff">${this.activeConnections}</span>`;
        }
    }
    
    /**
     * Start uptime timer
     */
    startUptimeTimer() {
        this.uptimeTimer = setInterval(() => {
            const uptime = Math.floor((Date.now() - this.startTime) / 1000);
            const hours = Math.floor(uptime / 3600);
            const minutes = Math.floor((uptime % 3600) / 60);
            const seconds = uptime % 60;
            
            const uptimeElement = document.getElementById('uptime-display');
            if (uptimeElement) {
                uptimeElement.innerHTML = `Uptime: <span style="color: #00bfff">${hours}h ${minutes}m ${seconds}s</span>`;
            }
        }, 1000);
    }
    
    /**
     * Stop uptime timer
     */
    stopUptimeTimer() {
        if (this.uptimeTimer) {
            clearInterval(this.uptimeTimer);
        }
    }
    
    /**
     * Get current metrics
     */
    getMetrics() {
        return {
            fps: this.fps,
            latency: this.getAverageLatency(),
            connections: this.activeConnections,
            uptime: Math.floor((Date.now() - this.startTime) / 1000)
        };
    }
}
