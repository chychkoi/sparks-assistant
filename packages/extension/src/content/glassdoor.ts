// Glassdoor job page parser
(function () {
  let lastSentTitle = '';

  function parseGlassdoorJob(): { title: string; company: string; description: string; url: string } | null {
    try {
      const title =
        document.querySelector('[data-test="job-title"]')?.textContent?.trim() ||
        document.querySelector('.css-1vg6q84')?.textContent?.trim() ||
        document.querySelector('h1')?.textContent?.trim() ||
        '';

      const company =
        document.querySelector('[data-test="employer-name"]')?.textContent?.trim() ||
        document.querySelector('.css-87uc0g')?.textContent?.trim() ||
        document.querySelector('.employerName')?.textContent?.trim() ||
        '';

      const description =
        document.querySelector('[data-test="job-description"]')?.textContent?.trim() ||
        document.querySelector('.jobDescriptionContent')?.textContent?.trim() ||
        document.querySelector('.desc')?.textContent?.trim() ||
        '';

      if (!title && !description) return null;

      return { title, company, description, url: window.location.href };
    } catch {
      return null;
    }
  }

  function trySend(): boolean {
    const jobData = parseGlassdoorJob();
    if (jobData && jobData.title !== lastSentTitle) {
      lastSentTitle = jobData.title;
      chrome.runtime.sendMessage({
        type: 'JOB_PARSED',
        source: 'GLASSDOOR',
        data: jobData,
      });
      return true;
    }
    return false;
  }

  // Listen for re-parse requests from popup
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'REQUEST_JOB_DATA') {
      const jobData = parseGlassdoorJob();
      if (jobData) {
        lastSentTitle = jobData.title;
        chrome.runtime.sendMessage({ type: 'JOB_PARSED', source: 'GLASSDOOR', data: jobData });
        sendResponse({ jobData: { data: jobData, source: 'GLASSDOOR' } });
      } else {
        sendResponse({ jobData: null });
      }
      return true;
    }
  });

  // Try immediately
  trySend();

  // Watch for dynamic content changes
  const observer = new MutationObserver(() => {
    trySend();
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
