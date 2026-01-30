// UI Controls and Event Handlers

class UIManager {
    constructor(toolManager, wsManager) {
        this.toolManager = toolManager;
        this.wsManager = wsManager;
        this.users = new Map();
        
        this.initializeElements();
        this.attachEventListeners();
    }
    
    initializeElements() {
        // Tool controls
        this.colorPicker = document.getElementById('colorPicker');
        this.colorPalette = document.getElementById('colorPalette');
        this.strokeWidth = document.getElementById('strokeWidth');
        this.strokeWidthValue = document.getElementById('strokeWidthValue');
        this.strokePreview = document.getElementById('strokePreview');
        this.brushTool = document.getElementById('brushTool');
        this.eraserTool = document.getElementById('eraserTool');
        
        // Action buttons
        this.clearBtn = document.getElementById('clearBtn');
        this.undoBtn = document.getElementById('undoBtn');
        this.redoBtn = document.getElementById('redoBtn');
        this.saveBtn = document.getElementById('saveBtn');
        
        // User list
        this.userList = document.getElementById('userList');
        this.userCount = document.getElementById('userCount');
        this.connectionStatus = document.getElementById('connectionStatus');
        
        // Initialize color palette
        this.initializeColorPalette();
        
        // Initialize stroke preview
        this.updateStrokePreview();
    }
    
    attachEventListeners() {
        // Color picker
        this.colorPicker.addEventListener('change', (e) => {
            this.toolManager.setColor(e.target.value);
            this.setActiveTool(TOOL_TYPES.BRUSH);
            this.updateColorPalette(e.target.value);
            this.updateStrokePreview();
        });
        
        // Stroke width
        this.strokeWidth.addEventListener('input', (e) => {
            const width = parseInt(e.target.value);
            this.toolManager.setStrokeWidth(width);
            this.strokeWidthValue.textContent = width + 'px';
            this.updateStrokePreview();
        });
        
        // Tool buttons
        this.brushTool.addEventListener('click', () => {
            this.toolManager.setTool(TOOL_TYPES.BRUSH);
            this.setActiveTool(TOOL_TYPES.BRUSH);
            this.updateStrokePreview();
        });
        
        this.eraserTool.addEventListener('click', () => {
            this.toolManager.setTool(TOOL_TYPES.ERASER);
            this.setActiveTool(TOOL_TYPES.ERASER);
            this.updateStrokePreview();
        });
        
        // Action buttons
        this.clearBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear the canvas for everyone?')) {
                this.wsManager.emitClearCanvas();
            }
        });
        
        this.undoBtn.addEventListener('click', () => {
            this.wsManager.emitUndo();
        });
        
        this.redoBtn.addEventListener('click', () => {
            this.wsManager.emitRedo();
        });
        
        this.saveBtn.addEventListener('click', () => {
            this.saveCanvas();
        });
        
        // Keyboard shortcuts
        this.setupKeyboardShortcuts();
    }
    
    setActiveTool(tool) {
        this.brushTool.classList.remove('active');
        this.eraserTool.classList.remove('active');
        
        if (tool === TOOL_TYPES.BRUSH) {
            this.brushTool.classList.add('active');
        } else if (tool === TOOL_TYPES.ERASER) {
            this.eraserTool.classList.add('active');
        }
    }
    
    addUser(user) {
        this.users.set(user.id, user);
        this.renderUserList();
    }
    
    removeUser(userId) {
        this.users.delete(userId);
        this.renderUserList();
    }
    
    setUserList(users) {
        this.users.clear();
        users.forEach(user => this.users.set(user.id, user));
        this.renderUserList();
    }
    
    renderUserList() {
        const currentUser = this.wsManager.getCurrentUser();
        const currentUserId = currentUser ? currentUser.id : null;
        
        // Update user count
        this.userCount.textContent = this.users.size;
        
        this.userList.innerHTML = '';
        
        this.users.forEach(user => {
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            if (user.id === currentUserId) {
                userItem.classList.add('current-user');
            }
            
            // Color indicator with online status
            const colorIndicator = document.createElement('div');
            colorIndicator.className = 'user-color-indicator';
            colorIndicator.style.backgroundColor = user.color;
            
            const onlineStatus = document.createElement('div');
            onlineStatus.className = 'user-online-status';
            colorIndicator.appendChild(onlineStatus);
            
            // User info container
            const userInfo = document.createElement('div');
            userInfo.className = 'user-info';
            
            const userName = document.createElement('span');
            userName.className = 'user-name';
            userName.textContent = user.username;
            
            if (user.id === currentUserId) {
                const badge = document.createElement('span');
                badge.className = 'user-badge';
                badge.textContent = 'YOU';
                userName.appendChild(badge);
            }
            
            userInfo.appendChild(userName);
            
            userItem.appendChild(colorIndicator);
            userItem.appendChild(userInfo);
            this.userList.appendChild(userItem);
        });
    }
    
    updateConnectionStatus(connected) {
        if (connected) {
            this.connectionStatus.style.background = '#52B788';
            this.connectionStatus.style.boxShadow = '0 0 8px rgba(82, 183, 136, 0.6)';
            this.connectionStatus.title = 'Connected';
        } else {
            this.connectionStatus.style.background = '#FF6B6B';
            this.connectionStatus.style.boxShadow = '0 0 8px rgba(255, 107, 107, 0.6)';
            this.connectionStatus.title = 'Disconnected';
        }
    }
    
    showNotification(message, color = null) {
        // Remove existing notification if any
        const existing = document.querySelector('.notification-toast');
        if (existing) {
            existing.remove();
        }
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification-toast';
        
        if (color) {
            const colorDot = document.createElement('div');
            colorDot.className = 'user-color-dot';
            colorDot.style.backgroundColor = color;
            notification.appendChild(colorDot);
        }
        
        const messageSpan = document.createElement('span');
        messageSpan.className = 'message';
        messageSpan.innerHTML = message;
        notification.appendChild(messageSpan);
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
    
    initializeColorPalette() {
        const commonColors = [
            '#000000', '#FFFFFF', '#FF6B6B', '#4ECDC4', '#45B7D1',
            '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
            '#F8B400', '#52B788', '#E63946', '#06FFA5', '#9D4EDD'
        ];
        
        commonColors.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;
            swatch.title = color;
            
            // Add border for white color visibility
            if (color === '#FFFFFF') {
                swatch.style.border = '2px solid #ddd';
            }
            
            swatch.addEventListener('click', () => {
                this.toolManager.setColor(color);
                this.colorPicker.value = color;
                this.setActiveTool(TOOL_TYPES.BRUSH);
                this.updateColorPalette(color);
                this.updateStrokePreview();
            });
            
            this.colorPalette.appendChild(swatch);
        });
        
        // Set initial active color
        this.updateColorPalette('#000000');
    }
    
    updateColorPalette(activeColor) {
        const swatches = this.colorPalette.querySelectorAll('.color-swatch');
        swatches.forEach(swatch => {
            if (swatch.style.backgroundColor === this.rgbToHex(activeColor) || 
                swatch.style.backgroundColor.toLowerCase() === activeColor.toLowerCase()) {
                swatch.classList.add('active');
            } else {
                swatch.classList.remove('active');
            }
        });
    }
    
    rgbToHex(color) {
        // Handle both rgb() and hex formats
        if (color.startsWith('#')) return color.toLowerCase();
        
        const rgb = color.match(/\\d+/g);
        if (rgb) {
            return '#' + rgb.map(x => {
                const hex = parseInt(x).toString(16);
                return hex.length === 1 ? '0' + hex : hex;
            }).join('');
        }
        return color;
    }
    
    updateStrokePreview() {
        const style = this.toolManager.getCurrentStyle();
        const width = style.width;
        const color = style.tool === 'eraser' ? '#FFFFFF' : style.color;
        
        // Clear and recreate preview line
        this.strokePreview.innerHTML = '';
        const line = document.createElement('div');
        line.className = 'stroke-preview-line';
        line.style.height = Math.min(width, 24) + 'px';
        line.style.width = '50px';
        line.style.background = color;
        
        if (style.tool === 'eraser') {
            line.style.border = '1px dashed #999';
        }
        
        this.strokePreview.appendChild(line);
    }
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Prevent shortcuts when typing in inputs
            if (e.target.tagName === 'INPUT') return;
            
            // Tool shortcuts
            if (e.key === 'b' || e.key === 'B') {
                e.preventDefault();
                this.brushTool.click();
            } else if (e.key === 'e' || e.key === 'E') {
                e.preventDefault();
                this.eraserTool.click();
            }
            
            // Action shortcuts
            else if (e.key === 'Delete') {
                e.preventDefault();
                this.clearBtn.click();
            } else if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                this.undoBtn.click();
            } else if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                this.redoBtn.click();
            } else if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                this.saveBtn.click();
            }
            
            // Show keyboard hint on '?' press
            else if (e.key === '?') {
                this.toggleKeyboardHint();
            }
        });
    }
    
    toggleKeyboardHint() {
        let hint = document.querySelector('.keyboard-hint');
        if (!hint) {
            hint = document.createElement('div');
            hint.className = 'keyboard-hint';
            hint.innerHTML = `
                <div class="shortcut"><span class="key">B</span> Brush</div>
                <div class="shortcut"><span class="key">E</span> Eraser</div>
                <div class="shortcut"><span class="key">Ctrl+Z</span> Undo</div>
                <div class="shortcut"><span class="key">Ctrl+Y</span> Redo</div>
                <div class="shortcut"><span class="key">Ctrl+S</span> Save</div>
                <div class="shortcut"><span class="key">Delete</span> Clear</div>
                <div class="shortcut"><span class="key">?</span> Toggle hints</div>
            `;
            document.body.appendChild(hint);
        }
        hint.classList.toggle('show');
    }
    
    saveCanvas() {
        // This will be called from main.js with the canvas manager
        const event = new CustomEvent('saveCanvas');
        document.dispatchEvent(event);
    }
}
