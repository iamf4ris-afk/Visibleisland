// VisibleIsland for JinsB
// Ported from the public VisibleIsland Tweak.xm implementation by ethxnn88.
// JinsB script API: hook(), cls(), pref(), onPrefs(), onSwitch(), after(), log().
//
// Important: SpringBoard's private classes and view hierarchy can change between iOS builds.
// This port is experimental and has not been tested on-device.

const VERSION = "0.1.0";
const MODEL_FIX_Y = {
  "iPhone10,3": 20.5, "iPhone10,6": 20.5, "iPhone11,2": 20.5,
  "iPhone12,3": 20.5, "iPhone11,6": 22.5, "iPhone12,5": 22.5,
  "iPhone11,8": 22.5, "iPhone12,1": 22.5,
  "iPhone13,2": 22.5, "iPhone13,3": 22.5, "iPhone13,1": 22.5,
  "iPhone13,4": 22.5, "iPhone14,5": 24, "iPhone14,2": 24,
  "iPhone14,7": 24, "iPhone14,4": 22.5, "iPhone14,3": 26
};

let on = true;
let settings = {};

const enabled = key => !!pref(key);
const number = (key, fallback) => {
  const value = Number(pref(key));
  return Number.isFinite(value) ? value : fallback;
};
const has = (obj, selector) => !!obj && obj.call("respondsToSelector:", selector);
const model = () => (typeof device !== "undefined" && device ? (device.machine || device.modelIdentifier || device.model) : "") || "";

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
    alpha: number("alpha", 1)
  };
}

function setIslandFrame(view) {
  const s = settings.scaleOn ? settings.scale : 1;
  if (settings.scaleOn) view.call("setTransform:", [s, 0, 0, s, 0, 0]);

  // A custom position takes priority over the automatic model offset.
  if (settings.custom) {
    const old = view.call("frame");
    if (!old || old.length < 4) return;
    const frame = [settings.x / s, settings.y / s, old[2], old[3]];
    view.call("setFrame:", frame);
    return;
  }

  if (settings.fix) {
    const y = MODEL_FIX_Y[String(model())];
    if (typeof y === "number") {
      const old = view.call("frame");
      if (old && old.length >= 4) view.call("setFrame:", [old[0], y / s, old[2], old[3]]);
    }
  }
}

hook("SBSystemApertureWindow", "layoutSubviews", (self, orig) => {
  orig();
  if (!on || (!settings.fix && !settings.custom && !settings.scaleOn)) return;
  setIslandFrame(self);
});

hook("_SBSystemApertureMagiciansCurtainView", "didMoveToWindow", (self, orig) => {
  orig();
  self.setHidden_(!!(on && (settings.fix || settings.custom)));
});

hook("_SBGainMapView", "didMoveToWindow", (self, orig) => {
  orig();
  if (on && settings.hideIdle && self.superview()) self.removeFromSuperview();
});

hook("_SBSystemApertureContainerViewContentView", "layoutSubviews", (self, orig) => {
  orig();
  if (!on || !settings.colorOn) return;
  const current = self.backgroundColor();
  if (!current) {
    const color = cls("UIColor").call(
      "colorWithRed:green:blue:alpha:",
      settings.red, settings.green, settings.blue, 1
    );
    self.setBackgroundColor_(color);
  }
});

hook("SBFTouchPassThroughView", "layoutSubviews", (self, orig) => {
  orig();
  if (!on) return;
  const children = self.subviews();
  if (!children || children.count() !== 4) return;

  if (settings.opacityOn) {
    const target = children.call("objectAtIndex:", 2);
    if (target && target.alpha() === 1 && !target.isUserInteractionEnabled()) {
      target.setAlpha_(settings.alpha);
    }
  }

  if (settings.hideOutline) {
    const outline = children.call("objectAtIndex:", 1);
    if (outline && outline.alpha() === 1 && !outline.isUserInteractionEnabled()) {
      outline.setHidden_(true);
    }
  }
});

hook("SBBannerWindow", "frame", (self, orig) => {
  const frame = orig();
  if (!on || (!settings.notificationFix && !settings.notificationCustom)) return frame;

  const m = String(model());
  const sizes = {
    "iPhone10,3": [375, 812, 35], "iPhone10,6": [375, 812, 35],
    "iPhone11,2": [375, 812, 35], "iPhone12,3": [375, 812, 35],
    "iPhone11,6": [414, 896, 37], "iPhone12,5": [414, 896, 37],
    "iPhone11,8": [414, 896, 37], "iPhone12,1": [414, 896, 37],
    "iPhone13,2": [390, 844, 35], "iPhone13,3": [390, 844, 35],
    "iPhone13,1": [360, 780, 33], "iPhone13,4": [428, 926, 38],
    "iPhone14,5": [390, 844, 40], "iPhone14,2": [390, 844, 40],
    "iPhone14,7": [390, 844, 40], "iPhone14,4": [360, 780, 38],
    "iPhone14,3": [428, 926, 42]
  };
  const size = sizes[m];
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
  // Re-layout existing aperture windows after preference changes.
  const windows = views("SBSystemApertureWindow");
  for (const window of windows) {
    if (has(window, "setNeedsLayout")) window.setNeedsLayout();
    if (has(window, "layoutIfNeeded")) window.layoutIfNeeded();
  }
}

onPrefs(apply);
onSwitch(value => {
  on = !!value;
  if (on) apply();
  else {
    // Restore the stock layout by asking SpringBoard to lay out the aperture again.
    const windows = views("SBSystemApertureWindow");
    for (const window of windows) {
      window.call("setTransform:", [1, 0, 0, 1, 0, 0]);
      window.setNeedsLayout();
    }
  }
});

after(1, () => {
  refresh();
  apply();
  log("VisibleIsland", VERSION, "loaded; model:", String(model()));
});
