// Lantern Tide input: mouse clicks and hover selection on cards and
// buttons, plus the full keyboard map (1-5, Space/E, R, Enter).

export function bindMouseInput(root, actions) {
  root.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    if (action === "card") actions.playCard(Number(target.dataset.index));
    else if (action === "end-turn") actions.endTurn();
    else if (action === "redraw") actions.toggleRedraw();
    else if (action === "start") actions.startDuel();
  });

  root.addEventListener("mouseover", (event) => {
    const target = event.target.closest('[data-action="card"]');
    if (target) actions.selectCard(Number(target.dataset.index));
  });
}

export function bindKeyboardInput(actions) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "5") actions.playCard(Number(key) - 1);
    else if (key === " " || key === "e") {
      event.preventDefault();
      actions.endTurn();
    } else if (key === "r") actions.toggleRedraw();
    else if (key === "enter") actions.confirm();
  });
}

export function bindAllInput(root, actions) {
  bindMouseInput(root, actions);
  bindKeyboardInput(actions);
}
