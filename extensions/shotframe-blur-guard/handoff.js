// Runs on https://tools.ucncn.cn/shotframe* at document_idle
// Delivers captured screenshot from chrome.storage.local into ShotFrame via window.postMessage
(function () {
  'use strict';

  function deliverImage() {
    if (!chrome || !chrome.storage || !chrome.storage.local) return;
    chrome.storage.local.get(['sfPendingImage', 'sfPendingName', 'sfPendingAt'], function (data) {
      if (!data || !data.sfPendingImage) return;
      // Ignore stale captures older than 2 minutes
      if (data.sfPendingAt && (Date.now() - data.sfPendingAt > 120000)) {
        chrome.storage.local.remove(['sfPendingImage', 'sfPendingName', 'sfPendingAt']);
        return;
      }
      window.postMessage({
        type: 'SHOTFRAME_IMPORT_IMAGE',
        dataUrl: data.sfPendingImage,
        fileName: data.sfPendingName || 'webpage-capture.png'
      }, '*');
      chrome.storage.local.remove(['sfPendingImage', 'sfPendingName', 'sfPendingAt']);
    });
  }

  deliverImage();
  window.addEventListener('message', function (ev) {
    if (ev.source === window && ev.data && ev.data.type === 'SHOTFRAME_READY') {
      deliverImage();
    }
  });
})();
