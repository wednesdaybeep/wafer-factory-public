(() => {
  "use strict";

  const INITIAL_STOCK = 100_000_000;
  const PROCESS_TIME_MS = 3000;
  const REWARD_PER_WAFER = 100;

  const state = {
    stock: INITIAL_STOCK,
    cash: 0,
    delivered: 0,
    processing: false,
    processStartedAt: 0,
    timerId: null
  };

  const elements = {
    stock: document.getElementById("stockCount"),
    cash: document.getElementById("cashCount"),
    delivered: document.getElementById("deliveredCount"),
    level: document.getElementById("factoryLevel"),
    warehouse: document.getElementById("warehouseCount"),
    button: document.getElementById("startButton"),
    status: document.getElementById("processStatus"),
    percent: document.getElementById("progressPercent"),
    progress: document.getElementById("progressFill"),
    helper: document.getElementById("helperText"),
    goalFill: document.getElementById("goalFill"),
    goalText: document.getElementById("goalText"),
    toast: document.getElementById("toast")
  };

  const numberFormat = new Intl.NumberFormat("ja-JP");
  const yenFormat = new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY",
    maximumFractionDigits: 0
  });

  function formatCount(value) {
    return numberFormat.format(value);
  }

  function factoryLevel() {
    return Math.floor(state.delivered / 10) + 1;
  }

  function render() {
    elements.stock.innerHTML = `${formatCount(state.stock)}<span> 枚</span>`;
    elements.cash.textContent = yenFormat.format(state.cash);
    elements.delivered.innerHTML = `${formatCount(state.delivered)}<span> 枚</span>`;
    elements.level.textContent = `LV. ${factoryLevel()}`;
    elements.warehouse.textContent = state.stock >= 100_000_000
      ? "1億枚"
      : `${formatCount(state.stock)}枚`;

    const goalProgress = Math.min(state.delivered / 10, 1) * 100;
    elements.goalFill.style.width = `${goalProgress}%`;
    elements.goalText.textContent = `${formatCount(state.delivered)} / 10 枚 納品済み`;

    elements.button.disabled = state.processing || state.stock <= 0;
    elements.button.innerHTML = state.processing
      ? '<span class="button-icon">◌</span> 加工中...'
      : '<span class="button-icon">▶</span> ウェハーを取り出して加工する';
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    window.setTimeout(() => elements.toast.classList.remove("show"), 2200);
  }

  function startProcessing() {
    if (state.processing || state.stock <= 0) return;

    state.stock -= 1;
    state.processing = true;
    state.processStartedAt = Date.now();
    elements.status.textContent = "ウェハーを加工しています...";
    elements.helper.textContent = "加工装置が稼働中です。完成までお待ちください。";
    render();
    updateProgress();

    state.timerId = window.setInterval(updateProgress, 50);
  }

  function updateProgress() {
    if (!state.processing) return;

    const elapsed = Date.now() - state.processStartedAt;
    const progress = Math.min(elapsed / PROCESS_TIME_MS, 1);
    const percent = Math.floor(progress * 100);

    elements.progress.style.width = `${percent}%`;
    elements.percent.textContent = `${percent}%`;

    if (progress >= 1) finishProcessing();
  }

  function finishProcessing() {
    if (!state.processing) return;

    window.clearInterval(state.timerId);
    state.timerId = null;
    state.processing = false;
    state.delivered += 1;
    state.cash += REWARD_PER_WAFER;

    elements.progress.style.width = "100%";
    elements.percent.textContent = "100%";
    elements.status.textContent = "加工完了！製品を納品しました";
    elements.helper.textContent = `1枚を納品し、${yenFormat.format(REWARD_PER_WAFER)}を獲得しました。`;

    render();
    showToast(`納品完了！ +${yenFormat.format(REWARD_PER_WAFER)}`);

    if (state.delivered === 10) {
      showToast("目標達成！最初の10枚を納品しました！");
    }

    window.setTimeout(() => {
      if (!state.processing) {
        elements.progress.style.width = "0%";
        elements.percent.textContent = "0%";
        elements.status.textContent = state.stock > 0
          ? "次のウェハーを加工できます"
          : "すべてのウェハーを取り出しました";
        elements.helper.textContent = state.stock > 0
          ? "次の1枚を加工して、工場を成長させよう。"
          : "ウェハー在庫がなくなりました。";
      }
    }, 700);
  }

  elements.button.addEventListener("click", startProcessing);
  render();
})();