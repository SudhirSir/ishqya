import { Injectable } from '@nestjs/common';
import { GenerateIcebreakersDto } from './dto/generate-icebreakers.dto';
import { SuggestBioDto } from './dto/suggest-bio.dto';

export interface SafetyCheckResult {
  safe: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  flags: string[];
}

@Injectable()
export class AiService {
  generateIcebreakers(dto: GenerateIcebreakersDto): {
    suggestions: string[];
    advisoryOnly: true;
  } {
    const interests = (dto.sharedInterests ?? []).filter(Boolean);
    const name = dto.partnerName?.trim();
    const greeting = name ? `Hey ${name}` : 'Hey';

    const suggestions: string[] = [];

    if (interests[0]) {
      suggestions.push(
        `${greeting}! Noticed we're both into ${interests[0]} — what's your all-time favorite pick lately?`
      );
    }
    if (interests[1]) {
      suggestions.push(
        `Quick debate: what's the most underrated thing about ${interests[1]}?`
      );
    }

    suggestions.push(
      `${greeting}! Coffee, late-night drive, or a spontaneous Random Video Chat — what's your ideal Friday vibe?`
    );

    return {
      suggestions: suggestions.slice(0, 3),
      advisoryOnly: true,
    };
  }

  suggestBio(dto: SuggestBioDto): {
    suggestions: string[];
    advisoryOnly: true;
  } {
    const interests = (dto.interests ?? []).slice(0, 3);
    const interestLine =
      interests.length > 0 ? interests.join(', ') : 'good music & great conversations';

    return {
      suggestions: [
        `Big on ${interestLine}. Looking for genuine energy, good laughs, and meaningful connections.`,
        `Always up for ${interestLine}. Let's skip small talk and vibe on a live chat.`,
      ],
      advisoryOnly: true,
    };
  }

  checkSafety(text: string): SafetyCheckResult {
    const lower = text.toLowerCase();
    const flags: string[] = [];

    if (/https?:\/\/|bit\.ly|t\.me\/|telegram|whatsapp\s*me/i.test(lower)) {
      flags.push('external_solicitation_link');
    }
    if (/(send\s+money|upi|crypto|investment\s+guaranteed|otp\s+code)/i.test(lower)) {
      flags.push('financial_or_scam_pattern');
    }
    if (/(kill\s+you|hate\s+speech)/i.test(lower)) {
      flags.push('abusive_language');
    }

    const riskLevel: SafetyCheckResult['riskLevel'] =
      flags.length >= 2 ? 'high' : flags.length === 1 ? 'medium' : 'low';

    return {
      safe: flags.length === 0,
      riskLevel,
      flags,
    };
  }
}
