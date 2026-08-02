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

export const splitBodyAndBibliography = (text: string): { bodyText: string; bibText: string; headerIndex: number } => {
  const robustHeaderRegex = /(?:^|\n)\s*(?:#*\s*)?(?:\*{1,2}\s*)?(?:\d+[\.\)]\s*|[IVXLCDM]+[\.\)]\s*)?(References|Bibliography|Literature Cited|References Cited|Works Cited|Reference List)\b[^\n]*/gi;
  
  let match;
  let bestHeaderIndex = -1;
  while ((match = robustHeaderRegex.exec(text)) !== null) {
    const afterText = text.substring(match.index);
    if (/(?:^|\n)\s*(?:\[\d+\]|\d+\.|\(\d+\))\s+[A-Z]/m.test(afterText) || 
        /(?:^|\n)\s*[A-Z][a-zA-Z\s.,&]+?\s*\(\d{4}\)/m.test(afterText) ||
        /(?:^|\n)\s*[A-Z][a-zA-Z\s.,&]+?\s+\d{4}/m.test(afterText)) {
      bestHeaderIndex = match.index;
    } else if (bestHeaderIndex === -1) {
      bestHeaderIndex = match.index;
    }
  }

  if (bestHeaderIndex !== -1) {
    return {
      bodyText: text.substring(0, bestHeaderIndex),
      bibText: text.substring(bestHeaderIndex),
      headerIndex: bestHeaderIndex
    };
  }

  return {
    bodyText: text,
    bibText: "",
    headerIndex: -1
  };
};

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
  const { bodyText, bibText } = splitBodyAndBibliography(text);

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
        .filter(l => l.length > 25 && !/^(?:#*\s*)?(?:\*{1,2}\s*)?(?:\d+[\.\)]\s*)?(?:References|Bibliography|Literature Cited|References Cited|Works Cited|Reference List)/i.test(l));
      bibliographyCount = bibLines.length;
    }
  }

  // 7b. Comprehensive In-Text Citation Parsing
  const refCounts: Record<string, number> = {};
  let totalCitations = 0;
  const inTextNumberedSet = new Set<number>();

  // (i) First pass: Check Numbered Brackets [1], [1, 2], [1-5], [1–5], [1, 3-7, 12]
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
            const id = `[${n}]`;
            refCounts[id] = (refCounts[id] || 0) + 1;
            totalCitations++;
            inTextNumberedSet.add(n);
          }
        }
      } else {
        const num = parseInt(trimmed, 10);
        if (!isNaN(num)) {
          const id = `[${num}]`;
          refCounts[id] = (refCounts[id] || 0) + 1;
          totalCitations++;
          inTextNumberedSet.add(num);
        }
      }
    }
  }

  const isNumberedStyle = inTextNumberedSet.size > 0 || bibNumberedSet.size > 0;
  let authorDateHits = 0;

  // (ii) Second pass: Author-Date (ONLY if NOT a numbered citation paper or if no numbered citations found)
  if (!isNumberedStyle) {
    const parentheticalAuthorDateRegex = /\(([^)]*?\b(?:19|20)\d{2}[a-z]?[^)]*?)\)/g;
    let parenMatch;
    const authorRegex = /^[A-Z][a-zA-Z'’\-]+(?:\s+(?:et\s+al\.?|(?:and|&)\s+[A-Z][a-zA-Z'’\-]+))?$/;
    const stopWords = /^(?:in|since|from|during|between|published|observed|tested|data|see|e\.g\.|i\.e\.|Figure|Table|Fig|who|nih|fda)\b/i;

    while ((parenMatch = parentheticalAuthorDateRegex.exec(bodyText)) !== null) {
      const inner = parenMatch[1].trim();
      const entries = inner.split(/;\s*/);
      for (const entry of entries) {
        const authYearMatch = entry.match(/([A-Za-z\s.,&'’\-]+?)[,\s]+((?:19|20)\d{2}[a-z]?)/);
        if (authYearMatch) {
          const author = authYearMatch[1].trim();
          const year = authYearMatch[2].trim();
          if (!stopWords.test(author) && authorRegex.test(author)) {
            const key = `${author}, ${year}`;
            refCounts[key] = (refCounts[key] || 0) + 1;
            totalCitations++;
            authorDateHits++;
          }
        }
      }
    }

    const narrativeAuthorDateRegex = /\b([A-Z][a-zA-Z'’\-]+(?:\s+et\s+al\.?|\s+(?:and|&)\s+[A-Z][a-zA-Z'’\-]+))\s*\(((?:19|20)\d{2}[a-z]?)\)/g;
    let narrMatch;
    while ((narrMatch = narrativeAuthorDateRegex.exec(bodyText)) !== null) {
      const author = narrMatch[1].trim();
      const year = narrMatch[2].trim();
      if (!stopWords.test(author)) {
        const key = `${author}, ${year}`;
        refCounts[key] = (refCounts[key] || 0) + 1;
        totalCitations++;
        authorDateHits++;
      }
    }
  }

  // Determine unique references
  const inTextUniqueCount = Object.keys(refCounts).length;
  const uniqueReferences = bibliographyCount > 0 
    ? bibliographyCount 
    : inTextUniqueCount;

  const topReferences = Object.entries(refCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({ id, count }));

  // Reference Format Evaluation
  let referenceFormatStyle = 'Unrecognized';
  let referenceFormatValid = false;
  if (isNumberedStyle) {
    referenceFormatStyle = 'Vancouver / Numbered';
    referenceFormatValid = true;
  } else if (authorDateHits > 0) {
    referenceFormatStyle = 'Harvard / Author-Date';
    referenceFormatValid = true;
  } else if (uniqueReferences > 0) {
    referenceFormatStyle = 'Standard';
    referenceFormatValid = true;
  }

  // 8. Figures, Tables & High-Resolution Asset Declarations
  const uniqueFigures = new Set<string>();
  const uniqueTables = new Set<string>();

  const figTabCalloutRegex = /\b(Figures?|Figs?\.?|Tables?|Tabs?\.?)\s*([S]?\d+[a-zA-Z]?(?:\s*(?:-|–|—|,|and|to)\s*[S]?\d+[a-zA-Z]?)*)/gi;
  let ftMatch;
  while ((ftMatch = figTabCalloutRegex.exec(text)) !== null) {
    const type = ftMatch[1].toLowerCase();
    const isTable = type.startsWith('tab');
    const rangeContent = ftMatch[2].trim();

    const segments = rangeContent.split(/(?:and|,|to)/i);
    for (const seg of segments) {
      const trimmed = seg.trim();
      if (!trimmed) continue;

      if (trimmed.includes('-') || trimmed.includes('–') || trimmed.includes('—')) {
        const [startStr, endStr] = trimmed.split(/[-–—]/).map((s: string) => s.trim());
        const isSuppl = startStr.toUpperCase().startsWith('S') || endStr.toUpperCase().startsWith('S');
        const start = parseInt(startStr.replace(/\D/g, ''), 10);
        const end = parseInt(endStr.replace(/\D/g, ''), 10);
        if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 20) {
          for (let n = start; n <= end; n++) {
            const id = `${isSuppl ? 'S' : ''}${n}`;
            if (isTable) uniqueTables.add(id);
            else uniqueFigures.add(id);
          }
        }
      } else {
        const isSuppl = trimmed.toUpperCase().startsWith('S');
        const num = parseInt(trimmed.replace(/\D/g, ''), 10);
        if (!isNaN(num)) {
          const id = `${isSuppl ? 'S' : ''}${num}`;
          if (isTable) uniqueTables.add(id);
          else uniqueFigures.add(id);
        }
      }
    }
  }

  const figuresDetectedCount = uniqueFigures.size;
  const tablesDetectedCount = uniqueTables.size;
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
