import { apiRequest, isAuthenticated } from '../api/client.js';

interface JobData {
  title: string;
  company: string;
  description: string;
  url: string;
}

let cachedJobData: { data: JobData; source: string } | null = null;

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message).then(sendResponse).catch((err) => sendResponse({ error: err.message }));
  return true; // Keep channel open for async response
});

async function handleMessage(message: any): Promise<any> {
  switch (message.type) {
    case 'JOB_PARSED':
      cachedJobData = { data: message.data, source: message.source };
      return { success: true };

    case 'GET_JOB_DATA':
      return { jobData: cachedJobData };

    case 'CHECK_AUTH':
      return { authenticated: await isAuthenticated() };

    case 'GENERATE': {
      const { jobTitle, company, jobDescription, jobUrl, source } = message.data;
      const result = await apiRequest('/generations', {
        method: 'POST',
        body: JSON.stringify({ jobTitle, company, jobDescription, jobUrl, source }),
      });
      return result;
    }

    case 'POLL_STATUS': {
      const status = await apiRequest(`/generations/${message.generationId}/status`);
      return status;
    }

    case 'GET_DOWNLOAD_LINK': {
      const link = await apiRequest(`/generations/${message.generationId}/download/${message.format}`);
      return link;
    }

    case 'DOWNLOAD_FILE': {
      const { url, filename } = message;
      chrome.downloads.download({ url: `http://128.140.13.117:3001${url}`, filename });
      return { success: true };
    }

    default:
      return { error: 'Unknown message type' };
  }
}
