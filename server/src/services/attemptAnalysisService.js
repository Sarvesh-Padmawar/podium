import { createPrivateVideoUrl } from './cloudinaryDeliveryService.js';
import { analyze as analyzeWithGemini } from './llm/geminiProvider.js';

const maximumVideoBytes = 100 * 1024 * 1024;
const downloadTimeoutMs = 30_000;

async function downloadVideo(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(downloadTimeoutMs),
  });
  if (!response.ok) {
    throw new Error('The saved video could not be downloaded for analysis.');
  }

  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maximumVideoBytes) {
    throw new Error('The video is too large to analyze. Please upload a shorter recording.');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('The saved video could not be downloaded for analysis.');
  }

  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    totalBytes += value.byteLength;
    if (totalBytes > maximumVideoBytes) {
      await reader.cancel();
      throw new Error('The video is too large to analyze. Please upload a shorter recording.');
    }
    chunks.push(Buffer.from(value));
  }

  return Buffer.concat(chunks, totalBytes);
}

export async function analyzeAttemptVideo(attempt, historyBlock) {
  const { url } = createPrivateVideoUrl(attempt.cloudinaryPublicId, attempt.mimeType);
  const videoBuffer = await downloadVideo(url);

  return analyzeWithGemini({
    videoBuffer,
    mimeType: attempt.mimeType,
    topic: attempt.topicText,
    notes: attempt.notes,
    historyBlock,
  });
}
