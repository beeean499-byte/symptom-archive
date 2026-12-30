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

  document.getElementById("napTime").value = "";
  document.getElementById("napDuration").value = "";
  document.querySelectorAll("#napDurChips .chip").forEach(function (c) { c.classList.remove("active"); });
  document.getElementById("snapNote").value = "";

  await pushToSheet({
    cognition: "[하루 중] " + (cog || "특이사항 없음"),
    mood: mood,
    body: napStr,
    safety: safety,
    routine: note,
    profMemo: profMemo,
    sooyeonMemo: sooyeonMemo
  }, document.getElementById("snapStatus"), nowStr);
});

// 2) 하루 끝 회고 저장
document.getElementById("btnSaveNight").addEventListener("click", async function () {
  const nowDate = new Date();
  const nowStr = nowDate.toLocaleString("ko-KR");
  const routineList = Array.from(document.querySelectorAll("#routineToggles .toggle-card")).map(function (c) {
    const st = c.getAttribute("data-state") || "X";
    return c.getAttribute("data-name") + " " + st;
  });
  const routineStr = routineList.join(", ");
  const bodyStr = getSelectedChips("bodyChips").join(", ");
  const reviewStr = document.getElementById("nightReview").value.trim();
  const profMemo = document.getElementById("profMemo").value.trim();
  const sooyeonMemo = document.getElementById("sooMemo").value.trim();

  const item = {
    type: "하루 끝",
    ts: nowDate.getTime(),
    time: nowStr,
    cog: "",
    mood: "",
    funcLevel: null,
    funcLabel: "",
    body: bodyStr,
    napTime: "",
    napDuration: null,
    safety: "",
    routine: routineStr + (reviewStr ? " | 회고: " + reviewStr : ""),
    profMemo: profMemo,
    sooyeonMemo: sooyeonMemo,
    maxRisk: 0
  };

  const logs = safeParse(localStorage.getItem(LS_LOGS), []);
  logs.unshift(item);
  localStorage.setItem(LS_LOGS, JSON.stringify(logs));
  renderAll();

  await pushToSheet({
    cognition: "[하루 끝 회고]",
    mood: "",
    body: bodyStr,
    safety: "",
    routine: item.routine,
    profMemo: profMemo,
    sooyeonMemo: sooyeonMemo
  }, document.getElementById("nightStatus"), nowStr);
});

// 시트 불러오기
document.getElementById("btnSync").addEventListener("click", async function () {
  const cfg = safeParse(localStorage.getItem(LS_CFG), {});
  const st = document.getElementById("snapStatus");
  if (!cfg.url || !cfg.key) {
    openSettings();
    return;
  }
  st.textContent = "구글 시트에서 불러오는 중...";
  try {
    const res = await fetch(cfg.url + "?key=" + encodeURIComponent(cfg.key));
    const rows = await res.json();
    const parsed = rows.slice(1).reverse().map(function (r) {
      const dt = new Date(r[0]);
      const cStr = String(r[1] || "");
      const mStr = String(r[2] || "");
      const bStr = String(r[3] || "");
      const safetyStr = String(r[4] || "");
      const routineStr = String(r[5] || "");
      const profStr = String(r[6] || "");
      const sooStr = String(r[7] || "");
      const isNight = cStr.indexOf("[하루 끝") !== -1;
      const fMatch = mStr.match(/\\[(\d)단계:\s*([^\\]]+)\]/) || mStr.match(/강도\s*(\d)/);
      const sNums = safetyStr.match(/\d/g) || [];
      const maxR = sNums.length ? Math.max.apply(null, sNums.map(Number)) : 0;
      const napDurMatch = bStr.match(/낮잠\([^)]*?([\d.]+)\s*시간/);
      return {
        type: isNight ? "하루 끝" : "하루 중",
        ts: isNaN(dt.getTime()) ? Date.now() : dt.getTime(),
        time: isNaN(dt.getTime()) ? String(r[0] || "") : dt.toLocaleString("ko-KR"),
        cog: cStr.replace("[하루 중] ", "").replace("[하루 끝 회고]", ""),
        mood: mStr,
        funcLevel: fMatch ? Number(fMatch[1]) : null,
        funcLabel: fMatch && fMatch[2] ? fMatch[2] : "",
        body: bStr,
        napTime: "",
        napDuration: napDurMatch ? Number(napDurMatch[1]) : null,
        safety: safetyStr,
        routine: routineStr,
        profMemo: profStr,
        sooyeonMemo: sooStr,
        maxRisk: maxR
      };
    });
    localStorage.setItem(LS_LOGS, JSON.stringify(parsed));
    renderAll();
    st.textContent = "구글 시트에서 " + parsed.length + "건 불러오기 완료";
  } catch (e) {
    st.textContent = "불러오기 실패: 배포 URL과 비밀번호를 확인해 주세요.";
  }
});

function getFilteredLogs() {
  const logs = safeParse(localStorage.getItem(LS_LOGS), []);
  const now = new Date();
  if (currentFilter === "today") {
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return logs.filter(function (l) { return (l.ts || 0) >= startToday; });
  }
  if (currentFilter === "7d") {
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    return logs.filter(function (l) { return (l.ts || 0) >= sevenDaysAgo; });
  }
  return logs;
}

function renderTrendChart(logs) {
  const box = document.getElementById("trendChartBox");
  const snaps = logs.filter(function (l) { return l.type !== "하루 끝" && l.funcLevel != null; }).slice(0, 12).reverse();
  if (snaps.length === 0) {
    box.innerHTML = '<div style="font-size:12px;color:var(--text-sub);padding:14px 0;text-align:center;">일상 기능 단계가 포함된 하루 중 기록이 쌓이면 추이 그래프가 표시됩니다.</div>';
    return;
  }

  const w = 340, h = 130, padL = 42, padR = 14, padY = 16;
  const plotW = w - padL - padR, plotH = h - padY * 2;
  const stepX = snaps.length > 1 ? plotW / (snaps.length - 1) : 0;

  function getY(val) {
    return padY + plotH - ((Math.max(0, Math.min(5, val)) / 5) * plotH);
  }

  const yLabels = { 5: "5 한계", 4: "4 벅참", 3: "3 흔들", 2: "2 버팀", 1: "1 유지" };
  const levels = [5, 4, 3, 2, 1];
  let grid = "";
  levels.forEach(function (v) {
    const gy = getY(v).toFixed(1);
    grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padR) + '" y2="' + gy + '" stroke="#e4dcfb" stroke-dasharray="3 3"/>';
    grid += '<text x="2" y="' + (Number(gy) + 3) + '" font-size="8.5" font-weight="700" fill="#645c84">' + yLabels[v] + '</text>';
  });

  const funcPts = [];
  const safetyPts = [];
  let circles = "";
  let xLabels = "";

  snaps.forEach(function (s, i) {
    const x = snaps.length > 1 ? (padL + i * stepX) : (padL + plotW / 2);
    const yf = getY(s.funcLevel || 1);
    const ys = getY(s.maxRisk || 0);
    funcPts.push(x.toFixed(1) + "," + yf.toFixed(1));
    safetyPts.push(x.toFixed(1) + "," + ys.toFixed(1));
    circles += '<circle cx="' + x.toFixed(1) + '" cy="' + yf.toFixed(1) + '" r="3.8" fill="#7c3aed" stroke="#fff" stroke-width="1.2"/>';
    circles += '<circle cx="' + x.toFixed(1) + '" cy="' + ys.toFixed(1) + '" r="3" fill="#dc2626" stroke="#fff" stroke-width="1"/>';
    if (i === 0 || i === snaps.length - 1 || i === Math.floor(snaps.length / 2)) {
      const d = new Date(s.ts || Date.now());
      const lbl = (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + "시";
      xLabels += '<text x="' + x.toFixed(1) + '" y="' + (h - 2) + '" font-size="8.5" fill="#645c84" text-anchor="middle">' + lbl + '</text>';
    }
  });

  box.innerHTML =
    '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block;">' +
      grid +
      (snaps.length > 1 ? '<polyline fill="none" stroke="#7c3aed" stroke-width="2.3" points="' + funcPts.join(" ") + '"/>' : '') +
      (snaps.length > 1 ? '<polyline fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4 3" points="' + safetyPts.join(" ") + '"/>' : '') +
      circles + xLabels +
    '</svg>';
}

function renderCogBars(logs) {
  const items = ["멍함", "집중력 저하", "과사고", "반추", "현실감 저하", "피주시감·존재감"];
  const counts = {};
  items.forEach(function (k) { counts[k] = 0; });
  logs.forEach(function (l) {
    String(l.cog || "").split(",").map(function (s) { return s.trim(); }).forEach(function (t) {
      if (Object.prototype.hasOwnProperty.call(counts, t)) counts[t] += 1;
    });
  });
  const maxVal = Math.max(1, ...Object.values(counts));
  document.getElementById("cogBarBox").innerHTML = items.map(function (name) {
    const c = counts[name];
    const pct = Math.round((c / maxVal) * 100);
    return '<div class="bar-row">' +
      '<span class="bar-name">' + name + '</span>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
      '<span class="bar-cnt">' + c + '회</span>' +
    '</div>';
  }).join("");
}

function renderTimeOfDay(logs) {
  const buckets = [
    { label: "새벽(00-06)", count: 0 },
    { label: "오전(06-12)", count: 0 },
    { label: "오후(12-18)", count: 0 },
    { label: "밤(18-24)", count: 0 }
  ];
  logs.forEach(function (l) {
    if (l.type === "하루 끝") return;
    const h = new Date(l.ts || Date.now()).getHours();
    if (h < 6) buckets[0].count++;
    else if (h < 12) buckets[1].count++;
    else if (h < 18) buckets[2].count++;
    else buckets[3].count++;
  });
  const maxC = Math.max(1, ...buckets.map(function (b) { return b.count; }));
  document.getElementById("todBox").innerHTML = buckets.map(function (b) {
    const barH = Math.max(4, Math.round((b.count / maxC) * 44));
    return '<div class="tod-col">' +
      '<div class="tod-bar-wrap"><div class="tod-bar" style="height:' + barH + 'px;"></div></div>' +
      '<div class="tod-val">' + b.count + '건</div>' +
      '<div class="tod-lbl">' + b.label + '</div>' +
    '</div>';
  }).join("");
}

function renderAll() {
  const logs = getFilteredLogs();
  document.getElementById("kpiTotal").textContent = logs.length;
  document.getElementById("kpiSafety").textContent = logs.filter(function (l) { return l.maxRisk >= 3; }).length;

  const funcLogs = logs.filter(function (l) { return l.funcLevel != null && l.funcLevel > 0; });
  const avgFunc = funcLogs.length
    ? (funcLogs.reduce(function (acc, l) { return acc + l.funcLevel; }, 0) / funcLogs.length).toFixed(1)
    : "-";
  document.getElementById("kpiFuncAvg").textContent = avgFunc === "-" ? "-" : (avgFunc + "단계");

  const nightLogs = logs.filter(function (l) { return l.type === "하루 끝"; });
  const medDone = nightLogs.filter(function (l) { return String(l.routine).indexOf("취침약 O") !== -1; }).length;
  document.getElementById("kpiMed").textContent = nightLogs.length ? (medDone + "/" + nightLogs.length) : "-";

  // 낮잠 횟수·평균 시간 계산
  const napLogs = logs.filter(function (l) {
    return l.type !== "하루 끝" && (l.napDuration != null || (l.body && l.body.indexOf("낮잠(") !== -1));
  });
  const napDurations = napLogs.map(function (l) {
    if (l.napDuration != null && !isNaN(l.napDuration)) return Number(l.napDuration);
    const m = String(l.body || "").match(/([\d.]+)\s*시간/);
    return m ? Number(m[1]) : null;
  }).filter(function (v) { return v !== null && v > 0; });

  const kpiNapEl = document.getElementById("kpiNap");
  if (kpiNapEl) {
    if (napLogs.length === 0) {
      kpiNapEl.textContent = "0회";
    } else if (napDurations.length > 0) {
      const avgNap = (napDurations.reduce(function (a, b) { return a + b; }, 0) / napDurations.length).toFixed(1);
      kpiNapEl.textContent = napLogs.length + "회 · " + avgNap + "h";
    } else {
      kpiNapEl.textContent = napLogs.length + "회";
    }
  }

  renderTrendChart(logs);
  renderCogBars(logs);
  renderTimeOfDay(logs);

  const html = logs.map(function (l) {
    const isNight = l.type === "하루 끝";
    const memos = [];
    if (l.profMemo) memos.push("교수님: " + escapeHtml(l.profMemo));
    if (l.sooyeonMemo) memos.push("수연쌤: " + escapeHtml(l.sooyeonMemo));
    return '<div class="tl-item ' + (isNight ? 'is-night' : '') + '">' +
      '<div class="tl-head">' +
        '<span class="tl-time">' + escapeHtml(l.time) + '</span>' +
        '<span class="tl-type ' + (isNight ? 'night' : '') + '">' + escapeHtml(l.type || "하루 중") + '</span>' +
      '</div>' +
      '<div>' +
        (l.cog && l.cog !== "특이사항 없음" ? '<span class="badge">인지·각성: ' + escapeHtml(l.cog) + '</span>' : '') +
        (l.mood ? '<span class="badge">상태: ' + escapeHtml(l.mood) + '</span>' : '') +
        (l.body ? '<span class="badge">' + (isNight ? '신체·수면: ' : '💤 ') + escapeHtml(l.body) + '</span>' : '') +
        (l.safety ? '<span class="badge ' + (l.maxRisk >= 3 ? 'warn' : '') + '">' + escapeHtml(l.safety) + '</span>' : '') +
        (l.routine ? '<span class="badge">' + escapeHtml(l.routine) + '</span>' : '') +
      '</div>' +
      (memos.length ? '<div class="tl-memo">' + memos.join("<br>") + '</div>' : '') +
    '</div>';
  }).join("");

  document.getElementById("logList").innerHTML = html || '<div style="color:var(--text-sub);font-size:13px;">선택한 기간에 기록이 없습니다.</div>';
}

loadMemos();
renderAll();
