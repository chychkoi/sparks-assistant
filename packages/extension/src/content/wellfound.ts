// Wellfound (formerly AngelList Talent) job page parser
(function () {
  let lastSentTitle = '';

  function parseFromNextData(): { title: string; company: string; description: string } | null {
    try {
      const scriptEl = document.querySelector('script#__NEXT_DATA__');
      if (!scriptEl?.textContent) return null;

      const nextData = JSON.parse(scriptEl.textContent);
      const apolloState = nextData?.props?.pageProps?.__APOLLO_STATE__ ||
        nextData?.props?.pageProps?.apolloState;

      if (!apolloState) return null;

      let title = '';
      let company = '';
      let description = '';

      for (const key of Object.keys(apolloState)) {
        const node = apolloState[key];
        if (!node || typeof node !== 'object') continue;

        // JobListingResult or StartupJobPosting objects contain job data
        if (node.__typename === 'JobListingResult' || node.__typename === 'StartupJobPosting' || node.__typename === 'JobListing') {
          title = title || node.title || node.jobTitle || '';
          description = description || node.description || node.descriptionHtml || node.jobDescription || '';
        }

        // Startup objects contain company info
        if (node.__typename === 'Startup' || node.__typename === 'Company') {
          company = company || node.name || node.companyName || '';
        }
      }

      // Strip HTML tags from description if it came from an HTML field
      if (description.includes('<')) {
        const div = document.createElement('div');
        div.innerHTML = description;
        description = (div.textContent || '').trim();
      }

      if (title || description) {
        return { title, company, description };
      }
    } catch {
      // Fall through to CSS fallback
    }
    return null;
  }

  function parseFromDOM(): { title: string; company: string; description: string } | null {
    try {
      const title =
        document.querySelector('h1')?.textContent?.trim() ||
        document.querySelector('[data-test="job-title"]')?.textContent?.trim() ||
        '';

      const company =
        document.querySelector('a[href*="/company/"]')?.textContent?.trim() ||
        document.querySelector('[data-test="company-name"]')?.textContent?.trim() ||
        '';

      const description =
        document.querySelector('[data-test="job-description"]')?.textContent?.trim() ||
        document.querySelector('.description')?.textContent?.trim() ||
        document.querySelector('[class*="description"]')?.textContent?.trim() ||
        '';

      if (!title && !description) return null;

      return { title, company, description };
    } catch {
      return null;
    }
  }

  function parseWellfoundJob(): { title: string; company: string; description: string; url: string } | null {
    const data = parseFromNextData() || parseFromDOM();
    if (!data) return null;
    return { ...data, url: window.location.href };
  }

  function trySend(): boolean {
    const jobData = parseWellfoundJob();
    if (jobData && jobData.title !== lastSentTitle) {
      lastSentTitle = jobData.title;
      chrome.runtime.sendMessage({
        type: 'JOB_PARSED',
        source: 'WELLFOUND',
        data: jobData,
      });
      return true;
    }
    return false;
  }

  // Listen for re-parse requests from popup
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'REQUEST_JOB_DATA') {
      const jobData = parseWellfoundJob();
      if (jobData) {
        lastSentTitle = jobData.title;
        chrome.runtime.sendMessage({ type: 'JOB_PARSED', source: 'WELLFOUND', data: jobData });
        sendResponse({ jobData: { data: jobData, source: 'WELLFOUND' } });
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
