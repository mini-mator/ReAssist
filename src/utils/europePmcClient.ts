export interface VerifiedPaper {
  title: string;
  authorString: string;
  pubYear: string;
  doi?: string;
  abstractText?: string;
  pmid?: string;
  journalTitle?: string;
}

const STOP_WORDS = new Set([
  'a','about','above','after','again','against','all','am','an','and','any','are','aren\'t','as','at','be','because','been','before','being','below','between','both','but','by','can','can\'t','cannot','could','couldn\'t','did','didn\'t','do','does','doesn\'t','doing','don\'t','down','during','each','few','for','from','further','had','hadn\'t','has','hasn\'t','have','haven\'t','having','he','he\'d','he\'ll','he\'s','her','here','here\'s','hers','herself','him','himself','his','how','how\'s','i','i\'d','i\'ll','i\'m','i\'ve','if','in','into','is','isn\'t','it','it\'s','its','itself','let\'s','me','more','most','mustn\'t','my','myself','no','nor','not','of','off','on','once','only','or','other','ought','our','ours','ourselves','out','over','own','same','shan\'t','she','she\'d','she\'ll','she\'s','should','shouldn\'t','so','some','such','than','that','that\'s','the','their','theirs','them','themselves','then','there','there\'s','these','they','they\'d','they\'ll','they\'re','they\'ve','this','those','through','to','too','under','until','up','very','was','wasn\'t','we','we\'d','we\'ll','we\'re','we\'ve','were','weren\'t','what','what\'s','when','when\'s','where','where\'s','which','while','who','who\'s','whom','why','why\'s','with','won\'t','would','wouldn\'t','you','you\'d','you\'ll','you\'re','you\'ve','your','yours','yourself','yourselves',
  'novel','approach','study','derived','modulate','modulates','modulating','review','perspective','mechanisms','mechanism','effects','effect','role','roles','insights','insight','therapeutic','potential','application','applications'
]);

function extractSearchKeywords(text: string): string[] {
  return text
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
}

async function queryEuropePmcApi(q: string): Promise<VerifiedPaper[]> {
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&resultType=core&pageSize=2`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Europe PMC API responded with ${response.status}`);
  }
  const data = await response.json();
  if (data.resultList && Array.isArray(data.resultList.result) && data.resultList.result.length > 0) {
    return data.resultList.result.map((r: any) => ({
      title: r.title,
      authorString: r.authorString || 'Unknown Authors',
      pubYear: r.pubYear || 'Recent',
      doi: r.doi,
      abstractText: r.abstractText,
      pmid: r.pmid,
      journalTitle: r.journalTitle || r.journalInfo?.journal?.title || 'Academic Journal'
    }));
  }
  return [];
}

/**
 * Robust, multi-tier literature search with automatic query normalization & fallback
 */
export const fetchVerifiedLiterature = async (query: string, reviewContext?: string): Promise<VerifiedPaper[]> => {
  try {
    // 1. Direct search with sanitized query (strip quotes, markdown, trailing dots)
    const cleanQuery = query.trim().replace(/^["'`]+|["'`]+$/g, '').replace(/\.$/, '').trim();
    if (cleanQuery) {
      try {
        const results = await queryEuropePmcApi(cleanQuery);
        if (results.length > 0) return results;
      } catch (err) {
        console.warn("Direct Europe PMC search warning:", err);
      }
    }

    // 2. Keyword Conjunction Fallback (Extract top 3-4 salient nouns/terms)
    const combinedText = `${query} ${reviewContext || ''}`;
    const keywords = extractSearchKeywords(combinedText);
    if (keywords.length >= 2) {
      const kwQuery = keywords.slice(0, 4).join(' AND ');
      try {
        const results = await queryEuropePmcApi(kwQuery);
        if (results.length > 0) return results;
      } catch (err) {
        console.warn("Keyword conjunction Europe PMC search warning:", err);
      }
    }

    // 3. Relaxed 2-keyword Fallback
    if (keywords.length >= 2) {
      const relaxedQuery = keywords.slice(0, 2).join(' AND ');
      try {
        const results = await queryEuropePmcApi(relaxedQuery);
        if (results.length > 0) return results;
      } catch (err) {
        console.warn("Relaxed Europe PMC search warning:", err);
      }
    }

    return [];
  } catch (err) {
    console.error("Failed to fetch literature:", err);
    return [];
  }
};
