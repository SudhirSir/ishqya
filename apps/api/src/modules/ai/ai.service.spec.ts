import { AiService } from './ai.service';

describe('AiService', () => {
  const service = new AiService();

  it('generates advisory-only icebreakers tailored to shared interests', () => {
    const res = service.generateIcebreakers({
      partnerName: 'Meera',
      sharedInterests: ['Indie Music', 'Specialty Coffee'],
    });

    expect(res.advisoryOnly).toBe(true);
    expect(res.suggestions.length).toBeGreaterThanOrEqual(2);
    expect(res.suggestions[0]).toContain('Meera');
    expect(res.suggestions[0]).toContain('Indie Music');
  });

  it('flags scam/solicitation patterns in safetyCheck', () => {
    const unsafe = service.checkSafety(
      'Send money on UPI and message me at https://t.me/scam'
    );
    expect(unsafe.safe).toBe(false);
    expect(unsafe.riskLevel).toBe('high');

    const safe = service.checkSafety('Hey! Would you like to grab coffee?');
    expect(safe.safe).toBe(true);
    expect(safe.riskLevel).toBe('low');
  });
});
