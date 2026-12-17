// Also cover links opened directly or in another tab.
const noticeId = location.pathname.match(/^\/Indexes\/viewLiveTenderDetails\/(\d+)(?:\/|$)/)?.[1];
if (noticeId) chrome.storage.local.set({['viewed:' + noticeId]: true});
