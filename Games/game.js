//-----------------------------------------------------
// CANVAS + GAME SETUP
//-----------------------------------------------------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const toolName = document.getElementById("toolName");

//-----------------------------------------------------
// PLAYER
//-----------------------------------------------------
const player = {
    x: 100,
    y: 450,
    w: 20,
    h: 20,
    vx: 0,
    vy: 0,
    speed: 0.6,
    jumpPower: -10,
    gravity: 0.45,
    onGround: false,
    gravityFlipped: false
};

//-----------------------------------------------------
// INPUT
//-----------------------------------------------------
const keys = {};
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

canvas.addEventListener("click", e => useTool(e));

//-----------------------------------------------------
// TILE MAP
//-----------------------------------------------------
const TILE = 40;
const mapW = 20;
const mapH = 15;

// 0 = empty
// 1 = platform
let tileMap = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,1,1,1,0,0,0,0,0,0,0,1,1,1,0,0,0,1,1,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,1,1,1,0,0,0,1,1,1,0,0,0,1,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,1,1,1,0,0,0,1,1,1,0,0,0,1,1,1,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,1,0,0,0,0,0,1,1,1,0,0,0,1,1,1,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,1,1,0,0,1,1,1,0,0,0,0,1,1,1,0,0,1,1,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

//-----------------------------------------------------
// PHYSICS OBJECTS
//-----------------------------------------------------
let physicsObjects = [
    { x: 300, y: 300, w: 20, h: 20, vx:0, vy:0 },
    { x: 500, y: 200, w: 20, h: 20, vx:0, vy:0 }
];

//-----------------------------------------------------
// TOOLS
//-----------------------------------------------------
const TOOLS = ["none", "gravity", "grapple", "teleport", "explosive"];
let currentToolIndex = 0;
let currentTool = TOOLS[currentToolIndex];
toolName.textContent = currentTool;

document.addEventListener("keydown", e => {
    if (e.key === "q") {
        currentToolIndex = (currentToolIndex + 1) % TOOLS.length;
        currentTool = TOOLS[currentToolIndex];
        toolName.textContent = currentTool;
    }
});

//-----------------------------------------------------
// COLLISION HELPERS
//-----------------------------------------------------
function tileAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= mapW || ty >= mapH) return 1;
    return tileMap[ty][tx];
}

function rectCollide(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

//-----------------------------------------------------
// USE TOOL
//-----------------------------------------------------
function useTool(e) {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    switch(currentTool) {
        case "gravity":
            player.gravityFlipped = !player.gravityFlipped;
            break;

        case "teleport":
            player.x = mx;
            player.y = my;
            break;

        case "explosive":
            destroyTile(mx, my);
            break;

        case "grapple":
            grapplingHook(mx, my);
            break;
    }
}

//-----------------------------------------------------
// TILE DESTRUCTION
//-----------------------------------------------------
function destroyTile(mx, my) {
    const tx = Math.floor(mx / TILE);
    const ty = Math.floor(my / TILE);

    if (tileMap[ty] && tileMap[ty][tx] === 1) {
        tileMap[ty][tx] = 0;
    }
}

//-----------------------------------------------------
// GRAPPLING HOOK
//-----------------------------------------------------
function grapplingHook(mx, my) {
    let dx = mx - (player.x + player.w/2);
    let dy = my - (player.y + player.h/2);
    let len = Math.sqrt(dx*dx + dy*dy);
    dx /= len;
    dy /= len;

    player.vx += dx * 8;
    player.vy += dy * 8;
}

//-----------------------------------------------------
// UPDATE LOOP
//-----------------------------------------------------
function updatePlayer() {
    // Horizontal movement
    if (keys["ArrowLeft"] || keys["a"]) player.vx -= player.speed;
    if (keys["ArrowRight"] || keys["d"]) player.vx += player.speed;

    // Jump
    if ((keys["ArrowUp"] || keys["w"] || keys[" "]) && player.onGround) {
        player.vy = player.gravityFlipped ? -player.jumpPower : player.jumpPower;
        player.onGround = false;
    }

    // Gravity
    player.vy += player.gravityFlipped ? -player.gravity : player.gravity;

    // Apply velocity
    player.x += player.vx;
    player.y += player.vy;

    handlePlayerTileCollision();

    // Friction
    player.vx *= 0.85;
}

function handlePlayerTileCollision() {
    const dir = player.gravityFlipped ? -1 : 1;

    // bottom/top collision
    if (tileAt(player.x, player.y + player.h*dir) === 1 ||
        tileAt(player.x + player.w, player.y + player.h*dir) === 1) {

        player.y = Math.floor(player.y / TILE) * TILE;
        if (!player.gravityFlipped)
            player.y = Math.floor(player.y / TILE) * TILE; 
        else
            player.y = Math.floor(player.y / TILE) * TILE + TILE - player.h;

        player.vy = 0;
        player.onGround = true;
    }

    // left/right collision
    if (tileAt(player.x, player.y) === 1 ||
        tileAt(player.x, player.y + player.h) === 1) {
        player.x = Math.floor(player.x / TILE) * TILE + TILE;
        player.vx = 0;
    }
    if (tileAt(player.x + player.w, player.y) === 1 ||
        tileAt(player.x + player.w, player.y + player.h) === 1) {
        player.x = Math.floor(player.x / TILE) * TILE - player.w;
        player.vx = 0;
    }
}

//-----------------------------------------------------
// PHYSICS OBJECTS UPDATE
//-----------------------------------------------------
function updatePhysicsObjects() {
    for (let o of physicsObjects) {
        o.vy += 0.4;

        o.x += o.vx;
        o.y += o.vy;

        // collide with tiles
        if (tileAt(o.x, o.y + o.h) === 1 ||
            tileAt(o.x + o.w, o.y + o.h) === 1) {
            o.y = Math.floor(o.y / TILE) * TILE;
            o.vy = 0;
        }
    }
}

//-----------------------------------------------------
// RENDER
//-----------------------------------------------------
function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // Tiles
    ctx.fillStyle = "#555";
    for (let y=0; y<mapH; y++) {
        for (let x=0; x<mapW; x++) {
            if (tileMap[y][x] === 1)
                ctx.fillRect(x*TILE, y*TILE, TILE, TILE);
        }
    }

    // Physics objects
    ctx.fillStyle = "cyan";
    for (let o of physicsObjects) {
        ctx.fillRect(o.x, o.y, o.w, o.h);
    }

    // Player
    ctx.fillStyle = "orange";
    ctx.fillRect(player.x, player.y, player.w, player.h);
}

//-----------------------------------------------------
// MAIN LOOP
//-----------------------------------------------------
function loop() {
    updatePlayer();
    updatePhysicsObjects();
    draw();
    requestAnimationFrame(loop);
}

loop();
