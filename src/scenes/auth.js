import k from "../kaplayCtx";
import { authenticateWithUsername } from "../utils/auth";

let usernameInput = "";
let errorMessage = "";
let isLoading = false;
let activeHtmlInput = null;

export default function auth() {
  // Check if user is already authenticated
  const username = localStorage.getItem("username");
  if (username) {
    k.go("main-menu");
    return;
  }

  // Reset state
  usernameInput = "";
  errorMessage = "";
  isLoading = false;

  // Background Setup
  const bgPieceWidth = 1920;
  const bgPieces = [
    k.add([k.sprite("chemical-bg"), k.pos(0, 0), k.scale(2), k.opacity(0.8)]),
    k.add([k.sprite("chemical-bg"), k.pos(1920, 0), k.scale(2), k.opacity(0.8)]),
  ];

  const platforms = [
    k.add([k.sprite("platforms"), k.pos(0, 450), k.scale(4)]),
    k.add([k.sprite("platforms"), k.pos(384, 450), k.scale(4)]),
  ];

  // Title
  k.add([
    k.text("YEP YEP RING RUN", { font: "mania", size: 96 }),
    k.anchor("center"),
    k.pos(k.center().x, 150),
  ]);

  // Instructions
  k.add([
    k.text("Enter your Telegram username to play", { font: "mania", size: 40 }),
    k.anchor("center"),
    k.pos(k.center().x, 250),
    k.color(200, 200, 200),
  ]);

  // --- ROBUST INPUT CREATION ---
  const createInput = (label, yPos, type = "text") => {
    // 1. Add the Label (Independent of the input box group for better control)
    k.add([
      k.text(label, { font: "mania", size: 32 }),
      k.anchor("center"),
      k.pos(k.center().x, yPos - 60), // Place label 60px above the input center
    ]);

    // 2. Create HTML Input
    const htmlInput = document.createElement("input");
    htmlInput.type = type;
    activeHtmlInput = htmlInput;

    const updatePosition = () => {
      const canvas = k.canvas;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      
      // Calculate the actual scale factor (letterboxing logic)
      // The game fits into the window while maintaining 1920x1080 aspect ratio
      const scale = Math.min(rect.width / 1920, rect.height / 1080);
      
      // Calculate the actual dimensions of the game view on screen
      const renderedWidth = 1920 * scale;
      const renderedHeight = 1080 * scale;
      
      // Calculate margins (black bars) to offset the input correctly
      const offsetX = (rect.width - renderedWidth) / 2;
      const offsetY = (rect.height - renderedHeight) / 2;

      // Define Base Size
      const baseWidth = 600;
      const baseHeight = 60;

      // Apply coordinates relative to the game view, NOT the window
      htmlInput.style.position = "absolute";
      htmlInput.style.left = `${rect.left + offsetX + (k.center().x * scale) - ((baseWidth * scale) / 2)}px`;
      htmlInput.style.top = `${rect.top + offsetY + (yPos * scale) - ((baseHeight * scale) / 2)}px`;
      
      // Apply scaling to size and font
      htmlInput.style.width = `${baseWidth * scale}px`;
      htmlInput.style.height = `${baseHeight * scale}px`;
      htmlInput.style.fontSize = `${28 * scale}px`;
      htmlInput.style.border = `${4 * scale}px solid white`;
      htmlInput.style.borderRadius = `${10 * scale}px`;
      
      // Static Styles
      htmlInput.style.zIndex = "2000";
      htmlInput.style.backgroundColor = "rgb(40, 40, 40)";
      htmlInput.style.color = "white";
      htmlInput.style.textAlign = "center";
      htmlInput.style.outline = "none";
      htmlInput.placeholder = "Type here...";
    };

    document.body.appendChild(htmlInput);
    
    // Update position immediately and on every frame
    updatePosition();
    const posUpdater = k.onUpdate(() => updatePosition());

    htmlInput.addEventListener("input", (e) => {
      usernameInput = e.target.value;
    });

    return { htmlInput, posUpdater };
  };

  // Create the Input Field at Game Coordinate y=450
  // This will place the text label at ~390 and the box at 450
  const { htmlInput: usernameField, posUpdater } = createInput("Telegram Username", 450);

  // Error message
  const errorText = k.add([
    k.text("", { font: "mania", size: 24 }),
    k.anchor("center"),
    k.pos(k.center().x, 550),
    k.color(255, 0, 0),
  ]);

  const updateError = (msg) => {
    errorMessage = msg;
    errorText.text = msg;
  };

  // Submit button
  const submitButton = k.add([
    k.rect(400, 80, { radius: 8 }),
    k.color(0, 150, 0),
    k.area(),
    k.anchor("center"),
    k.pos(k.center().x, 650),
    k.outline(4, k.Color.fromArray([255, 255, 255])),
  ]);

  submitButton.add([
    k.text("PLAY", { font: "mania", size: 36 }),
    k.anchor("center"),
    k.color(255, 255, 255),
  ]);

  submitButton.onClick(async () => {
    if (isLoading) return;

    if (!usernameInput || usernameInput.trim() === "") {
      updateError("Please enter your Telegram username");
      return;
    }

    isLoading = true;
    submitButton.color = k.Color.fromArray([100, 100, 100]);
    updateError("");

    const result = await authenticateWithUsername(usernameInput);

    isLoading = false;
    submitButton.color = k.Color.fromArray([0, 150, 0]);

    if (result.success) {
      k.go("main-menu");
    } else {
      updateError(result.error || "Authentication failed");
    }
  });

  // Cleanup Logic
  k.onSceneLeave(() => {
    if (activeHtmlInput) {
      activeHtmlInput.remove();
      activeHtmlInput = null;
    }
  });

  k.onDestroy(() => {
    if (activeHtmlInput) {
      activeHtmlInput.remove();
      activeHtmlInput = null;
    }
    if (posUpdater) posUpdater.cancel();
  });

  // Background animation
  const gameSpeed = 480;
  k.onUpdate(() => {
    if (bgPieces[1].pos.x < 0) {
      bgPieces[0].moveTo(bgPieces[1].pos.x + bgPieceWidth * 2, 0);
      bgPieces.push(bgPieces.shift());
    }

    bgPieces[0].move(-100, 0);
    bgPieces[1].moveTo(bgPieces[0].pos.x + bgPieceWidth * 2, 0);

    if (platforms[1].pos.x < 0) {
      platforms[0].moveTo(platforms[1].pos.x + platforms[1].width * 4, 450);
      platforms.push(platforms.shift());
    }

    platforms[0].move(-gameSpeed, 0);
    platforms[1].moveTo(platforms[0].pos.x + platforms[1].width * 4, 450);
  });
}