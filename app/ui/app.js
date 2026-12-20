const STATE = {
  initData: null,
  currentStep: 1,
  selectedModelId: null,
  selectedPreset: "kosher",
  isCustom: false,
  iconPack: "original",
  preserveContacts: true,
  features: {},
  isFlashing: false,
  wallpaperId: "original",
  customWallpaperPath: "",
  customWallpaperName: "",
  customWallpaperUri: "",
  bootAnimMode: "original",
  customBootAnimPath: "",
  customBootAnimName: "",
  customBootAnimUri: "",
  bootAnimCleanUri: "",
  simPage: 0,
  nokiaSimIcons: {},
  samsungSimIcons: {},
  googleSimIcons: {},
  customIcons: {},
  stringsCacheByFamily: {},
  textOverrides: {},
  textEditorDraft: {},
  textEditorCat: "menu",
  textEditorQuery: "",
  textEditorLimit: 80,
  stuckGuardActive: false,
  stuckGuardTimer: null,
  remoteFeatures: {
    allow_full_preset: true,
    allow_custom_internet: true,
    allow_custom_games: true,
    allow_google_icons: true,
    allow_save_pac: true
  }
};
const RESTRICTED_INTERNET_KEYS = new Set(["browser_icon", "internet_zero", "cloud_apps", "facebook"]);
const RESTRICTED_GAMES_KEYS = new Set(["other_games"]);
const FEATURE_META = [{
  key: "browser_icon",
  label: "דפדפן אינטרנט",
  sub: "אייקון Opera בתפריט"
}, {
  key: "internet_zero",
  label: "אינטרנט במקש 0",
  sub: "לחיצה ארוכה על 0"
}, {
  key: "cloud_apps",
  label: "אפליקציות הענן",
  sub: "YouTube Shorts וחדשות",
  only2024: true
}, {
  key: "facebook",
  label: "פייסבוק",
  sub: "Facebook בתפריט"
}, {
  key: "sms",
  label: "הודעות SMS",
  sub: "שליחה וקבלת הודעות"
}, {
  key: "files",
  label: "סייר קבצים",
  sub: "ניהול קבצים וכרטיס SD"
}, {
  key: "music",
  label: "נגן מוזיקה",
  sub: "השמעת MP3"
}, {
  key: "video",
  label: "נגן וידאו",
  sub: "צפייה בסרטונים"
}, {
  key: "radio",
  label: "רדיו FM",
  sub: "האזנה לרדיו"
}, {
  key: "camera_gallery",
  label: "מצלמה וגלריה",
  sub: "צילום ותמונות",
  needsCamera: true
}, {
  key: "snake",
  label: "משחק סנייק",
  sub: "Snake הקלאסי"
}, {
  key: "other_games",
  label: "שאר המשחקים",
  sub: "משחקי ארקייד נוספים"
}, {
  key: "shortcuts",
  label: "קיצורי מסך נעילה",
  sub: "קיצורים בפינות המסך"
}, {
  key: "zmanim",
  label: "לוח זמני היום",
  sub: "זמני הלכה בעברית",
  only2020: true
}];
function initMouseEffects() {
  const _0x12c4b3 = document.getElementById("cursorAura");
  let _0x3955df = -999;
  let _0x5a9686 = -999;
  let _0x2d8e11 = -999;
  let _0x57ba40 = -999;
  let _0xcd85ef = false;
  const _0x3e1b16 = () => {
    _0x2d8e11 += (_0x3955df - _0x2d8e11) * 0.14;
    _0x57ba40 += (_0x5a9686 - _0x57ba40) * 0.14;
    if (_0x12c4b3) {
      _0x12c4b3.style.transform = "translate3d(" + (_0x2d8e11 - 220).toFixed(1) + "px, " + (_0x57ba40 - 220).toFixed(1) + "px, 0)";
    }
    if (Math.abs(_0x3955df - _0x2d8e11) > 0.5 || Math.abs(_0x5a9686 - _0x57ba40) > 0.5) {
      requestAnimationFrame(_0x3e1b16);
    } else {
      _0xcd85ef = false;
    }
  };
  document.addEventListener("mousemove", _0x1b48bc => {
    _0x3955df = _0x1b48bc.clientX;
    _0x5a9686 = _0x1b48bc.clientY;
    if (_0x2d8e11 === -999) {
      _0x2d8e11 = _0x3955df;
      _0x57ba40 = _0x5a9686;
    }
    if (!_0xcd85ef) {
      _0xcd85ef = true;
      requestAnimationFrame(_0x3e1b16);
    }
    const _0x3c2517 = _0x1b48bc.target.closest(".interactive-surface, .model-card, .preset-card");
    if (_0x3c2517) {
      const _0xe3b23d = _0x3c2517.getBoundingClientRect();
      _0x3c2517.style.setProperty("--mx", (_0x1b48bc.clientX - _0xe3b23d.left).toFixed(1) + "px");
      _0x3c2517.style.setProperty("--my", (_0x1b48bc.clientY - _0xe3b23d.top).toFixed(1) + "px");
      _0x3c2517.style.setProperty("--spot-op", "1");
    }
  }, {
    passive: true
  });
  document.addEventListener("mouseover", _0x4050ea => {
    const _0x3f9297 = _0x4050ea.relatedTarget && _0x4050ea.relatedTarget.closest && _0x4050ea.relatedTarget.closest(".interactive-surface, .model-card, .preset-card");
    const _0x1d872d = _0x4050ea.target && _0x4050ea.target.closest && _0x4050ea.target.closest(".interactive-surface, .model-card, .preset-card");
    if (_0x3f9297 && _0x3f9297 !== _0x1d872d) {
      _0x3f9297.style.setProperty("--spot-op", "0");
    }
  }, {
    passive: true
  });
  document.addEventListener("mousemove", _0x3860b6 => {
    const _0x1cc3ef = _0x3860b6.target.closest(".model-card, .tilt-surface");
    if (!_0x1cc3ef) {
      return;
    }
    const _0x47bff9 = _0x1cc3ef.getBoundingClientRect();
    const _0x3a1ed0 = (_0x3860b6.clientX - _0x47bff9.left) / _0x47bff9.width * 2 - 1;
    const _0x59a230 = (_0x3860b6.clientY - _0x47bff9.top) / _0x47bff9.height * 2 - 1;
    const _0x57adc6 = _0x1cc3ef.classList.contains("tilt-surface") ? 3.2 : 2.6;
    const _0x14f876 = (-_0x59a230 * _0x57adc6).toFixed(2);
    const _0x38528f = (_0x3a1ed0 * _0x57adc6).toFixed(2);
    const _0x169a9c = _0x1cc3ef.classList.contains("model-card") ? " translateY(-3px)" : "";
    _0x1cc3ef.style.transform = "perspective(700px) rotateX(" + _0x14f876 + "deg) rotateY(" + _0x38528f + "deg)" + _0x169a9c;
  }, {
    passive: true
  });
  document.addEventListener("mouseout", _0x18cd0b => {
    const _0x4d793d = _0x18cd0b.target.closest && _0x18cd0b.target.closest(".model-card, .tilt-surface");
    if (!_0x4d793d) {
      return;
    }
    if (_0x18cd0b.relatedTarget && _0x4d793d.contains(_0x18cd0b.relatedTarget)) {
      return;
    }
    _0x4d793d.style.transform = "";
  }, {
    passive: true
  });
}
function getSelectedModel() {
  if (!STATE.initData || !STATE.selectedModelId) {
    return null;
  }
  return STATE.initData.models.find(_0x16f98b => _0x16f98b.id === STATE.selectedModelId) || null;
}
function appendLog(_0x516bae) {
  const _0x20792d = document.getElementById("terminalOutput");
  if (!_0x20792d) {
    return;
  }
  _0x20792d.textContent += "\n" + _0x516bae;
  _0x20792d.scrollTop = _0x20792d.scrollHeight;
}
function getIconPackLabel(_0x5421f7) {
  if (_0x5421f7 === "samsung") {
    return "סמסונג One UI";
  }
  if (_0x5421f7 === "google") {
    return "גוגל 2026";
  }
  return "נוקיה מקורי";
}
function renderModelSvg(_0x156266) {
  const _0x29df6d = _0x156266.family === "2024";
  const _0x93aefa = _0x156266.id === "nokia_3210_2024";
  const _0x5be4d0 = _0x156266.id === "nokia_235_2024";
  const _0x22ba40 = _0x156266.has_camera;
  const _0x2b30fc = _0x29df6d ? "#52B2FA" : "#818CF8";
  let _0x294eab = "";
  if (_0x93aefa) {
    _0x294eab = "\n      <rect x=\"27\" y=\"14\" width=\"16\" height=\"28\" rx=\"8\" fill=\"#101829\" stroke=\"#52B2FA\" stroke-width=\"1.5\"/>\n      <circle cx=\"35\" cy=\"22\" r=\"4.2\" fill=\"#52B2FA\" fill-opacity=\"0.3\" stroke=\"#93D2FF\" stroke-width=\"1.3\"/>\n      <circle cx=\"35\" cy=\"34\" r=\"2.1\" fill=\"#FDE68A\"/>\n    ";
  } else if (_0x5be4d0) {
    _0x294eab = "\n      <rect x=\"26\" y=\"14\" width=\"18\" height=\"20\" rx=\"5\" fill=\"#101829\" stroke=\"#52B2FA\" stroke-width=\"1.4\"/>\n      <circle cx=\"35\" cy=\"22\" r=\"4\" fill=\"#52B2FA\" fill-opacity=\"0.3\" stroke=\"#93D2FF\" stroke-width=\"1.2\"/>\n      <circle cx=\"35\" cy=\"30\" r=\"1.7\" fill=\"#FDE68A\"/>\n    ";
  } else if (_0x22ba40) {
    _0x294eab = "\n      <circle cx=\"35\" cy=\"24\" r=\"5\" fill=\"#101829\" stroke=\"#818CF8\" stroke-width=\"1.5\"/>\n      <circle cx=\"35\" cy=\"24\" r=\"2\" fill=\"#818CF8\"/>\n    ";
  } else {
    _0x294eab = "\n      <line x1=\"25\" y1=\"22\" x2=\"45\" y2=\"22\" stroke=\"#475569\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>\n      <text x=\"35\" y=\"34\" text-anchor=\"middle\" fill=\"#64748B\" font-size=\"6.5\" font-family=\"Consolas\">NO CAM</text>\n    ";
  }
  return "\n    <svg viewBox=\"0 0 70 96\" width=\"64\" height=\"88\" fill=\"none\">\n      <rect x=\"13\" y=\"4\" width=\"44\" height=\"86\" rx=\"" + (_0x29df6d ? 12 : 9) + "\" fill=\"#121A2C\" stroke=\"" + _0x2b30fc + "\" stroke-width=\"1.7\"/>\n      " + _0x294eab + "\n      <text x=\"35\" y=\"57\" text-anchor=\"middle\" fill=\"#CBD5E1\" font-size=\"7.5\" font-weight=\"700\" font-family=\"Consolas\" letter-spacing=\"1.2\">NOKIA</text>\n      <rect x=\"29\" y=\"83\" width=\"12\" height=\"3.2\" rx=\"1.6\" fill=\"" + (_0x29df6d ? "#34D399" : "#94A3B8") + "\"/>\n    </svg>\n  ";
}
function renderBootKeySvg(_0x177a4c) {
  const _0xaa1673 = _0x177a4c === "star";
  return "\n    <svg viewBox=\"0 0 180 120\" width=\"152\" height=\"100\" fill=\"none\">\n      <rect x=\"52\" y=\"6\" width=\"76\" height=\"108\" rx=\"12\" fill=\"#131B2C\" stroke=\"#475569\" stroke-width=\"1.8\"/>\n      <rect x=\"61\" y=\"15\" width=\"58\" height=\"30\" rx=\"4\" fill=\"#0B111E\" stroke=\"#334155\" stroke-width=\"1.2\"/>\n      <rect x=\"62\" y=\"50\" width=\"18\" height=\"9\" rx=\"3\"\n        fill=\"" + (!_0xaa1673 ? "#38BDF8" : "#1E293B") + "\"\n        stroke=\"" + (!_0xaa1673 ? "#BAE6FD" : "#475569") + "\" stroke-width=\"" + (!_0xaa1673 ? 1.8 : 1.1) + "\"/>\n      " + (!_0xaa1673 ? "<circle cx=\"71\" cy=\"54.5\" r=\"14\" stroke=\"#52B2FA\" stroke-width=\"1.6\" stroke-dasharray=\"4 3\" opacity=\"0.9\"/>" : "") + "\n      <rect x=\"83\" y=\"50\" width=\"14\" height=\"14\" rx=\"4\" fill=\"#1E293B\" stroke=\"#475569\" stroke-width=\"1.1\"/>\n      <rect x=\"100\" y=\"50\" width=\"18\" height=\"9\" rx=\"3\" fill=\"#1E293B\" stroke=\"#475569\" stroke-width=\"1.1\"/>\n      <g fill=\"#1E293B\" stroke=\"#334155\" stroke-width=\"1\">\n        <rect x=\"62\" y=\"68\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"82\" y=\"68\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"102\" y=\"68\" width=\"16\" height=\"8\" rx=\"2.5\"/>\n        <rect x=\"62\" y=\"79\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"82\" y=\"79\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"102\" y=\"79\" width=\"16\" height=\"8\" rx=\"2.5\"/>\n        <rect x=\"62\" y=\"90\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"82\" y=\"90\" width=\"16\" height=\"8\" rx=\"2.5\"/><rect x=\"102\" y=\"90\" width=\"16\" height=\"8\" rx=\"2.5\"/>\n      </g>\n      <rect x=\"62\" y=\"101\" width=\"16\" height=\"9\" rx=\"2.5\"\n        fill=\"" + (_0xaa1673 ? "#38BDF8" : "#1E293B") + "\"\n        stroke=\"" + (_0xaa1673 ? "#BAE6FD" : "#334155") + "\" stroke-width=\"" + (_0xaa1673 ? 1.8 : 1) + "\"/>\n      <text x=\"70\" y=\"108.5\" text-anchor=\"middle\" fill=\"" + (_0xaa1673 ? "#081220" : "#94A3B8") + "\" font-size=\"11\" font-weight=\"900\">*</text>\n      " + (_0xaa1673 ? "<circle cx=\"70\" cy=\"105.5\" r=\"14\" stroke=\"#52B2FA\" stroke-width=\"1.6\" stroke-dasharray=\"4 3\" opacity=\"0.9\"/>" : "") + "\n      <rect x=\"82\" y=\"101\" width=\"16\" height=\"9\" rx=\"2.5\" fill=\"#1E293B\" stroke=\"#334155\" stroke-width=\"1\"/>\n      <rect x=\"102\" y=\"101\" width=\"16\" height=\"9\" rx=\"2.5\" fill=\"#1E293B\" stroke=\"#334155\" stroke-width=\"1\"/>\n      " + (_0xaa1673 ? "<path d=\"M22 105h32m0 0l-5-4m5 4l-5 4\" stroke=\"#52B2FA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n           <text x=\"19\" y=\"98\" text-anchor=\"middle\" fill=\"#93D2FF\" font-size=\"10\" font-weight=\"700\">כאן!</text>" : "<path d=\"M22 54h32m0 0l-5-4m5 4l-5 4\" stroke=\"#52B2FA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n           <text x=\"19\" y=\"47\" text-anchor=\"middle\" fill=\"#93D2FF\" font-size=\"10\" font-weight=\"700\">כאן!</text>") + "\n    </svg>\n  ";
}
const SIM_APP_LABELS = {
  call_log: "שיחות",
  contacts: "אנשי קשר",
  sms: "הודעות",
  browser: "אינטרנט",
  cloud: "ענן",
  facebook: "פייסבוק",
  camera: "מצלמה",
  gallery: "גלריה",
  zmanim: "זמני היום",
  music: "מוזיקה",
  video: "וידאו",
  radio: "רדיו FM",
  snake: "סנייק",
  games: "משחקים",
  files: "קבצים",
  alarm: "שעון מעורר",
  calendar: "לוח שנה",
  calc: "מחשבון",
  recorder: "הקלטה",
  torch: "פנס",
  settings: "הגדרות",
  extras: "תוספות"
};
function getLiveSimTextOverrides() {
  const _0x496707 = {};
  if (!STATE.isCustom) {
    return _0x496707;
  }
  const _0x2aedf6 = getSelectedModel();
  if (!_0x2aedf6) {
    return _0x496707;
  }
  const _0x102d23 = STATE.stringsCacheByFamily[_0x2aedf6.family] || [];
  const _0x508c94 = {};
  _0x102d23.forEach(_0x502b99 => {
    if (_0x502b99.sim_key) {
      _0x508c94[_0x502b99.id] = _0x502b99.sim_key;
    }
  });
  Object.entries(STATE.textOverrides).forEach(([_0x39aed5, _0x27fa8c]) => {
    const _0x35445d = _0x508c94[_0x39aed5];
    if (_0x35445d && _0x27fa8c && _0x27fa8c.trim()) {
      _0x496707[_0x35445d] = _0x27fa8c.trim();
    }
  });
  return _0x496707;
}
function buildSimAppList() {
  const _0x429f89 = getSelectedModel();
  if (!_0x429f89) {
    return [];
  }
  const _0x3cb155 = STATE.features;
  const _0x473c5a = ["call_log", "contacts"];
  if (_0x3cb155.sms) {
    _0x473c5a.push("sms");
  }
  if (_0x3cb155.browser_icon) {
    _0x473c5a.push("browser");
  }
  if (_0x429f89.family === "2024" && _0x3cb155.cloud_apps) {
    _0x473c5a.push("cloud");
  }
  if (_0x3cb155.facebook) {
    _0x473c5a.push("facebook");
  }
  if (_0x429f89.has_camera && _0x3cb155.camera_gallery) {
    _0x473c5a.push("camera", "gallery");
  }
  if (_0x429f89.family === "2020" && _0x3cb155.zmanim) {
    _0x473c5a.push("zmanim");
  }
  if (_0x3cb155.music) {
    _0x473c5a.push("music");
  }
  if (_0x3cb155.video) {
    _0x473c5a.push("video");
  }
  if (_0x3cb155.radio) {
    _0x473c5a.push("radio");
  }
  if (_0x3cb155.files) {
    _0x473c5a.push("files");
  }
  if (_0x3cb155.snake) {
    _0x473c5a.push("snake");
  }
  if (_0x3cb155.other_games) {
    _0x473c5a.push("games");
  }
  _0x473c5a.push("alarm", "calendar", "calc", "recorder", "torch", "settings", "extras");
  return _0x473c5a;
}
function getCurrentWallpaperMeta() {
  if (STATE.wallpaperId === "custom" && STATE.customWallpaperUri) {
    return {
      id: "custom",
      label: STATE.customWallpaperName ? "תמונה: " + STATE.customWallpaperName : "תמונה אישית",
      uri: STATE.customWallpaperUri,
      swatch: ""
    };
  }
  const _0x16d04d = STATE.initData && STATE.initData.wallpapers || [];
  const _0xb4ff64 = _0x16d04d.find(_0x428c67 => _0x428c67.id === STATE.wallpaperId) || _0x16d04d[0];
  if (!_0xb4ff64) {
    return {
      id: "original",
      label: "מקורי",
      uri: "",
      swatch: "linear-gradient(145deg,#1E3A8A,#0EA5E9)"
    };
  }
  return {
    id: _0xb4ff64.id,
    label: _0xb4ff64.label,
    uri: _0xb4ff64.preview_uri || "",
    swatch: _0xb4ff64.swatch
  };
}
function renderNokiaSimulator() {
  const _0x2716e3 = document.getElementById("nokiaSimGrid");
  const _0x51bb89 = document.getElementById("nokiaSimWp");
  const _0x46088f = document.getElementById("nokiaSimTitle");
  const _0x26afc7 = document.getElementById("nokiaSimSoftLeft");
  const _0x387ef2 = document.getElementById("nokiaSimSoftRight");
  const _0xde7495 = document.getElementById("nokiaSimDots");
  const _0x1748bf = document.getElementById("simPageLabel");
  const _0x20b307 = document.getElementById("btnSimPrev");
  const _0x1c698b = document.getElementById("btnSimNext");
  const _0x13b915 = document.getElementById("liveAppCountPill");
  if (!_0x2716e3 || !_0x51bb89) {
    return;
  }
  const _0x4a8180 = getCurrentWallpaperMeta();
  _0x51bb89.style.backgroundImage = _0x4a8180.uri ? "url(\"" + _0x4a8180.uri + "\")" : _0x4a8180.swatch || "linear-gradient(145deg,#1E3A8A,#0EA5E9)";
  const _0x421d9e = getLiveSimTextOverrides();
  const _0x49a95f = _0x421d9e.menu_title || "תפריט ראשי";
  if (_0x46088f) {
    _0x46088f.textContent = _0x49a95f;
  }
  if (_0x26afc7) {
    _0x26afc7.textContent = _0x421d9e.soft_left || "בחר";
  }
  if (_0x387ef2) {
    _0x387ef2.textContent = _0x421d9e.soft_right || "חזור";
  }
  const _0x57969e = buildSimAppList();
  const _0x14bada = Math.max(1, Math.ceil(_0x57969e.length / 9));
  if (STATE.simPage >= _0x14bada) {
    STATE.simPage = _0x14bada - 1;
  }
  if (STATE.simPage < 0) {
    STATE.simPage = 0;
  }
  if (_0x13b915) {
    _0x13b915.textContent = _0x57969e.length + " יישומים";
  }
  if (_0x1748bf) {
    _0x1748bf.textContent = "עמוד " + (STATE.simPage + 1) + " מתוך " + _0x14bada;
  }
  if (_0x20b307) {
    _0x20b307.disabled = STATE.simPage <= 0;
  }
  if (_0x1c698b) {
    _0x1c698b.disabled = STATE.simPage >= _0x14bada - 1;
  }
  if (_0xde7495) {
    _0xde7495.innerHTML = Array.from({
      length: _0x14bada
    }, (_0xfd7676, _0x3b1b50) => "<i class=\"" + (_0x3b1b50 === STATE.simPage ? "active" : "") + "\"></i>").join("");
  }
  const _0x324f49 = _0x57969e.slice(STATE.simPage * 9, STATE.simPage * 9 + 9);
  _0x2716e3.innerHTML = "";
  const _0x3015e2 = STATE.remoteFeatures.allow_google_icons ? STATE.iconPack : "original";
  _0x324f49.forEach(_0x2fd9b3 => {
    const _0x1f2249 = _0x421d9e[_0x2fd9b3] || SIM_APP_LABELS[_0x2fd9b3] || _0x2fd9b3;
    let _0x1be0e9 = "";
    if (STATE.isCustom && STATE.customIcons[_0x2fd9b3] && STATE.customIcons[_0x2fd9b3].uri) {
      _0x1be0e9 = STATE.customIcons[_0x2fd9b3].uri;
    } else if (_0x3015e2 === "google") {
      _0x1be0e9 = STATE.googleSimIcons[_0x2fd9b3] || STATE.nokiaSimIcons[_0x2fd9b3] || "";
    } else if (_0x3015e2 === "samsung") {
      _0x1be0e9 = STATE.samsungSimIcons[_0x2fd9b3] || STATE.nokiaSimIcons[_0x2fd9b3] || "";
    } else {
      _0x1be0e9 = STATE.nokiaSimIcons[_0x2fd9b3] || "";
    }
    const _0x16c00c = document.createElement("div");
    _0x16c00c.className = "nokia-app-cell";
    _0x16c00c.innerHTML = _0x1be0e9 ? "<div class=\"nokia-app-icon\"><img src=\"" + _0x1be0e9 + "\" alt=\"" + _0x1f2249 + "\" /></div><span class=\"nokia-app-lbl\">" + _0x1f2249 + "</span>" : "<div class=\"nokia-app-icon orig-badge\" style=\"background:#334155\"></div><span class=\"nokia-app-lbl\">" + _0x1f2249 + "</span>";
    _0x16c00c.addEventListener("mouseenter", () => {
      if (_0x46088f) {
        _0x46088f.textContent = _0x1f2249;
      }
    });
    _0x16c00c.addEventListener("mouseleave", () => {
      if (_0x46088f) {
        _0x46088f.textContent = _0x49a95f;
      }
    });
    _0x2716e3.appendChild(_0x16c00c);
  });
}
function updateCustomToolsUI() {
  const _0x100ac5 = document.getElementById("customToolsBar");
  const _0x488435 = document.getElementById("editedTextsBadge");
  const _0x68d94c = document.getElementById("btnAdvTextEditorLabel");
  const _0x416987 = document.getElementById("btnCustomIconsLabel");
  const _0x1a7a04 = document.getElementById("btnAdvCustomIconsLabel");
  const _0x3a4bc0 = Object.keys(STATE.textOverrides).length;
  const _0x2334ce = Object.keys(STATE.customIcons).length;
  if (_0x100ac5) {
    _0x100ac5.classList.toggle("hidden", !STATE.isCustom);
  }
  if (_0x488435) {
    const _0x256e2f = [];
    if (_0x3a4bc0 > 0) {
      _0x256e2f.push(_0x3a4bc0 + " טקסטים");
    }
    if (_0x2334ce > 0) {
      _0x256e2f.push(_0x2334ce + " סמלים אישיים");
    }
    _0x488435.textContent = _0x256e2f.length > 0 ? _0x256e2f.join(" • ") : "עריכת טקסטים, סמלים ופרופיל";
  }
  if (_0x68d94c) {
    _0x68d94c.textContent = _0x3a4bc0 > 0 ? "עריכת טקסטים (" + _0x3a4bc0 + ")" : "עריכת טקסטים במכשיר";
  }
  if (_0x416987) {
    _0x416987.textContent = _0x2334ce > 0 ? "סמלים אישיים (" + _0x2334ce + ")" : "סמלים אישיים";
  }
  if (_0x1a7a04) {
    _0x1a7a04.textContent = _0x2334ce > 0 ? "סמלים אישיים (" + _0x2334ce + ")" : "סמלים אישיים";
  }
}
function evaluateCompatibilityQuery(_0x788972) {
  const _0x3986a0 = document.getElementById("compatCheckResult");
  const _0x4acb25 = document.getElementById("btnCompatClear");
  if (!_0x3986a0) {
    return;
  }
  const _0x24d20c = String(_0x788972 || "").trim();
  if (_0x4acb25) {
    _0x4acb25.classList.toggle("hidden", !_0x24d20c);
  }
  if (!_0x24d20c) {
    _0x3986a0.classList.add("hidden");
    _0x3986a0.innerHTML = "";
    return;
  }
  const _0x40a6de = _0x24d20c.toUpperCase().replace(/\s+/g, "");
  const _0x4624ee = _0x40a6de.replace(/^TA-?/, "");
  if (_0x40a6de.includes("QN3") || _0x40a6de.includes("TA-1616") || _0x4624ee === "1616" || _0x40a6de.includes("17.00") || _0x40a6de.includes("HMD") || _0x40a6de.includes("2025") || _0x40a6de.includes("2026")) {
    _0x3986a0.className = "compat-result bad";
    _0x3986a0.innerHTML = "\n      <div>\n        <strong>✗ מכשיר זה אינו נתמך (סדרת HMD 2025 / 2026):</strong>\n        קוד <code>" + _0x24d20c + "</code> שייך לדור החדש (<code>16QN3</code> / גרסה <code>17.00</code>). אל תנסה לצרוב עליו גירסה מתוכנה זו כדי למנוע שגיאות <code>UB1132</code> / <code>Startup Fail</code>.\n      </div>\n    ";
    _0x3986a0.classList.remove("hidden");
    return;
  }
  const _0x4d34ca = STATE.initData && STATE.initData.models || [];
  let _0x515417 = null;
  for (const _0x40be2f of _0x4d34ca) {
    for (const _0x3de269 of _0x40be2f.ta_codes || []) {
      const _0x5e57cb = _0x3de269.toUpperCase();
      const _0x473056 = _0x5e57cb.replace("TA-", "");
      if (_0x40a6de.includes(_0x5e57cb) || _0x4624ee.length >= 4 && _0x4624ee === _0x473056) {
        _0x515417 = _0x40be2f;
        break;
      }
    }
    if (_0x515417) {
      break;
    }
  }
  if (_0x515417) {
    const _0x150d76 = _0x515417.id === "nokia_235_2024";
    _0x3986a0.className = _0x150d76 ? "compat-result warn" : "compat-result ok";
    _0x3986a0.innerHTML = "\n      <div>\n        <strong>✓ המכשיר נתמך! זוהה כ-" + _0x515417.hebrew_name + "</strong> (" + _0x515417.usb_type + ", מקש חיבור: " + _0x515417.boot_key_label + ").\n        " + (_0x150d76 ? "<br/><small>שימו לב ב-235: ודאו שב-<code>*#0000#</code> מופיע <code>16ICN</code> (ולא <code>16QN3</code> / <code>17.00</code>).</small>" : "") + "\n      </div>\n      <div class=\"compat-result-actions\">\n        <button type=\"button\" class=\"btn-primary btn-sm\" id=\"btnCompatSelectModel\">בחר דגם זה ✓</button>\n      </div>\n    ";
    _0x3986a0.classList.remove("hidden");
    const _0x5534b2 = document.getElementById("btnCompatSelectModel");
    if (_0x5534b2) {
      _0x5534b2.addEventListener("click", () => {
        selectModel(_0x515417.id);
        const _0x46269f = document.querySelector(".model-card[data-id=\"" + _0x515417.id + "\"]");
        if (_0x46269f) {
          _0x46269f.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
          });
        }
      });
    }
    return;
  }
  if (_0x40a6de.includes("16ICN") || _0x40a6de.includes("11.00")) {
    _0x3986a0.className = "compat-result ok";
    _0x3986a0.innerHTML = "\n      <div>\n        <strong>✓ סדרת נוקיה 2024 המקורית (<code>16ICN</code>) — נתמכת מלא!</strong>\n        בחר למעלה את הדגם שלך מבין כרטיסי 2024 (3210 / 235 / 215).\n      </div>\n    ";
    _0x3986a0.classList.remove("hidden");
    return;
  }
  if (_0x40a6de.includes("23QEN") || _0x40a6de.includes("13.00") || _0x40a6de.includes("127") || _0x40a6de.includes("128") || _0x40a6de.includes("1308") || _0x40a6de.includes("1316")) {
    _0x3986a0.className = "compat-result ok";
    _0x3986a0.innerHTML = "\n      <div>\n        <strong>✓ סדרת נוקיה 2020 (<code>V13</code>) — נתמכת מלא!</strong>\n        בחר למעלה <strong>נוקיה 225 (2020)</strong> (עם מצלמה) או <strong>נוקיה 215 (2020)</strong> (ללא מצלמה).\n      </div>\n    ";
    _0x3986a0.classList.remove("hidden");
    return;
  }
  _0x3986a0.className = "compat-result warn";
  _0x3986a0.innerHTML = "\n    <div>\n      לא נמצאה התאמה ישירה ל-<code>" + _0x24d20c + "</code>. נסה להקליד קוד <code>TA-XXXX</code> (למשל <code>TA-1276</code> או <code>TA-1618</code>) או את שורת ה-<code>NDT code</code> מתוך <code>*#0000#</code>.\n    </div>\n  ";
  _0x3986a0.classList.remove("hidden");
}
function getBootAnimLabel() {
  if (STATE.bootAnimMode === "nokia_clean") {
    return "נוקיה נקי";
  }
  if (STATE.bootAnimMode === "custom") {
    if (STATE.customBootAnimName) {
      return "GIF: " + STATE.customBootAnimName;
    } else {
      return "GIF אישי";
    }
  }
  return "מקורי";
}
function renderBootAnimControls() {
  const _0x50e333 = getSelectedModel();
  const _0x3780ee = document.getElementById("bootAnimTag");
  const _0x4dc0fa = document.getElementById("bootAnimHint");
  const _0x16721f = document.getElementById("customBootAnimBtnLbl");
  const _0xce384c = document.getElementById("bootAnimPreviewWrap");
  const _0x13930a = document.getElementById("bootAnimPreviewImg");
  if (_0x3780ee) {
    _0x3780ee.textContent = getBootAnimLabel();
  }
  if (_0x4dc0fa) {
    _0x4dc0fa.textContent = _0x50e333 && _0x50e333.family === "2020" ? "בנוקיה 2020 ברירת המחדל היא סמל הכשר (ועדת הרבנים) — כאן אפשר להחליף ללוגו נוקיה נקי או לכל GIF/תמונה משלך." : "החלף את אנימציית ההדלקה של המכשיר בלוגו נוקיה נקי או בכל GIF מונפש / תמונה מהמחשב.";
  }
  if (_0x16721f) {
    _0x16721f.textContent = STATE.bootAnimMode === "custom" && STATE.customBootAnimName ? STATE.customBootAnimName.slice(0, 16) : "GIF מהמחשב...";
  }
  document.querySelectorAll("#bootAnimToggle .seg-btn").forEach(_0x243787 => {
    _0x243787.classList.toggle("active", _0x243787.dataset.anim === STATE.bootAnimMode);
  });
  if (_0xce384c && _0x13930a) {
    if (STATE.bootAnimMode === "nokia_clean" && STATE.bootAnimCleanUri) {
      _0x13930a.src = STATE.bootAnimCleanUri;
      _0xce384c.classList.remove("hidden");
    } else if (STATE.bootAnimMode === "custom" && STATE.customBootAnimUri) {
      _0x13930a.src = STATE.customBootAnimUri;
      _0xce384c.classList.remove("hidden");
    } else {
      _0xce384c.classList.add("hidden");
    }
  }
}
const CUSTOMIZABLE_ICON_KEYS_2020 = ["call_log", "contacts", "sms", "camera", "gallery", "music", "video", "radio", "files", "alarm", "calendar", "calc", "recorder", "settings", "extras", "games", "browser"];
const CUSTOMIZABLE_ICON_KEYS_2024 = ["call_log", "contacts", "sms", "camera", "gallery", "music", "video", "radio", "files", "alarm", "calendar", "calc", "recorder", "settings", "extras", "browser", "cloud"];
function openCustomIconsModal() {
  const _0xb7ac2f = getSelectedModel();
  if (!_0xb7ac2f) {
    return;
  }
  STATE.isCustom = true;
  renderPresets();
  updateCustomToolsUI();
  renderCustomIconsModal();
  const _0x36a120 = document.getElementById("customIconsModal");
  if (_0x36a120) {
    _0x36a120.classList.remove("hidden");
  }
}
function renderCustomIconsModal() {
  const _0x4e149e = getSelectedModel();
  const _0x520087 = document.getElementById("customIconsGrid");
  const _0x540ff8 = document.getElementById("ciconsChangedSummary");
  if (!_0x4e149e || !_0x520087) {
    return;
  }
  const _0x10a857 = _0x4e149e.family === "2024" ? CUSTOMIZABLE_ICON_KEYS_2024 : CUSTOMIZABLE_ICON_KEYS_2020;
  const _0x480fee = STATE.remoteFeatures.allow_google_icons ? STATE.iconPack : "original";
  const _0x4ef664 = Object.keys(STATE.customIcons).length;
  if (_0x540ff8) {
    _0x540ff8.textContent = _0x4ef664 + " סמלים מותאמים";
  }
  _0x520087.innerHTML = "";
  _0x10a857.forEach(_0x2cf3dd => {
    const _0x220fea = SIM_APP_LABELS[_0x2cf3dd] || _0x2cf3dd;
    const _0x2a464d = STATE.customIcons[_0x2cf3dd];
    let _0x3ef7e0 = "";
    if (_0x2a464d && _0x2a464d.uri) {
      _0x3ef7e0 = _0x2a464d.uri;
    } else if (_0x480fee === "google") {
      _0x3ef7e0 = STATE.googleSimIcons[_0x2cf3dd] || STATE.nokiaSimIcons[_0x2cf3dd] || "";
    } else if (_0x480fee === "samsung") {
      _0x3ef7e0 = STATE.samsungSimIcons[_0x2cf3dd] || STATE.nokiaSimIcons[_0x2cf3dd] || "";
    } else {
      _0x3ef7e0 = STATE.nokiaSimIcons[_0x2cf3dd] || "";
    }
    const _0x20928a = document.createElement("div");
    _0x20928a.className = "cicon-tile" + (_0x2a464d ? " customized" : "");
    _0x20928a.innerHTML = "\n      <div class=\"cicon-thumb\">" + (_0x3ef7e0 ? "<img src=\"" + _0x3ef7e0 + "\" alt=\"" + _0x220fea + "\" />" : "") + "</div>\n      <div class=\"cicon-name\">" + _0x220fea + "</div>\n      <div class=\"cicon-actions\">\n        <button type=\"button\" class=\"btn-secondary btn-sm btn-pick-ci\">החלף תמונה</button>\n        " + (_0x2a464d ? "<button type=\"button\" class=\"btn-ghost btn-sm btn-reset-ci\" title=\"אפס למקורי\">אפס</button>" : "") + "\n      </div>\n    ";
    _0x20928a.querySelector(".btn-pick-ci").addEventListener("click", async () => {
      if (!window.pywebview || !window.pywebview.api || !window.pywebview.api.select_custom_icon) {
        return;
      }
      const _0x500192 = await window.pywebview.api.select_custom_icon(_0x2cf3dd);
      if (_0x500192 && _0x500192.ok) {
        STATE.customIcons[_0x2cf3dd] = {
          path: _0x500192.path,
          name: _0x500192.name,
          uri: _0x500192.preview_uri
        };
        renderCustomIconsModal();
        updateCustomToolsUI();
        renderNokiaSimulator();
        appendLog("[CUSTOM ICON] " + _0x220fea + " <- " + _0x500192.name);
      } else if (_0x500192 && _0x500192.error) {
        appendLog("[CUSTOM ICON ERROR] " + _0x500192.error);
      }
    });
    const _0x3f2462 = _0x20928a.querySelector(".btn-reset-ci");
    if (_0x3f2462) {
      _0x3f2462.addEventListener("click", () => {
        delete STATE.customIcons[_0x2cf3dd];
        renderCustomIconsModal();
        updateCustomToolsUI();
        renderNokiaSimulator();
      });
    }
    _0x520087.appendChild(_0x20928a);
  });
}
async function openTextEditorModal() {
  const _0x588b89 = getSelectedModel();
  if (!_0x588b89) {
    return;
  }
  STATE.isCustom = true;
  renderPresets();
  updateCustomToolsUI();
  const _0x19284b = document.getElementById("textEditorModal");
  const _0x5cc9ff = document.getElementById("txtEditorLoading");
  const _0x5bb09a = document.getElementById("txtEditorList");
  _0x19284b.classList.remove("hidden");
  STATE.textEditorDraft = Object.assign({}, STATE.textOverrides);
  STATE.textEditorLimit = 80;
  updateTextEditorSummary();
  if (!STATE.stringsCacheByFamily[_0x588b89.family]) {
    _0x5cc9ff.classList.remove("hidden");
    _0x5bb09a.innerHTML = "";
    try {
      const _0x5d58c4 = await window.pywebview.api.get_firmware_strings(_0x588b89.id);
      if (_0x5d58c4 && _0x5d58c4.ok) {
        STATE.stringsCacheByFamily[_0x588b89.family] = _0x5d58c4.items || [];
        appendLog("[TEXTS] Loaded " + _0x5d58c4.count + " Hebrew strings for Nokia " + _0x5d58c4.family + ".");
      } else {
        _0x5cc9ff.textContent = "שגיאה בטעינת טקסטים: " + (_0x5d58c4 && _0x5d58c4.error || "לא ידוע");
        return;
      }
    } catch (_0x55081c) {
      _0x5cc9ff.textContent = "שגיאה: " + _0x55081c;
      return;
    }
    _0x5cc9ff.classList.add("hidden");
  }
  renderTextEditorList();
}
function updateTextEditorSummary() {
  const _0x4f689f = Object.keys(STATE.textEditorDraft).length;
  const _0x4fb212 = document.getElementById("txtTabModified");
  const _0x35d29e = document.getElementById("txtChangedSummary");
  if (_0x4fb212) {
    _0x4fb212.textContent = "שונו בלבד (" + _0x4f689f + ")";
  }
  if (_0x35d29e) {
    _0x35d29e.textContent = _0x4f689f > 0 ? _0x4f689f + " שינויים מוכנים לאריזה ב-MMIRes" : "0 שינויים פעילים";
  }
}
function renderTextEditorList() {
  const _0x3e81de = getSelectedModel();
  if (!_0x3e81de) {
    return;
  }
  const _0xa04f9f = STATE.stringsCacheByFamily[_0x3e81de.family] || [];
  const _0x40b41c = STATE.textEditorQuery.trim().toLowerCase();
  const _0x557250 = STATE.textEditorCat;
  const _0x997600 = _0xa04f9f.filter(_0x50568d => {
    if (_0x557250 === "modified") {
      if (!(_0x50568d.id in STATE.textEditorDraft)) {
        return false;
      }
    } else if (_0x557250 !== "all") {
      if (_0x50568d.cat !== _0x557250) {
        return false;
      }
    }
    if (_0x40b41c) {
      const _0x2fafe7 = (STATE.textEditorDraft[_0x50568d.id] || "").toLowerCase();
      return _0x50568d.he.toLowerCase().includes(_0x40b41c) || _0x50568d.en && _0x50568d.en.toLowerCase().includes(_0x40b41c) || _0x2fafe7.includes(_0x40b41c);
    }
    return true;
  });
  const _0x49906c = document.getElementById("txtEditorList");
  const _0xef5288 = document.getElementById("txtLoadMoreWrap");
  _0x49906c.innerHTML = "";
  if (_0x997600.length === 0) {
    _0x49906c.innerHTML = "<div class=\"txt-loading\">" + (_0x557250 === "modified" ? "עדיין לא ערכת שום טקסט." : "לא נמצאו טקסטים תואמים לחיפוש.") + "</div>";
    _0xef5288.classList.add("hidden");
    return;
  }
  const _0x4ee892 = _0x997600.slice(0, STATE.textEditorLimit);
  const _0x2ad49a = document.createDocumentFragment();
  _0x4ee892.forEach(_0x53bd42 => {
    const _0x56cf2e = _0x53bd42.id in STATE.textEditorDraft;
    const _0x1f367c = _0x56cf2e ? STATE.textEditorDraft[_0x53bd42.id] : _0x53bd42.he;
    const _0x255482 = Math.max(_0x53bd42.orig_len + 4, Math.ceil(_0x53bd42.orig_len * 1.4));
    const _0x2fba46 = _0x1f367c.length > _0x255482;
    const _0x4b6e73 = document.createElement("div");
    _0x4b6e73.className = "txt-row" + (_0x56cf2e ? " edited" : "");
    _0x4b6e73.innerHTML = "\n      <div class=\"txt-row-orig\">\n        <span class=\"txt-orig-he\" title=\"" + _0x53bd42.he.replace(/"/g, "&quot;") + "\">" + _0x53bd42.he + "</span>\n        <span class=\"txt-orig-meta\">" + (_0x53bd42.en ? _0x53bd42.en + " • " : "") + "#" + _0x53bd42.id + "</span>\n      </div>\n      <input type=\"text\" class=\"txt-edit-input\" value=\"" + _0x1f367c.replace(/"/g, "&quot;") + "\" />\n      <div class=\"txt-row-right\">\n        <span class=\"txt-len-pill " + (_0x2fba46 ? "warn" : "") + "\" title=\"אורך נוכחי מול מקורי\">" + _0x1f367c.length + "/" + _0x53bd42.orig_len + "</span>\n        <button type=\"button\" class=\"txt-reset-btn " + (_0x56cf2e ? "" : "hidden") + "\" title=\"שחזר למקור\">↺</button>\n      </div>\n    ";
    const _0x49fade = _0x4b6e73.querySelector(".txt-edit-input");
    const _0x43203a = _0x4b6e73.querySelector(".txt-len-pill");
    const _0x51b2f7 = _0x4b6e73.querySelector(".txt-reset-btn");
    const _0x1f3bd3 = _0x235380 => {
      if (_0x235380 === _0x53bd42.he) {
        delete STATE.textEditorDraft[_0x53bd42.id];
        _0x4b6e73.classList.remove("edited");
        _0x51b2f7.classList.add("hidden");
      } else {
        STATE.textEditorDraft[_0x53bd42.id] = _0x235380;
        _0x4b6e73.classList.add("edited");
        _0x51b2f7.classList.remove("hidden");
      }
      _0x43203a.textContent = _0x235380.length + "/" + _0x53bd42.orig_len;
      _0x43203a.classList.toggle("warn", _0x235380.length > _0x255482);
      updateTextEditorSummary();
    };
    _0x49fade.addEventListener("input", () => _0x1f3bd3(_0x49fade.value));
    _0x51b2f7.addEventListener("click", () => {
      _0x49fade.value = _0x53bd42.he;
      _0x1f3bd3(_0x53bd42.he);
      if (STATE.textEditorCat === "modified") {
        renderTextEditorList();
      }
    });
    _0x2ad49a.appendChild(_0x4b6e73);
  });
  _0x49906c.appendChild(_0x2ad49a);
  if (_0x997600.length > STATE.textEditorLimit) {
    _0xef5288.classList.remove("hidden");
    document.getElementById("btnTxtLoadMore").textContent = "טען עוד (" + (_0x997600.length - STATE.textEditorLimit) + " נותרו)...";
  } else {
    _0xef5288.classList.add("hidden");
  }
}
function renderWallpapers() {
  const _0x47d4dd = document.getElementById("wallpaperSwatches");
  const _0x29bfca = document.getElementById("wallpaperActiveTag");
  const _0x36fe95 = document.getElementById("btnPickCustomWallpaper");
  const _0x5a140d = document.getElementById("customWpBtnText");
  if (!_0x47d4dd || !STATE.initData) {
    return;
  }
  _0x47d4dd.innerHTML = "";
  (STATE.initData.wallpapers || []).forEach(_0x122a77 => {
    const _0x57d0bd = document.createElement("button");
    _0x57d0bd.type = "button";
    _0x57d0bd.className = "wp-swatch" + (STATE.wallpaperId === _0x122a77.id ? " active" : "");
    _0x57d0bd.title = _0x122a77.label;
    _0x57d0bd.style.backgroundImage = _0x122a77.preview_uri ? "url(\"" + _0x122a77.preview_uri + "\")" : _0x122a77.swatch;
    _0x57d0bd.innerHTML = "<span class=\"wp-swatch-label\">" + _0x122a77.label + "</span>";
    _0x57d0bd.addEventListener("click", () => {
      STATE.wallpaperId = _0x122a77.id;
      renderWallpapers();
      renderNokiaSimulator();
      appendLog("[WALLPAPER] Selected: " + _0x122a77.id);
    });
    _0x47d4dd.appendChild(_0x57d0bd);
  });
  if (STATE.customWallpaperUri) {
    const _0x538ffa = document.createElement("button");
    _0x538ffa.type = "button";
    _0x538ffa.className = "wp-swatch" + (STATE.wallpaperId === "custom" ? " active" : "");
    _0x538ffa.title = STATE.customWallpaperName || "תמונה אישית";
    _0x538ffa.style.backgroundImage = "url(\"" + STATE.customWallpaperUri + "\")";
    _0x538ffa.innerHTML = "<span class=\"wp-swatch-label\">אישי</span>";
    _0x538ffa.addEventListener("click", () => {
      STATE.wallpaperId = "custom";
      renderWallpapers();
      renderNokiaSimulator();
    });
    _0x47d4dd.appendChild(_0x538ffa);
  }
  const _0x5856c2 = getCurrentWallpaperMeta();
  if (_0x29bfca) {
    _0x29bfca.textContent = _0x5856c2.label;
  }
  if (_0x36fe95 && _0x5a140d) {
    const _0x7a9042 = STATE.wallpaperId === "custom" && !!STATE.customWallpaperUri;
    _0x36fe95.classList.toggle("has-custom", _0x7a9042);
    _0x5a140d.textContent = _0x7a9042 ? "החלף תמונה (" + STATE.customWallpaperName + ")" : "בחר תמונה מהמחשב...";
  }
}
function renderReadiness(_0x319a2b) {
  const _0x2a7ef5 = document.getElementById("btnDriverPill");
  const _0x33e2b8 = document.getElementById("driverPillText");
  const _0x587b07 = document.getElementById("driverSetupBanner");
  if (_0x319a2b.driver_installed) {
    _0x2a7ef5.className = "status-pill ready";
    _0x33e2b8.textContent = "דרייבר נוקיה מותקן ✓";
    _0x587b07.classList.add("hidden");
  } else {
    _0x2a7ef5.className = "status-pill missing";
    _0x33e2b8.textContent = "חסר דרייבר USB — לחץ להתקנה";
    _0x587b07.classList.remove("hidden");
  }
}
function renderModels() {
  const _0x5448b1 = document.getElementById("modelsGrid");
  const _0x567b40 = document.getElementById("taQuickPicks");
  _0x5448b1.innerHTML = "";
  _0x567b40.innerHTML = "";
  STATE.initData.models.forEach(_0x22dc0a => {
    const _0x36c654 = document.createElement("div");
    _0x36c654.className = "model-card interactive-surface" + (STATE.selectedModelId === _0x22dc0a.id ? " selected" : "");
    _0x36c654.innerHTML = "\n      <span class=\"model-badge\">" + _0x22dc0a.badge + "</span>\n      <div class=\"model-svg-box\">" + renderModelSvg(_0x22dc0a) + "</div>\n      <div class=\"model-name\">" + _0x22dc0a.hebrew_name + "</div>\n      <div class=\"model-ta\">" + _0x22dc0a.ta_codes.join(" / ") + "</div>\n      <div class=\"model-specs\">\n        <span class=\"spec-chip " + (_0x22dc0a.usb_type === "USB-C" ? "usbc" : "") + "\">" + _0x22dc0a.usb_type + "</span>\n        <span class=\"spec-chip " + (!_0x22dc0a.has_camera ? "nocam" : "") + "\">" + (_0x22dc0a.has_camera ? "עם מצלמה" : "ללא מצלמה") + "</span>\n      </div>\n    ";
    _0x36c654.addEventListener("click", () => selectModel(_0x22dc0a.id));
    _0x5448b1.appendChild(_0x36c654);
    const _0x54bcc0 = document.createElement("button");
    _0x54bcc0.type = "button";
    _0x54bcc0.className = "ta-pick-btn";
    _0x54bcc0.textContent = _0x22dc0a.ta_codes[0] + " → " + _0x22dc0a.hebrew_name;
    _0x54bcc0.addEventListener("click", () => {
      selectModel(_0x22dc0a.id);
      document.getElementById("helpAccordion").classList.remove("open");
    });
    _0x567b40.appendChild(_0x54bcc0);
  });
}
function selectModel(_0x2b4844) {
  const _0x31a465 = getSelectedModel();
  STATE.selectedModelId = _0x2b4844;
  STATE.simPage = 0;
  const _0x1157de = getSelectedModel();
  if (_0x31a465 && _0x1157de && _0x31a465.family !== _0x1157de.family) {
    STATE.textOverrides = {};
  }
  renderModels();
  document.getElementById("btnStep1Next").disabled = !_0x1157de;
  document.getElementById("step1Hint").innerHTML = _0x1157de ? "נבחר: <strong class=\"text-cyan\">" + _0x1157de.hebrew_name + "</strong> (" + _0x1157de.visual_hint + ")" : "בחר דגם כדי להמשיך לשלב הבא";
  applyPreset(STATE.selectedPreset, false);
  appendLog("[MODEL] Selected " + _0x1157de.name + " (" + _0x1157de.ta_codes.join("/") + ") | BootKey=" + _0x1157de.boot_key);
  try {
    window.dispatchEvent(new CustomEvent("nfs-model-changed"));
  } catch (_0x5e01c1) {}
}
function enforceRemoteFeatureLimits() {
  const _0xea1834 = STATE.remoteFeatures;
  if (!_0xea1834.allow_full_preset && STATE.selectedPreset === "full") {
    STATE.selectedPreset = "kosher";
    if (STATE.initData && STATE.initData.presets && STATE.initData.presets.kosher) {
      STATE.features = Object.assign({}, STATE.initData.presets.kosher.features);
    }
  }
  const _0x5ad4ed = _0xea1834.allow_full_preset && !STATE.isCustom && STATE.selectedPreset === "full";
  if (!_0xea1834.allow_custom_internet && !_0x5ad4ed) {
    RESTRICTED_INTERNET_KEYS.forEach(_0x318951 => {
      STATE.features[_0x318951] = false;
    });
  }
  if (!_0xea1834.allow_custom_games && !_0x5ad4ed) {
    RESTRICTED_GAMES_KEYS.forEach(_0x4438b8 => {
      STATE.features[_0x4438b8] = false;
    });
  }
  const _0x4c30da = document.getElementById("btnGoogleIcons");
  const _0x5721c0 = document.getElementById("googleIconsBtnLabel");
  const _0x4a9bc6 = document.getElementById("btnSamsungIcons");
  const _0x33be74 = document.getElementById("samsungIconsBtnLabel");
  const _0x1c45d1 = document.getElementById("iconThemeTag");
  const _0x5abe21 = document.querySelector("#iconThemeToggle .seg-btn[data-theme=\"original\"]");
  if (!_0xea1834.allow_google_icons) {
    STATE.iconPack = "original";
    [_0x4c30da, _0x4a9bc6].forEach(_0xd5c9a => {
      if (_0xd5c9a) {
        _0xd5c9a.disabled = true;
        _0xd5c9a.classList.add("locked-btn");
        _0xd5c9a.classList.remove("active");
      }
    });
    if (_0x33be74) {
      _0x33be74.textContent = "🔒 סמסונג";
    }
    if (_0x5721c0) {
      _0x5721c0.textContent = "🔒 גוגל";
    }
    if (_0x5abe21) {
      _0x5abe21.classList.add("active");
    }
    if (_0x1c45d1) {
      _0x1c45d1.textContent = "נוקיה מקורי";
    }
  } else {
    [_0x4c30da, _0x4a9bc6].forEach(_0x7bdd6b => {
      if (_0x7bdd6b) {
        _0x7bdd6b.disabled = false;
        _0x7bdd6b.classList.remove("locked-btn");
      }
    });
    if (_0x33be74) {
      _0x33be74.textContent = "סמסונג";
    }
    if (_0x5721c0) {
      _0x5721c0.textContent = "גוגל";
    }
    document.querySelectorAll("#iconThemeToggle .seg-btn").forEach(_0xc0ea2 => {
      _0xc0ea2.classList.toggle("active", _0xc0ea2.dataset.theme === STATE.iconPack);
    });
    if (_0x1c45d1) {
      _0x1c45d1.textContent = getIconPackLabel(STATE.iconPack);
    }
  }
  refreshIconPreviewStrip();
  const _0x588a0a = document.getElementById("btnToggleAdvanced");
  if (_0x588a0a) {
    _0x588a0a.classList.toggle("hidden", !_0xea1834.allow_full_preset);
  }
  const _0x5716ad = document.getElementById("btnSaveOnly");
  if (_0x5716ad) {
    _0x5716ad.classList.toggle("hidden", _0xea1834.allow_save_pac === false);
  }
  updateCustomToolsUI();
}
function applyRemoteFeatures(_0x29edaf) {
  STATE.remoteFeatures = {
    allow_full_preset: !!_0x29edaf && !!_0x29edaf.allow_full_preset,
    allow_custom_internet: !!_0x29edaf && !!_0x29edaf.allow_custom_internet,
    allow_custom_games: !!_0x29edaf && !!_0x29edaf.allow_custom_games,
    allow_google_icons: _0x29edaf && typeof _0x29edaf.allow_google_icons === "boolean" ? _0x29edaf.allow_google_icons : true,
    allow_save_pac: _0x29edaf && typeof _0x29edaf.allow_save_pac === "boolean" ? _0x29edaf.allow_save_pac : true
  };
  enforceRemoteFeatureLimits();
  if (STATE.initData && STATE.selectedModelId) {
    renderPresets();
    renderAdvancedToggles();
    updateNvLiveBadges();
    renderNokiaSimulator();
    if (STATE.currentStep === 3) {
      renderStep3();
    }
  }
}
function applyPreset(_0x5d0ecc, _0x1b5616 = true) {
  if (_0x5d0ecc === "full" && !STATE.remoteFeatures.allow_full_preset) {
    _0x5d0ecc = "kosher";
  }
  const _0x3a712a = getSelectedModel();
  const _0x247c2e = STATE.initData.presets[_0x5d0ecc].features;
  STATE.selectedPreset = _0x5d0ecc;
  if (_0x1b5616) {
    STATE.isCustom = false;
  }
  STATE.features = Object.assign({}, _0x247c2e);
  if (_0x3a712a) {
    if (!_0x3a712a.has_camera) {
      STATE.features.camera_gallery = false;
    }
    if (!_0x3a712a.has_cloud) {
      STATE.features.cloud_apps = false;
    }
    if (!_0x3a712a.has_zmanim) {
      STATE.features.zmanim = false;
    }
  }
  enforceRemoteFeatureLimits();
  renderPresets();
  renderAdvancedToggles();
  updateNvLiveBadges();
  renderNokiaSimulator();
}
function renderPresets() {
  const _0x5405b9 = document.getElementById("presetsGrid");
  const _0x4edd30 = getSelectedModel();
  _0x5405b9.innerHTML = "";
  const _0x3aa104 = {
    kosher: "<svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/></svg>",
    balanced: "<svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polygon points=\"13 2 3 14 12 14 11 22 21 10 12 10 13 2\"/></svg>",
    full: "<svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"2\" y1=\"12\" x2=\"22\" y2=\"12\"/><path d=\"M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z\"/></svg>",
    custom: "<svg viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"3\"></circle><path d=\"M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z\"></path></svg>"
  };
  const _0x270473 = {
    kosher: [{
      on: true,
      t: _0x4edd30 && _0x4edd30.has_zmanim ? "SMS, מוזיקה וזמני היום" : "SMS, מוזיקה וכלי עזר"
    }, {
      on: false,
      t: "ללא אינטרנט ומקש 0"
    }, {
      on: false,
      t: "ללא רדיו, קבצים ומשחקים"
    }],
    balanced: [{
      on: true,
      t: "רדיו FM, סייר קבצים וסנייק"
    }, {
      on: true,
      t: _0x4edd30 && _0x4edd30.has_camera ? "מצלמה, גלריה ווידאו" : "נגן מוזיקה ווידאו"
    }, {
      on: false,
      t: "ללא אינטרנט, ענן ופייסבוק"
    }],
    full: [{
      on: true,
      t: "דפדפן אינטרנט ומקש 0"
    }, {
      on: true,
      t: _0x4edd30 && _0x4edd30.has_cloud ? "ענן (Cloud) ופייסבוק" : "פייסבוק וזמני היום"
    }, {
      on: true,
      t: "רדיו, קבצים וכל המשחקים"
    }]
  };
  const _0x3699fc = !!STATE.remoteFeatures.allow_full_preset;
  const _0x21e465 = _0x3699fc ? ["kosher", "balanced", "full"] : ["kosher", "balanced"];
  _0x21e465.forEach(_0x5a64c1 => {
    const _0xd265bf = STATE.initData.presets[_0x5a64c1];
    const _0x96a30a = !STATE.isCustom && STATE.selectedPreset === _0x5a64c1;
    const _0x393ab1 = document.createElement("div");
    _0x393ab1.className = "preset-card interactive-surface" + (_0x96a30a ? " selected" : "");
    _0x393ab1.dataset.preset = _0x5a64c1;
    _0x393ab1.innerHTML = "\n      <div class=\"preset-top\">\n        <div class=\"preset-icon\">" + _0x3aa104[_0x5a64c1] + "</div>\n        <span class=\"preset-badge\">" + _0xd265bf.badge + "</span>\n      </div>\n      <div class=\"preset-title\">" + _0xd265bf.title + "</div>\n      <div class=\"preset-sub\">" + _0xd265bf.subtitle + "</div>\n      <ul class=\"preset-points\">\n        " + _0x270473[_0x5a64c1].map(_0xeba233 => "<li class=\"" + (_0xeba233.on ? "on" : "off") + "\"><span class=\"pt-dot " + (_0xeba233.on ? "on" : "off") + "\"></span><span>" + _0xeba233.t + "</span></li>").join("") + "\n      </ul>\n    ";
    _0x393ab1.addEventListener("click", () => applyPreset(_0x5a64c1, true));
    _0x5405b9.appendChild(_0x393ab1);
  });
  if (!_0x3699fc) {
    const _0x315314 = document.createElement("div");
    _0x315314.className = "preset-card custom-slot-card interactive-surface" + (STATE.isCustom ? " selected" : "");
    _0x315314.dataset.preset = "custom";
    _0x315314.innerHTML = "\n      <div class=\"preset-top\">\n        <div class=\"preset-icon\">" + _0x3aa104.custom + "</div>\n        <span class=\"preset-badge\">" + (STATE.isCustom ? "מותאם אישית ✓" : "NV + טקסטים") + "</span>\n      </div>\n      <div class=\"preset-title\">התאמה אישית</div>\n      <div class=\"preset-sub\">שליטה מלאה באפליקציות ובעריכת הטקסטים של המכשיר.</div>\n      <ul class=\"preset-points\">\n        <li class=\"on\"><span class=\"pt-dot on\"></span><span>בחירת יישומים + עריכת טקסטים</span></li>\n        <li class=\"" + (STATE.remoteFeatures.allow_custom_internet ? "on" : "off") + "\">\n          <span class=\"pt-dot " + (STATE.remoteFeatures.allow_custom_internet ? "on" : "off") + "\"></span>\n          <span>" + (STATE.remoteFeatures.allow_custom_internet ? "שליטה גם באינטרנט" : "ללא אינטרנט ופייסבוק") + "</span>\n        </li>\n      </ul>\n      <div class=\"custom-slot-cta\">פתח התאמה אישית ←</div>\n    ";
    _0x315314.addEventListener("click", () => openAdvancedModal());
    _0x5405b9.appendChild(_0x315314);
  }
}
function renderAdvancedToggles() {
  const _0x395b30 = document.getElementById("featureTogglesGrid");
  const _0x2ce3d4 = getSelectedModel();
  if (!_0x2ce3d4) {
    return;
  }
  _0x395b30.innerHTML = "";
  const _0x12859b = !!STATE.remoteFeatures.allow_custom_internet;
  const _0x113e3d = !!STATE.remoteFeatures.allow_custom_games;
  FEATURE_META.forEach(_0x37eafc => {
    if (_0x37eafc.only2024 && _0x2ce3d4.family !== "2024") {
      return;
    }
    if (_0x37eafc.only2020 && _0x2ce3d4.family !== "2020") {
      return;
    }
    const _0x123037 = _0x37eafc.needsCamera && !_0x2ce3d4.has_camera;
    const _0x18f406 = !_0x12859b && RESTRICTED_INTERNET_KEYS.has(_0x37eafc.key) || !_0x113e3d && RESTRICTED_GAMES_KEYS.has(_0x37eafc.key);
    const _0x281759 = _0x123037 || _0x18f406;
    if (_0x18f406) {
      STATE.features[_0x37eafc.key] = false;
    }
    const _0x1d2ccb = !_0x281759 && !!STATE.features[_0x37eafc.key];
    const _0x48ea6d = _0x123037 ? "לא קיים בדגם 215" : _0x18f406 ? "נעול מרחוק" : _0x37eafc.sub;
    const _0x94e419 = document.createElement("label");
    _0x94e419.className = "toggle-tile" + (_0x281759 ? " disabled" : "") + (_0x18f406 ? " remote-locked" : "");
    _0x94e419.innerHTML = "\n      <div>\n        <span class=\"toggle-tile-label\">" + (_0x18f406 ? "🔒 " : "") + _0x37eafc.label + "</span>\n        <span class=\"toggle-tile-sub\">" + _0x48ea6d + "</span>\n      </div>\n      <input type=\"checkbox\" data-feat=\"" + _0x37eafc.key + "\" " + (_0x1d2ccb ? "checked" : "") + " " + (_0x281759 ? "disabled" : "") + " />\n      <span class=\"switch-slider\"></span>\n    ";
    const _0x1fbbc8 = _0x94e419.querySelector("input");
    _0x1fbbc8.addEventListener("change", () => {
      if (_0x281759) {
        _0x1fbbc8.checked = false;
        return;
      }
      STATE.features[_0x37eafc.key] = _0x1fbbc8.checked;
      if (_0x37eafc.key === "browser_icon" && _0x1fbbc8.checked) {
        STATE.features.internet_zero = true;
      }
      STATE.isCustom = true;
      renderPresets();
      renderAdvancedToggles();
      updateNvLiveBadges();
      updateCustomToolsUI();
      renderNokiaSimulator();
    });
    _0x395b30.appendChild(_0x94e419);
  });
  const _0x14f5c8 = document.getElementById("radioShortcutWarn");
  if (_0x14f5c8) {
    _0x14f5c8.classList.toggle("hidden", !!STATE.features.radio || !STATE.features.shortcuts);
  }
}
function updateNvLiveBadges() {
  const _0x11b1fa = getSelectedModel();
  if (!_0x11b1fa) {
    return;
  }
  const _0x4af289 = STATE.features;
  const _0x45413e = !!_0x4af289.internet_zero || !!_0x4af289.browser_icon;
  const _0x41a430 = _0x45413e ? "0x00" : _0x11b1fa.family === "2024" ? "0x03" : "0x02";
  const _0x239af7 = _0x4af289.shortcuts ? "0x03" : _0x11b1fa.family === "2024" ? "0x01" : "0x09";
  const _0xa6de68 = document.getElementById("nvLiveBadges");
  _0xa6de68.innerHTML = "\n    <span class=\"nv-badge\">NV 646=" + _0x41a430 + "</span>\n    <span class=\"nv-badge\">NV 648=" + _0x239af7 + "</span>\n    <span class=\"nv-badge\">" + (STATE.isCustom ? "מצב: מותאם אישית" : "מסלול: " + STATE.initData.presets[STATE.selectedPreset].title) + "</span>\n  ";
}
function renderStep3() {
  const _0x2959d7 = getSelectedModel();
  if (!_0x2959d7) {
    return;
  }
  const _0x956d6a = STATE.isCustom ? "מותאם אישית" : STATE.initData.presets[STATE.selectedPreset].title;
  const _0x15c999 = getCurrentWallpaperMeta();
  const _0x1c6b84 = STATE.remoteFeatures.allow_google_icons ? STATE.iconPack : "original";
  const _0x594915 = STATE.isCustom ? Object.keys(STATE.textOverrides).length : 0;
  const _0x1e4b22 = STATE.isCustom ? Object.keys(STATE.customIcons).length : 0;
  const _0x411db3 = document.getElementById("flashSummaryStrip");
  _0x411db3.innerHTML = "\n    <div class=\"sum-chip\">דגם: <strong>" + _0x2959d7.hebrew_name + "</strong></div>\n    <div class=\"sum-chip\">גירסה: <strong>" + _0x956d6a + "</strong></div>\n    <div class=\"sum-chip\">סמלים: <strong>" + getIconPackLabel(_0x1c6b84) + (_0x1e4b22 > 0 ? " (+" + _0x1e4b22 + " אישיים)" : "") + "</strong></div>\n    <div class=\"sum-chip\">טפט: <strong>" + _0x15c999.label + "</strong></div>\n    " + (STATE.bootAnimMode !== "original" ? "<div class=\"sum-chip\">הדלקה: <strong>" + getBootAnimLabel() + "</strong></div>" : "") + "\n    " + (_0x594915 > 0 ? "<div class=\"sum-chip\">טקסטים: <strong>" + _0x594915 + " עריכות</strong></div>" : "") + "\n    <div class=\"sum-chip " + (STATE.preserveContacts ? "safe" : "") + "\">" + (STATE.preserveContacts ? "✓ אנשי הקשר יישמרו" : "⚠ איפוס נתוני משתמש") + "</div>\n  ";
  document.getElementById("bootKeySvgWrap").innerHTML = renderBootKeySvg(_0x2959d7.boot_key);
  document.getElementById("bootKeyTitle").textContent = "החזק את " + _0x2959d7.boot_key_label;
  document.getElementById("bootKeyDesc").innerHTML = _0x2959d7.boot_key_hint + " — <strong>אל תשחרר</strong> עד שהצריבה מתחילה.";
}
function goToStep(_0x320a47) {
  if ((_0x320a47 === 2 || _0x320a47 === 3) && !STATE.selectedModelId) {
    return;
  }
  if ((STATE.isFlashing || STATE.stuckGuardActive) && _0x320a47 !== 3) {
    return;
  }
  STATE.currentStep = _0x320a47;
  document.querySelectorAll(".wizard-step").forEach(_0x22ed82 => _0x22ed82.classList.remove("active"));
  document.getElementById("step" + _0x320a47).classList.add("active");
  document.querySelectorAll(".step-item").forEach(_0x9b16b9 => {
    const _0x11cdeb = Number(_0x9b16b9.dataset.step);
    _0x9b16b9.classList.toggle("active", _0x11cdeb === _0x320a47);
    _0x9b16b9.classList.toggle("done", _0x11cdeb < _0x320a47);
  });
  if (_0x320a47 === 2) {
    const _0x20abac = getSelectedModel();
    document.getElementById("step2ModelName").textContent = _0x20abac.hebrew_name;
    renderPresets();
    renderWallpapers();
    renderBootAnimControls();
    renderAdvancedToggles();
    updateNvLiveBadges();
    updateCustomToolsUI();
    renderNokiaSimulator();
  } else if (_0x320a47 === 3) {
    renderStep3();
  }
}
function stopStuckComGuard() {
  STATE.stuckGuardActive = false;
  if (STATE.stuckGuardTimer) {
    clearTimeout(STATE.stuckGuardTimer);
    STATE.stuckGuardTimer = null;
  }
  const _0x594c6a = document.getElementById("stuckComGuard");
  if (_0x594c6a) {
    _0x594c6a.classList.add("hidden");
  }
  const _0x1aabb3 = document.getElementById("flashIdleControls");
  if (_0x1aabb3 && !STATE.isFlashing) {
    _0x1aabb3.classList.remove("hidden");
  }
}
async function beginFlashWithStuckComGuard(_0x4568c8) {
  if (STATE.isFlashing || STATE.stuckGuardActive) {
    return;
  }
  const _0x5e8234 = getSelectedModel();
  if (!_0x5e8234) {
    return;
  }
  if (_0x4568c8) {
    await executeBuildOrFlash(true);
    return;
  }
  try {
    const _0x4c678d = await window.pywebview.api.get_connected_ports();
    if (_0x4c678d && _0x4c678d.length > 0) {
      const _0x4f7de4 = _0x4c678d[0].port || "COM";
      STATE.stuckGuardActive = true;
      const _0x469d91 = document.getElementById("stuckComGuard");
      const _0x53da39 = document.getElementById("stuckComTitle");
      document.getElementById("flashIdleControls").classList.add("hidden");
      document.getElementById("flashResultBox").classList.add("hidden");
      if (_0x53da39) {
        _0x53da39.textContent = "הטלפון עדיין מחובר (" + _0x4f7de4 + ") — נתק כדי להמשיך";
      }
      if (_0x469d91) {
        _0x469d91.classList.remove("hidden");
      }
      appendLog("[COM GUARD] Active port " + _0x4f7de4 + " detected before start — waiting for clean unplug...");
      const _0x5119f1 = async () => {
        if (!STATE.stuckGuardActive) {
          return;
        }
        try {
          const _0xf95abc = await window.pywebview.api.get_connected_ports();
          if (!_0xf95abc || _0xf95abc.length === 0) {
            appendLog("[COM GUARD] Port disconnected cleanly! Continuing automatically...");
            stopStuckComGuard();
            await executeBuildOrFlash(false);
            return;
          }
          if (_0x53da39) {
            _0x53da39.textContent = "הטלפון עדיין מחובר (" + (_0xf95abc[0].port || "COM") + ") — נתק כדי להמשיך";
          }
        } catch (_0xc0d527) {}
        STATE.stuckGuardTimer = setTimeout(_0x5119f1, 700);
      };
      STATE.stuckGuardTimer = setTimeout(_0x5119f1, 700);
      return;
    }
  } catch (_0x498285) {}
  await executeBuildOrFlash(false);
}
async function executeBuildOrFlash(_0x1a804c) {
  if (STATE.isFlashing) {
    return;
  }
  const _0x89b166 = getSelectedModel();
  if (!_0x89b166) {
    return;
  }
  STATE.isFlashing = true;
  document.getElementById("flashResultBox").classList.add("hidden");
  document.getElementById("btnCancelFlash").classList.remove("hidden");
  const _0x3cafb1 = STATE.remoteFeatures.allow_google_icons ? STATE.iconPack : "original";
  let _0x5e02source = "";
  try {
    const _0x5e02sel = document.getElementById("fwSourceSelect");
    if (_0x5e02sel && _0x5e02sel.selectedIndex >= 0) {
      const _0x5e02opt = _0x5e02sel.options[_0x5e02sel.selectedIndex];
      if (_0x5e02opt && _0x5e02opt.getAttribute("data-family") === _0x89b166.family) {
        _0x5e02source = _0x5e02sel.value;
      }
    }
  } catch (_0x5e02e) {}
  const _0x37c80a = await window.pywebview.api.start_build_and_flash({
    model_id: _0x89b166.id,
    source_id: _0x5e02source,
    features: STATE.features,
    is_custom: STATE.isCustom,
    icon_pack: _0x3cafb1,
    google_icons: _0x3cafb1 === "google",
    preserve_contacts: STATE.preserveContacts,
    save_copy_only: _0x1a804c,
    wallpaper_id: STATE.wallpaperId,
    custom_wallpaper_path: STATE.wallpaperId === "custom" ? STATE.customWallpaperPath : "",
    boot_anim_mode: STATE.bootAnimMode,
    custom_boot_anim_path: STATE.bootAnimMode === "custom" ? STATE.customBootAnimPath : "",
    custom_icons: STATE.isCustom ? STATE.customIcons : {},
    text_overrides: STATE.isCustom ? STATE.textOverrides : {}
  });
  if (!_0x37c80a.ok) {
    STATE.isFlashing = false;
    window.onBackendEvent("flash_event", {
      type: "state",
      state: "error",
      progress: 0,
      label: _0x37c80a.error
    });
  }
}
window.onBackendEvent = function (_0x1ab1a8, _0x9cb8d9) {
  if (_0x1ab1a8 === "remote_locked") {
    showGateLocked(_0x9cb8d9.message || "התוכנה ננעלה מרחוק לתחזוקה.");
    return;
  }
  if (_0x1ab1a8 === "remote_offline_expired") {
    showGateOfflineBlocked(_0x9cb8d9 && _0x9cb8d9.support_url, _0x9cb8d9 && _0x9cb8d9.support_text);
    return;
  }
  if (_0x1ab1a8 === "remote_features_updated") {
    applyRemoteFeatures(_0x9cb8d9.features);
    appendLog("[GATE] Remote permissions updated: " + JSON.stringify(_0x9cb8d9.features));
    return;
  }
  if (_0x1ab1a8 === "custom_icons_ready" || _0x1ab1a8 === "google_icons_ready") {
    if (_0x9cb8d9 && _0x9cb8d9.google) {
      STATE.googleSimIcons = Object.assign({}, STATE.googleSimIcons, _0x9cb8d9.google);
    } else if (_0x9cb8d9 && _0x9cb8d9.icons) {
      STATE.googleSimIcons = Object.assign({}, STATE.googleSimIcons, _0x9cb8d9.icons);
    }
    if (_0x9cb8d9 && _0x9cb8d9.samsung) {
      STATE.samsungSimIcons = Object.assign({}, STATE.samsungSimIcons, _0x9cb8d9.samsung);
    }
    refreshIconPreviewStrip();
    renderNokiaSimulator();
    return;
  }
  if (_0x1ab1a8 === "update_progress") {
    updateGateProgress(_0x9cb8d9.pct || 0, _0x9cb8d9.text || "מוריד עדכון...");
    return;
  }
  if (_0x1ab1a8 === "update_complete") {
    onGateUpdateComplete(!!_0x9cb8d9.ok, _0x9cb8d9.message || "");
    return;
  }
  if (_0x1ab1a8 !== "flash_event") {
    return;
  }
  if (_0x9cb8d9.type === "log") {
    appendLog(_0x9cb8d9.line);
    return;
  }
  if (_0x9cb8d9.type === "state") {
    const _0x3943ac = document.getElementById("flashActivePanel");
    const _0x53edd0 = document.getElementById("flashIdleControls");
    const _0xf5568e = document.getElementById("flashPulseRing");
    const _0x2605e3 = document.getElementById("flashStageLabel");
    const _0x2b687e = document.getElementById("flashSubLabel");
    const _0x14ba23 = document.getElementById("flashPct");
    const _0x2ac35b = document.getElementById("flashProgressBar");
    const _0x5e4a22 = document.getElementById("flashResultBox");
    const _0x1c3fe4 = document.getElementById("btnCancelFlash");
    _0x3943ac.classList.remove("hidden");
    _0x53edd0.classList.add("hidden");
    _0xf5568e.className = "pulse-ring";
    _0x2605e3.textContent = _0x9cb8d9.label || "";
    _0x14ba23.textContent = (_0x9cb8d9.progress || 0) + "%";
    _0x2ac35b.style.width = (_0x9cb8d9.progress || 0) + "%";
    if (_0x9cb8d9.state === "waiting_device") {
      const _0x3e3381 = getSelectedModel();
      _0x2b687e.textContent = "החזק עכשיו את " + (_0x3e3381 ? _0x3e3381.boot_key_label : "מקש החיבור") + " וחבר כבל USB להעברת נתונים.";
    } else if (_0x9cb8d9.state === "flashing" || _0x9cb8d9.state === "connected") {
      _0x2b687e.textContent = "צורב כעת — לא לנתק את הכבל עד 100%.";
    } else if (_0x9cb8d9.state === "building" || _0x9cb8d9.state === "loading_pac") {
      _0x2b687e.textContent = "בונה ומאמת קובץ גירסה מותאם אישית...";
    } else if (_0x9cb8d9.state === "success") {
      STATE.isFlashing = false;
      _0xf5568e.classList.add("success");
      _0x1c3fe4.classList.add("hidden");
      _0x2b687e.textContent = "הצריבה הושלמה בהצלחה! אפשר לנתק את הכבל.";
      const _0x10363c = [_0x9cb8d9.imei ? "IMEI: " + _0x9cb8d9.imei : "", _0x9cb8d9.port ? "פורט: " + _0x9cb8d9.port : "", _0x9cb8d9.elapsed ? "זמן: " + _0x9cb8d9.elapsed : ""].filter(Boolean).join(" • ");
      _0x5e4a22.className = "flash-result-box success";
      _0x5e4a22.innerHTML = "\n        <div class=\"success-head\">\n          <strong>הצריבה עברה בהצלחה!</strong>\n          " + (_0x10363c ? "<span class=\"success-meta\">" + _0x10363c + "</span>" : "") + "\n        </div>\n        <ul class=\"post-flash-checklist\">\n          <li><span class=\"chk-icon\">✓</span><span>ההדלקה הראשונה אחרי צריבה אורכת כ-20–30 שניות — זה תקין לגמרי.</span></li>\n          <li><span class=\"chk-icon\">✓</span><span>אם המכשיר לא נדלק לבד — נתק כבל, הוצא והחזר סוללה והדלק כרגיל.</span></li>\n          <li><span class=\"chk-icon\">✓</span><span>" + (STATE.preserveContacts ? "אנשי הקשר והנתונים שלך נשמרו והגירסה החדשה מוכנה לשימוש." : "הגירסה החדשה מוכנה לשימוש נקי מהתחלה.") + "</span></li>\n        </ul>\n      ";
      _0x5e4a22.classList.remove("hidden");
      _0x53edd0.classList.remove("hidden");
      setTimeout(() => _0x5e4a22.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
      }), 60);
    } else if (_0x9cb8d9.state === "saved_only") {
      STATE.isFlashing = false;
      _0xf5568e.classList.add("success");
      _0x1c3fe4.classList.add("hidden");
      _0x2b687e.textContent = "הקובץ מוכן לשימוש או לשיתוף.";
      _0x5e4a22.className = "flash-result-box success";
      _0x5e4a22.innerHTML = "<strong>נשמר בהצלחה!</strong><br/><code style=\"direction:ltr;display:inline-block\">" + _0x9cb8d9.saved_path + "</code>";
      _0x5e4a22.classList.remove("hidden");
      _0x53edd0.classList.remove("hidden");
    } else if (_0x9cb8d9.state === "error" || _0x9cb8d9.state === "cancelled") {
      STATE.isFlashing = false;
      _0xf5568e.classList.add("error");
      _0x1c3fe4.classList.add("hidden");
      _0x2b687e.textContent = "ניתן לנסות שוב בלחיצה על 'התחל צריבה עכשיו'.";
      _0x5e4a22.className = "flash-result-box error";
      _0x5e4a22.textContent = _0x9cb8d9.label;
      _0x5e4a22.classList.remove("hidden");
      _0x53edd0.classList.remove("hidden");
    }
  }
};
function refreshIconPreviewStrip() {
  const _0x5496fb = document.getElementById("googlePreviewStrip");
  if (!_0x5496fb) {
    return;
  }
  const _0x6f73a2 = ["call_log", "contacts", "sms", "camera", "gallery", "music", "settings"];
  const _0x30929d = STATE.remoteFeatures.allow_google_icons ? STATE.iconPack : "original";
  const _0x2d3bbd = _0x30929d === "samsung" ? STATE.samsungSimIcons : _0x30929d === "google" ? STATE.googleSimIcons : STATE.nokiaSimIcons;
  _0x5496fb.innerHTML = "";
  _0x6f73a2.forEach(_0x1afe03 => {
    const _0x58b1a4 = _0x2d3bbd[_0x1afe03] || STATE.nokiaSimIcons[_0x1afe03];
    if (!_0x58b1a4) {
      return;
    }
    const _0x41ae25 = document.createElement("img");
    _0x41ae25.src = _0x58b1a4;
    _0x5496fb.appendChild(_0x41ae25);
  });
  _0x5496fb.classList.remove("dimmed");
}
async function pollPortsLoop() {
  try {
    if (window.pywebview && window.pywebview.api && STATE.currentStep === 3 && !STATE.isFlashing && !STATE.stuckGuardActive) {
      const _0x31fc7d = await window.pywebview.api.get_connected_ports();
      const _0x3063b4 = document.getElementById("livePortBadge");
      const _0x418ef2 = document.getElementById("livePortText");
      if (_0x31fc7d && _0x31fc7d.length > 0) {
        _0x3063b4.classList.add("connected");
        _0x418ef2.textContent = "זוהה חיבור: " + _0x31fc7d[0].port + " (SPRD Diag)";
      } else {
        _0x3063b4.classList.remove("connected");
        _0x418ef2.textContent = "ממתין לחיבור USB...";
      }
    }
  } catch (_0x1581d3) {}
  setTimeout(pollPortsLoop, 1800);
}
let ACTIVE_UPDATE_INFO = null;
function setGateVisible(_0xeab86b) {
  const _0x56f2b7 = document.getElementById("remoteGateOverlay");
  if (_0x56f2b7) {
    _0x56f2b7.classList.toggle("hidden", !_0xeab86b);
  }
}
const DEFAULT_FORUM_SUPPORT_URL = "https://mitmachim.top/topic/104286/";
const DEFAULT_OFFLINE_SUPPORT_TEXT = "במידה ואתם מחוברים לרשת ובכל זאת התוכנה לא נפתחת לכם יש להיכנס לקישור הזה לפרטים.";
function setGateSupportNote(_0x12c8b9, _0x4d2e02 = DEFAULT_FORUM_SUPPORT_URL, _0x16c2c1 = "") {
  const _0x25a4f3 = document.getElementById("gateSupportNote");
  if (!_0x25a4f3) {
    return;
  }
  _0x25a4f3.classList.toggle("hidden", !_0x12c8b9);
  if (!_0x12c8b9) {
    return;
  }
  const _0x19623c = String(_0x4d2e02 || DEFAULT_FORUM_SUPPORT_URL).trim();
  const _0x52c24a = String(_0x16c2c1 || DEFAULT_OFFLINE_SUPPORT_TEXT).trim();
  _0x25a4f3.innerHTML = "";
  const _0x1826f2 = _0x3d0f8c => {
    const _0x4b205f = document.createElement("a");
    _0x4b205f.href = "#";
    _0x4b205f.id = "gateSupportLink";
    _0x4b205f.textContent = _0x3d0f8c;
    _0x4b205f.onclick = _0x500a27 => {
      _0x500a27.preventDefault();
      if (window.pywebview && window.pywebview.api && window.pywebview.api.open_external_url) {
        window.pywebview.api.open_external_url(_0x19623c);
      }
    };
    return _0x4b205f;
  };
  const _0x2d85a2 = "לקישור הזה";
  const _0x51c556 = _0x52c24a.indexOf(_0x2d85a2);
  if (_0x51c556 >= 0) {
    _0x25a4f3.appendChild(document.createTextNode(_0x52c24a.slice(0, _0x51c556)));
    _0x25a4f3.appendChild(_0x1826f2(_0x2d85a2));
    _0x25a4f3.appendChild(document.createTextNode(_0x52c24a.slice(_0x51c556 + _0x2d85a2.length)));
  } else {
    _0x25a4f3.appendChild(document.createTextNode(_0x52c24a + " "));
    _0x25a4f3.appendChild(_0x1826f2("לפרטים נוספים"));
  }
}
function showGateChecking() {
  setGateVisible(true);
  const _0x1e9c92 = document.getElementById("gateIconWrap");
  _0x1e9c92.className = "gate-icon checking";
  _0x1e9c92.innerHTML = "<div class=\"gate-spinner\"></div>";
  document.getElementById("gateTitle").textContent = "בודק חיבור ועדכונים...";
  document.getElementById("gateMessage").textContent = "מאמת את תקינות הגרסה מול השרת, רגע אחד...";
  document.getElementById("gateUpdateMeta").classList.add("hidden");
  document.getElementById("gateProgressWrap").classList.add("hidden");
  document.getElementById("gateActions").classList.add("hidden");
  setGateSupportNote(false);
}
function showGateOfflineBlocked(_0x317aeb, _0x15044d) {
  setGateVisible(true);
  const _0x4da052 = document.getElementById("gateIconWrap");
  _0x4da052.className = "gate-icon offline";
  _0x4da052.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"30\" height=\"30\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"1\" y1=\"1\" x2=\"23\" y2=\"23\"></line><path d=\"M16.72 11.06A10.94 10.94 0 0 1 19 12.55\"></path><path d=\"M5 12.55a10.94 10.94 0 0 1 5.17-2.39\"></path><path d=\"M10.71 5.05A16 16 0 0 1 22.58 9\"></path><path d=\"M1.42 9a15.91 15.91 0 0 1 4.7-2.88\"></path><path d=\"M8.53 16.11a6 6 0 0 1 6.95 0\"></path><line x1=\"12\" y1=\"20\" x2=\"12.01\" y2=\"20\"></line></svg>";
  document.getElementById("gateTitle").textContent = "נדרש חיבור לאינטרנט";
  document.getElementById("gateMessage").textContent = "להפעלת התוכנה ולאימות הגירסה מול השרת חובה חיבור פעיל לאינטרנט. יש לוודא שהמחשב מחובר לרשת ולנסות שוב.";
  document.getElementById("gateUpdateMeta").classList.add("hidden");
  document.getElementById("gateProgressWrap").classList.add("hidden");
  const _0x38327e = document.getElementById("gateActions");
  const _0x38be45 = document.getElementById("btnGatePrimary");
  const _0x158b76 = document.getElementById("btnGateSecondary");
  _0x38327e.classList.remove("hidden");
  _0x38be45.disabled = false;
  _0x38be45.textContent = "נסה להתחבר שוב";
  _0x38be45.onclick = () => runRemoteGateCheck();
  _0x158b76.classList.remove("hidden");
  _0x158b76.textContent = "סגור תוכנה";
  _0x158b76.onclick = () => window.pywebview.api.close_window();
  setGateSupportNote(true, _0x317aeb || DEFAULT_FORUM_SUPPORT_URL, _0x15044d || DEFAULT_OFFLINE_SUPPORT_TEXT);
}
function showGateLocked(_0x42d3ab) {
  setGateVisible(true);
  const _0x563f9d = document.getElementById("gateIconWrap");
  _0x563f9d.className = "gate-icon locked";
  _0x563f9d.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"30\" height=\"30\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\" ry=\"2\"></rect><path d=\"M7 11V7a5 5 0 0110 0v4\"></path></svg>";
  document.getElementById("gateTitle").textContent = "התוכנה אינה זמינה כרגע";
  document.getElementById("gateMessage").innerHTML = _0x42d3ab || "התוכנה נעולה זמנית לתחזוקה. נסה שוב מאוחר יותר.";
  document.getElementById("gateUpdateMeta").classList.add("hidden");
  document.getElementById("gateProgressWrap").classList.add("hidden");
  setGateSupportNote(false);
  const _0x3e36d8 = document.getElementById("gateActions");
  const _0x1ef56f = document.getElementById("btnGatePrimary");
  const _0x9ff33d = document.getElementById("btnGateSecondary");
  _0x3e36d8.classList.remove("hidden");
  _0x1ef56f.disabled = false;
  _0x1ef56f.textContent = "בדוק שוב";
  _0x1ef56f.onclick = () => runRemoteGateCheck();
  _0x9ff33d.classList.remove("hidden");
  _0x9ff33d.textContent = "סגור תוכנה";
  _0x9ff33d.onclick = () => window.pywebview.api.close_window();
}
function showGateMandatoryUpdate(_0x151334) {
  ACTIVE_UPDATE_INFO = _0x151334;
  setGateVisible(true);
  setGateSupportNote(false);
  const _0x2ad1a1 = document.getElementById("gateIconWrap");
  _0x2ad1a1.className = "gate-icon update";
  _0x2ad1a1.innerHTML = "<svg viewBox=\"0 0 24 24\" width=\"30\" height=\"30\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4\"></path><polyline points=\"7 10 12 15 17 10\"></polyline><line x1=\"12\" y1=\"15\" x2=\"12\" y2=\"3\"></line></svg>";
  document.getElementById("gateTitle").textContent = "חובה לעדכן לגרסה v" + _0x151334.latest_version;
  document.getElementById("gateMessage").textContent = _0x151334.notes || "גרסה חדשה ומשופרת זמינה כעת. יש להשלים את העדכון כדי להמשיך.";
  const _0x57116e = document.getElementById("gateUpdateMeta");
  const _0x3aad63 = _0x151334.exe_size ? " • " + (_0x151334.exe_size / 1048576).toFixed(1) + " MB" : "";
  _0x57116e.textContent = "גרסה מותקנת: v" + _0x151334.current_version + " ← גרסה חדשה: v" + _0x151334.latest_version + _0x3aad63;
  _0x57116e.classList.remove("hidden");
  const _0x36acfa = document.getElementById("gateActions");
  const _0x2cd45c = document.getElementById("btnGatePrimary");
  const _0x6c6568 = document.getElementById("btnGateSecondary");
  _0x36acfa.classList.remove("hidden");
  _0x2cd45c.disabled = false;
  _0x2cd45c.textContent = "הורד והתקן עדכון אוטומטית";
  _0x2cd45c.onclick = () => startAutoUpdateFlow(_0x151334);
  _0x6c6568.classList.remove("hidden");
  _0x6c6568.textContent = "סגור תוכנה";
  _0x6c6568.onclick = () => window.pywebview.api.close_window();
  if (_0x151334.auto_install) {
    startAutoUpdateFlow(_0x151334);
  }
}
function startAutoUpdateFlow(_0x298cb5) {
  ACTIVE_UPDATE_INFO = _0x298cb5;
  setGateVisible(true);
  document.getElementById("gateProgressWrap").classList.remove("hidden");
  updateGateProgress(2, "מתחיל הורדת עדכון...");
  const _0x175cd2 = document.getElementById("btnGatePrimary");
  _0x175cd2.disabled = true;
  _0x175cd2.textContent = "מוריד ומתקין עדכון...";
  window.pywebview.api.start_auto_update(_0x298cb5);
}
function updateGateProgress(_0x269895, _0xa32792) {
  document.getElementById("gateProgressWrap").classList.remove("hidden");
  document.getElementById("gateProgressFill").style.width = _0x269895 + "%";
  document.getElementById("gateProgressPct").textContent = _0x269895 + "%";
  document.getElementById("gateProgressText").textContent = _0xa32792;
}
function onGateUpdateComplete(_0x305aaf, _0x3580eb) {
  const _0x18970f = document.getElementById("btnGatePrimary");
  const _0x19c84a = document.getElementById("btnGateSecondary");
  document.getElementById("gateProgressText").textContent = _0x3580eb;
  if (_0x305aaf) {
    document.getElementById("gateProgressFill").style.width = "100%";
    document.getElementById("gateProgressPct").textContent = "100%";
  } else {
    _0x18970f.disabled = false;
    _0x18970f.textContent = "נסה להוריד שוב";
    _0x18970f.onclick = () => startAutoUpdateFlow(ACTIVE_UPDATE_INFO);
    if (ACTIVE_UPDATE_INFO && ACTIVE_UPDATE_INFO.page_url) {
      _0x19c84a.classList.remove("hidden");
      _0x19c84a.textContent = "הורד ידנית מהאתר";
      _0x19c84a.onclick = () => window.pywebview.api.open_external_url(ACTIVE_UPDATE_INFO.page_url);
    }
  }
}
async function runRemoteGateCheck() {
  showGateChecking();
  try {
    const _0x576b04 = await window.pywebview.api.check_remote_gate();
    applyRemoteFeatures(_0x576b04 && !_0x576b04.offline ? _0x576b04.features : null);
    if (_0x576b04 && _0x576b04.update && _0x576b04.update.portfolio_url) {
      setPortfolioLink(_0x576b04.update.portfolio_url);
    }
    if (_0x576b04 && _0x576b04.gate === "open") {
      setGateVisible(false);
      appendLog("[GATE] Remote lease verified OK — flags=" + JSON.stringify(STATE.remoteFeatures));
      if (_0x576b04.update && _0x576b04.update.update_available && !_0x576b04.update.mandatory) {
        ACTIVE_UPDATE_INFO = _0x576b04.update;
        const _0x197963 = document.getElementById("optionalUpdateBanner");
        document.getElementById("optUpdateTitle").textContent = "גרסה חדשה v" + _0x576b04.update.latest_version + " זמינה להורדה!";
        document.getElementById("optUpdateNotes").textContent = _0x576b04.update.notes || "";
        _0x197963.classList.remove("hidden");
      }
      return;
    }
    if (!_0x576b04 || _0x576b04.gate === "offline_blocked") {
      appendLog("[GATE] Offline / server unreachable — access locked until online verification.");
      showGateOfflineBlocked(_0x576b04 && _0x576b04.support_url, _0x576b04 && _0x576b04.support_text);
      return;
    }
    if (_0x576b04.gate === "locked") {
      appendLog("[GATE] Remote lock active.");
      showGateLocked(_0x576b04.lock_message);
      return;
    }
    if (_0x576b04.gate === "mandatory_update") {
      appendLog("[GATE] Mandatory update required -> v" + _0x576b04.update.latest_version);
      showGateMandatoryUpdate(_0x576b04.update);
    }
  } catch (_0x4d4ccd) {
    applyRemoteFeatures(null);
    appendLog("[GATE] Verification failed (" + _0x4d4ccd + ") — locked.");
    showGateOfflineBlocked(DEFAULT_FORUM_SUPPORT_URL);
  }
}
function setPortfolioLink(_0x4a0743) {
  const _0x59313a = String(_0x4a0743 || "").trim();
  const _0x2201d9 = document.getElementById("portfolioBar");
  const _0x27a9a1 = document.getElementById("portfolioLink");
  if (!_0x2201d9 || !_0x27a9a1) {
    return;
  }
  if (!_0x59313a) {
    _0x2201d9.classList.add("hidden");
    return;
  }
  _0x2201d9.classList.remove("hidden");
  _0x27a9a1.dataset.url = _0x59313a;
  _0x27a9a1.textContent = _0x59313a.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}
function applyTheme(_0x506d5f) {
  const _0x3807f5 = _0x506d5f === "light";
  document.body.classList.toggle("light-theme", _0x3807f5);
  try {
    localStorage.setItem("nfs_theme", _0x3807f5 ? "light" : "dark");
  } catch (_0x220a72) {}
  const _0x3854f0 = document.getElementById("iconTheme");
  if (_0x3854f0) {
    _0x3854f0.innerHTML = _0x3807f5 ? "<path d=\"M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z\"></path>" : "<circle cx=\"12\" cy=\"12\" r=\"4.5\"></circle><line x1=\"12\" y1=\"2\" x2=\"12\" y2=\"4.5\"></line><line x1=\"12\" y1=\"19.5\" x2=\"12\" y2=\"22\"></line><line x1=\"4.22\" y1=\"4.22\" x2=\"6\" y2=\"6\"></line><line x1=\"18\" y1=\"18\" x2=\"19.78\" y2=\"19.78\"></line><line x1=\"2\" y1=\"12\" x2=\"4.5\" y2=\"12\"></line><line x1=\"19.5\" y1=\"12\" x2=\"22\" y2=\"12\"></line><line x1=\"4.22\" y1=\"19.78\" x2=\"6\" y2=\"18\"></line><line x1=\"18\" y1=\"6\" x2=\"19.78\" y2=\"4.22\"></line>";
  }
}
function openAdvancedModal() {
  const _0x56d739 = document.getElementById("advancedModal");
  if (!_0x56d739) {
    return;
  }
  STATE.isCustom = true;
  enforceRemoteFeatureLimits();
  renderPresets();
  renderAdvancedToggles();
  updateNvLiveBadges();
  updateCustomToolsUI();
  _0x56d739.classList.remove("hidden");
}
async function bootstrap() {
  initMouseEffects();
  const _0x44e885 = await window.pywebview.api.get_init_data();
  STATE.initData = _0x44e885;
  STATE.nokiaSimIcons = Object.assign({}, _0x44e885.nokia_sim_icons || {});
  STATE.samsungSimIcons = Object.assign({}, _0x44e885.samsung_sim_icons || {});
  STATE.googleSimIcons = Object.assign({}, _0x44e885.google_sim_icons || {});
  STATE.bootAnimCleanUri = _0x44e885.boot_anim_clean_uri || "";
  renderReadiness(_0x44e885.readiness);
  renderModels();
  renderWallpapers();
  renderBootAnimControls();
  refreshIconPreviewStrip();
  const _0x1ac057 = document.getElementById("compatCheckInput");
  if (_0x1ac057) {
    _0x1ac057.addEventListener("input", _0x144ce4 => evaluateCompatibilityQuery(_0x144ce4.target.value));
  }
  const _0x46092a = document.getElementById("btnCompatClear");
  if (_0x46092a) {
    _0x46092a.addEventListener("click", () => {
      if (_0x1ac057) {
        _0x1ac057.value = "";
      }
      evaluateCompatibilityQuery("");
      if (_0x1ac057) {
        _0x1ac057.focus();
      }
    });
  }
  document.getElementById("btnOptUpdateNow").addEventListener("click", () => {
    if (ACTIVE_UPDATE_INFO) {
      showGateMandatoryUpdate(Object.assign({}, ACTIVE_UPDATE_INFO, {
        auto_install: true
      }));
    }
  });
  document.getElementById("btnOptUpdateDismiss").addEventListener("click", () => {
    document.getElementById("optionalUpdateBanner").classList.add("hidden");
  });
  const _0x37f50e = (() => {
    try {
      return localStorage.getItem("nfs_theme") || "dark";
    } catch (_0x157d8f) {
      return "dark";
    }
  })();
  applyTheme(_0x37f50e);
  document.getElementById("btnThemeToggle").addEventListener("click", () => {
    applyTheme(document.body.classList.contains("light-theme") ? "dark" : "light");
  });
  setPortfolioLink("https://yoredtube.duckdns.org/");
  document.getElementById("portfolioLink").addEventListener("click", _0x369980 => {
    _0x369980.preventDefault();
    _0x369980.stopPropagation();
    const _0x1569ca = _0x369980.currentTarget.dataset.url || "https://yoredtube.duckdns.org/";
    if (window.pywebview && window.pywebview.api && window.pywebview.api.open_external_url) {
      window.pywebview.api.open_external_url(_0x1569ca);
    }
  });
  document.getElementById("btnMinimize").addEventListener("click", () => window.pywebview.api.minimize_window());
  const _0x5237d9 = async () => {
    const _0x2b07ac = await window.pywebview.api.toggle_maximize();
    const _0x576677 = document.getElementById("iconMaximize");
    if (_0x576677 && _0x2b07ac) {
      _0x576677.innerHTML = _0x2b07ac.maximized ? "<rect x=\"6\" y=\"7\" width=\"12\" height=\"12\" rx=\"1.8\"></rect><path d=\"M9 7V5a1.8 1.8 0 011.8-1.8H19A1.8 1.8 0 0120.8 5v8.2A1.8 1.8 0 0119 15h-2\"></path>" : "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"></rect>";
    }
  };
  document.getElementById("btnMaximize").addEventListener("click", _0x5237d9);
  document.querySelector(".titlebar").addEventListener("dblclick", _0x1b532e => {
    if (!_0x1b532e.target.closest("button")) {
      _0x5237d9();
    }
  });
  document.getElementById("btnClose").addEventListener("click", () => window.pywebview.api.close_window());
  document.getElementById("btnTerminalToggle").addEventListener("click", () => {
    document.getElementById("terminalDrawer").classList.toggle("hidden");
  });
  document.getElementById("btnCloseTerm").addEventListener("click", () => {
    document.getElementById("terminalDrawer").classList.add("hidden");
  });
  document.getElementById("btnClearLog").addEventListener("click", () => {
    document.getElementById("terminalOutput").textContent = "[CLEARED]";
  });
  let _0x388e8f = false;
  const _0x4a4d39 = async () => {
    if (_0x388e8f) {
      return;
    }
    _0x388e8f = true;
    const _0x59119e = document.getElementById("btnInstallDriver");
    const _0x44c64a = document.getElementById("driverBannerMsg");
    const _0x55e24e = document.getElementById("btnDriverPill");
    const _0x2fdcca = document.getElementById("driverPillText");
    if (_0x59119e) {
      _0x59119e.disabled = true;
      _0x59119e.textContent = "מתקין דרייבר...";
    }
    if (_0x55e24e) {
      _0x55e24e.disabled = true;
    }
    if (_0x2fdcca) {
      _0x2fdcca.textContent = "מתקין דרייבר USB...";
    }
    appendLog("[DRIVER] Requesting UAC installation for sprdvcom.inf...");
    try {
      const _0x50690b = await window.pywebview.api.install_driver();
      if (_0x44c64a) {
        _0x44c64a.textContent = _0x50690b.message;
      }
      appendLog("[DRIVER] " + _0x50690b.message);
      const _0x2019bb = await window.pywebview.api.check_readiness();
      renderReadiness(_0x2019bb);
    } catch (_0x418dba) {
      appendLog("[DRIVER ERROR] " + _0x418dba);
    } finally {
      _0x388e8f = false;
      if (_0x59119e) {
        _0x59119e.disabled = false;
        _0x59119e.textContent = "התקן דרייבר עכשיו";
      }
      if (_0x55e24e) {
        _0x55e24e.disabled = false;
      }
    }
  };
  document.getElementById("btnInstallDriver").addEventListener("click", _0x4a4d39);
  document.getElementById("btnDriverPill").addEventListener("click", async () => {
    const _0x39a82d = document.getElementById("remoteGateOverlay");
    if (_0x39a82d && !_0x39a82d.classList.contains("hidden")) {
      return;
    }
    const _0x59474c = await window.pywebview.api.check_readiness();
    renderReadiness(_0x59474c);
    if (!_0x59474c.driver_installed) {
      document.getElementById("driverSetupBanner").classList.remove("hidden");
      await _0x4a4d39();
    }
  });
  document.getElementById("btnRecheckDriver").addEventListener("click", async () => {
    const _0x347e3e = await window.pywebview.api.check_readiness();
    renderReadiness(_0x347e3e);
  });
  document.getElementById("btnToggleHelp").addEventListener("click", () => {
    const _0x221671 = document.getElementById("helpAccordion");
    const _0xeb6896 = !_0x221671.classList.contains("open");
    _0x221671.classList.toggle("open");
    if (_0xeb6896) {
      setTimeout(() => _0x221671.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
      }), 60);
    }
  });
  document.querySelectorAll(".step-item").forEach(_0x19137a => {
    _0x19137a.addEventListener("click", () => goToStep(Number(_0x19137a.dataset.step)));
  });
  document.getElementById("btnStep1Next").addEventListener("click", () => goToStep(2));
  document.getElementById("btnStep2Back").addEventListener("click", () => goToStep(1));
  document.getElementById("btnStep2Next").addEventListener("click", () => goToStep(3));
  document.getElementById("btnStep3Back").addEventListener("click", () => goToStep(2));
  document.getElementById("btnSimPrev").addEventListener("click", () => {
    if (STATE.simPage > 0) {
      STATE.simPage--;
      renderNokiaSimulator();
    }
  });
  document.getElementById("btnSimNext").addEventListener("click", () => {
    STATE.simPage++;
    renderNokiaSimulator();
  });
  document.getElementById("btnPickCustomWallpaper").addEventListener("click", async () => {
    if (!window.pywebview || !window.pywebview.api || !window.pywebview.api.select_custom_wallpaper) {
      return;
    }
    const _0x59efd7 = await window.pywebview.api.select_custom_wallpaper();
    if (_0x59efd7 && _0x59efd7.ok) {
      STATE.wallpaperId = "custom";
      STATE.customWallpaperPath = _0x59efd7.path;
      STATE.customWallpaperName = _0x59efd7.name;
      STATE.customWallpaperUri = _0x59efd7.preview_uri;
      renderWallpapers();
      renderNokiaSimulator();
      appendLog("[WALLPAPER] Custom photo loaded: " + _0x59efd7.name);
    } else if (_0x59efd7 && _0x59efd7.error) {
      appendLog("[WALLPAPER ERROR] " + _0x59efd7.error);
    }
  });
  document.querySelectorAll("#iconThemeToggle .seg-btn").forEach(_0x1e6af9 => {
    _0x1e6af9.addEventListener("click", () => {
      if (_0x1e6af9.disabled) {
        return;
      }
      const _0x505f87 = _0x1e6af9.dataset.theme;
      if ((_0x505f87 === "google" || _0x505f87 === "samsung") && !STATE.remoteFeatures.allow_google_icons) {
        return;
      }
      document.querySelectorAll("#iconThemeToggle .seg-btn").forEach(_0x10ba2c => _0x10ba2c.classList.remove("active"));
      _0x1e6af9.classList.add("active");
      STATE.iconPack = _0x505f87;
      const _0xdf4b61 = document.getElementById("iconThemeTag");
      if (_0xdf4b61) {
        _0xdf4b61.textContent = getIconPackLabel(_0x505f87);
      }
      refreshIconPreviewStrip();
      renderNokiaSimulator();
      appendLog("[ICONS] Icon pack switched to: " + getIconPackLabel(_0x505f87));
    });
  });
  document.querySelectorAll("#bootAnimToggle .seg-btn").forEach(_0x23c74c => {
    _0x23c74c.addEventListener("click", async () => {
      const _0x3db274 = _0x23c74c.dataset.anim;
      if (_0x3db274 === "custom") {
        if (!window.pywebview || !window.pywebview.api || !window.pywebview.api.select_custom_boot_anim) {
          return;
        }
        const _0x4e3d28 = await window.pywebview.api.select_custom_boot_anim();
        if (_0x4e3d28 && _0x4e3d28.ok) {
          STATE.bootAnimMode = "custom";
          STATE.customBootAnimPath = _0x4e3d28.path;
          STATE.customBootAnimName = _0x4e3d28.name;
          STATE.customBootAnimUri = _0x4e3d28.preview_uri;
          renderBootAnimControls();
          appendLog("[BOOT ANIM] Custom GIF/image loaded: " + _0x4e3d28.name + " (" + _0x4e3d28.frames + " frame(s))");
        } else if (_0x4e3d28 && _0x4e3d28.error) {
          appendLog("[BOOT ANIM ERROR] " + _0x4e3d28.error);
        }
        return;
      }
      STATE.bootAnimMode = _0x3db274;
      renderBootAnimControls();
      appendLog("[BOOT ANIM] Mode switched to: " + getBootAnimLabel());
    });
  });
  const _0x296640 = document.getElementById("advancedModal");
  const _0x6f7ccf = document.getElementById("textEditorModal");
  const _0x3df42c = document.getElementById("customIconsModal");
  const _0x53b56c = () => _0x296640.classList.add("hidden");
  const _0x45f93a = () => _0x6f7ccf.classList.add("hidden");
  const _0xcd2888 = () => _0x3df42c.classList.add("hidden");
  document.getElementById("btnToggleAdvanced").addEventListener("click", openAdvancedModal);
  document.getElementById("btnCloseAdvModal").addEventListener("click", _0x53b56c);
  document.getElementById("btnApplyAdvModal").addEventListener("click", _0x53b56c);
  document.getElementById("btnDisableShortcutsQuick").addEventListener("click", () => {
    STATE.features.shortcuts = false;
    STATE.isCustom = true;
    renderPresets();
    renderAdvancedToggles();
    updateNvLiveBadges();
    updateCustomToolsUI();
    renderNokiaSimulator();
  });
  document.getElementById("btnResetPreset").addEventListener("click", () => {
    STATE.textOverrides = {};
    STATE.customIcons = {};
    applyPreset(STATE.selectedPreset, true);
  });
  document.getElementById("btnAdvOpenTextEditor").addEventListener("click", () => {
    _0x53b56c();
    openTextEditorModal();
  });
  document.getElementById("btnAdvOpenCustomIcons").addEventListener("click", () => {
    _0x53b56c();
    openCustomIconsModal();
  });
  document.getElementById("btnOpenTextEditor").addEventListener("click", openTextEditorModal);
  document.getElementById("btnOpenCustomIcons").addEventListener("click", openCustomIconsModal);
  document.getElementById("btnCloseCustomIconsModal").addEventListener("click", _0xcd2888);
  document.getElementById("btnDoneCustomIcons").addEventListener("click", _0xcd2888);
  document.getElementById("btnResetAllCustomIcons").addEventListener("click", () => {
    STATE.customIcons = {};
    renderCustomIconsModal();
    updateCustomToolsUI();
    renderNokiaSimulator();
  });
  document.getElementById("btnCloseTextModal").addEventListener("click", _0x45f93a);
  document.getElementById("btnSaveTexts").addEventListener("click", () => {
    STATE.textOverrides = Object.assign({}, STATE.textEditorDraft);
    updateCustomToolsUI();
    renderNokiaSimulator();
    appendLog("[TEXTS] Saved " + Object.keys(STATE.textOverrides).length + " custom MMIRes text edit(s).");
    _0x45f93a();
  });
  document.getElementById("btnResetAllTexts").addEventListener("click", () => {
    STATE.textEditorDraft = {};
    updateTextEditorSummary();
    renderTextEditorList();
  });
  document.getElementById("txtSearchInput").addEventListener("input", _0x274d35 => {
    STATE.textEditorQuery = _0x274d35.target.value;
    STATE.textEditorLimit = 80;
    renderTextEditorList();
  });
  document.querySelectorAll("#txtFilterTabs .txt-tab").forEach(_0xf5ef9d => {
    _0xf5ef9d.addEventListener("click", () => {
      document.querySelectorAll("#txtFilterTabs .txt-tab").forEach(_0x290734 => _0x290734.classList.remove("active"));
      _0xf5ef9d.classList.add("active");
      STATE.textEditorCat = _0xf5ef9d.dataset.cat;
      STATE.textEditorLimit = 80;
      renderTextEditorList();
    });
  });
  document.getElementById("btnTxtLoadMore").addEventListener("click", () => {
    STATE.textEditorLimit += 120;
    renderTextEditorList();
  });
  document.getElementById("btnSaveProfile").addEventListener("click", async () => {
    const _0x117e8b = getSelectedModel();
    if (!_0x117e8b || !window.pywebview.api.save_profile) {
      return;
    }
    const _0xb85f7a = {};
    Object.entries(STATE.customIcons).forEach(([_0x3d7ef1, _0x2b80a3]) => {
      if (_0x2b80a3 && _0x2b80a3.uri) {
        _0xb85f7a[_0x3d7ef1] = {
          name: _0x2b80a3.name || _0x3d7ef1,
          uri: _0x2b80a3.uri,
          path: _0x2b80a3.path || ""
        };
      }
    });
    const _0x20958c = await window.pywebview.api.save_profile({
      model_id: _0x117e8b.id,
      family: _0x117e8b.family,
      features: STATE.features,
      icon_pack: STATE.iconPack,
      wallpaper_id: STATE.wallpaperId === "custom" ? "original" : STATE.wallpaperId,
      boot_anim_mode: STATE.bootAnimMode === "custom" ? "original" : STATE.bootAnimMode,
      preserve_contacts: STATE.preserveContacts,
      custom_icons: _0xb85f7a,
      text_overrides: STATE.textOverrides
    });
    if (_0x20958c && _0x20958c.ok) {
      appendLog("[PROFILE] Saved profile -> " + _0x20958c.name);
    }
  });
  document.getElementById("btnLoadProfile").addEventListener("click", async () => {
    if (!window.pywebview.api.load_profile) {
      return;
    }
    const _0x42d3a5 = await window.pywebview.api.load_profile();
    if (_0x42d3a5 && _0x42d3a5.ok && _0x42d3a5.profile) {
      const _0x92e152 = _0x42d3a5.profile;
      const _0x286190 = getSelectedModel();
      STATE.isCustom = true;
      if (_0x92e152.features && typeof _0x92e152.features === "object") {
        STATE.features = Object.assign({}, STATE.features, _0x92e152.features);
      }
      if (_0x92e152.icon_pack && ["original", "samsung", "google"].includes(_0x92e152.icon_pack)) {
        STATE.iconPack = _0x92e152.icon_pack;
      }
      if (_0x92e152.wallpaper_id && _0x92e152.wallpaper_id !== "custom") {
        STATE.wallpaperId = _0x92e152.wallpaper_id;
      }
      if (_0x92e152.boot_anim_mode && ["original", "nokia_clean"].includes(_0x92e152.boot_anim_mode)) {
        STATE.bootAnimMode = _0x92e152.boot_anim_mode;
      }
      if (_0x92e152.custom_icons && typeof _0x92e152.custom_icons === "object") {
        STATE.customIcons = Object.assign({}, _0x92e152.custom_icons);
      }
      if (typeof _0x92e152.preserve_contacts === "boolean") {
        STATE.preserveContacts = _0x92e152.preserve_contacts;
        const _0x3cd797 = document.getElementById("chkPreserveContacts");
        if (_0x3cd797) {
          _0x3cd797.checked = STATE.preserveContacts;
        }
      }
      if (_0x92e152.text_overrides && typeof _0x92e152.text_overrides === "object" && (!_0x92e152.family || _0x286190 && _0x92e152.family === _0x286190.family)) {
        STATE.textOverrides = Object.assign({}, _0x92e152.text_overrides);
      }
      enforceRemoteFeatureLimits();
      renderPresets();
      renderWallpapers();
      renderBootAnimControls();
      renderAdvancedToggles();
      updateNvLiveBadges();
      updateCustomToolsUI();
      renderNokiaSimulator();
      appendLog("[PROFILE] Loaded profile <- " + _0x42d3a5.name + " (" + Object.keys(STATE.textOverrides).length + " texts, " + Object.keys(STATE.customIcons).length + " icons)");
    }
  });
  _0x296640.addEventListener("click", _0x230a10 => {
    if (_0x230a10.target === _0x296640) {
      _0x53b56c();
    }
  });
  _0x6f7ccf.addEventListener("click", _0x4197dd => {
    if (_0x4197dd.target === _0x6f7ccf) {
      _0x45f93a();
    }
  });
  _0x3df42c.addEventListener("click", _0x5e0097 => {
    if (_0x5e0097.target === _0x3df42c) {
      _0xcd2888();
    }
  });
  window.addEventListener("keydown", _0x412705 => {
    const _0x3fcb4f = (_0x412705.key || "").toUpperCase();
    if (_0x3fcb4f === "F12" || _0x412705.ctrlKey && _0x412705.shiftKey && (_0x3fcb4f === "I" || _0x3fcb4f === "J" || _0x3fcb4f === "C") || _0x412705.ctrlKey && _0x3fcb4f === "U") {
      _0x412705.preventDefault();
      _0x412705.stopPropagation();
      return;
    }
    if (_0x412705.key === "Escape") {
      if (!_0x3df42c.classList.contains("hidden")) {
        _0xcd2888();
      } else if (!_0x6f7ccf.classList.contains("hidden")) {
        _0x45f93a();
      } else if (!_0x296640.classList.contains("hidden")) {
        _0x53b56c();
      }
    }
  });
  document.addEventListener("contextmenu", _0x19a01c => {
    const _0x3311e1 = _0x19a01c.target && _0x19a01c.target.tagName;
    if (_0x3311e1 === "INPUT" || _0x3311e1 === "TEXTAREA") {
      return;
    }
    _0x19a01c.preventDefault();
  });
  document.getElementById("chkPreserveContacts").addEventListener("change", _0x4ead6e => {
    STATE.preserveContacts = _0x4ead6e.target.checked;
  });
  document.getElementById("btnStartFlash").addEventListener("click", () => beginFlashWithStuckComGuard(false));
  document.getElementById("btnSaveOnly").addEventListener("click", () => beginFlashWithStuckComGuard(true));
  document.getElementById("btnCancelFlash").addEventListener("click", () => window.pywebview.api.cancel_flash());
  document.getElementById("btnCancelStuckGuard").addEventListener("click", () => {
    appendLog("[COM GUARD] Cancelled by user.");
    stopStuckComGuard();
  });
  enforceRemoteFeatureLimits();
  const _0x512a0c = document.getElementById("introSplash");
  const _0xf44a0c = document.getElementById("splashStatusText");
  if (_0xf44a0c) {
    setTimeout(() => {
      _0xf44a0c.textContent = "טוען קבצי גירסאות ומאמת חתימת אבטחה...";
    }, 1700);
    setTimeout(() => {
      _0xf44a0c.textContent = "בודק עדכונים והגדרות מרחוק...";
    }, 3500);
    setTimeout(() => {
      _0xf44a0c.textContent = "המערכת מוכנה!";
    }, 5100);
  }
  const _0x5f0331 = new Promise(_0x4bfc94 => setTimeout(_0x4bfc94, 5900));
  await Promise.all([runRemoteGateCheck(), _0x5f0331]);
  if (_0x512a0c) {
    _0x512a0c.classList.add("fade-out");
    setTimeout(() => _0x512a0c.remove(), 600);
  }
  pollPortsLoop();
}
window.addEventListener("pywebviewready", bootstrap);