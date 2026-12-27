const STORAGE_KEY = "tiago_shift_pro_data_v1";
const NAME_KEY = "tiago_shift_pro_username";
const AGENCY_KEY = "tiago_shift_pro_agency";
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const SHIFT_CYCLE = ["", "日勤", "夜勤", "休日", "振替休日", "有給"];

let currentYear = 2027;
let currentMonth = 1;
let allData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
let editingKey = null;
let modalShift = "";
let modalOtMinutes = 0;

const monthLabel = document.getElementById("currentMonthLabel");
const printMonthLabel = document.getElementById("printMonthLabel");
const tableBody = document.getElementById("shiftTableBody");
const userNameInput = document.getElementById("userNameInput");
const agencyNameInput = document.getElementById("agencyNameInput");
const editModal = document.getElementById("editModal");
const modalDateTitle = document.getElementById("modalDateTitle");
const modalOtDisplay = document.getElementById("modalOtDisplay");
const modalOtDecimal = document.getElementById("modalOtDecimal");
const modalMemo = document.getElementById("modalMemo");
const inputView = document.getElementById("inputView");
const reportView = document.getElementById("reportView");

// 初期復元
const savedName = localStorage.getItem(NAME_KEY);
if (savedName) userNameInput.value = savedName;
userNameInput.addEventListener("input", () => localStorage.setItem(NAME_KEY, userNameInput.value));

const savedAgency = localStorage.getItem(AGENCY_KEY);
if (savedAgency) agencyNameInput.value = savedAgency;
agencyNameInput.addEventListener("input", () => localStorage.setItem(AGENCY_KEY, agencyNameInput.value));

function formatMinutes(min) {
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
}
function formatDecimal(min) {
  return (min / 60).toFixed(2) + "h";
}
function dateKey(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
}

function render() {
  const label = `${currentYear}年${currentMonth}月`;
  monthLabel.textContent = label;
  printMonthLabel.textContent = label;

  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  tableBody.innerHTML = "";

  const counts = { "日勤": 0, "夜勤": 0, "休日": 0, "振替休日": 0, "有給": 0 };
  let totalOtMin = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(currentYear, currentMonth - 1, d);
    const wd = dt.getDay();
    const key = dateKey(currentYear, currentMonth, d);
    const entry = allData[key] || { shift: "", ot: 0, memo: "" };

    if (entry.shift && counts[entry.shift] !== undefined) counts[entry.shift]++;
    totalOtMin += entry.ot || 0;

    const tr = document.createElement("tr");
    const wdClass = wd === 0 ? "sun" : wd === 6 ? "sat" : "";
    const badgeHtml = entry.shift
      ? `<span class="badge badge-${entry.shift}">${entry.shift}</span>`
      : `<span style="color:#94a3b8;">－</span>`;
    const otText = entry.ot > 0 ? formatMinutes(entry.ot) : "－";

    tr.innerHTML = `
      <td class="col-date ${wdClass}">${d}日 (${WEEKDAYS[wd]})</td>
      <td class="col-shift shift-cycle-cell" title="タップで切り替え">${badgeHtml}</td>
      <td class="col-ot">${otText}</td>
      <td class="col-memo">${entry.memo || ""}</td>
    `;

    // 勤務区分セル：ワンタップ循環切り替え
    tr.querySelector(".shift-cycle-cell").addEventListener("click", (e) => {
      e.stopPropagation();
      const nextShift = SHIFT_CYCLE[(SHIFT_CYCLE.indexOf(entry.shift || "") + 1) % SHIFT_CYCLE.length];
      if (!nextShift && !entry.ot && !entry.memo) delete allData[key];
      else allData[key] = { shift: nextShift, ot: entry.ot || 0, memo: entry.memo || "" };
      saveData();
      render();
    });

    tr.addEventListener("click", () => openModal(key, d, wd));
    tableBody.appendChild(tr);
  }

  document.getElementById("countDay").textContent = counts["日勤"];
  document.getElementById("countNight").textContent = counts["夜勤"];
  document.getElementById("countOff").textContent = counts["休日"];
  document.getElementById("countComp").textContent = counts["振替休日"];
  document.getElementById("countPaid").textContent = counts["有給"];
  document.getElementById("totalOt").textContent = formatMinutes(totalOtMin);
  document.getElementById("totalOtDecimal").textContent = `(${formatDecimal(totalOtMin)})`;
}

function renderReport() {
  const label = `${currentYear}年${currentMonth}月`;
  document.getElementById("reportTitle").textContent = `${label} 勤務シフト集計表`;
  document.getElementById("reportUserName").textContent = userNameInput.value || "未入力";
  const today = new Date();
  document.getElementById("reportSubmitDate").textContent = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日`;

  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const counts = { "日勤": 0, "夜勤": 0, "休日": 0, "振替休日": 0, "有給": 0 };
  let totalOtMin = 0;
  let detailHtml = "";

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(currentYear, currentMonth - 1, d);
    const wd = WEEKDAYS[dt.getDay()];
    const key = dateKey(currentYear, currentMonth, d);
    const entry = allData[key] || { shift: "", ot: 0, memo: "" };
    if (entry.shift && counts[entry.shift] !== undefined) counts[entry.shift]++;
    totalOtMin += entry.ot || 0;
    detailHtml += `<tr><td>${d}日(${wd})</td><td>${entry.shift || "－"}</td><td>${entry.ot > 0 ? formatMinutes(entry.ot) : "－"}</td><td>${entry.memo || ""}</td></tr>`;
  }

  const workTotal = counts["日勤"] + counts["夜勤"];
  document.getElementById("reportSummaryBody").innerHTML = `
    <tr>
      <td>${counts["日勤"]}日</td>
      <td>${counts["夜勤"]}日</td>
      <td><strong>${workTotal}日</strong></td>
      <td>${counts["休日"]}日</td>
      <td>${counts["振替休日"]}日</td>
      <td>${counts["有給"]}日</td>
      <td><strong>${formatMinutes(totalOtMin)}</strong><br><small>(${formatDecimal(totalOtMin)})</small></td>
    </tr>
  `;
  document.getElementById("reportDetailBody").innerHTML = detailHtml;
}

// タブ切り替え
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const isReport = btn.dataset.tab === "report";
    inputView.classList.toggle("hidden", isReport);
    reportView.classList.toggle("hidden", !isReport);
    if (isReport) renderReport();
  });
});

// モーダル
function openModal(key, day, wd) {
  editingKey = key;
  const entry = allData[key] || { shift: "", ot: 0, memo: "" };
  modalShift = entry.shift || "";
  modalOtMinutes = entry.ot || 0;
  modalMemo.value = entry.memo || "";
  modalDateTitle.textContent = `${currentYear}年${currentMonth}月${day}日 (${WEEKDAYS[wd]})`;
  updateModalUI();
  editModal.classList.remove("hidden");
}
function updateModalUI() {
  document.querySelectorAll(".shift-select-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.type === modalShift));
  modalOtDisplay.textContent = formatMinutes(modalOtMinutes);
  modalOtDecimal.textContent = `(${formatDecimal(modalOtMinutes)})`;
}
document.querySelectorAll(".shift-select-btn").forEach((btn) => btn.addEventListener("click", () => { modalShift = btn.dataset.type; updateModalUI(); }));
document.getElementById("otMinus").addEventListener("click", () => { modalOtMinutes = Math.max(0, modalOtMinutes - 15); updateModalUI(); });
document.getElementById("otPlus").addEventListener("click", () => { modalOtMinutes = Math.min(720, modalOtMinutes + 15); updateModalUI(); });
document.querySelectorAll(".preset-btn").forEach((btn) => btn.addEventListener("click", () => { modalOtMinutes = Number(btn.dataset.min); updateModalUI(); }));
document.getElementById("modalSave").addEventListener("click", () => {
  if (!editingKey) return;
  const memo = modalMemo.value.trim();
  if (!modalShift && modalOtMinutes === 0 && !memo) delete allData[editingKey];
  else allData[editingKey] = { shift: modalShift, ot: modalOtMinutes, memo };
  saveData();
  render();
  editModal.classList.add("hidden");
});
document.getElementById("modalClose").addEventListener("click", () => editModal.classList.add("hidden"));
editModal.addEventListener("click", (e) => { if (e.target === editModal) editModal.classList.add("hidden"); });

// 月切り替え
document.getElementById("prevMonth").addEventListener("click", () => {
  if (--currentMonth < 1) { currentMonth = 12; currentYear--; }
  render();
  if (!reportView.classList.contains("hidden")) renderReport();
});
document.getElementById("nextMonth").addEventListener("click", () => {
  if (++currentMonth > 12) { currentMonth = 1; currentYear++; }
  render();
  if (!reportView.classList.contains("hidden")) renderReport();
});

// 印刷 / CSV / 保存 / 復元 / クリア
document.getElementById("btnPrint").addEventListener("click", () => window.print());
document.getElementById("btnPrintReport").addEventListener("click", () => window.print());

document.getElementById("btnCopySummary").addEventListener("click", async () => {
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const counts = { "日勤": 0, "夜勤": 0, "休日": 0, "振替休日": 0, "有給": 0 };
  let totalOtMin = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const entry = allData[dateKey(currentYear, currentMonth, d)] || { shift: "", ot: 0 };
    if (entry.shift && counts[entry.shift] !== undefined) counts[entry.shift]++;
    totalOtMin += entry.ot || 0;
  }
  const text = [
    `【${currentYear}年${currentMonth}月 シフト集計】`,
    `氏名：${userNameInput.value || ""}`,
    `日勤：${counts["日勤"]}日`,
    `夜勤：${counts["夜勤"]}日`,
    `出勤計：${counts["日勤"] + counts["夜勤"]}日`,
    `休日：${counts["休日"]}日`,
    `振替休日：${counts["振替休日"]}日`,
    `有給：${counts["有給"]}日`,
    `残業(予定)計：${formatMinutes(totalOtMin)} (${formatDecimal(totalOtMin)})`
  ].join("\n");
  try { await navigator.clipboard.writeText(text); alert("コピーしました！"); }
  catch { prompt("コピーしてください：", text); }
});

document.getElementById("btnCsv").addEventListener("click", () => {
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const rows = [["日付", "曜日", "勤務区分", "残業予定(時:分)", "残業予定(h)", "備考"]];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(currentYear, currentMonth - 1, d);
    const key = dateKey(currentYear, currentMonth, d);
    const entry = allData[key] || { shift: "", ot: 0, memo: "" };
    rows.push([key, WEEKDAYS[dt.getDay()], entry.shift || "", entry.ot > 0 ? formatMinutes(entry.ot) : "0:00", ((entry.ot || 0) / 60).toFixed(2), entry.memo || ""]);
  }
  const csv = "\uFEFF" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = `shift_${currentYear}_${String(currentMonth).padStart(2, "0")}.csv`;
  a.click();
});

document.getElementById("btnBackup").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(allData, null, 2)], { type: "application/json" }));
  a.download = `tiago_shift_backup_${currentYear}_${String(currentMonth).padStart(2, "0")}.json`;
  a.click();
});

document.getElementById("inputRestore").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try { allData = JSON.parse(reader.result); saveData(); render(); alert("復元しました！"); }
    catch { alert("読み込みに失敗しました。"); }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("btnResetMonth").addEventListener("click", () => {
  if (!confirm(`${currentYear}年${currentMonth}月のデータをすべて消去しますか？`)) return;
  const prefix = `${currentYear}-${String(currentMonth).padStart(2, "0")}-`;
  Object.keys(allData).forEach((k) => { if (k.startsWith(prefix)) delete allData[k]; });
  saveData();
  render();
});

// スプラッシュ自動フェードアウト
window.addEventListener("load", () => {
  const splash = document.getElementById("splashScreen");
  if (splash) setTimeout(() => splash.classList.add("fade-out"), 2200);
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

render();
// 備考ワンタップボタンの処理
document.querySelectorAll('.memo-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const memoInput = document.getElementById('modalMemo');
    if (!memoInput) return;

    const text = btn.dataset.memo;
    if (text === '') {
      // クリアボタン
      memoInput.value = '';
    } else {
      const current = memoInput.value.trim();
      if (!current) {
        memoInput.value = text;
      } else if (!current.includes(text)) {
        memoInput.value = `${current} ${text}`;
      }
    }
  });
});
