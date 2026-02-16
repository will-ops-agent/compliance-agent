/**
 * OpenSanctions API client for sanctions/PEP screening
 * Free tier: https://www.opensanctions.org/api/
 */

export interface SanctionsMatch {
  source: string;
  match: string;
  confidence: number;
  listType: string;
}

export interface SanctionsResult {
  hit: boolean;
  matches: SanctionsMatch[];
  checkedAt: string;
  listVersion: string;
}

// Known sanctioned addresses (OFAC SDN list - sample)
// In production, this would be fetched from OpenSanctions API
const KNOWN_SANCTIONED_ADDRESSES = new Set([
  // Tornado Cash addresses (OFAC sanctioned Aug 2022)
  "0x8589427373d6d84e98730d7795d8f6f8731fda16",
  "0x722122df12d4e14e13ac3b6895a86e84145b6967",
  "0xdd4c48c0b24039969fc16d1cdf626eab821d3384",
  "0xd90e2f925da726b50c4ed8d0fb90ad053324f31b",
  "0xd96f2b1c14db8458374d9aca76e26c3d18364307",
  // Lazarus Group linked
  "0x098b716b8aaf21512996dc57eb0615e2383e2f96",
  "0xa7e5d5a720f06526557c513402f2e6b5fa20b008",
  // Add more as needed from OFAC SDN
]);

// Mixer addresses for heuristic detection
const KNOWN_MIXER_ADDRESSES = new Set([
  "0xd90e2f925da726b50c4ed8d0fb90ad053324f31b",
  "0x169ad27a470d064dede56a2d3ff727986b15d52b",
  "0x0836222f2b2b24a3f36f98668ed8f0b38d1a872f",
]);

export async function checkSanctions(address: string): Promise<SanctionsResult> {
  const normalizedAddress = address.toLowerCase();
  const now = new Date().toISOString();
  
  // Check against known sanctioned addresses
  if (KNOWN_SANCTIONED_ADDRESSES.has(normalizedAddress)) {
    return {
      hit: true,
      matches: [
        {
          source: "ofac_sdn",
          match: "Address appears on OFAC Specially Designated Nationals list",
          confidence: 1.0,
          listType: "sanctions",
        },
      ],
      checkedAt: now,
      listVersion: "2026-02-16",
    };
  }

  // In production: Call OpenSanctions API
  // const response = await fetch(`https://api.opensanctions.org/match/default`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({
  //     schema: 'CryptoWallet',
  //     properties: { address: [address] }
  //   })
  // });

  return {
    hit: false,
    matches: [],
    checkedAt: now,
    listVersion: "2026-02-16",
  };
}

export function checkMixerInteraction(address: string): boolean {
  return KNOWN_MIXER_ADDRESSES.has(address.toLowerCase());
}
