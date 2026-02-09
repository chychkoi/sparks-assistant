// Indeed job page parser
(function () {
  function parseIndeedJob(): { title: string; company: string; description: string; url: string } | null {
    try {
      const title =
        document.querySelector('.jobsearch-JobInfoHeader-title')?.textContent?.trim() ||
        document.querySelector('[data-testid="jobsearch-JobInfoHeader-title"]')?.textContent?.trim() ||
        document.querySelector('h1.icl-u-xs-mb--xs')?.textContent?.trim() ||
        document.querySelector('h1')?.textContent?.trim() ||
        '';

      const company =
        document.querySelector('[data-testid="inlineHeader-companyName"]')?.textContent?.trim() ||
        document.querySelector('.jobsearch-InlineCompanyRating-companyHeader')?.textContent?.trim() ||
        document.querySelector('[data-company-name]')?.textContent?.trim() ||
        '';

      const description =
        document.querySelector('#jobDescriptionText')?.textContent?.trim() ||
        document.querySelector('.jobsearch-jobDescriptionText')?.textContent?.trim() ||
        document.querySelector('[id*="jobDescription"]')?.textContent?.trim() ||
        '';

      if (!title && !description) return null;

      return { title, company, description, url: window.location.href };
    } catch {
      return null;
    }
  }

  const jobData = parseIndeedJob();
  if (jobData) {
    chrome.runtime.sendMessage({
      type: 'JOB_PARSED',
      source: 'INDEED',
      data: jobData,
    });
  }
})();
