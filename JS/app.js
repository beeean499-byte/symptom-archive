(function () {
  "use strict";

  var LS_LOGS = "symptom_logs_v5";
  var LS_CFG = "symptom_sheet_cfg_v5";
  var LS_MEMO = "symptom_memos_v5";
  var currentFilter = "7d";
  var selectedFuncLevel = 1;
  var selectedFuncLabel = "일상 유지 가능";
  var memoryStore = {};

  function getStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return memoryStore[key] || null;
    }
  }

  function setStorage(key, val) {
    memoryStore[key] = val;
    try {
      window.localStorage.setItem(key, val);
    } catch (e) {
      // 로컬 스토리지 차단 환경에서는 메모리 폴백 사용
    }
  }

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

  function byId(id) {
    return document.getElementById(id);
  }

  function onClick(id, handler) {
    var el = byId(id);
    if (el) el.addEventListener("click", handler);
  }

  function initApp() {
    function updateClock() {
      var el = byId("nowClock");
      if (el) el.textContent = new Date().toLocaleString("ko-KR");
    }
    setInterval(updateClock, 1000);
    updateClock();

    // 칩 토글
    document.querySelectorAll(".chips").forEach(function (group) {
      var isSingle = group.getAttribute("data-single") === "true";
      var chips = group.querySelectorAll(".chip");
      chips.forEach(function (el) {
        el.addEventListener("click", function () {
          if (isSingle) {
            var wasActive = el.classList.contains("active");
            chips.forEach(function (c) { c.classList.remove("active"); });
            var durInput = byId("napDuration");
            if (!wasActive) {
              el.classList.add("active");
              var val = el.getAttribute("data-nap");
              if (val && durInput) durInput.value = val;
            } else if (durInput) {
              durInput.value = "";
            }
            return;
          }

          var isUnknown = el.textContent.trim() === "모르겠음";
          if (isUnknown) {
            var willActive = !el.classList.contains("active");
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
    var napDurEl = byId("napDuration");
    if (napDurEl) {
      napDurEl.addEventListener("input", function () {
        document.querySelectorAll("#napDurChips .chip").forEach(function (c) {
          c.classList.remove("active");
        });
      });
    }

    // 하루 끝 일상관리 카드 (X -> O -> 모르겠음)
    document.querySelectorAll(".toggle-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var cur = card.getAttribute("data-state") || "X";
        var next = "O";
        if (cur === "X") next = "O";
        else if (cur === "O") next = "모르겠음";
        else next = "X";

        card.setAttribute("data-state", next);
        card.classList.remove("done", "unknown");
        var stateEl = card.querySelector(".t-state");
        if (next === "O") {
          card.classList.add("done");
          if (stateEl) stateEl.textContent = "완료 (O)";
        } else if (next === "모르겠음") {
          card.classList.add("unknown");
          if (stateEl) stateEl.textContent = "모르겠음";
        } else {
          if (stateEl) stateEl.textContent = "미완료 (X)";
        }
      });
    });

    // 기능 기준 버튼 (단일 선택)
    document.querySelectorAll(".func-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".func-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        selectedFuncLevel = Number(btn.getAttribute("data-level"));
        selectedFuncLabel = btn.getAttribute("data-label") || "";
      });
    });

    // 화면 전환
    function switchView(target) {
      var snap = byId("viewSnapshot");
      var night = byId("viewNight");
      var clinic = byId("viewClinic");
      if (snap) snap.classList.toggle("view-hidden", target !== "snap");
      if (night) night.classList.toggle("view-hidden", target !== "night");
      if (clinic) clinic.classList.toggle("view-hidden", target !== "clinic");

      var dSnap = byId("dSegSnapshot");
      var dNight = byId("dSegNight");
      var mSnap = byId("mNavSnap");
      var mNight = byId("mNavNight");
      var mClinic = byId("mNavClinic");
      if (dSnap) dSnap.classList.toggle("active", target === "snap");
      if (dNight) dNight.classList.toggle("active", target === "night");
      if (mSnap) mSnap.classList.toggle("active", target === "snap");
      if (mNight) mNight.classList.toggle("active", target === "night");
      if (mClinic) mClinic.classList.toggle("active", target === "clinic");
    }

    onClick("dSegSnapshot", function () { switchView("snap"); });
    onClick("dSegNight", function () { switchView("night"); });
    onClick("mNavSnap", function () { switchView("snap"); });
    onClick("mNavNight", function () { switchView("night"); });
    onClick("mNavClinic", function () { switchView("clinic"); });

    // 교수님 / 수연쌤 탭
    function switchClinician(who) {
      var tProf = byId("tabProf");
      var tSoo = byId("tabSoo");
      var pProf = byId("paneProf");
      var pSoo = byId("paneSoo");
      if (tProf) tProf.classList.toggle("active", who === "prof");
      if (tSoo) tSoo.classList.toggle("active", who === "soo");
      if (pProf) pProf.style.display = who === "prof" ? "block" : "none";
      if (pSoo) pSoo.style.display = who === "soo" ? "block" : "none";
    }

    onClick("tabProf", function () { switchClinician("prof"); });
    onClick("tabSoo", function () { switchClinician("soo"); });

    // 주간 필터
    document.querySelectorAll(".f-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".f-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        currentFilter = btn.getAttribute("data-range") || "7d";
        renderAll();
      });
    });

    function getSelectedChips(containerId) {
      return Array.from(document.querySelectorAll("#" + containerId + " .chip.active")).map(function (c) {
        return c.textContent.trim();
      });
    }

    function loadMemos() {
      var m = safeParse(getStorage(LS_MEMO), {});
      if (byId("profMemo")) byId("profMemo").value = m.prof || "";
      if (byId("sooMemo")) byId("sooMemo").value = m.soo || "";
    }

    onClick("btnSaveMemos", function () {
      setStorage(LS_MEMO, JSON.stringify({
        prof: byId("profMemo") ? byId("profMemo").value : "",
        soo: byId("sooMemo") ? byId("sooMemo").value : ""
      }));
      alert("교수님·수연쌤 메모가 저장되었습니다.");
    });

    function openSettings() {
      var cfg = safeParse(getStorage(LS_CFG), {});
      if (byId("cfgUrl")) byId("cfgUrl").value = cfg.url || "";
      if (byId("cfgKey")) byId("cfgKey").value = cfg.key || "";
      if (byId("settingsModal")) byId("settingsModal").classList.add("open");
    }

    function closeSettings() {
      if (byId("settingsModal")) byId("settingsModal").classList.remove("open");
    }

    onClick("btnSettings", openSettings);
    onClick("btnCloseModal", closeSettings);
    onClick("btnSaveCfg", function () {
      setStorage(LS_CFG, JSON.stringify({
        url: byId("cfgUrl") ? byId("cfgUrl").value.trim() : "",
        key: byId("cfgKey") ? byId("cfgKey").value.trim() : ""
      }));
      closeSettings();
      if (byId("snapStatus")) byId("snapStatus").textContent = "구글 시트 연동 설정이 저장되었습니다.";
    });

    async function pushToSheet(payload, statusEl, timeStr) {
      var cfg = safeParse(getStorage(LS_CFG), {});
      if (cfg.url && cfg.key) {
        if (statusEl) statusEl.textContent = "구글 시트로 전송 중...";
        try {
          payload.key = cfg.key;
          await fetch(cfg.url, { method: "POST", body: JSON.stringify(payload) });
          if (statusEl) statusEl.textContent = timeStr + " — 기기 및 구글 시트 저장 완료";
        } catch (e) {
          if (statusEl) statusEl.textContent = timeStr + " — 기기 저장 완료 (시트 전송 확인 필요)";
        }
      } else {
        if (statusEl) statusEl.textContent = timeStr + " — 기기 저장 완료 (상단 시트 연동 가능)";
      }
    }

    function formatScore(val) {
      return Number(val) < 0 ? "모르겠음" : String(val);
    }

    // 1) 하루 중 스냅샷 저장
    onClick("btnSaveSnap", async function () {
      var nowDate = new Date();
      var nowStr = nowDate.toLocaleString("ko-KR");
      var cog = getSelectedChips("cogChips").join(", ");
      var moodTags = getSelectedChips("moodChips").join(", ");
      var funcText = selectedFuncLevel === 0
        ? "모르겠음"
        : "[" + selectedFuncLevel + "단계: " + selectedFuncLabel + "]";
      var mood = (moodTags ? moodTags + " · " : "") + funcText;
      var safetyTags = getSelectedChips("safetyChips").join(", ");

      var sf = Number(byId("sFreq") ? byId("sFreq").value : 0);
      var sr = Number(byId("sRisk") ? byId("sRisk").value : 0);
      var hf = Number(byId("hFreq") ? byId("hFreq").value : 0);
      var hr = Number(byId("hRisk") ? byId("hRisk").value : 0);
      var maxRisk = Math.max(sf, sr, hf, hr, 0);
      var safety = (safetyTags ? safetyTags + " · " : "") +
        "자살사고(빈도" + formatScore(sf) + "/위험" + formatScore(sr) + "), " +
        "자해사고(빈도" + formatScore(hf) + "/위험" + formatScore(hr) + ")";

      var napTime = byId("napTime") ? byId("napTime").value : "";
      var napDurRaw = byId("napDuration") ? byId("napDuration").value.trim() : "";
      var napDuration = napDurRaw !== "" && !isNaN(Number(napDurRaw)) ? Number(napDurRaw) : null;
      var napStr = "";
      if (napTime || napDuration !== null) {
        var parts = [];
        if (napTime) parts.push(napTime + " 취침");
        if (napDuration !== null) parts.push(napDuration + "시간");
        napStr = "낮잠(" + parts.join(" · ") + ")";
      }

      var note = byId("snapNote") ? byId("snapNote").value.trim() : "";
      var profMemo = byId("profMemo") ? byId("profMemo").value.trim() : "";
      var sooyeonMemo = byId("sooMemo") ? byId("sooMemo").value.trim() : "";

      var item = {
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

      var logs = safeParse(getStorage(LS_LOGS), []);
      logs.unshift(item);
      setStorage(LS_LOGS, JSON.stringify(logs));
      renderAll();

      if (byId("napTime")) byId("napTime").value = "";
      if (byId("napDuration")) byId("napDuration").value = "";
      document.querySelectorAll("#napDurChips .chip").forEach(function (c) { c.classList.remove("active"); });
      if (byId("snapNote")) byId("snapNote").value = "";

      await pushToSheet({
        cognition: "[하루 중] " + (cog || "특이사항 없음"),
        mood: mood,
        body: napStr,
        safety: safety,
        routine: note,
        profMemo: profMemo,
        sooyeonMemo: sooyeonMemo
      }, byId("snapStatus"), nowStr);
    });

    // 2) 하루 끝 회고 저장
    onClick("btnSaveNight", async function () {
      var nowDate = new Date();
      var nowStr = nowDate.toLocaleString("ko-KR");
      var routineList = Array.from(document.querySelectorAll("#routineToggles .toggle-card")).map(function (c) {
        var st = c.getAttribute("data-state") || "X";
        return c.getAttribute("data-name") + " " + st;
      });
      var routineStr = routineList.join(", ");
      var bodyStr = getSelectedChips("bodyChips").join(", ");
      var reviewStr = byId("nightReview") ? byId("nightReview").value.trim() : "";
      var profMemo = byId("profMemo") ? byId("profMemo").value.trim() : "";
      var sooyeonMemo = byId("sooMemo") ? byId("sooMemo").value.trim() : "";

      var item = {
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

      var logs = safeParse(getStorage(LS_LOGS), []);
      logs.unshift(item);
      setStorage(LS_LOGS, JSON.stringify(logs));
      renderAll();

      await pushToSheet({
        cognition: "[하루 끝 회고]",
        mood: "",
        body: bodyStr,
        safety: "",
        routine: item.routine,
        profMemo: profMemo,
        sooyeonMemo: sooyeonMemo
      }, byId("nightStatus"), nowStr);
    });

    // 시트 불러오기
    onClick("btnSync", async function () {
      var cfg = safeParse(getStorage(LS_CFG), {});
      var st = byId("snapStatus");
      if (!cfg.url || !cfg.key) {
        openSettings();
        return;
      }
      if (st) st.textContent = "구글 시트에서 불러오는 중...";
      try {
        var res = await fetch(cfg.url + "?key=" + encodeURIComponent(cfg.key));
        var rows = await res.json();
        var parsed = rows.slice(1).reverse().map(function (r) {
          var colTime = r.at(0);
          var colCog = r.at(1);
          var colMood = r.at(2);
          var colBody = r.at(3);
          var colSafety = r.at(4);
          var colRoutine = r.at(5);
          var colProf = r.at(6);
          var colSoo = r.at(7);

          var dt = new Date(colTime);
          var cStr = String(colCog || "");
          var mStr = String(colMood || "");
          var bStr = String(colBody || "");
          var safetyStr = String(colSafety || "");
          var routineStr = String(colRoutine || "");
          var profStr = String(colProf || "");
          var sooStr = String(colSoo || "");
          var isNight = cStr.indexOf("[하루 끝") !== -1;
          var fMatch = mStr.match(/\\[(\d)단계:\s*([^\\]]+)\]/) || mStr.match(/강도\s*(\d)/);
          var sNums = safetyStr.match(/\d/g) || [];
          var maxR = sNums.length ? Math.max.apply(null, sNums.map(Number)) : 0;
          var napDurMatch = bStr.match(/낮잠\([^)]*?([\d.]+)\s*시간/);

          return {
            type: isNight ? "하루 끝" : "하루 중",
            ts: isNaN(dt.getTime()) ? Date.now() : dt.getTime(),
            time: isNaN(dt.getTime()) ? String(colTime || "") : dt.toLocaleString("ko-KR"),
            cog: cStr.replace("[하루 중] ", "").replace("[하루 끝 회고]", ""),
            mood: mStr,
            funcLevel: fMatch ? Number(fMatch.at(1)) : null,
            funcLabel: fMatch && fMatch.at(2) ? fMatch.at(2) : "",
            body: bStr,
            napTime: "",
            napDuration: napDurMatch ? Number(napDurMatch.at(1)) : null,
            safety: safetyStr,
            routine: routineStr,
            profMemo: profStr,
            sooyeonMemo: sooStr,
            maxRisk: maxR
          };
        });
        setStorage(LS_LOGS, JSON.stringify(parsed));
        renderAll();
        if (st) st.textContent = "구글 시트에서 " + parsed.length + "건 불러오기 완료";
      } catch (e) {
        if (st) st.textContent = "불러오기 실패: 배포 URL과 비밀번호를 확인해 주세요.";
      }
    });

    function getFilteredLogs() {
      var logs = safeParse(getStorage(LS_LOGS), []);
      var now = new Date();
      if (currentFilter === "today") {
        var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        return logs.filter(function (l) { return (l.ts || 0) >= startToday; });
      }
      if (currentFilter === "7d") {
        var sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
        return logs.filter(function (l) { return (l.ts || 0) >= sevenDaysAgo; });
      }
      return logs;
    }

    function renderTrendChart(logs) {
      var box = byId("trendChartBox");
      if (!box) return;
      var snaps = logs.filter(function (l) { return l.type !== "하루 끝" && l.funcLevel != null; }).slice(0, 12).reverse();
      if (snaps.length === 0) {
        box.innerHTML = '<div style="font-size:12px;color:var(--text-sub);padding:14px 0;text-align:center;">일상 기능 단계가 포함된 하루 중 기록이 쌓이면 추이 그래프가 표시됩니다.</div>';
        return;
      }

      var w = 340, h = 130, padL = 42, padR = 14, padY = 16;
      var plotW = w - padL - padR, plotH = h - padY * 2;
      var stepX = snaps.length > 1 ? plotW / (snaps.length - 1) : 0;

      function getY(val) {
        return padY + plotH - ((Math.max(0, Math.min(5, val)) / 5) * plotH);
      }

      var yLabels = { 5: "5 한계", 4: "4 벅참", 3: "3 흔들", 2: "2 버팀", 1: "1 유지" };
      var levels = Array.of(5, 4, 3, 2, 1);
      var grid = "";
      levels.forEach(function (v) {
        var gy = getY(v).toFixed(1);
        grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padR) + '" y2="' + gy + '" stroke="#e4dcfb" stroke-dasharray="3 3"/>';
        grid += '<text x="2" y="' + (Number(gy) + 3) + '" font-size="8.5" font-weight="700" fill="#645c84">' + yLabels[v] + '</text>';
      });

      var funcPts = [];
      var safetyPts = [];
      var circles = "";
      var xLabels = "";

      snaps.forEach(function (s, i) {
        var x = snaps.length > 1 ? (padL + i * stepX) : (padL + plotW / 2);
        var yf = getY(s.funcLevel || 1);
        var ys = getY(s.maxRisk || 0);
        funcPts.push(x.toFixed(1) + "," + yf.toFixed(1));
        safetyPts.push(x.toFixed(1) + "," + ys.toFixed(1));
        circles += '<circle cx="' + x.toFixed(1) + '" cy="' + yf.toFixed(1) + '" r="3.8" fill="#7c3aed" stroke="#fff" stroke-width="1.2"/>';
        circles += '<circle cx="' + x.toFixed(1) + '" cy="' + ys.toFixed(1) + '" r="3" fill="#dc2626" stroke="#fff" stroke-width="1"/>';
        if (i === 0 || i === snaps.length - 1 || i === Math.floor(snaps.length / 2)) {
          var d = new Date(s.ts || Date.now());
          var lbl = (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + "시";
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
      var box = byId("cogBarBox");
      if (!box) return;
      var items = Array.of("멍함", "집중력 저하", "과사고", "반추", "현실감 저하", "피주시감·존재감");
      var counts = {};
      items.forEach(function (k) { counts[k] = 0; });
      logs.forEach(function (l) {
        String(l.cog || "").split(",").map(function (s) { return s.trim(); }).forEach(function (t) {
          if (Object.prototype.hasOwnProperty.call(counts, t)) counts[t] += 1;
        });
      });
      var maxVal = Math.max.apply(null, [1].concat(Object.values(counts)));
      box.innerHTML = items.map(function (name) {
        var c = counts[name];
        var pct = Math.round((c / maxVal) * 100);
        return '<div class="bar-row">' +
          '<span class="bar-name">' + name + '</span>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
          '<span class="bar-cnt">' + c + '회</span>' +
        '</div>';
      }).join("");
    }

    function renderTimeOfDay(logs) {
      var box = byId("todBox");
      if (!box) return;
      var buckets = {
        dawn: { label: "새벽(00-06)", count: 0 },
        morning: { label: "오전(06-12)", count: 0 },
        afternoon: { label: "오후(12-18)", count: 0 },
        night: { label: "밤(18-24)", count: 0 }
      };
      logs.forEach(function (l) {
        if (l.type === "하루 끝") return;
        var h = new Date(l.ts || Date.now()).getHours();
        if (h < 6) buckets.dawn.count += 1;
        else if (h < 12) buckets.morning.count += 1;
        else if (h < 18) buckets.afternoon.count += 1;
        else buckets.night.count += 1;
      });
      var list = Object.values(buckets);
      var maxC = Math.max.apply(null, [1].concat(list.map(function (b) { return b.count; })));
      box.innerHTML = list.map(function (b) {
        var barH = Math.max(4, Math.round((b.count / maxC) * 44));
        return '<div class="tod-col">' +
          '<div class="tod-bar-wrap"><div class="tod-bar" style="height:' + barH + 'px;"></div></div>' +
          '<div class="tod-val">' + b.count + '건</div>' +
          '<div class="tod-lbl">' + b.label + '</div>' +
        '</div>';
      }).join("");
    }

    function renderAll() {
      var logs = getFilteredLogs();
      if (byId("kpiTotal")) byId("kpiTotal").textContent = logs.length;
      if (byId("kpiSafety")) byId("kpiSafety").textContent = logs.filter(function (l) { return l.maxRisk >= 3; }).length;

      var funcLogs = logs.filter(function (l) { return l.funcLevel != null && l.funcLevel > 0; });
      var avgFunc = funcLogs.length
        ? (funcLogs.reduce(function (acc, l) { return acc + l.funcLevel; }, 0) / funcLogs.length).toFixed(1)
        : "-";
      if (byId("kpiFuncAvg")) byId("kpiFuncAvg").textContent = avgFunc === "-" ? "-" : (avgFunc + "단계");

      var nightLogs = logs.filter(function (l) { return l.type === "하루 끝"; });
      var medDone = nightLogs.filter(function (l) { return String(l.routine).indexOf("취침약 O") !== -1; }).length;
      if (byId("kpiMed")) byId("kpiMed").textContent = nightLogs.length ? (medDone + "/" + nightLogs.length) : "-";

      var napLogs = logs.filter(function (l) {
        return l.type !== "하루 끝" && (l.napDuration != null || (l.body && l.body.indexOf("낮잠(") !== -1));
      });
      var napDurations = napLogs.map(function (l) {
        if (l.napDuration != null && !isNaN(l.napDuration)) return Number(l.napDuration);
        var m = String(l.body || "").match(/([\d.]+)\s*시간/);
        return m ? Number(m.at(1)) : null;
      }).filter(function (v) { return v !== null && v > 0; });

      var kpiNapEl = byId("kpiNap");
      if (kpiNapEl) {
        if (napLogs.length === 0) {
          kpiNapEl.textContent = "0회";
        } else if (napDurations.length > 0) {
          var avgNap = (napDurations.reduce(function (a, b) { return a + b; }, 0) / napDurations.length).toFixed(1);
          kpiNapEl.textContent = napLogs.length + "회 · " + avgNap + "h";
        } else {
          kpiNapEl.textContent = napLogs.length + "회";
        }
      }

      renderTrendChart(logs);
      renderCogBars(logs);
      renderTimeOfDay(logs);

      var html = logs.map(function (l) {
        var isNight = l.type === "하루 끝";
        var memos = [];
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

      if (byId("logList")) {
        byId("logList").innerHTML = html || '<div style="color:var(--text-sub);font-size:13px;">선택한 기간에 기록이 없습니다.</div>';
      }
    }

    loadMemos();
    renderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
