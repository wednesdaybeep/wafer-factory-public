(() => {
  "use strict";

  const SAVE_KEY = "waferFactorySave_v2";
  const INITIAL_STOCK = 100_000_000;
  const REWARD_PER_WAFER = 100;
  const GOALS = [
    { target: 25, reward: 500, title: "25枚を納品しよう", description: "最初の設備を整えて、工場を一段階成長させよう。" },
    { target: 50, reward: 1000, title: "50枚を納品しよう", description: "搬送ロボットの導入を目指そう。" },
    { target: 100, reward: 2000, title: "100枚を納品しよう", description: "自動生産ラインの解放が近づいている。" },
    { target: 250, reward: 5000, title: "250枚を納品しよう", description: "工場の生産力をさらに高めよう。" },
    { target: 500, reward: 10000, title: "500枚を納品しよう", description: "本格的な大量生産工場を目指そう。" },
    { target: 1000, reward: 25000, title: "1,000枚を納品しよう", description: "巨大工場への第一歩。" },
    { target: 5000, reward: 100000, title: "5,000枚を納品しよう", description: "生産ラインを拡張しよう。" },
    { target: 10000, reward: 250000, title: "10,000枚を納品しよう", description: "大規模工場を完成させよう。" },
    { target: 100000, reward: 1000000, title: "10万枚を納品しよう", description: "1億枚計画の中間地点へ。" },
    { target: 1000000, reward: 10000000, title: "100万枚を納品しよう", description: "世界規模の生産拠点を目指そう。" },
    { target: INITIAL_STOCK, reward: 0, title: "1億枚をすべて納品しよう", description: "最終目標。すべてのウェハーを製品にしよう。" }
  ];
  const SHOP = [
    { id: "machine", icon: "⚙", name: "追加加工装置", description: "加工装置を増やし、手動加工の時間を短縮。最大5台まで。", price: 1000, unlock: 10, max: 5 },
    { id: "robot", icon: "⇢", name: "搬送ロボット", description: "ウェハーの取り出しから納品までを自動化。", price: 1800, unlock: 25, max: 1 },
    { id: "autoLine", icon: "▤", name: "自動生産ライン", description: "高速で自動加工・納品。ロボット導入後に購入可能。", price: 6000, unlock: 100, max: 1 }
  ];

  function freshState() {
    // Ver.0.1で10枚を納品したプレイヤー向けの引き継ぎスタート。
    return { stock: INITIAL_STOCK - 10, cash: 1000, delivered: 10, machines: 1, robot: false, autoLine: false, processing: false, processStartedAt: 0, lastAutoAt: Date.now(), lastLineAt: Date.now() };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return freshState();
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== 2 || !Number.isFinite(saved.delivered)) return freshState();
      const delivered = Math.max(0, Math.min(INITIAL_STOCK, Math.floor(saved.delivered)));
      return {
        stock: INITIAL_STOCK - delivered,
        cash: Math.max(0, Math.floor(Number(saved.cash) || 0)),
        delivered,
        machines: Math.max(1, Math.min(5, Math.floor(Number(saved.machines) || 1))),
        robot: saved.robot === true,
        autoLine: saved.autoLine === true,
        processing: false,
        processStartedAt: 0,
        lastAutoAt: Date.now(),
        lastLineAt: Date.now()
      };
    } catch (_) { return freshState(); }
  }

  const state = loadState();
  const $ = id => document.getElementById(id);
  const el = {
    stock: $("stockCount"), cash: $("cashCount"), delivered: $("deliveredCount"), level: $("factoryLevel"),
    warehouse: $("warehouseCount"), button: $("startButton"), status: $("processStatus"),
    percent: $("progressPercent"), progress: $("progressFill"), helper: $("helperText"),
    goalTitle: $("goalTitle"), goalDescription: $("goalDescription"), goalReward: $("goalReward"),
    goalFill: $("goalFill"), goalText: $("goalText"), goalPercent: $("goalPercent"),
    nextAction: $("nextActionText"), machineCount: $("machineCount"), processTime: $("processTime"),
    inventoryMachineCount: $("inventoryMachineCount"), robotStatus: $("robotStatus"),
    autoLineStatus: $("autoLineStatus"), shopCash: $("shopCash"), shopList: $("shopList"),
    lineStatus: $("lineStatus"), automationBanner: $("automationBanner"),
    automationTitle: $("automationTitle"), automationText: $("automationText"),
    levelChip: $("levelChip"), toast: $("toast")
  };
  const number = new Intl.NumberFormat("ja-JP");
  const yen = value => "¥" + number.format(value);
  const currentGoalIndex = () => GOALS.findIndex(goal => state.delivered < goal.target);
  const currentGoal = () => GOALS[currentGoalIndex()] || null;
  const processDuration = () => Math.max(900, 3000 / state.machines);

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 2, delivered: state.delivered, cash: state.cash,
        machines: state.machines, robot: state.robot, autoLine: state.autoLine
      }));
    } catch (_) {
      el.helper.textContent = "保存できませんでした。ブラウザの保存設定を確認してください。";
    }
  }
  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("show");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => el.toast.classList.remove("show"), 2400);
  }
  function updateGoal() {
    const goal = currentGoal();
    if (!goal) {
      el.goalTitle.textContent = "全ウェハー納品達成！";
      el.goalDescription.textContent = "1億枚計画を達成しました。巨大工場の完成です。";
      el.goalReward.textContent = "COMPLETE";
      el.goalFill.style.width = "100%";
      el.goalText.textContent = number.format(state.delivered) + " / " + number.format(INITIAL_STOCK) + " 枚";
      el.goalPercent.textContent = "100%";
      el.nextAction.textContent = "最終目標達成！";
      return;
    }
    const previous = currentGoalIndex() === 0 ? 10 : GOALS[currentGoalIndex() - 1].target;
    const span = Math.max(1, goal.target - previous);
    const progress = Math.max(0, Math.min(1, (state.delivered - previous) / span));
    el.goalTitle.textContent = goal.title;
    el.goalDescription.textContent = goal.description;
    el.goalReward.textContent = yen(goal.reward);
    el.goalFill.style.width = (progress * 100) + "%";
    el.goalText.textContent = number.format(state.delivered) + " / " + number.format(goal.target) + " 枚";
    el.goalPercent.textContent = Math.floor(progress * 100) + "%";
    if (!state.robot) el.nextAction.textContent = state.cash >= 1000 ? "まずは設備ショップで「追加加工装置」を購入しよう。" : "加工・納品を続けて資金を貯めよう。";
    else if (!state.autoLine) el.nextAction.textContent = state.delivered < 100 ? "納品を続けて100枚を目指そう。自動生産ラインが解放されるよ。" : "設備ショップで「自動生産ライン」を購入しよう。";
    else el.nextAction.textContent = "自動生産ラインが稼働中！次の納品目標を目指そう。";
  }
  function renderShop() {
    el.shopList.innerHTML = "";
    for (const item of SHOP) {
      const owned = item.id === "machine" ? state.machines - 1 : (state[item.id] ? 1 : 0);
      const unlocked = state.delivered >= item.unlock && (item.id !== "autoLine" || state.robot);
      const maxed = owned >= item.max;
      const affordable = state.cash >= item.price;
      const card = document.createElement("div");
      card.className = "shop-item";
      const icon = document.createElement("div"); icon.className = "shop-icon"; icon.textContent = item.icon;
      const copy = document.createElement("div"); copy.className = "shop-copy";
      const name = document.createElement("strong"); name.textContent = item.name + (item.id === "machine" ? " (" + state.machines + "/5)" : (owned ? " 導入済み" : ""));
      const desc = document.createElement("p"); desc.textContent = item.description;
      const price = document.createElement("span"); price.className = "shop-price"; price.textContent = yen(item.price);
      copy.append(name, desc, price);
      const action = document.createElement("div");
      if (maxed) {
        const tag = document.createElement("span"); tag.className = "shop-lock"; tag.textContent = "最大保有"; action.append(tag);
      } else {
        const btn = document.createElement("button"); btn.className = "buy-button";
        btn.textContent = !unlocked ? "未解放" : (!affordable ? "資金不足" : "購入");
        btn.disabled = !unlocked || !affordable;
        btn.addEventListener("click", () => buy(item.id));
        action.append(btn);
      }
      card.append(icon, copy, action);
      el.shopList.append(card);
    }
  }
  function render() {
    el.stock.textContent = number.format(state.stock) + " 枚";
    el.cash.textContent = yen(state.cash);
    el.delivered.textContent = number.format(state.delivered) + " 枚";
    el.level.textContent = "LV. " + (Math.floor(state.delivered / 25) + 1);
    el.warehouse.textContent = state.stock >= 100000000 ? "1億枚" : number.format(state.stock) + "枚";
    el.machineCount.textContent = "× " + state.machines;
    el.processTime.textContent = "1枚 / " + (processDuration() / 1000).toFixed(1) + "秒";
    el.inventoryMachineCount.textContent = state.machines + "台";
    el.robotStatus.textContent = state.robot ? "導入済み" : "未導入";
    el.autoLineStatus.textContent = state.autoLine ? "稼働中" : "未導入";
    el.shopCash.textContent = yen(state.cash);
    el.levelChip.textContent = state.autoLine ? "AUTOMATED" : state.robot ? "SMART FACTORY" : "STARTER";
    el.lineStatus.textContent = state.autoLine ? "全自動運転" : state.robot ? "ロボット運転" : "手動運転";
    el.automationBanner.classList.toggle("active", state.robot);
    el.automationTitle.textContent = state.autoLine ? "自動生産ライン稼働中" : state.robot ? "搬送ロボット稼働中" : "まだ自動化されていません";
    el.automationText.textContent = state.autoLine ? "1秒ごとに自動で加工・納品しています。" : state.robot ? "約3秒ごとに自動で1枚を加工・納品しています。" : "設備ショップで搬送ロボットを購入すると自動運転が始まります。";
    el.button.disabled = state.processing || state.stock <= 0;
    el.button.textContent = state.processing ? "◌ 加工中..." : "▶ ウェハーを取り出して加工する";
    updateGoal();
    renderShop();
  }
  function completeOne(source) {
    if (state.stock <= 0) return false;
    state.stock -= 1;
    state.delivered += 1;
    state.cash += REWARD_PER_WAFER;
    const goal = currentGoal();
    const previousIndex = GOALS.findIndex(g => g.target === state.delivered);
    if (previousIndex >= 0) {
      const achieved = GOALS[previousIndex];
      state.cash += achieved.reward;
      toast("目標達成！ " + achieved.title + " 報酬 " + yen(achieved.reward));
    } else if (source === "manual") {
      toast("納品完了！ +" + yen(REWARD_PER_WAFER));
    }
    save();
    render();
    if (state.stock === 0) toast("全ウェハーの納品が完了しました！");
    return true;
  }
  function startManual() {
    if (state.processing || state.stock <= 0) return;
    state.processing = true;
    state.processStartedAt = Date.now();
    el.status.textContent = "ウェハーを加工しています...";
    el.helper.textContent = "加工完了までお待ちください。";
    render();
  }
  function buy(id) {
    const item = SHOP.find(entry => entry.id === id);
    if (!item) return;
    const owned = id === "machine" ? state.machines - 1 : (state[id] ? 1 : 0);
    const unlocked = state.delivered >= item.unlock && (id !== "autoLine" || state.robot);
    if (!unlocked || owned >= item.max || state.cash < item.price) return;
    state.cash -= item.price;
    if (id === "machine") state.machines += 1;
    else state[id] = true;
    state.lastAutoAt = Date.now();
    state.lastLineAt = Date.now();
    save();
    render();
    toast(item.name + "を購入しました！");
  }

  let lastUiUpdate = 0;
  window.setInterval(() => {
    const now = Date.now();
    if (state.processing) {
      const progress = Math.min((now - state.processStartedAt) / processDuration(), 1);
      el.progress.style.width = (progress * 100) + "%";
      el.percent.textContent = Math.floor(progress * 100) + "%";
      if (progress >= 1) {
        state.processing = false;
        el.progress.style.width = "100%";
        el.percent.textContent = "100%";
        el.status.textContent = "加工完了！製品を納品しました";
        el.helper.textContent = "1枚を納品し、" + yen(REWARD_PER_WAFER) + "を獲得しました。";
        completeOne("manual");
        window.setTimeout(() => {
          if (!state.processing) {
            el.progress.style.width = "0%";
            el.percent.textContent = "0%";
            el.status.textContent = state.stock > 0 ? "次のウェハーを加工できます" : "全ウェハーを納品しました";
          }
        }, 600);
      }
    }
    if (state.stock > 0 && state.robot && now - state.lastAutoAt >= (state.autoLine ? 1000 : 3000)) {
      state.lastAutoAt = now;
      completeOne("auto");
    }
    if (now - lastUiUpdate > 500) {
      lastUiUpdate = now;
      if (state.robot) render();
    }
  }, 100);

  el.button.addEventListener("click", startManual);
  render();
  save();
})();