  function showToast(message) {
    if (!toastRegion) return;
    Array.prototype.forEach.call(toastRegion.children, function (prev) {
      prev.classList.add('is-leaving');
      setTimeout(function () {
        if (prev.parentNode === toastRegion) prev.remove();
      }, 220);
    });
    var item = el('div', 'toast-item');
    var check = el('span', 'toast-check', '✓');
    check.setAttribute('aria-hidden', 'true');
    item.appendChild(check);
    item.appendChild(el('span', '', message));
    toastRegion.appendChild(item);
    setTimeout(function () {
      item.classList.add('is-leaving');
      setTimeout(function () {
        if (item.parentNode === toastRegion) item.remove();
      }, 260);
    }, 1850);
  }
