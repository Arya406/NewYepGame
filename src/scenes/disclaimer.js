import k from "../kaplayCtx";
import { isAuthenticated } from "../utils/auth";

export default function disclaimer() {
  k.add([
    k.text(
      `
        YEP YEP Game.
        
      `,
      { font: "mania", size: 32 }
    ),
  ]);

  k.add([
    k.text("Press Space/Click/Touch to Start The Game", {
      font: "mania",
      size: 64,
    }),
    k.anchor("center"),
    k.pos(k.center()),
  ]);

  k.onButtonPress("jump", () => {
    // Check if user is authenticated
    if (isAuthenticated()) {
      k.go("main-menu");
    } else {
      k.go("auth");
    }
  });
}
