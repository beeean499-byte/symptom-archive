const LS_LOGS = "symptom_logs_v5";
const LS_CFG = "symptom_sheet_cfg_v5";
const LS_MEMO = "symptom_memos_v5";
let currentFilter = "7d";
let selectedFuncLevel = 1;
let selectedFuncLabel = "일상 유지 가능";

function safeParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateClock() {
  const el = document.getElementById("nowClock");
  if (el) el.textContent = new Date().toLocaleString("ko-KR");
}
setInterval(updateClock, 1000);
updateClock();

// 칩 토글
document.querySelectorAll(".chips").forEach(function (group) {
  const isSingle = group.getAttribute("data-single") === "true";
  const chips = group.querySelectorAll(".chip");
  chips.forEach(function (el) {
    el.addEventListener("click", function () {
      if (isSingle) {
        const wasActive = el.classList.contains("active");
        chips.forEach(function (c) { c.classList.remove("active"); });
        if (!wasActive) {
          el.classList.add("active");
          const val = el.getAttribute("data-nap");
          if (val) document.getElementById("napDuration").value = val;
        } else {
          document.getElementById("napDuration").value = "";
        }
        return;
      }

      const isUnknown = el.textContent.trim() === "모르겠음";
      if (isUnknown) {
        const willActive = !el.classList.contains("active");
        chips.forEach(function (c) { c.classList.remove("active"); });
        if (willActive) el.classList.add("active");
      } else {
        el.classList.toggle("active");
        chips.forEach(function (c) {
          if (c.textContent.trim() === "모르겠음") c.classList.remove("active");
        });
      }
    });
  });
});

// 낮잠 시간 직접 입력 시 칩 active 해제
document.getElementById("napDuration").addEventListener("input", function () {
  document.querySelectorAll("#napDurChips .chip").forEach(function (c) {
    c.classList.remove("active");
  });
});

// 하루 끝 일상관리 카드 (X -> O -> 모르겠음)
document.querySelectorAll(".toggle-card").forEach(function (card) {
  card.addEventListener("click", function () {
    const cur = card.getAttribute("data-state") || "X";
    let next = "O";
    if (cur === "X") next = "O";
    else if (cur === "O") next = "모르겠음";
    else next = "X";

    card.setAttribute("data-state", next);
    card.classList.remove("done", "unknown");
    if (next === "O") {
      card.classList.add("done");
      card.querySelector(".t-state").textContent = "완료 (O)";
    } else if (next === "모르겠음") {
      card.classList.add("unknown");
      card.querySelector(".t-state").textContent = "모르겠음";
    } else {
      card.querySelector(".t-state").textContent = "미완료 (X)";
    }
  });
});

// 기능 기준 버튼 (단일 선택)
document.querySelectorAll(".func-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".func-btn").forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    selectedFuncLevel = Number(btn.getAttribute("data-level"));
    selectedFuncLabel = btn.getAttribute("data-label");
  });
});

// 화면 전환
function switchView(target) {
  document.getElementById("viewSnapshot").classList.toggle("view-hidden", target !== "snap");
  document.getElementById("viewNight").classList.toggle("view-hidden", target !== "night");
  document.getElementById("viewClinic").classList.toggle("view-hidden", target !== "clinic");

  document.getElementById("dSegSnapshot").classList.toggle("active", target === "snap");
  document.getElementById("dSegNight").classList.toggle("active", target === "night");
  document.getElementById("mNavSnap").classList.toggle("active", target === "snap");
  document.getElementById("mNavNight").classList.toggle("active", target === "night");
  document.getElementById("mNavClinic").classList.toggle("active", target === "clinic");
}

document.getElementById("dSegSnapshot").addEventListener("click", function () { switchView("snap"); });
document.getElementById("dSegNight").addEventListener("click", function () { switchView("night"); });
document.getElementById("mNavSnap").addEventListener("click", function () { switchView("snap"); });
document.getElementById("mNavNight").addEventListener("click", function () { switchView("night"); });
document.getElementById("mNavClinic").addEventListener("click", function () { switchView("clinic"); });

// 교수님 / 수연쌤 탭
function switchClinician(who) {
  document.getElementById("tabProf").classList.toggle("active", who === "prof");
  document.getElementById("tabSoo").classList.toggle("active", who === "soo");
  document.getElementById("paneProf").style.display = who === "prof" ? "block" : "none";
  document.getElementById("paneSoo").style.display = who === "soo" ? "block" : "none";
}

document.getElementById("tabProf").addEventListener("click", function () { switchClinician("prof"); });
document.getElementById("tabSoo").addEventListener("click", function () { switchClinician("soo"); });

// 주간 필터
document.querySelectorAll(".f-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".f-btn").forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    currentFilter = btn.getAttribute("data-range");
    renderAll();
  });
});

function getSelectedChips(containerId) {
  return Array.from(document.querySelectorAll("#" + containerId + " .chip.active")).map(function (c) {
    return c.textContent.trim();
  });
}

function loadMemos() {
  const m = safeParse(localStorage.getItem(LS_MEMO), {});
  document.getElementById("profMemo").value = m.prof || "";
  document.getElementById("sooMemo").value = m.soo || "";
}

document.getElementById("btnSaveMemos").addEventListener("click", function () {
  localStorage.setItem(LS_MEMO, JSON.stringify({
    prof: document.getElementById("profMemo").value,
    soo: document.getElementById("sooMemo").value
  }));
  alert("교수님·수연쌤 메모가 저장되었습니다.");
});

function openSettings() {
  const cfg = safeParse(localStorage.getItem(LS_CFG), {});
  document.getElementById("cfgUrl").value = cfg.url || "";
  document.getElementById("cfgKey").value = cfg.key || "";
  document.getElementById("settingsModal").classList.add("open");
}

function closeSettings() {
  document.getElementById("settingsModal").classList.remove("open");
}

document.getElementById("btnSettings").addEventListener("click", openSettings);
document.getElementById("btnCloseModal").addEventListener("click", closeSettings);
document.getElementById("btnSaveCfg").addEventListener("click", function () {
  localStorage.setItem(LS_CFG, JSON.stringify({
    url: document.getElementById("cfgUrl").value.trim(),
    key: document.getElementById("cfgKey").value.trim()
  }));
  closeSettings();
  document.getElementById("snapStatus").textContent = "구글 시트 연동 설정이 저장되었습니다.";
});

async function pushToSheet(payload, statusEl, timeStr) {
  const cfg = safeParse(localStorage.getItem(LS_CFG), {});
  if (cfg.url && cfg.key) {
    statusEl.textContent = "구글 시트로 전송 중...";
    try {
      payload.key = cfg.key;
      await fetch(cfg.url, { method: "POST", body: JSON.stringify(payload) });
      statusEl.textContent = timeStr + " — 기기 및 구글 시트 저장 완료";
    } catch (e) {
      statusEl.textContent = timeStr + " — 기기 저장 완료 (시트 전송 확인 필요)";
    }
  } else {
    statusEl.textContent = timeStr + " — 기기 저장 완료 (상단 시트 연동 가능)";
  }
}

function formatScore(val) {
  return Number(val) < 0 ? "모르겠음" : String(val);
}

// 1) 하루 중 스냅샷 저장
document.getElementById("btnSaveSnap").addEventListener("click", async function () {
  const nowDate = new Date();
  const nowStr = nowDate.toLocaleString("ko-KR");
  const cog = getSelectedChips("cogChips").join(", ");
  const moodTags = getSelectedChips("moodChips").join(", ");
  const funcText = selectedFuncLevel === 0
    ? "모르겠음"
    : "[" + selectedFuncLevel + "단계: " + selectedFuncLabel + "]";
  const mood = (moodTags ? moodTags + " · " : "") + funcText;
  const safetyTags = getSelectedChips("safetyChips").join(", ");

  const sf = Number(document.getElementById("sFreq").value);
  const sr = Number(document.getElementById("sRisk").value);
  const hf = Number(document.getElementById("hFreq").value);
  const hr = Number(document.getElementById("hRisk").value);
  const maxRisk = Math.max(sf, sr, hf, hr, 0);
  const safety = (safetyTags ? safetyTags + " · " : "") +
    "자살사고(빈도" + formatScore(sf) + "/위험" + formatScore(sr) + "), " +
    "자해사고(빈도" + formatScore(hf) + "/위험" + formatScore(hr) + ")";

  const napTime = document.getElementById("napTime").value;
  const napDurRaw = document.getElementById("napDuration").value.trim();
  const napDuration = napDurRaw !== "" && !isNaN(Number(napDurRaw)) ? Number(napDurRaw) : null;
  let napStr = "";
  if (napTime || napDuration !== null) {
    const parts = [];
    if (napTime) parts.push(napTime + " 취침");
    if (napDuration !== null) parts.push(napDuration + "시간");
    napStr = "낮잠(" + parts.join(" · ") + ")";
  }

  const note = document.getElementById("snapNote").value.trim();
  const profMemo = document.getElementById("profMemo").value.trim();
  const sooyeonMemo = document.getElementById("sooMemo").value.trim();

  const item = {
    type: "하루 중",
    ts: nowDate.getTime(),
    time: nowStr,
    cog: cog,
    mood: mood,
    funcLevel: selectedFuncLevel > 0 ? selectedFuncLevel : null,
    funcLabel: selectedFuncLabel,
    body: napStr,
    napTime: napTime,
    napDuration: napDuration,
    safety: safety,
    routine: note ? "메모: " + note : "",
    profMemo: profMemo,
    sooyeonMemo: sooyeonMemo,
    maxRisk: maxRisk
  };

  const logs = safeParse(localStorage.getItem(LS_LOGS), []);
  logs.unshift(item);
  localStorage.setItem(LS_LOGS, JSON.stringify(logs));
  renderAll();
