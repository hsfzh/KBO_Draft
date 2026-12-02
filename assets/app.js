const DATA_URL = "./assets/data/draft-data.json";

const METRICS = {
  era: {
    key: "era",
    title: "평균자책점과 지명 순번",
    axis: "평균자책점 (점)",
    label: "평균자책점",
    explanation: "평균자책점은 낮을수록 좋습니다.",
    format: (value) => Number(value).toFixed(2),
  },
  strikeoutRate: {
    key: "strikeoutRate",
    title: "탈삼진율과 지명 순번",
    axis: "탈삼진율 (상대 타자 대비 %)",
    label: "탈삼진율",
    explanation: "상대 타자 중 탈삼진 비율입니다. 높을수록 좋습니다.",
    format: (value) => `${Number(value).toFixed(1)}%`,
  },
  walkRate: {
    key: "walkRate",
    title: "볼넷률과 지명 순번",
    axis: "볼넷률 (상대 타자 대비 %)",
    label: "볼넷률",
    explanation: "상대 타자 중 볼넷 비율입니다. 낮을수록 좋습니다.",
    format: (value) => `${Number(value).toFixed(1)}%`,
  },
  whip: {
    key: "whip",
    title: "WHIP와 지명 순번",
    axis: "WHIP",
    label: "WHIP",
    explanation: "이닝당 출루 허용입니다. 낮을수록 좋습니다.",
    format: (value) => Number(value).toFixed(2),
  },
};

const state = {
  data: null,
  year: 2027,
  playerId: "",
  metric: "era",
  revealed: false,
};

const el = {
  yearButtons: [...document.querySelectorAll(".year-button")],
  metricButtons: [...document.querySelectorAll(".metric-button")],
  playerSelect: document.querySelector("#player-select"),
  cohortCount: document.querySelector("#cohort-count"),
  playerCard: document.querySelector("#player-card"),
  playerMonogram: document.querySelector("#player-monogram"),
  playerName: document.querySelector("#player-name"),
  playerSchool: document.querySelector("#player-school"),
  pickStatus: document.querySelector("#pick-status"),
  statGrid: document.querySelector("#stat-grid"),
  revealHint: document.querySelector("#reveal-hint"),
  revealButton: document.querySelector("#reveal-button"),
  outcome: document.querySelector("#outcome"),
  outcomePick: document.querySelector("#outcome-pick"),
  outcomeTeam: document.querySelector("#outcome-team"),
  outcomeCaption: document.querySelector("#outcome-caption"),
  patternSection: document.querySelector("#pattern-section"),
  relationSection: document.querySelector("#relation-section"),
  relationshipSummary: document.querySelector("#relationship-summary"),
  chartPeriod: document.querySelector("#chart-period"),
  chartTitle: document.querySelector("#chart-title"),
  sampleCount: document.querySelector("#sample-count"),
  chart: document.querySelector("#draft-chart"),
  correlationSummary: document.querySelector("#correlation-summary"),
  metricExplanation: document.querySelector("#metric-explanation"),
  dataNote: document.querySelector("#data-note"),
  loadError: document.querySelector("#load-error"),
};

function currentYearData() {
  return state.data?.years.find((year) => year.year === state.year) ?? null;
}

function currentPlayer() {
  return currentYearData()?.players.find((player) => player.id === state.playerId) ?? null;
}

function setHidden(element, hidden) {
  element.hidden = hidden;
}

function setPressed(buttons, selectedValue, attribute) {
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset[attribute] === String(selectedValue)));
  }
}

function playerLabel(player) {
  return `${player.name} · ${player.school}`;
}

function renderYearControls() {
  setPressed(el.yearButtons, state.year, "year");
  const yearData = currentYearData();
  if (!yearData) return;
  el.cohortCount.textContent = `${yearData.analyzedCount}명`;
  el.chartPeriod.textContent = `${state.year}년 · 고교 기록 ${yearData.recordPeriod}`;
  const excluded = yearData.excludedNoStatsCount;
  el.dataNote.textContent = excluded > 0
    ? `${yearData.year}년은 고교 기록이 있는 ${yearData.analyzedCount}명만 비교합니다. 기록이 없는 ${excluded}명은 제외했습니다.`
    : "";
  setHidden(el.dataNote, excluded === 0);
}

function renderPlayerOptions() {
  const yearData = currentYearData();
  el.playerSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "선수 선택";
  el.playerSelect.append(placeholder);
  for (const player of yearData.players) {
    const option = document.createElement("option");
    option.value = player.id;
    option.textContent = playerLabel(player);
    el.playerSelect.append(option);
  }
  el.playerSelect.disabled = false;
  el.playerSelect.value = "";
}

function statMarkup(label, value) {
  const item = document.createElement("div");
  item.className = "stat-item";
  const title = document.createElement("span");
  title.className = "stat-label";
  title.textContent = label;
  const amount = document.createElement("strong");
  amount.className = "stat-value";
  amount.textContent = String(value);
  item.append(title, amount);
  return item;
}

function renderPlayerCard() {
  const player = currentPlayer();
  if (!player) {
    setHidden(el.playerCard, true);
    el.revealButton.disabled = true;
    return;
  }
  el.playerName.textContent = player.name;
  el.playerSchool.textContent = player.school;
  el.playerMonogram.textContent = player.name.slice(0, 1);
  const statusDot = document.createElement("span");
  statusDot.className = "lock-icon";
  statusDot.setAttribute("aria-hidden", "true");
  statusDot.textContent = "●";
  el.pickStatus.replaceChildren(
    statusDot,
    document.createTextNode(state.revealed ? " 지명 결과 공개" : " 지명 결과 비공개"),
  );
  el.pickStatus.classList.toggle("is-revealed", state.revealed);
  el.revealHint.textContent = state.revealed
    ? "지명 결과가 공개되었습니다."
    : "지명 순번은 선택 전까지 가려집니다.";
  el.statGrid.replaceChildren(
    statMarkup("평균자책점", METRICS.era.format(player.era)),
    statMarkup("탈삼진율 · 상대 타자 대비", METRICS.strikeoutRate.format(player.strikeoutRate)),
    statMarkup("볼넷률 · 상대 타자 대비", METRICS.walkRate.format(player.walkRate)),
    statMarkup("WHIP", METRICS.whip.format(player.whip)),
    statMarkup("이닝", player.inningsRaw),
    statMarkup("상대한 타자", Number(player.battersFaced).toLocaleString("ko-KR")),
  );
  el.revealButton.disabled = state.revealed;
  setHidden(el.playerCard, false);
}

function resetReveal() {
  state.revealed = false;
  setHidden(el.outcome, true);
  setHidden(el.patternSection, true);
  setHidden(el.relationSection, true);
  el.chart.replaceChildren();
}

function onYearChange(year) {
  if (year === state.year) return;
  state.year = year;
  state.playerId = "";
  resetReveal();
  renderYearControls();
  renderPlayerOptions();
  renderPlayerCard();
}

function averageRanks(values) {
  const sorted = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const ranks = Array(values.length);
  let start = 0;
  while (start < sorted.length) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].value === sorted[start].value) end += 1;
    const average = ((start + 1) + end) / 2;
    for (let i = start; i < end; i += 1) ranks[sorted[i].index] = average;
    start = end;
  }
  return ranks;
}

function pearsonCorrelation(a, b) {
  const meanA = a.reduce((sum, value) => sum + value, 0) / a.length;
  const meanB = b.reduce((sum, value) => sum + value, 0) / b.length;
  let numerator = 0;
  let sumSqA = 0;
  let sumSqB = 0;
  for (let i = 0; i < a.length; i += 1) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    numerator += da * db;
    sumSqA += da * da;
    sumSqB += db * db;
  }
  const denominator = Math.sqrt(sumSqA * sumSqB);
  return denominator === 0 ? null : numerator / denominator;
}

function spearmanCorrelation(xValues, yValues) {
  if (xValues.length < 2) return null;
  const xRanks = averageRanks(xValues);
  const yRanks = averageRanks(yValues);
  return pearsonCorrelation(xRanks, yRanks);
}

function svgElement(name, attributes = {}, text = "") {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  if (text) element.textContent = text;
  return element;
}

function niceTicks(minValue, maxValue, desiredCount = 5) {
  if (minValue === maxValue) {
    const padding = Math.abs(minValue) > 0 ? Math.abs(minValue) * 0.1 : 1;
    minValue -= padding;
    maxValue += padding;
  }
  const rawStep = (maxValue - minValue) / desiredCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = factor * magnitude;
  const first = Math.ceil(minValue / step) * step;
  const ticks = [];
  for (let value = first; value <= maxValue + step * 0.001; value += step) {
    ticks.push(Number(value.toPrecision(12)));
  }
  return ticks;
}

function drawScatter(players, metric, selectedPlayer) {
  const width = Math.max(320, Math.round(el.chart.clientWidth || 820));
  const height = width < 520 ? 330 : 370;
  const margin = { top: 16, right: 18, bottom: 62, left: width < 520 ? 58 : 68 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const xValues = players.map((player) => Number(player.pick));
  const yValues = players.map((player) => Number(player[metric.key]));
  const xMin = Math.max(0, Math.min(...xValues) - 2);
  const xMax = Math.max(...xValues) + 2;
  let yMin = Math.min(...yValues);
  let yMax = Math.max(...yValues);
  if (yMin === yMax) {
    const padding = Math.abs(yMin) > 0 ? Math.abs(yMin) * 0.1 : 1;
    yMin -= padding;
    yMax += padding;
  } else {
    const padding = (yMax - yMin) * 0.08;
    yMin -= padding;
    yMax += padding;
  }

  const xScale = (value) => margin.left + ((value - xMin) / (xMax - xMin)) * plotWidth;
  const yScale = (value) => margin.top + plotHeight - ((value - yMin) / (yMax - yMin)) * plotHeight;
  const svg = svgElement("svg", {
    class: "scatter-svg",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": `${state.year}년 ${metric.title}. 점에 포커스하거나 마우스를 올리면 선수와 지명 순번을 확인할 수 있습니다.`,
    preserveAspectRatio: "xMidYMid meet",
  });
  const xTicks = niceTicks(xMin, xMax, width < 520 ? 4 : 6);
  const yTicks = niceTicks(yMin, yMax, 5);

  for (const tick of yTicks) {
    const y = yScale(tick);
    svg.append(
      svgElement("line", { x1: margin.left, y1: y, x2: width - margin.right, y2: y, class: "scatter-grid" }),
      svgElement("text", { x: margin.left - 10, y: y + 3, "text-anchor": "end", class: "scatter-tick" }, metric.format(tick)),
    );
  }
  for (const tick of xTicks) {
    const x = xScale(tick);
    svg.append(
      svgElement("line", { x1: x, y1: margin.top, x2: x, y2: margin.top + plotHeight, class: "scatter-grid" }),
      svgElement("text", { x, y: margin.top + plotHeight + 20, "text-anchor": "middle", class: "scatter-tick" }, String(tick)),
    );
  }
  svg.append(
    svgElement("line", { x1: margin.left, y1: margin.top + plotHeight, x2: width - margin.right, y2: margin.top + plotHeight, class: "scatter-axis" }),
    svgElement("line", { x1: margin.left, y1: margin.top, x2: margin.left, y2: margin.top + plotHeight, class: "scatter-axis" }),
    svgElement("text", { x: margin.left + plotWidth / 2, y: height - 12, "text-anchor": "middle", class: "scatter-axis-label" }, "지명 순번 (숫자가 작을수록 빠름)"),
    svgElement("text", { x: 15, y: margin.top + plotHeight / 2, transform: `rotate(-90 15 ${margin.top + plotHeight / 2})`, "text-anchor": "middle", class: "scatter-axis-label" }, metric.axis),
  );

  for (const player of players) {
    const circle = svgElement("circle", {
      cx: xScale(Number(player.pick)),
      cy: yScale(Number(player[metric.key])),
      r: player.id === selectedPlayer?.id ? 6.5 : 4.5,
      class: `scatter-point${player.id === selectedPlayer?.id ? " is-selected" : ""}`,
      tabindex: 0,
      role: "button",
      "aria-label": `${player.name} · ${player.school} · 지명 ${player.pick}번 · ${metric.short} ${metric.format(player[metric.key])} · 선수 기록으로 이동`,
    });
    circle.append(svgElement("title", {}, `${player.name} · ${player.school}\n지명 순번 ${player.pick}\n${metric.short} ${metric.format(player[metric.key])}`));
    circle.addEventListener("click", () => selectChartPlayer(player));
    circle.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectChartPlayer(player);
      }
    });
    svg.append(circle);
  }
  el.chart.replaceChildren(svg);
}

function renderChart() {
  if (!state.revealed || !currentYearData()) return;
  const yearData = currentYearData();
  const players = yearData.players.filter((player) => Number.isFinite(Number(player[METRICS[state.metric].key])));
  const metric = METRICS[state.metric];
  const selected = currentPlayer();
  const x = players.map((player) => Number(player.pick));
  const y = players.map((player) => Number(player[metric.key]));
  const correlation = spearmanCorrelation(x, y);

  el.chartTitle.textContent = metric.title;
  el.sampleCount.textContent = `표본 ${players.length}명`;
  el.metricExplanation.textContent = metric.explanation;
  el.correlationSummary.replaceChildren();
  el.correlationSummary.append(document.createTextNode("관계 정도 "));
  const correlationValue = document.createElement("strong");
  correlationValue.textContent = correlation === null ? "계산 불가" : correlation.toFixed(2);
  el.correlationSummary.append(correlationValue);
  const direction = correlation === null
    ? "유효값이 부족합니다"
    : correlation > 0
      ? `지명 순번이 늦을수록 ${metric.label}도 높아지는 경향`
      : correlation < 0
        ? `지명 순번이 늦을수록 ${metric.label}는 낮아지는 경향`
        : `${metric.label}와 지명 순번에서 뚜렷한 경향이 보이지 않습니다`;
  el.correlationSummary.append(document.createTextNode(` · ${direction}`));
  const relation = correlation === null
    ? `${yearData.year}년 전체 선수의 ${metric.label}와 지명 순번 관계를 계산할 수 없습니다.`
    : Math.abs(correlation) < 0.1
      ? `${yearData.year}년 전체 선수에서는 ${metric.label}와 지명 순번의 뚜렷한 경향이 보이지 않습니다.`
      : `${yearData.year}년 전체 선수에서는 지명 순번이 늦어질수록 ${metric.label} 값이 ${correlation > 0 ? "높아지는" : "낮아지는"} 경향입니다.`;
  el.relationshipSummary.textContent = relation;
  setHidden(el.relationSection, !state.revealed);
  setPressed(el.metricButtons, state.metric, "metric");

  drawScatter(players, metric, selected);
}

function renderOutcome(player) {
  el.outcomePick.textContent = `${player.pick}번`;
  el.outcomeTeam.textContent = player.team;
  el.outcomeCaption.textContent = `${state.year}년 드래프트 · ${player.school}`;
  setHidden(el.outcome, false);
}

function revealOutcome() {
  const player = currentPlayer();
  if (!player) return;
  state.revealed = true;
  renderPlayerCard();
  renderOutcome(player);
  setHidden(el.patternSection, false);
  renderChart();
}

function selectChartPlayer(player) {
  state.playerId = player.id;
  state.revealed = true;
  el.playerSelect.value = player.id;
  renderPlayerCard();
  renderOutcome(player);
  renderChart();
  el.playerCard.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "center",
  });
  el.playerName.focus({ preventScroll: true });
}

function bindEvents() {
  for (const button of el.yearButtons) {
    button.addEventListener("click", () => onYearChange(Number(button.dataset.year)));
  }
  for (const button of el.metricButtons) {
    button.addEventListener("click", () => {
      state.metric = button.dataset.metric;
      renderChart();
    });
  }
  el.playerSelect.addEventListener("change", () => {
    state.playerId = el.playerSelect.value;
    resetReveal();
    renderPlayerCard();
  });
  el.revealButton.addEventListener("click", revealOutcome);
  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    if (!state.revealed || resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      renderChart();
    });
  });
}

async function init() {
  bindEvents();
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`데이터 파일 응답 ${response.status}`);
    state.data = await response.json();
    if (!Array.isArray(state.data.years) || !state.data.years.some((year) => year.year === state.year)) {
      throw new Error("생성된 데이터에서 기본 연도를 찾을 수 없습니다.");
    }
    renderYearControls();
    renderPlayerOptions();
  } catch (error) {
    el.playerSelect.disabled = true;
    el.playerSelect.innerHTML = '<option value="">데이터를 불러오지 못했습니다</option>';
    el.loadError.textContent = `데이터 파일을 읽을 수 없습니다. 먼저 scripts/export_site_data.py를 실행한 뒤 site 폴더를 로컬 서버로 여세요. (${error.message})`;
    setHidden(el.loadError, false);
  }
}

init();

