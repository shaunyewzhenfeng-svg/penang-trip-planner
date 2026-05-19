const tabs = document.querySelectorAll(".tab");
const dayViews = document.querySelectorAll(".day-view");
let stops = document.querySelectorAll(".stop");
const expandAllButton = document.querySelector("#expandAll");
const editToggle = document.querySelector("#editToggle");
const costInputs = document.querySelectorAll(".cost-input");
const grandTotal = document.querySelector("#grandTotal");
const budgetStatus = document.querySelector("#budgetStatus");
const dayTotalEls = {
  day1: document.querySelector("#day1Total"),
  day2: document.querySelector("#day2Total"),
  day3: document.querySelector("#day3Total"),
};
const editableSelector = ".time, .stop-head strong, .stop-head small, .stop-body p";
const savedItinerary = JSON.parse(localStorage.getItem("penangItineraryEdits") || "{}");
const structureVersion = "2026-05-19-card-tools-v2";

function formatRM(value) {
  return `RM${Math.round(value).toLocaleString("en-MY")}`;
}

function updateBudget() {
  const totals = { day1: 0, day2: 0, day3: 0 };

  costInputs.forEach((input) => {
    const day = input.dataset.day;
    const value = Number(input.value || 0);
    totals[day] += Number.isFinite(value) ? value : 0;
  });

  Object.entries(totals).forEach(([day, value]) => {
    dayTotalEls[day].textContent = formatRM(value);
  });

  const total = totals.day1 + totals.day2 + totals.day3;

  grandTotal.textContent = formatRM(total);
  budgetStatus.textContent = `目前总花费 ${formatRM(total)}，住宿另算`;
  budgetStatus.classList.remove("is-over");
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((item) => item.classList.remove("is-active"));
    dayViews.forEach((view) => view.classList.remove("is-active"));

    tab.classList.add("is-active");
    document.querySelector(`#${tab.dataset.day}`).classList.add("is-active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

function setupStops() {
  stops = document.querySelectorAll(".stop");
  stops.forEach((stop, index) => {
  stop.dataset.editId = `stop-${index}`;
  if (!stop.querySelector(".delete-card")) {
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-card";
    deleteButton.type = "button";
    deleteButton.textContent = "删除";
    deleteButton.addEventListener("click", () => {
      stop.remove();
      saveStructure();
      setupStops();
    });
    stop.appendChild(deleteButton);
  }
  const button = stop.querySelector(".stop-head");
  if (button.dataset.bound === "true") {
    return;
  }
  button.dataset.bound = "true";
  if (index < 2) {
    stop.classList.add("is-open");
  }

  button.addEventListener("click", () => {
    if (document.body.classList.contains("is-editing")) {
      return;
    }
    stop.classList.toggle("is-open");
  });
});
}

function saveStructure() {
  const html = {};
  dayViews.forEach((view) => {
    html[view.id] = view.querySelector(".timeline").innerHTML;
  });
  localStorage.setItem("penangItineraryStructure", JSON.stringify(html));
  localStorage.setItem("penangItineraryStructureVersion", structureVersion);
}

function loadStructure() {
  if (localStorage.getItem("penangItineraryStructureVersion") !== structureVersion) {
    localStorage.removeItem("penangItineraryStructure");
    localStorage.removeItem("penangItineraryEdits");
    localStorage.setItem("penangItineraryStructureVersion", structureVersion);
    return;
  }
  const saved = JSON.parse(localStorage.getItem("penangItineraryStructure") || "{}");
  dayViews.forEach((view) => {
    if (saved[view.id]) {
      view.querySelector(".timeline").innerHTML = saved[view.id];
    }
  });
}

function applySavedEdits() {
  stops.forEach((stop) => {
    const saved = savedItinerary[stop.dataset.editId];
    if (!saved) {
      return;
    }

    stop.querySelectorAll(editableSelector).forEach((node, nodeIndex) => {
      if (typeof saved[nodeIndex] === "string") {
        node.innerHTML = saved[nodeIndex];
      }
    });
  });
}

function saveStop(stop) {
  savedItinerary[stop.dataset.editId] = [...stop.querySelectorAll(editableSelector)].map(
    (node) => node.innerHTML
  );
  localStorage.setItem("penangItineraryEdits", JSON.stringify(savedItinerary));
  saveStructure();
}

function setEditing(isEditing) {
  document.body.classList.toggle("is-editing", isEditing);
  editToggle.classList.toggle("is-active", isEditing);
  editToggle.querySelector("span").textContent = isEditing ? "完成" : "编辑";

  stops.forEach((stop) => {
    stop.querySelectorAll(editableSelector).forEach((node) => {
      node.contentEditable = String(isEditing);
      node.spellcheck = false;
    });
  });
}

expandAllButton.addEventListener("click", () => {
  const activeStops = document.querySelectorAll(".day-view.is-active .stop");
  const shouldOpen = [...activeStops].some((stop) => !stop.classList.contains("is-open"));

  activeStops.forEach((stop) => {
    stop.classList.toggle("is-open", shouldOpen);
  });

  expandAllButton.querySelector("span").textContent = shouldOpen ? "收起" : "全部";
});

editToggle.addEventListener("click", () => {
  setEditing(!document.body.classList.contains("is-editing"));
});

function bindEditableInputs() {
  stops.forEach((stop) => {
    stop.querySelectorAll(editableSelector).forEach((node) => {
      if (node.dataset.inputBound === "true") {
        return;
      }
      node.dataset.inputBound = "true";
      node.addEventListener("input", () => saveStop(stop));
    });
  });
}

document.querySelectorAll(".add-card").forEach((button) => {
  button.addEventListener("click", () => {
    const day = document.querySelector(`#${button.dataset.target} .timeline`);
    const card = document.createElement("article");
    card.className = "stop is-open";
    card.innerHTML = `
      <button class="stop-head" type="button">
        <span class="time">时间</span>
        <span><strong>新地点名称</strong><small>这里写一句重点，例如必吃/必拍/必买</small></span>
      </button>
      <div class="stop-body">
        <p><b>Address:</b> 写地址，然后贴 Google Maps 链接</p>
        <p><b>Hours:</b> Tuesday 7:30am-6:30pm；Wednesday 7:30am-6:30pm；其他日子自己改</p>
        <p><b>建议停留:</b> 30分钟</p>
        <p><b>费用:</b> 免费或按消费</p>
        <p><b>停车:</b> 写停车点或停车场地址</p>
        <p><a href="https://www.google.com/maps" target="_blank" rel="noopener">打开 Google Maps</a></p>
      </div>`;
    day.appendChild(card);
    saveStructure();
    setupStops();
    bindEditableInputs();
    setEditing(true);
  });
});

costInputs.forEach((input) => {
  input.addEventListener("input", updateBudget);
});

loadStructure();
setupStops();
bindEditableInputs();
applySavedEdits();
updateBudget();
