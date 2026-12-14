// Same call shape as Alert.alert, with a queue so messages never replace confirmations.
export function createAlertController() {
  let queue = [], serial = 0;
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());
  const take = (id) => {
    if (queue[0]?.id !== id) return null;
    const current = queue[0];
    queue = queue.slice(1); emit();
    return current;
  };
  return {
    alert(title, message, buttons, options = {}) {
      queue = [...queue, {
        id: ++serial, title: title || 'Thông báo', message: message || '', options,
        buttons: buttons?.length ? buttons : [{ text: 'Đã hiểu' }],
      }];
      emit();
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getSnapshot: () => queue[0] || null,
    press(id, index) {
      const button = queue[0]?.id === id ? queue[0].buttons[index] : null;
      if (!button || !take(id)) return;
      button.onPress?.();
    },
    dismiss(id) {
      if (queue[0]?.id !== id || queue[0].options.cancelable !== true) return;
      take(id)?.options.onDismiss?.();
    },
    clear() { queue = []; emit(); },
  };
}
export const AppAlert = createAlertController();
