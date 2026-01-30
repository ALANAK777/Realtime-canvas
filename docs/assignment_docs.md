Note: 

1. It is mandatory to watch the guidance meet and go through the  reference document below without fail.
2. Assignment link given at the end of this document.

3. Once you complete the assignment, please fill out the Assignment Submission Form given at the end of this document.


Guidance Meet Recording: 

https://www.loom.com/share/6fdff63b8f174195b6d072d143b6fa4e


Assignment  Reference Steps :  Real-Time Collaborative Drawing Canvas 
🎯 Objective
The goal of this assignment is to build a multi-user drawing application where multiple people can draw simultaneously on a shared canvas. Through this project, you will master the HTML5 Canvas API, understand the complexities of WebSocket-based real-time communication, and tackle the logic behind state synchronization (handling shared history and undo/redo).
Skills Gained:
Canvas API: Path rendering, coordinate mapping, and pixel manipulation.
WebSockets: Bidirectional communication and event-driven architecture.
State Management: Managing a global "truth" for drawing history across multiple clients.
Conflict Resolution: Implementing strategies to handle overlapping user actions.
🔧 Technical Requirements
Runtime: Node.js (v18+ recommended)
Communication: Socket.io or Native WebSockets (for real-time message passing)
Frontend: Vanilla JavaScript, React, or Vue (focus on DOM-independent Canvas logic), Any frontend framework of your choice. 
Environment: A local development environment with npm or yarn.
Constraint: No drawing libraries (e.g., Fabric.js or Konva). You must implement the drawing logic using the native getContext('2d') API.




🗺️ Project Structure
A clean separation between client-side rendering and server-side coordination is required.
collaborative-canvas/
├── client/
│   ├── index.html           # Main UI structure
│   ├── style.css            # Responsive layout and canvas styling
│   ├── canvas.js            # Core drawing logic and coordinate handling
│   ├── websocket.js         # Socket event listeners and emitters
│   └── main.js              # Application entry point
├── server/
│   ├── server.js            # Express/Node server initialization
│   ├── rooms.js             # Logic for isolating different drawing sessions
│   └── state-manager.js     # Server-side history stack (for new users)
├── package.json
├── README.md                # Setup and testing instructions
└── ARCHITECTURE.md          # Technical documentation

🚀 Step-by-Step Implementation Guide
Step 1: Basic Canvas Setup
Action: Initialize a full-screen canvas and capture mouse/touch coordinates. Why: You need a high-frequency loop to capture movement. Note that canvas coordinates often differ from client mouse coordinates (CSS pixels vs. Canvas pixels). Outcome: You should be able to draw a smooth line locally on your screen.
Step 2: Establish the WebSocket Tunnel
Action: Set up a Node.js server that listens for connections and "broadcasts" incoming data. Why: To make it collaborative, User A's mouse movement must be sent to the server, and the server must send it to User B and User C. Outcome: A console log on the server every time a user moves their mouse.
Step 3: Event Serialization & Broadcast
Action: Define a JSON structure for drawing events (e.g., { type: 'draw', x, y, color, strokeWidth }). Why: Efficiency is key. Sending every single pixel is slow; sending "path segments" is faster. Outcome: Seeing lines appear on Browser Window B when you draw in Browser Window A.
Step 4: Ghost Cursors (User Indicators)
Action: Track and render the x, y positions of all connected users. 
Why: Real-time collaboration feels "empty" without seeing where others are. 
Outcome: Visual markers/icons representing other users moving around the canvas.
Step 5: The Global History (The Hard Part)
Action: Implement an "Undo" feature that removes the last stroke created by the current user without deleting others' work. 
Why: Global state is tricky. If the server keeps a list of all strokes, "Undo" requires recalculating the canvas state or managing layers. 
Outcome: A functional "Undo" button that synchronizes state across all connected clients.
💻 Example Code Snippets
1. Capturing Normalized Coordinates
Since the canvas might be scaled or styled with CSS, you must map mouse events to the internal canvas coordinate system.
// Function to get accurate canvas coordinates
function getCanvasCoordinates(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}







2. Broadcasting a Stroke Segment
Avoid sending data every millisecond. Use requestAnimationFrame or a small throttle to package stroke segments.
// Emitting a draw event to the server
function emitDrawEvent(prevPos, currentPos, color) {
    const drawData = {
        start: prevPos,
        end: currentPos,
        style: { color: color, width: 5 }
    };
    socket.emit('drawing_step', drawData);
}


📝 Evaluation Criteria (Rubric)
Criteria
Weight
Description
Canvas Efficiency
40%
Smoothness of lines (no "jagged" edges), proper handling of high-frequency events.
Real-Time Sync
30%
Low latency, accurate cursor positions, and consistent state across browsers.
Advanced Logic
20%
Global Undo/Redo stability and conflict resolution (no "flickering").
Code Quality
10%
Readable variable names, modular architecture, and helpful comments.


📤 Submission Guidelines
Learners must submit the following:
GitHub Repository Link: Containing the complete source code and a clean commit history.
Published Project Link: A live URL (e.g., Vercel, Railway, or Heroku) where we can test the app with two browser windows open.
Screen Recording Link: A 3-minute video showing:
Drawing across two windows simultaneously.
The "Undo" functionality works in real-time.
A brief walkthrough of your ARCHITECTURE.md file.
Final Note: Focus on the "Smoothness" of the experience. Real-time apps live or die by how they handle network latency and event frequency. Focus on getting the core functionality working well rather than adding many features poorly.

Assignment Reference Flow:

