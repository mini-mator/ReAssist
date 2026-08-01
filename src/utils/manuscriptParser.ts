export interface ParsedMetrics {
  wordCount: number;
  totalCitations: number;
  uniqueReferences: number;
  bibliographyCount: number;
  topReferences: { id: string; count: number }[];
  title: string;
  titleWordCount: number;
  abstractWordCount: number;
  keywordsCount: number;
  hasDataAvailability: boolean;
  hasConflictOfInterest: boolean;
  hasOrcid: boolean;
  orcidCount: number;
  hasAffiliations: boolean;
  referenceFormatValid: boolean;
  referenceFormatStyle: string;
  figuresDetectedCount: number;
  tablesDetectedCount: number;
  highResSpecDeclared: boolean;
}

export const parseManuscript = (text: string): ParsedMetrics => {
  if (!text || text.trim().length === 0) {
    return {
      wordCount: 0,
      totalCitations: 0,
      uniqueReferences: 0,
      bibliographyCount: 0,
      topReferences: [],
      title: '',
      titleWordCount: 0,
      abstractWordCount: 0,
      keywordsCount: 0,
      hasDataAvailability: false,
      hasConflictOfInterest: false,
      hasOrcid: false,
      orcidCount: 0,
      hasAffiliations: false,
      referenceFormatValid: false,
      referenceFormatStyle: 'None',
      figuresDetectedCount: 0,
      tablesDetectedCount: 0,
      highResSpecDeclared: false
    };
  }

  // 1. Basic word count
  const words = text.trim().split(/\s+/);
  const wordCount = words.length === 1 && words[0] === '' ? 0 : words.length;

  // 2. Title Extraction & Word Count
  let title = '';
  const titleMatch = text.match(/(?:^|\n)\s*(?:#*\s*)?(?:Title:\s*)?([^\n]+)/i);
  if (titleMatch) {
    title = titleMatch[1].replace(/^#+\s*/, '').replace(/^Title:\s*/i, '').trim();
  }
  const titleWordCount = title ? title.split(/\s+/).length : 0;

  // 3. Abstract Extraction & Word Count
  let abstractWordCount = 0;
  const abstractMatch = text.match(/(?:^|\n)\s*(?:#*\s*)?Abstract\b[:\s]*([\s\S]*?)(?=(?:\n\s*(?:#*\s*)?(?:Keywords?|Key words?|Introduction|Background|1\.\s+Introduction)\b|\n\n\n|$))/i);
  if (abstractMatch && abstractMatch[1]) {
    const abstractWords = abstractMatch[1].trim().split(/\s+/);
    abstractWordCount = abstractWords.length;
  }

  // 4. Keywords Count
  let keywordsCount = 0;
  const keywordMatch = text.match(/(?:^|\n)\s*(?:#*\s*)?(?:Keywords?|Key words?)\b[:\s]*([^\n]+)/i);
  if (keywordMatch && keywordMatch[1]) {
    const rawKeywords = keywordMatch[1].split(/[,;•|]/).map(k => k.trim()).filter(k => k.length > 0);
    keywordsCount = rawKeywords.length;
  }

  // 5. Required Statements
  const hasDataAvailability = /(?:Data Availability|Data and Materials Availability|Availability of data and materials|Data Sharing Statement|Data Accessibility|Open Data Statement|Code and Data Availability)\b/i.test(text);
  const hasConflictOfInterest = /(?:Conflict(?:s)? of Interest|Competing Interests|Declaration of Competing Interest|Disclosure Statement|Financial Disclosure|Conflicts and Competing Interests)\b/i.test(text);

  // 6. Author Affiliations & ORCIDs
  const orcidRegex = /\b(?:https?:\/\/orcid\.org\/)?0000-000[1-3]-[0-9]{4}-[0-9]{3}[0-9X]\b/gi;
  const orcidMatches = text.match(orcidRegex) || [];
  const orcidCount = orcidMatches.length;
  const hasOrcid = orcidCount > 0;
  
  const hasAffiliations = /\b(Department|Faculty|University|Institute|School|College|Hospital|Center|Centre|Laboratory|Division)\b/i.test(text);

  // 7. Separate Body Text from Bibliography Section
  const refHeaderMatch = text.match(/(?:^|\n)\s*(?:#*\s*)?(References|Bibliography|Literature Cited|References Cited)\b/i);
  let bodyText = text;
  let bibText = "";

  if (refHeaderMatch && refHeaderMatch.index !== undefined) {
    bodyText = text.substring(0, refHeaderMatch.index);
    bibText = text.substring(refHeaderMatch.index);
  }

  // 7a. Parse Bibliography Section Items
  let bibliographyCount = 0;
  const bibNumberedSet = new Set<number>();
  if (bibText) {
    // Check numbered entries: e.g. "1. Author...", "[1] Author...", "1 Author..."
    const bibNumberedRegex = /(?:^|\n)\s*(?:\[(\d+)\]|(\d+)\.|\((\d+)\))\s+([^\n]+)/g;
    let bMatch;
    while ((bMatch = bibNumberedRegex.exec(bibText)) !== null) {
      const num = parseInt(bMatch[1] || bMatch[2] || bMatch[3], 10);
      if (!isNaN(num)) bibNumberedSet.add(num);
    }
    
    if (bibNumberedSet.size > 0) {
      bibliographyCount = bibNumberedSet.size;
    } else {
      // Check author-date bibliography lines (non-empty lines starting with author name / year)
      const bibLines = bibText.split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 25 && !/^(?:#*\s*)?(?:References|Bibliography)/i.test(l));
      bibliographyCount = bibLines.length;
    }
  }

  // 7b. Comprehensive In-Text Citation Parsing
  const refCounts: Record<string, number> = {};
  let totalCitations = 0;
  let numberedCitationHits = 0;
  let authorDateCitationHits = 0;

  // (i) Numbered Brackets with full range support: [1], [1, 2], [1-5], [1–5], [1, 3-7, 12]
  const bracketCitationRegex = /\[([\d\s,–—\-]+)\]/g;
  let bracketMatch;
  while ((bracketMatch = bracketCitationRegex.exec(bodyText)) !== null) {
    const rawContent = bracketMatch[1].trim();
    if (!rawContent || !/\d/.test(rawContent)) continue;

    const parts = rawContent.split(/[,]/);

    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.includes('-') || trimmed.includes('–') || trimmed.includes('—')) {
        const [startStr, endStr] = trimmed.split(/[-–—]/).map(s => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 100) {
          for (let n = start; n <= end; n++) {
            const id = `Ref[${n}]`;
            refCounts[id] = (refCounts[id] || 0) + 1;
            totalCitations++;
            numberedCitationHits++;
          }
        }
      } else {
        const num = parseInt(trimmed, 10);
        if (!isNaN(num)) {
          const id = `Ref[${num}]`;
          refCounts[id] = (refCounts[id] || 0) + 1;
          totalCitations++;
          numberedCitationHits++;
        }
      }
    }
  }

  // (ii) Author-Date In-Text Citations (e.g. "(Park et al., 2025; Wang et al., 2024)", "Moghaddam et al. (2025)")
  // Parenthetical citations
  const parentheticalAuthorDateRegex = /\(([^)]*?\b(?:19|20)\d{2}[a-z]?[^)]*?)\)/g;
  let parenMatch;
  while ((parenMatch = parentheticalAuthorDateRegex.exec(bodyText)) !== null) {
    const inner = parenMatch[1].trim();
    // Split multiple citations in one parenthesis by semicolon or comma before author
    const entries = inner.split(/;\s*/);
    for (const entry of entries) {
      const authYearMatch = entry.match(/([A-Za-z\s.,&]+?)[,\s]+((?:19|20)\d{2}[a-z]?)/);
      if (authYearMatch) {
        const author = authYearMatch[1].trim();
        const year = authYearMatch[2].trim();
        // Skip common non-author false positives
        if (/^(?:see|e\.g\.|i\.e\.|Figure|Table|Fig)\b/i.test(author)) continue;
        const key = `${author}, ${year}`;
        refCounts[key] = (refCounts[key] || 0) + 1;
        totalCitations++;
        authorDateCitationHits++;
      }
    }
  }

  // Narrative citations e.g. "Park et al. (2025)"
  const narrativeAuthorDateRegex = /\b([A-Z][a-zA-Z\s.-]+(?:\s+et\s+al\.|\s+and\s+[A-Z][a-zA-Z.-]+)?)\s*\(((?:19|20)\d{2}[a-z]?)\)/g;
  let narrMatch;
  while ((narrMatch = narrativeAuthorDateRegex.exec(bodyText)) !== null) {
    const author = narrMatch[1].trim();
    const year = narrMatch[2].trim();
    if (/^(?:Figure|Fig\.|Table)\b/i.test(author)) continue;
    const key = `${author}, ${year}`;
    refCounts[key] = (refCounts[key] || 0) + 1;
    totalCitations++;
    authorDateCitationHits++;
  }

  // Calculate unique references
  const inTextUniqueCount = Object.keys(refCounts).length;
  const uniqueReferences = bibliographyCount > 0 
    ? Math.max(bibliographyCount, inTextUniqueCount)
    : inTextUniqueCount;

  const topReferences = Object.entries(refCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({ id, count }));

  // Reference Format Evaluation
  let referenceFormatStyle = 'Unrecognized';
  let referenceFormatValid = false;
  if (numberedCitationHits > authorDateCitationHits && numberedCitationHits > 0) {
    referenceFormatStyle = 'Vancouver / Numbered';
    referenceFormatValid = true;
  } else if (authorDateCitationHits > 0) {
    referenceFormatStyle = 'Harvard / Author-Date';
    referenceFormatValid = true;
  } else if (uniqueReferences > 0) {
    referenceFormatValid = true;
    referenceFormatStyle = 'Standard';
  }

  // 8. Figures, Tables & High-Resolution Asset Declarations
  const figuresDetectedCount = (text.match(/\b(Figure|Fig\.)\s*[S]?\d+/gi) || []).length;
  const tablesDetectedCount = (text.match(/\bTable\s*[S]?\d+/gi) || []).length;
  const highResSpecDeclared = /\b(300\s*dpi|600\s*dpi|1200\s*dpi|vector|TIFF|EPS|high-resolution|high\s+resolution)\b/i.test(text);

  return {
    wordCount,
    totalCitations,
    uniqueReferences,
    bibliographyCount,
    topReferences,
    title,
    titleWordCount,
    abstractWordCount,
    keywordsCount,
    hasDataAvailability,
    hasConflictOfInterest,
    hasOrcid,
    orcidCount,
    hasAffiliations,
    referenceFormatValid,
    referenceFormatStyle,
    figuresDetectedCount,
    tablesDetectedCount,
    highResSpecDeclared
  };
};
