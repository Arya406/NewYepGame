import k from "../kaplayCtx";
import { authenticateWithUsername } from "../utils/auth";

let usernameInput = "";
let errorMessage = "";
let isLoading = false;
let activeInput = null;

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
  activeInput = null;

  // Background
  const bgPieceWidth = 1920;
  const bgPieces = [
    k.add([k.sprite("chemical-bg"), k.pos(0, 0), k.scale(2), k.opacity(0.8)]),
    k.add([
      k.sprite("chemical-bg"),
      k.pos(1920, 0),
      k.scale(2),
      k.opacity(0.8),
    ]),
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

  // Create HTML input field overlay
  const createInput = (label, yPos, type = "text", isPassword = false, getStateValue, setStateValue) => {
    const inputGroup = k.add([
      k.pos(k.center().x, yPos),
      k.anchor("center"),
    ]);

    // Label
    inputGroup.add([
      k.text(label, { font: "mania", size: 32 }),
      k.anchor("center"),
      k.pos(0, -50),
    ]);

    // Input box visual
    const inputBox = inputGroup.add([
      k.rect(600, 60, { radius: 8 }),
      k.color(40, 40, 40),
      k.area(),
      k.anchor("center"),
      k.outline(4, k.Color.fromArray([255, 255, 255])),
      k.z(100), // Ensure it's above background elements
    ]);

    // Text to display current value when input is hidden
    // Add it to inputGroup to ensure proper layering
    const valueText = inputGroup.add([
      k.text("", { font: "mania", size: 28 }),
      k.anchor("center"),
      k.pos(0, 0), // Center it on the input box
      k.color(255, 255, 255),
      k.z(10), // Above the input box background but below HTML input
    ]);

    // Function to update displayed value
    const updateDisplayValue = () => {
      const currentValue = getStateValue();
      // Only show value text when HTML input is hidden
      const isInputHidden = htmlInput.style.display === "none" || htmlInput.style.display === "";
      if (currentValue && isInputHidden) {
        // Show masked value for password
        const displayValue = isPassword ? "•".repeat(currentValue.length) : currentValue;
        valueText.text = displayValue;
        valueText.opacity = 1;
        // Make sure it's visible
        valueText.hidden = false;
      } else if (!isInputHidden) {
        // Hide when input is visible (user is typing)
        valueText.text = "";
        valueText.opacity = 0;
      } else {
        // No value and input is hidden
        valueText.text = "";
        valueText.opacity = 0;
      }
    };

    // Create HTML input element
    const htmlInput = document.createElement("input");
    htmlInput.type = isPassword ? "password" : type;
    
    // Get canvas element for positioning
    const canvas = document.querySelector("canvas");
    const canvasRect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 1920, height: 1080 };
    const scaleX = canvasRect.width / 1920;
    const scaleY = canvasRect.height / 1080;
    
    htmlInput.style.position = "fixed";
    htmlInput.style.left = `${canvasRect.left + (k.center().x - 300) * scaleX}px`;
    htmlInput.style.top = `${canvasRect.top + (yPos - 30) * scaleY}px`;
    htmlInput.style.width = `${600 * scaleX}px`;
    htmlInput.style.height = `${60 * scaleY}px`;
    htmlInput.style.backgroundColor = "rgba(40, 40, 40, 1)";
    htmlInput.style.border = "4px solid white";
    htmlInput.style.borderRadius = "8px";
    htmlInput.style.color = "white";
    htmlInput.style.fontSize = `${28 * Math.min(scaleX, scaleY)}px`;
    htmlInput.style.fontFamily = "Arial, sans-serif";
    htmlInput.style.padding = "0 20px";
    htmlInput.style.outline = "none";
    htmlInput.style.textAlign = "center";
    htmlInput.style.zIndex = "9999";
    htmlInput.style.pointerEvents = "auto";
    htmlInput.style.cursor = "text";
    htmlInput.placeholder = `Enter ${label.toLowerCase()}`;
    htmlInput.setAttribute("tabindex", "0");
    document.body.appendChild(htmlInput);
    
    // Update position on window resize
    const updatePosition = () => {
      const newCanvasRect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 1920, height: 1080 };
      const newScaleX = newCanvasRect.width / 1920;
      const newScaleY = newCanvasRect.height / 1080;
      if (htmlInput.style.display !== "none") {
        htmlInput.style.left = `${newCanvasRect.left + (k.center().x - 300) * newScaleX}px`;
        htmlInput.style.top = `${newCanvasRect.top + (yPos - 30) * newScaleY}px`;
        htmlInput.style.width = `${600 * newScaleX}px`;
        htmlInput.style.height = `${60 * newScaleY}px`;
        htmlInput.style.fontSize = `${28 * Math.min(newScaleX, newScaleY)}px`;
      }
    };
    
    window.addEventListener("resize", updatePosition);
    htmlInput.setAttribute("data-resize-handler", "true");

    // Hide/show based on active state
    htmlInput.style.display = "none";

    // Store reference to updateDisplay function for external access
    htmlInput._updateDisplay = updateDisplayValue;
    htmlInput._setStateValue = setStateValue;
    
    // Click handler to show input
    const showInput = () => {
      // If there's an active input, save its value and hide it
      if (activeInput && activeInput !== htmlInput) {
        // Save the value from the previously active input
        if (activeInput._setStateValue && activeInput.value !== undefined) {
          activeInput._setStateValue(activeInput.value);
        }
        activeInput.style.display = "none";
        activeInput.style.pointerEvents = "none";
        // Update display for the previously active input
        if (activeInput._updateDisplay) {
          setTimeout(() => {
            activeInput._updateDisplay();
          }, 50);
        }
      }
      
      // Hide all other inputs and update their display values
      document.querySelectorAll("input[data-game-input]").forEach((inp) => {
        if (inp !== htmlInput && inp !== activeInput) {
          inp.style.display = "none";
          inp.style.pointerEvents = "none";
          // Update display value for other inputs
          if (inp._updateDisplay) {
            setTimeout(() => {
              inp._updateDisplay();
            }, 50);
          }
        }
      });
      
      // Restore the value from state
      htmlInput.value = getStateValue() || "";
      htmlInput.style.display = "block";
      htmlInput.style.pointerEvents = "auto";
      htmlInput.style.zIndex = "9999";
      // Update position in case canvas moved
      const canvas = document.querySelector("canvas");
      const canvasRect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 1920, height: 1080 };
      const scaleX = canvasRect.width / 1920;
      const scaleY = canvasRect.height / 1080;
      htmlInput.style.left = `${canvasRect.left + (k.center().x - 300) * scaleX}px`;
      htmlInput.style.top = `${canvasRect.top + (yPos - 30) * scaleY}px`;
      
      // Temporarily disable canvas pointer events to allow input interaction
      if (canvas) {
        canvas.style.pointerEvents = "none";
      }
      
      // Use setTimeout to ensure focus happens after display
      setTimeout(() => {
        htmlInput.focus();
        htmlInput.select();
      }, 50);
      activeInput = htmlInput;
      // Immediately hide the display text when input is active
      valueText.opacity = 0;
      valueText.text = "";
    };

    inputBox.onClick(() => {
      showInput();
    });

    htmlInput.setAttribute("data-game-input", "true");

    // Ensure input can receive clicks and focus
    htmlInput.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      htmlInput.focus();
    });

    htmlInput.addEventListener("click", (e) => {
      e.stopPropagation();
      htmlInput.focus();
    });

    // Update state and display when input changes
    htmlInput.addEventListener("input", (e) => {
      setStateValue(e.target.value);
      // Don't update display while typing (input is visible)
      // Display will be updated on blur
    });

    // Hide on blur and update display
    htmlInput.addEventListener("blur", (e) => {
      // Save the current value to state before hiding
      const currentInputValue = htmlInput.value;
      if (currentInputValue !== undefined) {
        setStateValue(currentInputValue);
      }
      
      // Don't hide if clicking on another input
      const relatedTarget = e.relatedTarget;
      if (relatedTarget && relatedTarget.hasAttribute("data-game-input")) {
        // Still update display even if switching to another input
        setTimeout(() => {
          htmlInput.style.display = "none";
          htmlInput.style.pointerEvents = "none";
          updateDisplayValue();
        }, 50);
        return;
      }
      setTimeout(() => {
        htmlInput.style.display = "none";
        htmlInput.style.pointerEvents = "none";
        // Re-enable canvas pointer events
        const canvas = document.querySelector("canvas");
        if (canvas) {
          canvas.style.pointerEvents = "auto";
        }
        // Update display value immediately when losing focus
        updateDisplayValue();
      }, 200);
    });

    // Initialize display value
    updateDisplayValue();

    return { inputGroup, inputBox, htmlInput, valueText, getValue: () => htmlInput.value, updateDisplay: updateDisplayValue };
  };

  // Username input (Telegram username)
  const usernameField = createInput(
    "Telegram Username", 
    400, 
    "text", 
    false, 
    () => usernameInput,
    (val) => { usernameInput = val; }
  );

  // Cleanup function
  k.onDestroy(() => {
    // Re-enable canvas pointer events
    const canvas = document.querySelector("canvas");
    if (canvas) {
      canvas.style.pointerEvents = "auto";
    }
    document.querySelectorAll("input[data-game-input]").forEach((inp) => {
      if (inp.hasAttribute("data-resize-handler")) {
        window.removeEventListener("resize", () => {});
      }
      inp.remove();
    });
  });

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

  // Background animation
  const gameSpeed = 4000;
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

