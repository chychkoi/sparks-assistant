// Glassdoor job page parser
(function () {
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

  const jobData = parseGlassdoorJob();
  if (jobData) {
    chrome.runtime.sendMessage({
      type: 'JOB_PARSED',
      source: 'GLASSDOOR',
      data: jobData,
    });
  }
})();
