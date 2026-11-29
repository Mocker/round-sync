import type { NanoAvailability, NanoRuntimeStatus } from '../types/clinical';

interface ChromeLanguageModelGlobal {
  availability?: (options?: Record<string, unknown>) => Promise<string>;
  create?: (options?: Record<string, unknown>) => Promise<{
    destroy?: () => void;
  }>;
}

function getPromptApiGlobal(): ChromeLanguageModelGlobal | null {
  const g = globalThis as unknown as {
    LanguageModel?: ChromeLanguageModelGlobal;
    ai?: { languageModel?: ChromeLanguageModelGlobal };
  };
  return g.LanguageModel ?? g.ai?.languageModel ?? null;
}

export async function checkChromeNanoStatus(): Promise<NanoRuntimeStatus> {
  const api = getPromptApiGlobal();
  if (!api || typeof api.availability !== 'function') {
    return {
      availability: 'unavailable',
      detail:
        'Chrome Prompt API not detected in this browser; hybrid mode will automatically fall back to Cloud Gemini.',
    };
  }

  try {
    const raw = (await api.availability()).toLowerCase();
    let availability: NanoAvailability = 'unavailable';
    if (raw === 'available' || raw === 'readily') {
      availability = 'available';
    } else if (raw === 'downloadable' || raw === 'after-download') {
      availability = 'downloadable';
    } else if (raw === 'downloading') {
      availability = 'downloading';
    }

    const detailMap: Record<NanoAvailability, string> = {
      available: 'Gemini Nano is downloaded and ready for zero-cost offline triage.',
      downloadable:
        'Gemini Nano is supported in Chrome and ready to download on first activation.',
      downloading: 'Gemini Nano weights are downloading in Chrome.',
      unavailable:
        'On-device Gemini Nano unavailable on this browser profile; Cloud Gemini fallback active.',
    };

    return {
      availability,
      detail: detailMap[availability],
    };
  } catch {
    return {
      availability: 'unavailable',
      detail: 'Unable to query Chrome Prompt API; Cloud Gemini fallback ready.',
    };
  }
}
