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
  if (!text || text.trim().length === 0) {
    return { bodyText: '', bibText: '', headerIndex: -1 };
  }

  // 1. Ultra-comprehensive header regex covering 44+ styles:
  // - "References", "REFERENCES", "References:", "6. References", "6.0 References", "6 References", "VI. References"
  // - "(6) References", "[6] References", "Section 6: References", "Section 6 - References", "6 - References", "6 – References"
  // - "### 6. References", "**6. REFERENCES:**", "References and Notes", "Literature Cited", "Works Cited"
  // - "Reference List", "Bibliography", "Bibliographic References"
  const headerRegex = /(?:^|\n)\s*(?:#+\s*)?(?:\*{1,2}|_{1,2})?\s*(?:(?:Section|Chapter)\s+)?(?:[\(\[]?(?:[IVXLCDM]+|\d+(?:\.\d+)*)[\)\]]?)?\s*[\.:\-–—\)]?\s*(References|Bibliography|Literature Cited|References Cited|Works Cited|Reference List|References and Notes|References & Notes|References and Citations|Bibliographic References)\b[:\s\*\-_]*/gi;

  let match;
  const candidates: Array<{ index: number; header: string; hasImmediateEntries: boolean; positionRatio: number }> = [];
  while ((match = headerRegex.exec(text)) !== null) {
    const matchedStr = match[0].trim();
    if (matchedStr.length > 80) continue;

    const afterImmediate = text.substring(match.index + match[0].length, match.index + match[0].length + 1500);
    const hasImmediateEntries = /(?:^|\n)\s*(?:\[\d+\]|\d+\.|\d+\)|\(\d+\))\s+[A-Z]/m.test(afterImmediate) ||
                                /(?:^|\n)\s*[A-Z][a-zA-Z\s.,&'’\-]+?\s*(?:\(\d{4}\)|\d{4})/m.test(afterImmediate);
    
    candidates.push({
      index: match.index,
      header: matchedStr,
      hasImmediateEntries,
      positionRatio: match.index / text.length
    });
  }

  const validCandidates = candidates.filter(c => c.hasImmediateEntries);
  if (validCandidates.length > 0) {
    const chosen = validCandidates[validCandidates.length - 1];
    return {
      bodyText: text.substring(0, chosen.index),
      bibText: text.substring(chosen.index),
      headerIndex: chosen.index
    };
  }

  if (candidates.length > 0) {
    const lateCandidates = candidates.filter(c => c.positionRatio > 0.3);
    const chosen = lateCandidates.length > 0 ? lateCandidates[lateCandidates.length - 1] : candidates[candidates.length - 1];
    return {
      bodyText: text.substring(0, chosen.index),
      bibText: text.substring(chosen.index),
      headerIndex: chosen.index
    };
  }

  // 2. Fallback: No header was present, but text has a dense sequential bibliography list at the end
  const entryStartRegex = /(?:^|\n)\s*(?:\[1\]|1\.|1\)|1\s+)\s+[A-Z][a-zA-Z\s.,&'’\-]+(?:\d{4}|journal|vol|doi|pp|pages|et\s+al)/im;
  const entryMatch = entryStartRegex.exec(text);
  if (entryMatch && entryMatch.index > 50) {
    const bibStart = entryMatch.index;
    return {
      bodyText: text.substring(0, bibStart),
      bibText: text.substring(bibStart),
      headerIndex: bibStart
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
    // Check numbered entries: e.g. "1. Author...", "[1] Author...", "1) Author...", "(1) Author..."
    const bibNumberedRegex = /(?:^|\n)\s*(?:\[(\d+)\]|(\d+)\.|\((\d+)\)|(\d+)\))\s+([^\n]+)/g;
    let bMatch;
    while ((bMatch = bibNumberedRegex.exec(bibText)) !== null) {
      const num = parseInt(bMatch[1] || bMatch[2] || bMatch[3] || bMatch[4], 10);
      if (!isNaN(num)) bibNumberedSet.add(num);
    }
    
    if (bibNumberedSet.size > 0) {
      bibliographyCount = bibNumberedSet.size;
    } else {
      // For unnumbered / Author-Date bibliographies, count distinct entry starts rather than wrapped lines
      const lines = bibText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const entryStartRegex = /^[A-Z][a-zA-Z'’\-]+(?:\s*,\s*[A-Z]\.|\s+[A-Z]\.|\s+et\s+al|\s+and\s+[A-Z]|\s*\(?\d{4}\)?)/;
      let entryCount = 0;
      for (const line of lines) {
        if (/^(?:#*\s*)?(?:References|Bibliography|Literature Cited|Works Cited|Reference List)/i.test(line)) continue;
        if (entryStartRegex.test(line)) entryCount++;
      }
      
      if (entryCount > 0) {
        bibliographyCount = entryCount;
      } else {
        const paragraphs = bibText.split(/\n\s*\n/).filter(p => p.trim().length > 30);
        bibliographyCount = paragraphs.length > 0 ? paragraphs.length : lines.length;
      }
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
        const [startStr, endStr] = trimmed.split(/[-–—]/).map((s: string) => s.trim());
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

  const isNumberedStyle = bibNumberedSet.size > 0 || inTextNumberedSet.size >= 5;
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
