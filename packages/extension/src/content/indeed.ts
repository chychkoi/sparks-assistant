// Indeed job page parser
(function () {
  let lastSentTitle = '';

  function parseIndeedJob(): { title: string; company: string; description: string; url: string } | null {
    try {
      // Check if we're on a search results page (jobs in side panel) or direct job page
      const isSearchPage = window.location.pathname.includes('/jobs');
      const isViewJobPage = window.location.pathname.includes('/viewjob');

      // On search results page, job details are in a right-side panel
      let searchContext: Document | Element = document;
      if (isSearchPage) {
        // The job panel is typically in a container with specific classes or IDs
        const jobPanel = document.querySelector('#jobsearch-ViewjobPaneWrapper') ||
                        document.querySelector('[class*="jobsearch-ViewJobLayout"]') ||
                        document.querySelector('[class*="jobsearch-RightPane"]');
        if (jobPanel) {
          searchContext = jobPanel;
        }
      }

      const title =
        searchContext.querySelector('.jobsearch-JobInfoHeader-title')?.textContent?.trim() ||
        searchContext.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]')?.textContent?.trim() ||
        searchContext.querySelector('h2.jobTitle span')?.getAttribute('title')?.trim() ||
        searchContext.querySelector('h2.jobTitle')?.textContent?.trim() ||
        searchContext.querySelector('h1.icl-u-xs-mb--xs')?.textContent?.trim() ||
        searchContext.querySelector('h1')?.textContent?.trim() ||
        '';

      const company =
        searchContext.querySelector('[data-testid="inlineHeader-companyName"]')?.textContent?.trim() ||
        searchContext.querySelector('[data-testid="company-name"]')?.textContent?.trim() ||
        searchContext.querySelector('.jobsearch-InlineCompanyRating-companyHeader')?.textContent?.trim() ||
        searchContext.querySelector('[data-company-name]')?.textContent?.trim() ||
        searchContext.querySelector('[data-testid="companyName"]')?.textContent?.trim() ||
        '';

      const description =
        searchContext.querySelector('#jobDescriptionText')?.textContent?.trim() ||
        searchContext.querySelector('.jobsearch-JobComponent-description')?.textContent?.trim() ||
        searchContext.querySelector('.jobsearch-jobDescriptionText')?.textContent?.trim() ||
        searchContext.querySelector('[id*="jobDescriptionText"]')?.textContent?.trim() ||
        searchContext.querySelector('[id*="jobDescription"]')?.textContent?.trim() ||
        '';

      if (!title || !description || description.length < 100) return null;

      // Try to get the actual job URL from vjk parameter or data attributes
      let jobUrl = window.location.href;
      if (isSearchPage) {
        const urlParams = new URLSearchParams(window.location.search);
        const vjk = urlParams.get('vjk');
        if (vjk) {
          jobUrl = `https://www.indeed.com/viewjob?jk=${vjk}`;
        }
      }

      return { title, company, description, url: jobUrl };
    } catch {
      return null;
    }
  }

  function trySend(): boolean {
    const jobData = parseIndeedJob();
    if (jobData && jobData.title !== lastSentTitle) {
      lastSentTitle = jobData.title;
      chrome.runtime.sendMessage({
        type: 'JOB_PARSED',
        source: 'INDEED',
        data: jobData,
      });
      return true;
    }
    return false;
  }

  // Listen for re-parse requests from popup
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'REQUEST_JOB_DATA') {
      const jobData = parseIndeedJob();
      if (jobData) {
        lastSentTitle = jobData.title;
        chrome.runtime.sendMessage({ type: 'JOB_PARSED', source: 'INDEED', data: jobData });
        sendResponse({ jobData: { data: jobData, source: 'INDEED' } });
      } else {
        sendResponse({ jobData: null });
      }
      return true;
    }
  });

  // Try after a short delay to let the page load
  setTimeout(() => {
    trySend();
  }, 1000);

  // Watch for job panel changes (search results page loads jobs in a side panel)
  const observer = new MutationObserver((mutations) => {
    // Only trigger if there are significant DOM changes
    // This prevents excessive parsing on every tiny change
    const hasSignificantChange = mutations.some(m =>
      m.addedNodes.length > 0 || m.removedNodes.length > 0
    );
    if (hasSignificantChange) {
      trySend();
    }
  });

  // Observe the entire body for changes
  observer.observe(document.body, { childList: true, subtree: true });

  // Also listen for URL changes (for single-page app navigation)
  let lastUrl = window.location.href;
  setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(() => trySend(), 500);
    }
  }, 1000);
})();
