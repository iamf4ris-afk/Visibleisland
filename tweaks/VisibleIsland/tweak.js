
// VisibleIsland for JinsB
// Experimental VisibleIsland port.

const VERSION = "0.2.1";

const MODEL_FIX_Y = {
  "iPhone10,3": 20.5,
  "iPhone10,6": 20.5,
  "iPhone11,2": 20.5,
  "iPhone12,3": 20.5,
  "iPhone11,6": 22.5,
  "iPhone12,5": 22.5,
  "iPhone11,8": 22.5,
  "iPhone12,1": 22.5,
  "iPhone13,2": 21.5,
  "iPhone13,3": 21.5,
  "iPhone13,1": 19.5,
  "iPhone13,4": 22.3,
  "iPhone14,5": 24,
  "iPhone14,2": 24,
  "iPhone14,7": 24,
  "iPhone14,4": 22.5,
  "iPhone14,3": 26
};

const BANNER_SIZES = {
  "iPhone10,3": [375, 812, 35],
  "iPhone10,6": [375, 812, 35],
  "iPhone11,2": [375, 812, 35],
  "iPhone12,3": [375, 812, 35],
  "iPhone11,6": [414, 896, 37],
  "iPhone12,5": [414, 896, 37],
  "iPhone11,8": [414, 896, 37],
  "iPhone12,1": [414, 896, 37],
  "iPhone13,2": [390, 844, 35],
  "iPhone13,3": [390, 844, 35],
  "iPhone13,1": [360, 780, 33],
  "iPhone13,4": [428, 926, 38],
  "iPhone14,5": [390, 844, 40],
  "iPhone14,2": [390, 844, 40],
  "iPhone14,7": [390, 844, 40],
  "iPhone14,4": [360, 780, 38],
  "iPhone14,3": [428, 926, 42]
};

let on = true;
let settings = {};

const enabled = key => !!pref(key);

const number = (key, fallback) => {
  const value = Number(pref(key));
  return Number.isFinite(value) ? value : fallback;
};

const has = (obj, selector) =>
  !!obj && obj.call("respondsToSelector:", selector);

// Only modify the actual Jindo Dynamic Island window.
function isJindoWindow(view) {
  if (!view || !has(view, "accessibilityIdentifier")) {
    return false;
  }

  return String(view.call("accessibilityIdentifier") || "") === "jindo";
}

const model = () =>
  (typeof device !== "undefined" && device
    ? (device.machine || device.modelIdentifier || device.model)
    : "") || "";

function refresh() {
  settings = {
    fix: enabled("fixEnabled"),
    custom: enabled("posEnabled"),
    scaleOn: enabled("scaleEnabled"),
    scale: Math.max(0.1, number("scale", 1)),
    hideIdle: enabled("hideEnabled"),
    hideOutline: enabled("lineDisabled"),
    notificationFix: enabled("notificationFix"),
    notificationCustom: enabled("notEnabled"),
    x: number("xPos", 0),
    y: number("yPos", 20.5),
    nx: number("xNot", 0),
    ny: number("yNot", 40),
    colorOn: enabled("colorEnabled"),
    red: number("red", 0),
    green: number("green", 0),
    blue: number("blue", 0),
    opacityOn: enabled("transEnabled"),
    alpha: Math.max(0, Math.min(1, number("alpha", 1)))
  };
}

function setIslandFrame(view) {
  if (!view || !isJindoWindow(view)) return;

  const scale = settings.scaleOn ? settings.scale : 1;

  view.call("setTransform:", [
    scale, 0, 0, scale, 0, 0
  ]);

  if (settings.custom) {
    const frame = view.call("frame");

    if (!frame || frame.length < 4) return;

    view.call("setFrame:", [
      settings.x / scale,
      settings.y / scale,
      frame[2],
      frame[3]
    ]);

    return;
  }

  if (settings.fix) {
    const y = MODEL_FIX_Y[String(model())];

    if (typeof y !== "number") return;

    const frame = view.call("frame");

    if (!frame || frame.length < 4) return;

    view.call("setFrame:", [
      frame[0],
      y / scale,
      frame[2],
      frame[3]
    ]);
  }
}

hook("SBSystemApertureWindow", "layoutSubviews", (self, orig) => {
  orig();

  if (!on || !isJindoWindow(self)) return;

  if (!settings.fix && !settings.custom && !settings.scaleOn) {
    return;
  }

  setIslandFrame(self);
});

hook("_SBSystemApertureMagiciansCurtainView", "didMoveToWindow", (self, orig) => {
  orig();

  if (!on) {
    self.setHidden_(false);
    return;
  }

  self.setHidden_(
    !!(settings.fix || settings.custom)
  );
});

hook("_SBGainMapView", "didMoveToWindow", (self, orig) => {
  orig();

  if (on && settings.hideIdle && self.superview()) {
    self.removeFromSuperview();
  }
});

hook("_SBSystemApertureContainerViewContentView", "layoutSubviews", (self, orig) => {
  orig();

  if (!on || !settings.colorOn) return;

  const color = cls("UIColor").call(
    "colorWithRed:green:blue:alpha:",
    settings.red,
    settings.green,
    settings.blue,
    1
  );

  if (color) {
    self.setBackgroundColor_(color);
  }
});

hook("SBFTouchPassThroughView", "layoutSubviews", (self, orig) => {
  orig();

  if (!on) return;

  const children = self.subviews();

  if (!children || typeof children.length !== "number") return;
  if (children.length < 3) return;

  if (settings.opacityOn) {
    const target = children[2];

    if (target && target.alpha() === 1 && !target.isUserInteractionEnabled()) {
      target.setAlpha_(settings.alpha);
    }
  }

  if (settings.hideOutline && children.length > 1) {
    const outline = children[1];

    if (outline && outline.alpha() === 1 && !outline.isUserInteractionEnabled()) {
      outline.setHidden_(true);
    }
  }
});

hook("SBBannerWindow", "frame", (self, orig) => {
  const frame = orig();

  if (!on || (!settings.notificationFix && !settings.notificationCustom)) {
    return frame;
  }

  const size = BANNER_SIZES[String(model())];

  if (!size) return frame;

  if (settings.notificationCustom) {
    return [settings.nx, settings.ny, size[0], size[1]];
  }

  if (settings.notificationFix) {
    return [0, size[2], size[0], size[1]];
  }

  return frame;
});

function apply() {
  refresh();

  if (!on) return;

  const windows = views("SBSystemApertureWindow");

  if (!windows || !windows.length) return;

  let found = false;

  for (const window of windows) {
    if (!isJindoWindow(window)) continue;

    found = true;

    if (has(window, "setNeedsLayout")) {
      window.setNeedsLayout();
    }
  }

  log("VisibleIsland", VERSION, "Jindo window found:", found);
}

function resetIslandWindows() {
  const windows = views("SBSystemApertureWindow");

  if (!windows) return;

  for (const window of windows) {
    if (!isJindoWindow(window)) continue;

    window.call("setTransform:", [1, 0, 0, 1, 0, 0]);

    if (has(window, "setNeedsLayout")) {
      window.setNeedsLayout();
    }
  }
}

onPrefs(apply);

onSwitch(value => {
  on = !!value;

  if (on) {
    apply();
  } else {
    resetIslandWindows();
  }
});

after(1, () => {
  refresh();
  apply();

  log(
    "VisibleIsland",
    VERSION,
    "loaded; model:",
    String(model())
  );
});
