import { LibreTranslateProvider } from '../src/providers/translation/libretranslate.provider';
import { SpeakerSegment } from '../src/common/types';

describe('LibreTranslateProvider', () => {
  const mockConfig = { get: jest.fn().mockReturnValue('http://localhost:5000') };
  let provider: LibreTranslateProvider;

  beforeEach(() => {
    provider = new LibreTranslateProvider(mockConfig as never);
    jest.restoreAllMocks();
  });

  it('translates segments via LibreTranslate API', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ translatedText: 'Hola mundo' }),
    }) as jest.Mock;

    const segments: SpeakerSegment[] = [
      { speakerId: 's1', startMs: 0, endMs: 1000, text: 'Hello world' },
    ];

    const result = await provider.translate(segments, 'en', 'es');
    expect(result[0].translatedText).toBe('Hola mundo');
  });

  it('health check returns true when API responds', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as jest.Mock;
    expect(await provider.healthCheck()).toBe(true);
  });
});
