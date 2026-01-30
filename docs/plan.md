# Real-Time Collaborative Drawing Canvas - Development Plan

## 📊 Project Overview

**Objective**: Build a multi-user drawing application where multiple people can draw simultaneously on a shared canvas with real-time synchronization.

**Timeline**: 3-5 days  
**Tech Stack**: Node.js + Socket.io + Canvas API + (React/Vue/Vanilla JS)

> ⚠️ **CRITICAL**: Focus on getting the **core functionality working exceptionally well** rather than adding many features poorly. Quality over quantity is paramount for this assignment.

---

## 🎯 Core Features Required

### Must-Have Features
1. ✅ **Drawing Tools**
   - Brush with adjustable stroke width
   - Eraser
   - Color picker
   - Clear canvas option

2. ✅ **Real-Time Synchronization**
   - Draw events broadcast to all users instantly
   - See strokes as they happen (not after completion)
   - Handle network latency gracefully

3. ✅ **User Indicators**
   - Show ghost cursors for other users
   - Display user colors/names
   - Active user list

4. ✅ **Conflict Resolution**
   - Handle overlapping drawings
   - Maintain canvas state consistency

5. ✅ **Global Undo/Redo** (Most Challenging)
   - Works across all users
   - Proper history management
   - Conflict handling when User A undoes User B's action

6. ✅ **User Management**
   - Show online users
   - Assign unique colors to users
   - Handle connect/disconnect events

### Bonus Features (Only After Core Features are Solid)
> ⚠️ **DO NOT START THESE** until all core features are working smoothly and well-tested!

- Mobile touch support
- Room system (multiple isolated canvases)
- Drawing persistence (save/load)
- Performance metrics (FPS, latency display)
- Shapes tool (rectangle, circle)
- Text tool

**Remember**: It's better to have 5 features that work perfectly than 10 features that work poorly. The assignment explicitly states: *"Focus on getting the core functionality working well rather than adding many features poorly."*

---

## 🏗️ Project Architecture

### Directory Structure
```
collaborative-canvas/
├── client/
│   ├── public/
│   │   └── index.html           # Main HTML entry
│   ├── src/
│   │   ├── canvas.js            # Core drawing logic
│   │   ├── websocket.js         # WebSocket client manager
│   │   ├── state.js             # Client-side state management
│   │   ├── tools.js             # Drawing tools (brush, eraser)
│   │   ├── ui.js                # UI controls and event handlers
│   │   └── main.js              # App initialization
│   └── style.css                # Styling
├── server/
│   ├── server.js                # Express + Socket.io server
│   ├── rooms.js                 # Room management logic
│   ├── state-manager.js         # Canvas state and history
│   └── user-manager.js          # Connected users tracking
├── shared/
│   └── constants.js             # Shared constants and event types
├── package.json
├── README.md                    # Setup and usage instructions
├── ARCHITECTURE.md              # Technical documentation
└── .gitignore
```

---

## 📋 Development Phases

### **Phase 1: Project Setup & Basic Canvas** (Day 1 - 4 hours)

#### Tasks:
1. **Initialize Project**
   ```bash
   npm init -y
   npm install express socket.io
   npm install --save-dev nodemon
   ```

2. **Setup Basic Server**
   - Create Express server
   - Integrate Socket.io
   - Serve static files
   - Setup development scripts

3. **Create Basic Canvas**
   - HTML structure with full-screen canvas
   - CSS styling (responsive layout)
   - Initialize Canvas context
   - Handle coordinate normalization

4. **Implement Local Drawing**
   - Mouse event listeners (mousedown, mousemove, mouseup)
   - Touch event support
   - Draw smooth lines locally
   - Handle high-frequency events with throttling

**Deliverable**: A canvas where you can draw locally with mouse/touch

**Testing**: Draw various shapes and lines; verify smoothness

> 💡 **Quality Focus**: Ensure drawing is smooth with no jagged edges before moving to Phase 2

---

### **Phase 2: WebSocket Integration** (Day 1-2 - 5 hours)

#### Tasks:
1. **Setup Socket.io Connection**
   - Client-side socket initialization
   - Connection/disconnection handlers
   - Reconnection logic

2. **Define Event Protocol**
   ```javascript
   // Event types
   - 'drawing_step': { userId, start, end, style }
   - 'cursor_move': { userId, x, y }
   - 'user_joined': { userId, username, color }
   - 'user_left': { userId }
   - 'clear_canvas': { userId }
   - 'undo': { userId, strokeId }
   - 'redo': { userId, strokeId }
   ```

3. **Implement Event Broadcasting**
   - Server receives drawing events
   - Broadcast to all connected clients (except sender)
   - Handle event serialization/deserialization

4. **Sync Drawing Events**
   - Emit drawing events from client
   - Receive and render other users' drawings
   - Handle batching for performance

**Deliverable**: Two browser windows showing synchronized drawing

**Testing**: Open 2-3 browser tabs and draw; verify all see the same canvas

> 💡 **Quality Focus**: Synchronization should feel instant (<100ms latency). Perfect this before Phase 3

---

### **Phase 3: User Management & Indicators** (Day 2 - 4 hours)

#### Tasks:
1. **User Registration**
   - Assign unique userId on connection
   - Generate random username
   - Assign unique color to each user
   - Maintain active users list on server

2. **Ghost Cursors**
   - Track cursor positions for all users
   - Render cursor indicators on canvas
   - Show user name/color on hover
   - Throttle cursor position updates

3. **User List UI**
   - Display active users sidebar
   - Show user color indicators
   - Update on join/leave events
   - Current user highlighting

**Deliverable**: Visual indicators showing where other users are drawing

**Testing**: Move cursor in one window, see it in another

---

### **Phase 4: Drawing Tools & UI** (Day 2-3 - 4 hours)

#### Tasks:
1. **Tool Selection**
   - Brush tool (default)
   - Eraser tool (brush with white color or clearRect)
   - Tool switching UI

2. **Style Controls**
   - Color picker
   - Stroke width slider (1-20px)
   - Preview current style
   - Save user preferences

3. **Canvas Controls**
   - Clear canvas button
   - Undo button
   - Redo button
   - Save/Export canvas (bonus)

4. **UI/UX Polish**
   - Toolbar design
   - Responsive layout
   - Keyboard shortcuts
   - Tooltips

**Deliverable**: Complete drawing interface with all tools

**Testing**: Test all tools and style combinations

---

### **Phase 5: Global Undo/Redo System** (Day 3-4 - 8 hours)

#### Tasks:
1. **Design History Architecture**
   - Server maintains global stroke history
   - Each stroke has: { id, userId, type, data, timestamp }
   - Separate undo/redo stacks

2. **Implement Stroke Management**
   - Assign unique ID to each complete stroke
   - Store stroke data (path points, style)
   - Track stroke creator

3. **Undo Logic**
   - Find last stroke by requesting user
   - Mark stroke as "undone" (don't delete)
   - Broadcast undo event to all clients
   - Redraw canvas excluding undone strokes

4. **Redo Logic**
   - Track undone strokes
   - Restore most recent undone stroke
   - Broadcast redo event
   - Update canvas state

5. **Canvas Redrawing Strategy**
   - Clear canvas
   - Replay all non-undone strokes in order
   - Optimize for performance (layer caching if needed)
   - Handle edge cases (undo on empty canvas)

**Deliverable**: Working global undo/redo system

**Testing**: 
- User A draws, User B draws, User A undoes → B's drawing remains
- Multiple undos/redos in sequence
- Undo after clear canvas

> 💡 **Quality Focus**: This is THE most challenging feature. Spend adequate time here. A working undo/redo is worth more than adding 5 bonus features!

---

### **Phase 6: Conflict Resolution & Edge Cases** (Day 4 - 4 hours)

#### Tasks:
1. **Handle Concurrent Operations**
   - Timestamp-based ordering
   - Conflict resolution strategy (last-write-wins or operational transformation)
   - Test simultaneous drawing in same area

2. **Network Latency Handling**
   - Client-side prediction (draw locally first)
   - Server reconciliation
   - Handle dropped connections

3. **Edge Cases**
   - User disconnects mid-stroke
   - Canvas cleared while drawing
   - Undo operation on deleted stroke
   - Multiple rapid undos
   - Browser tab inactive/active

4. **Error Handling**
   - Socket disconnection recovery
   - Invalid event data validation
   - Canvas rendering errors
   - Memory management for large history

**Deliverable**: Robust app handling edge cases gracefully

**Testing**: Stress test with rapid actions, disconnections, etc.

---

### **Phase 7: Optimization & Performance** (Day 4-5 - 4 hours)

#### Tasks:
1. **Event Optimization**
   - Throttle cursor movement events (16ms for 60fps)
   - Batch drawing events
   - Compress data if needed

2. **Canvas Optimization**
   - Use requestAnimationFrame for smooth rendering
   - Implement dirty rectangle optimization
   - Layer caching for static content
   - Efficient path drawing (reduce redraws)

3. **Memory Management**
   - Limit history stack size
   - Clean up old strokes
   - Prevent memory leaks

4. **Performance Monitoring** (Bonus)
   - FPS counter
   - Latency display
   - Active connections counter

**Deliverable**: Smooth, performant app with 5+ concurrent users

**Testing**: Load test with multiple users drawing simultaneously

---

### **Phase 8: Documentation & Deployment** (Day 5 - 4 hours)

#### Tasks:
1. **README.md**
   - Project description
   - Setup instructions (`npm install && npm start`)
   - Testing with multiple users
   - Known limitations/bugs
   - Time spent breakdown

2. **ARCHITECTURE.md**
   - Data flow diagram
   - WebSocket protocol documentation
   - Undo/redo strategy explanation
   - Performance decisions
   - Conflict resolution approach
   - State management diagram

3. **Code Quality**
   - Add comments to complex functions
   - Clean up console.logs
   - Consistent code style
   - Remove dead code

4. **Deployment**
   - Deploy to Vercel/Heroku/Railway
   - Test deployed version
   - Update README with live URL

5. **Screen Recording**
   - 3-minute demo video
   - Show simultaneous drawing
   - Demonstrate undo/redo
   - Walkthrough ARCHITECTURE.md

**Deliverable**: Complete, documented, deployed project

**Testing**: Final end-to-end testing on deployed version

---

## 🔧 Technical Implementation Details

### Canvas Coordinate Normalization
```javascript
function getCanvasCoordinates(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}
```

### Event Data Structure
```javascript
// Drawing event
{
    type: 'drawing_step',
    userId: 'user-123',
    strokeId: 'stroke-456',
    start: { x: 100, y: 150 },
    end: { x: 105, y: 155 },
    style: {
        color: '#ff0000',
        width: 5,
        tool: 'brush'
    },
    timestamp: Date.now()
}

// Undo event
{
    type: 'undo',
    userId: 'user-123',
    strokeId: 'stroke-456',
    timestamp: Date.now()
}
```

### Server-Side State Management
```javascript
class StateManager {
    constructor() {
        this.strokes = [];        // All strokes
        this.undoneStrokes = [];  // Undone strokes for redo
    }
    
    addStroke(stroke) {
        this.strokes.push(stroke);
        this.undoneStrokes = []; // Clear redo stack
    }
    
    undo(userId) {
        // Find last stroke by this user
        const strokeIndex = this.strokes.findLastIndex(
            s => s.userId === userId && !s.undone
        );
        if (strokeIndex !== -1) {
            this.strokes[strokeIndex].undone = true;
            this.undoneStrokes.push(this.strokes[strokeIndex]);
            return this.strokes[strokeIndex].id;
        }
        return null;
    }
    
    getActiveStrokes() {
        return this.strokes.filter(s => !s.undone);
    }
}
```

---

## 🎯 Key Technical Challenges & Solutions

### Challenge 1: Smooth Real-Time Drawing
**Problem**: High-frequency mouse events can overwhelm the network

**Solutions**:
- Throttle cursor position updates to 60fps (16ms)
- Batch drawing segments before sending
- Use client-side prediction (draw locally first)
- Implement path simplification algorithms

### Challenge 2: Global Undo/Redo
**Problem**: How to undo User A's action without affecting User B?

**Solutions**:
- Maintain complete stroke history on server
- Each stroke knows its creator (userId)
- Mark strokes as "undone" instead of deleting
- Redraw entire canvas from active stroke history
- Use stroke IDs for reliable targeting

### Challenge 3: State Consistency
**Problem**: Canvas state can diverge between clients

**Solutions**:
- Server is the single source of truth
- New users receive full state on join
- Timestamp-based operation ordering
- Periodic state synchronization
- Client-side validation

### Challenge 4: Network Latency
**Problem**: Delay between action and reflection

**Solutions**:
- Optimistic updates (draw locally immediately)
- Server confirms and broadcasts to others
- Handle out-of-order events with timestamps
- Visual feedback for pending operations

---

## 📊 Evaluation Checklist

### Technical Implementation (40%)
- [ ] Efficient canvas drawing (no jagged edges)
- [ ] Proper coordinate handling
- [ ] Clean WebSocket implementation
- [ ] Organized code structure
- [ ] Comprehensive error handling
- [ ] TypeScript usage (optional but recommended)

### Real-Time Features (30%)
- [ ] <100ms perceived latency
- [ ] Smooth drawing experience
- [ ] Accurate synchronization
- [ ] Ghost cursors work correctly
- [ ] Handles network issues gracefully
- [ ] Multiple concurrent users supported

### Advanced Features (20%)
- [ ] Global undo/redo works correctly
- [ ] Conflict resolution implemented
- [ ] No flickering or state inconsistencies
- [ ] Performance under load (5+ users)
- [ ] Creative problem-solving

### Code Quality (10%)
- [ ] Clean, readable code
- [ ] Meaningful variable names
- [ ] Proper separation of concerns
- [ ] Documentation and comments
- [ ] Meaningful git commits

---

## 🚀 Getting Started Commands

```bash
# Initialize project
mkdir collaborative-canvas
cd collaborative-canvas
npm init -y

# Install dependencies
npm install express socket.io
npm install --save-dev nodemon

# Create directory structure
mkdir -p client/src server

# Start development
npm run dev
```

---

## 📝 Submission Checklist

- [ ] GitHub repository with clean commit history
- [ ] Live deployed demo (Vercel/Heroku/Railway)
- [ ] README.md with setup instructions
- [ ] ARCHITECTURE.md with technical details
- [ ] 3-minute screen recording demonstrating:
  - [ ] Simultaneous drawing in 2+ windows
  - [ ] Undo/redo functionality
  - [ ] Brief ARCHITECTURE.md walkthrough
- [ ] Fill out Assignment Submission Form

---

## ⏰ Time Allocation Estimate

| Phase | Task | Estimated Time |
|-------|------|----------------|
| 1 | Project Setup & Basic Canvas | 4 hours |
| 2 | WebSocket Integration | 5 hours |
| 3 | User Management & Indicators | 4 hours |
| 4 | Drawing Tools & UI | 4 hours |
| 5 | Global Undo/Redo | 8 hours |
| 6 | Conflict Resolution | 4 hours |
| 7 | Optimization & Performance | 4 hours |
| 8 | Documentation & Deployment | 4 hours |
| **Total** | | **37 hours** (~5 days) |

---

## 🎯 Success Metrics

### Priority Hierarchy (Focus in This Order)

**1️⃣ Core Functionality (MUST HAVE - Spend 80% of time here)**:
- ✅ Smooth, responsive local drawing (no jagged lines)
- ✅ Real-time synchronization that feels instant
- ✅ 2+ users can draw simultaneously without conflicts
- ✅ Basic drawing tools working perfectly (brush, color, width)
- ✅ Error-free experience under normal use

**2️⃣ Advanced Features (SHOULD HAVE - Spend 15% of time here)**:
- ✅ Global undo/redo across all users (complex but critical)
- ✅ Ghost cursors and user indicators
- ✅ Clean, organized codebase
- ✅ Proper error handling

**3️⃣ Polish & Extras (NICE TO HAVE - Only if time permits, 5%)**:
- ✅ Room system for isolated canvases
- ✅ Mobile touch support
- ✅ Drawing persistence
- ✅ Performance metrics display

> ⚠️ **CRITICAL REMINDER**: "This assignment is designed to be challenging. We're not expecting perfection, but we want to see how you approach complex problems, structure your code, and handle real-world technical challenges. **Focus on getting the core functionality working well rather than adding many features poorly.**"

---

## 🔗 Resources

- **Canvas API**: [MDN Canvas Tutorial](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial)
- **Socket.io**: [Official Documentation](https://socket.io/docs/v4/)
- **Operational Transformation**: For conflict resolution research
- **WebSocket Protocol**: Understanding bidirectional communication

---

## 🎓 Final Reminders

### The Core Philosophy

**Quality > Quantity** - This cannot be stressed enough!

✅ **DO THIS**:
- Perfect the drawing experience (smooth, responsive)
- Make synchronization feel magical (<100ms)
- Ensure undo/redo works flawlessly
- Write clean, understandable code
- Handle errors gracefully
- Test thoroughly with 2-3 users

❌ **DON'T DO THIS**:
- Add 10 features that half-work
- Rush to bonus features before core is solid
- Copy-paste without understanding
- Over-engineer simple solutions
- Skip error handling
- Neglect testing

### What Evaluators Are Looking For

1. **Can you build something that WORKS well?** (Not just works)
2. **Do you understand the problems you're solving?**
3. **Is your code clean and maintainable?**
4. **Can you handle the hard parts?** (Global undo/redo, conflict resolution)
5. **Do you make good technical decisions?**

### The Assignment's Own Words

> *"Focus on getting the core functionality working well rather than adding many features poorly."*
> 
> *"This assignment is designed to be challenging. We're not expecting perfection, but we want to see how you approach complex problems."*

---

**Your goal**: Build a solid, well-working collaborative canvas that demonstrates your technical skills. Not a feature-bloated app that barely functions.

Good luck! 🚀
