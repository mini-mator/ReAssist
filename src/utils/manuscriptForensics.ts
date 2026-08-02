import { splitBodyAndBibliography } from './manuscriptParser';

/**
 * ReAssist - Deterministic Manuscript Forensics Engine
 * Zero-hallucination verification using mathematical parsing, AST regex, and set theory.
 */

export interface ForensicIssue {
  id: string;
  category: 'figure_table' | 'citation_sync' | 'statistics' | 'claim_scope' | 'anonymity';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  contextSnippet?: string;
  suggestedFix?: string;
  ruleName: string;
}

export interface ForensicAuditResult {
  overallScore: number; // 0 - 100
  passedChecksCount: number;
  totalChecksCount: number;
  issues: ForensicIssue[];
  summary: {
    figuresDetected: number;
    tablesDetected: number;
    inTextCitationsCount: number;
    bibEntriesCount: number;
    anonymityLeaksCount: number;
    statDiscrepanciesCount: number;
    spinClaimsCount: number;
  };
}

/**
 * ENGINE 1: Figure & Table Sequencing and Callout Integrity
 */
export const auditFigureTableSequence = (text: string): ForensicIssue[] => {
  const issues: ForensicIssue[] = [];

  // Match captions (e.g., "Figure 1: Title", "**Fig. 2.** Legend", "Table 1 - Metadata")
  const captionRegex = /(?:^|\n)\s*(?:\*\*)?(?:Supplementary\s+|Suppl\.\s+|Extended\s+Data\s+)?(Figure|Fig\.|Table)\s*(S?\d+[A-Za-z]?)(?:\*\*)?\s*[:.\-–—]\s*([^\n]+)/gi;
  const captions: { type: 'figure' | 'table'; isSuppl: boolean; num: number; fullNum: string; label: string }[] = [];
  let match;
  
  while ((match = captionRegex.exec(text)) !== null) {
    const isTable = match[1].toLowerCase().startsWith('t');
    const fullNum = match[2];
    const isSuppl = fullNum.toUpperCase().startsWith('S') || /suppl|extended/i.test(match[0]);
    const num = parseInt(fullNum.replace(/\D/g, ''), 10);
    if (!isNaN(num)) {
      captions.push({
        type: isTable ? 'table' : 'figure',
        isSuppl,
        num,
        fullNum,
        label: match[0].trim()
      });
    }
  }

  // Match in-text figure/table callouts with range and plural expansion:
  // e.g. "Figure 1", "Figures 1-3", "Figures 1 and 2", "Figs. 1, 2, 4", "Table 1", "Tables 1-3"
  const calloutRegex = /\b(Supplementary\s+|Suppl\.\s+|Extended\s+Data\s+)?(Figures?|Figs?\.?|Tables?)\s+([S]?\d+[A-Za-z]?(?:\s*(?:[-–—]|and|,)\s*[S]?\d+[A-Za-z]?)*)\b/gi;
  const inTextFigures: { num: number; fullNum: string; isSuppl: boolean; matchText: string; index: number }[] = [];
  const inTextTables: { num: number; fullNum: string; isSuppl: boolean; matchText: string; index: number }[] = [];

  while ((match = calloutRegex.exec(text)) !== null) {
    const fullMatch = match[0];
    const isSupplPrefix = Boolean(match[1]);
    const typeStr = match[2].toLowerCase();
    const isTable = typeStr.startsWith('t');
    const rangeContent = match[3];

    // Skip if this occurrence is part of a caption
    const isCaption = captions.some(c => c.label.includes(fullMatch));
    if (isCaption) continue;

    // Parse out all individual numbers / ranges inside the callout
    // e.g. "1-3", "1, 2 and 4", "S1", "1A"
    const segments = rangeContent.split(/(?:and|,)/i);
    for (const seg of segments) {
      const trimmed = seg.trim();
      if (!trimmed) continue;

      if (trimmed.includes('-') || trimmed.includes('–') || trimmed.includes('—')) {
        const [startStr, endStr] = trimmed.split(/[-–—]/).map(s => s.trim());
        const isSuppl = isSupplPrefix || startStr.toUpperCase().startsWith('S') || endStr.toUpperCase().startsWith('S');
        const start = parseInt(startStr.replace(/\D/g, ''), 10);
        const end = parseInt(endStr.replace(/\D/g, ''), 10);
        if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 20) {
          for (let n = start; n <= end; n++) {
            const item = { num: n, fullNum: `${isSuppl ? 'S' : ''}${n}`, isSuppl, matchText: fullMatch, index: match.index };
            if (isTable) inTextTables.push(item);
            else inTextFigures.push(item);
          }
        }
      } else {
        const isSuppl = isSupplPrefix || trimmed.toUpperCase().startsWith('S');
        const num = parseInt(trimmed.replace(/\D/g, ''), 10);
        if (!isNaN(num)) {
          const item = { num, fullNum: trimmed, isSuppl, matchText: fullMatch, index: match.index };
          if (isTable) inTextTables.push(item);
          else inTextFigures.push(item);
        }
      }
    }
  }

  // 1. Check Main Figure Callout Sequence Order (Non-Supplementary)
  let maxFigSeen = 0;
  const seenFigures = new Set<number>();
  for (const fig of inTextFigures.filter(f => !f.isSuppl)) {
    if (!seenFigures.has(fig.num)) {
      seenFigures.add(fig.num);
      if (maxFigSeen === 0 && fig.num !== 1) {
        const snippetStart = Math.max(0, fig.index - 50);
        const snippetEnd = Math.min(text.length, fig.index + 80);
        issues.push({
          id: `fig_seq_first_${fig.num}`,
          category: 'figure_table',
          severity: 'critical',
          title: `Non-Sequential First Figure: Figure ${fig.fullNum}`,
          description: `The first figure introduced in your manuscript text is Figure ${fig.fullNum} instead of Figure 1. Figures must be numbered and cited in chronological order.`,
          contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
          suggestedFix: `Introduce Figure 1 before Figure ${fig.fullNum}, or renumber this figure as Figure 1.`,
          ruleName: 'Figure Monotonic Sequence'
        });
      } else if (fig.num > maxFigSeen + 1 && maxFigSeen > 0) {
        const snippetStart = Math.max(0, fig.index - 50);
        const snippetEnd = Math.min(text.length, fig.index + 80);
        issues.push({
          id: `fig_seq_${fig.num}`,
          category: 'figure_table',
          severity: 'critical',
          title: `Out-of-Order Figure Introduction: Figure ${fig.fullNum}`,
          description: `Figure ${fig.fullNum} is referenced before Figure ${maxFigSeen + 1} was introduced. Journal editors enforce strict sequential figure introduction.`,
          contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
          suggestedFix: `Introduce Figure ${maxFigSeen + 1} prior to this section, or renumber your figures sequentially.`,
          ruleName: 'Figure Monotonic Sequence'
        });
      }
      maxFigSeen = Math.max(maxFigSeen, fig.num);
    }
  }

  // 2. Check Main Table Callout Sequence Order (Non-Supplementary)
  let maxTabSeen = 0;
  const seenTables = new Set<number>();
  for (const tab of inTextTables.filter(t => !t.isSuppl)) {
    if (!seenTables.has(tab.num)) {
      seenTables.add(tab.num);
      if (maxTabSeen === 0 && tab.num !== 1) {
        const snippetStart = Math.max(0, tab.index - 50);
        const snippetEnd = Math.min(text.length, tab.index + 80);
        issues.push({
          id: `tab_seq_first_${tab.num}`,
          category: 'figure_table',
          severity: 'critical',
          title: `Non-Sequential First Table: Table ${tab.fullNum}`,
          description: `The first table introduced in your manuscript text is Table ${tab.fullNum} instead of Table 1.`,
          contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
          suggestedFix: `Introduce Table 1 before Table ${tab.fullNum}, or renumber this table as Table 1.`,
          ruleName: 'Table Monotonic Sequence'
        });
      } else if (tab.num > maxTabSeen + 1 && maxTabSeen > 0) {
        const snippetStart = Math.max(0, tab.index - 50);
        const snippetEnd = Math.min(text.length, tab.index + 80);
        issues.push({
          id: `tab_seq_${tab.num}`,
          category: 'figure_table',
          severity: 'critical',
          title: `Out-of-Order Table Introduction: Table ${tab.fullNum}`,
          description: `Table ${tab.fullNum} is referenced in text before Table ${maxTabSeen + 1} was introduced.`,
          contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
          suggestedFix: `Renumber Table ${tab.fullNum} or ensure prior tables are cited first.`,
          ruleName: 'Table Monotonic Sequence'
        });
      }
      maxTabSeen = Math.max(maxTabSeen, tab.num);
    }
  }

  // 3. Check for Orphan Captions (Figures/Tables with captions but never called out in text)
  for (const cap of captions.filter(c => !c.isSuppl)) {
    const isCalledOut = cap.type === 'table' 
      ? seenTables.has(cap.num) 
      : seenFigures.has(cap.num);
    if (!isCalledOut && (seenFigures.size > 0 || seenTables.size > 0)) {
      issues.push({
        id: `orphan_${cap.type}_${cap.num}`,
        category: 'figure_table',
        severity: 'warning',
        title: `Orphan ${cap.type === 'table' ? 'Table' : 'Figure'} Caption: ${cap.type === 'table' ? 'Table' : 'Figure'} ${cap.fullNum}`,
        description: `${cap.type === 'table' ? 'Table' : 'Figure'} ${cap.fullNum} has a defined caption but is never cited in the body of the manuscript.`,
        suggestedFix: `Add an in-text reference to ${cap.type === 'table' ? 'Table' : 'Figure'} ${cap.fullNum} (e.g., "as seen in ${cap.type === 'table' ? 'Table' : 'Figure'} ${cap.fullNum}").`,
        ruleName: 'Figure/Table In-Text Callout Completeness'
      });
    }
  }

  return issues;
};

/**
 * ENGINE 2: Citation ↔ Bibliography Bi-Directional Cross-Sync
 */
export const auditCitationBibliographySync = (text: string): ForensicIssue[] => {
  const issues: ForensicIssue[] = [];

  // Locate References / Bibliography section cleanly
  const { bodyText, bibText } = splitBodyAndBibliography(text);

  // 1. Check Numbered Citation Style e.g. [1], [2, 3], [4-7], [1–5]
  const bracketCitationRegex = /\[([\d\s,–—\-]+)\]/g;
  const citedNumbers = new Set<number>();
  let match;

  while ((match = bracketCitationRegex.exec(bodyText)) !== null) {
    const content = match[1].trim();
    if (!content || !/\d/.test(content)) continue;

    const parts = content.split(/[,]/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.includes('-') || trimmed.includes('–') || trimmed.includes('—')) {
        const [startStr, endStr] = trimmed.split(/[-–—]/).map(n => n.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end) && end >= start && end - start <= 100) {
          for (let i = start; i <= end; i++) citedNumbers.add(i);
        }
      } else {
        const num = parseInt(trimmed, 10);
        if (!isNaN(num)) citedNumbers.add(num);
      }
    }
  }

  if (citedNumbers.size > 0) {
    const maxCited = Math.max(...Array.from(citedNumbers));
    
    // Check for gaps in citation numbers (e.g. cited [1], [2], [4] -> missing [3])
    const missingGaps: number[] = [];
    for (let i = 1; i <= maxCited; i++) {
      if (!citedNumbers.has(i)) {
        missingGaps.push(i);
      }
    }

    if (missingGaps.length > 0 && missingGaps.length <= 10) {
      issues.push({
        id: 'cite_gap_numbers',
        category: 'citation_sync',
        severity: 'critical',
        title: `Citation Numbering Gap Detected: [${missingGaps.join(', ')}]`,
        description: `Your in-text citations skip reference number(s) [${missingGaps.join(', ')}]. This usually occurs when a reference was deleted in Word without renumbering subsequent citations.`,
        suggestedFix: `Update and re-index your in-text reference citations sequentially from [1] to [${maxCited}].`,
        ruleName: 'In-Text Citation Continuity'
      });
    }

    // Parse Bibliography list items if present
    if (bibText) {
      const bibEntryRegex = /(?:^|\n)\s*(?:\[(\d+)\]|(\d+)\.|\((\d+)\)|(\d+)\))\s+([^\n]+)/g;
      const bibNumbers = new Set<number>();
      while ((match = bibEntryRegex.exec(bibText)) !== null) {
        const num = parseInt(match[1] || match[2] || match[3] || match[4], 10);
        if (!isNaN(num)) bibNumbers.add(num);
      }

      if (bibNumbers.size > 0) {
        // Find in-text citations missing from bib
        const unlistedCitations = Array.from(citedNumbers).filter(n => !bibNumbers.has(n));
        if (unlistedCitations.length > 0) {
          issues.push({
            id: 'cite_missing_from_bib',
            category: 'citation_sync',
            severity: 'critical',
            title: `Citations Missing from Bibliography: [${unlistedCitations.slice(0, 5).join(', ')}${unlistedCitations.length > 5 ? '...' : ''}]`,
            description: `You cited reference(s) [${unlistedCitations.join(', ')}] in your manuscript text, but they are not listed in your Bibliography section.`,
            suggestedFix: `Add entries for [${unlistedCitations.join(', ')}] to your References section.`,
            ruleName: 'Citation-Bibliography Completeness'
          });
        }

        // Find bib entries never cited
        const uncitedBibEntries = Array.from(bibNumbers).filter(n => !citedNumbers.has(n));
        if (uncitedBibEntries.length > 0) {
          issues.push({
            id: 'cite_unused_in_bib',
            category: 'citation_sync',
            severity: 'warning',
            title: `Unreferenced Bibliography Entries: [${uncitedBibEntries.slice(0, 5).join(', ')}${uncitedBibEntries.length > 5 ? '...' : ''}]`,
            description: `Reference(s) [${uncitedBibEntries.join(', ')}] exist in your References list but are never cited in the body of the manuscript.`,
            suggestedFix: `Remove uncited references from the bibliography or cite them in relevant sections.`,
            ruleName: 'Unused Bibliography Entries'
          });
        }
      }
    }
  } else if (bibText) {
    // 2. Check Author-Date Style Cross-Sync
    const parentheticalRegex = /\(([^)]*?\b(?:19|20)\d{2}[a-z]?[^)]*?)\)/g;
    const authorYearPairs: { author: string; year: string }[] = [];
    while ((match = parentheticalRegex.exec(bodyText)) !== null) {
      const inner = match[1].trim();
      const entries = inner.split(/;\s*/);
      for (const entry of entries) {
        const ayMatch = entry.match(/([A-Za-z\s.,&]+?)[,\s]+((?:19|20)\d{2}[a-z]?)/);
        if (ayMatch) {
          const author = ayMatch[1].replace(/et\s+al\.?/i, '').trim().split(/\s+/)[0];
          const year = ayMatch[2].trim();
          if (author.length > 2 && !/^(?:see|e\.g\.|i\.e\.|Figure|Table)\b/i.test(author)) {
            authorYearPairs.push({ author, year });
          }
        }
      }
    }

    const missingInBib: string[] = [];
    const checkedPairs = new Set<string>();

    for (const pair of authorYearPairs) {
      const key = `${pair.author}_${pair.year}`;
      if (checkedPairs.has(key)) continue;
      checkedPairs.add(key);

      const inBib = bibText.toLowerCase().includes(pair.author.toLowerCase()) && bibText.includes(pair.year);
      if (!inBib) {
        missingInBib.push(`${pair.author} (${pair.year})`);
      }
    }

    if (missingInBib.length > 0) {
      issues.push({
        id: 'author_date_missing_bib',
        category: 'citation_sync',
        severity: 'critical',
        title: `Author-Date Citations Missing from Bibliography: ${missingInBib.slice(0, 3).join(', ')}`,
        description: `The following in-text author citations were not found in the References list: ${missingInBib.join(', ')}.`,
        suggestedFix: `Add full bibliographic records for these authors to your References section.`,
        ruleName: 'Citation-Bibliography Completeness'
      });
    }
  }

  return issues;
};

/**
 * ENGINE 3: Statistical & Numeric Sanity Engine
 */
export const auditStatisticalSanity = (text: string): ForensicIssue[] => {
  const issues: ForensicIssue[] = [];

  // 1. Percentage & Sample Size Feasibility (Check for fractional people/samples)
  // e.g. "65% of 12 patients", "n = 12 (65%)", "65% in 12 mice"
  const percentSampleRegex = /\b(\d+(?:\.\d+)?)\s*%\s*(?:of|\/|in)\s*(\d+(?:,\d+)?)\s*(patients|mice|rats|subjects|samples|cases|participants|volunteers|cells)\b/gi;
  let match;

  while ((match = percentSampleRegex.exec(text)) !== null) {
    const percent = parseFloat(match[1]);
    const total = parseInt(match[2].replace(/,/g, ''), 10);
    const entity = match[3];
    
    if (total <= 50) { // High relevance on small sample sizes
      const calculatedCount = (percent / 100) * total;
      const isInteger = Math.abs(calculatedCount - Math.round(calculatedCount)) < 0.02;
      
      if (!isInteger) {
        const snippetStart = Math.max(0, match.index - 40);
        const snippetEnd = Math.min(text.length, match.index + 80);
        issues.push({
          id: `stat_fractional_${match.index}`,
          category: 'statistics',
          severity: 'warning',
          title: `Mathematically Improbable Percentage: ${match[0]}`,
          description: `${percent}% of ${total} ${entity} equals ${calculatedCount.toFixed(2)} ${entity}. Whole subjects cannot have fractional values.`,
          contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
          suggestedFix: `Check raw frequency counts (e.g., ${(Math.round(calculatedCount) / total * 100).toFixed(1)}% for ${Math.round(calculatedCount)}/${total} ${entity}).`,
          ruleName: 'Integer Sample Feasibility'
        });
      }
    }
  }

  // 2. P-Value Sanity Checks (e.g., p > 1.0, negative p, or missing decimals)
  // Matches "p < 0.05", "p = .001", "p-value < .05", "P ≤ 0.001", "p = 1.45"
  const pValueRegex = /\b(?:p(?:-value)?)\s*([=<>≤≥])\s*([0-9]*\.?[0-9]+)\b/gi;
  while ((match = pValueRegex.exec(text)) !== null) {
    const rawVal = match[2];
    const val = parseFloat(rawVal.startsWith('.') ? `0${rawVal}` : rawVal);
    if (!isNaN(val) && val > 1.0) {
      issues.push({
        id: `stat_p_val_invalid_${match.index}`,
        category: 'statistics',
        severity: 'critical',
        title: `Invalid p-Value Reported: ${match[0]}`,
        description: `p-values represent probability bounds and cannot exceed 1.0. Reporting "${match[0]}" indicates a severe typographical or calculation error.`,
        contextSnippet: match[0],
        suggestedFix: `Verify statistical output and correct the reported p-value.`,
        ruleName: 'Valid Probability Bounds'
      });
    }
  }

  // 3. Inverted Range Check (e.g., "40-20% reduction", "80–50% decrease")
  const invertedRangeRegex = /\b(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)\s*%/g;
  while ((match = invertedRangeRegex.exec(text)) !== null) {
    const start = parseFloat(match[1]);
    const end = parseFloat(match[2]);
    if (start > end) {
      issues.push({
        id: `stat_inverted_range_${match.index}`,
        category: 'statistics',
        severity: 'warning',
        title: `Inverted Percentage Range: ${match[0]}`,
        description: `The range ${match[0]} lists the higher value before the lower value. Standard scientific convention requires ascending ranges (e.g., "${end}-${start}%").`,
        contextSnippet: match[0],
        suggestedFix: `Change to "${end}-${start}%".`,
        ruleName: 'Ascending Numerical Range'
      });
    }
  }

  return issues;
};

/**
 * ENGINE 4: Claim Scope & "Spin" Guard
 */
export const auditOverclaimingAndSpin = (text: string): ForensicIssue[] => {
  const issues: ForensicIssue[] = [];

  // Check if study mentions animal or cell culture models
  const isPreclinical = /\b(mice|mouse|murine|rats?|in vitro|cell culture|keratinocytes|fibroblasts|db\/db|ex vivo|organoid|zebrafish|rodents?)\b/i.test(text);
  const isClinical = /\b(clinical trial|human patients|human cohort|randomized controlled trial|RCT|in human volunteers)\b/i.test(text);

  // Scan for absolute causal claims
  const causalClaimsRegex = /\b(cures?|completely\s+(?:prevents?|cures?|eradicates?|eliminates?)|proven\s+beyond\s+doubt|proven\s+to\s+(?:cure|eradicate)|eradicates?|eliminates?|breakthrough\s+cure|infallible|guaranteed\s+cure)\b/gi;
  let match;

  while ((match = causalClaimsRegex.exec(text)) !== null) {
    const snippetStart = Math.max(0, match.index - 50);
    const snippetEnd = Math.min(text.length, match.index + 80);
    const snippet = text.substring(snippetStart, snippetEnd).trim();

    if (isPreclinical && !isClinical) {
      issues.push({
        id: `spin_causal_${match.index}`,
        category: 'claim_scope',
        severity: 'warning',
        title: `Unbounded Causal Overstatement: "${match[0]}"`,
        description: `Manuscript uses absolute causal language ("${match[0]}") in a pre-clinical study. Peer reviewers frequently flag unhedged therapeutic claims as "spin".`,
        contextSnippet: snippet,
        suggestedFix: `Hedge claim with model context: e.g. "markedly promotes wound closure in murine models" or "demonstrates therapeutic potential".`,
        ruleName: 'Preclinical Claim Scope Bounding'
      });
    }
  }

  return issues;
};

/**
 * ENGINE 5: Double-Blind Anonymization Leak Detector
 */
export const auditDoubleBlindAnonymity = (text: string): ForensicIssue[] => {
  const issues: ForensicIssue[] = [];

  // 1. Detect Grant / Funding IDs
  const grantRegex = /\b((?:supported|funded)\s+by\s+(?:grant|award|the|NIH|NSF|European\s+Union|Wellcome\s+Trust|UKRI|ERC|DFG|CIHR)|grant\s+no\.?\s*[A-Z0-9-]{4,}|award\s+#?\s*[A-Z0-9-]{4,}|NIH\s+R01[A-Z0-9]+)\b/gi;
  let match;
  while ((match = grantRegex.exec(text)) !== null) {
    const snippetStart = Math.max(0, match.index - 40);
    const snippetEnd = Math.min(text.length, match.index + 70);
    issues.push({
      id: `anon_grant_${match.index}`,
      category: 'anonymity',
      severity: 'critical',
      title: `Funding / Grant Information Detected`,
      description: `Funding bodies or grant numbers ("${match[0]}") compromise author anonymity in double-blind peer review.`,
      contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
      suggestedFix: `Replace grant and funder details with "[Anonymized for Double-Blind Review]" until publication.`,
      ruleName: 'Double-Blind Grant Anonymization'
    });
  }

  // 2. Detect Institutional Review Board / Ethics Committee Names
  const irbRegex = /\b(approved\s+by\s+(?:the\s+)?(?:institutional\s+review\s+board|IRB|ethics\s+committee)\s+of\s+([A-Z][a-zA-Z\s]+(?:University|Hospital|Institute|College|Centre|Center)))\b/gi;
  while ((match = irbRegex.exec(text)) !== null) {
    const snippetStart = Math.max(0, match.index - 30);
    const snippetEnd = Math.min(text.length, match.index + 80);
    issues.push({
      id: `anon_irb_${match.index}`,
      category: 'anonymity',
      severity: 'critical',
      title: `Institutional Affiliation Leak in Ethics Statement`,
      description: `Specific institutional ethics board identified: "${match[2]}".`,
      contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
      suggestedFix: `Replace institution with "[Institution Anonymized for Review] IRB".`,
      ruleName: 'Double-Blind Institutional Anonymization'
    });
  }

  // 3. Detect First-Person Self-Citations
  const selfCiteRegex = /\b(in\s+our\s+previous\s+(?:work|study|paper|publication|report)\s*\[?\d*\]?|our\s+laboratory\s+previously\s+(?:showed|demonstrated|reported|published)|as\s+we\s+previously\s+(?:demonstrated|showed|reported))\b/gi;
  while ((match = selfCiteRegex.exec(text)) !== null) {
    const snippetStart = Math.max(0, match.index - 30);
    const snippetEnd = Math.min(text.length, match.index + 80);
    issues.push({
      id: `anon_self_cite_${match.index}`,
      category: 'anonymity',
      severity: 'warning',
      title: `First-Person Self-Citation Detected`,
      description: `Phrasing like "${match[0]}" reveals authorship identity in double-blind review.`,
      contextSnippet: text.substring(snippetStart, snippetEnd).trim(),
      suggestedFix: `Rewrite in the third person: e.g. "Previous work demonstrated [12]..."`,
      ruleName: 'Third-Person Citation Neutrality'
    });
  }

  return issues;
};

/**
 * MASTER AUDIT RUNNER: Executes all 5 forensic engines deterministically.
 */
export const runManuscriptForensicAudit = (text: string): ForensicAuditResult => {
  if (!text || text.trim().length === 0) {
    return {
      overallScore: 100,
      passedChecksCount: 5,
      totalChecksCount: 5,
      issues: [],
      summary: {
        figuresDetected: 0,
        tablesDetected: 0,
        inTextCitationsCount: 0,
        bibEntriesCount: 0,
        anonymityLeaksCount: 0,
        statDiscrepanciesCount: 0,
        spinClaimsCount: 0,
      }
    };
  }

  const issues: ForensicIssue[] = [
    ...auditFigureTableSequence(text),
    ...auditCitationBibliographySync(text),
    ...auditStatisticalSanity(text),
    ...auditOverclaimingAndSpin(text),
    ...auditDoubleBlindAnonymity(text),
  ];

  // Quick statistics extraction using robust range & bracket parsers
  const uniqueFigs = new Set<string>();
  const uniqueTabs = new Set<string>();
  const ftRegex = /\b(Figures?|Figs?\.?|Tables?|Tabs?\.?)\s*([S]?\d+[a-zA-Z]?(?:\s*(?:-|–|—|,|and|to)\s*[S]?\d+[a-zA-Z]?)*)/gi;
  let ftM;
  while ((ftM = ftRegex.exec(text)) !== null) {
    const isTab = ftM[1].toLowerCase().startsWith('tab');
    const segments = ftM[2].trim().split(/(?:and|,|to)/i);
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
            if (isTab) uniqueTabs.add(id);
            else uniqueFigs.add(id);
          }
        }
      } else {
        const isSuppl = trimmed.toUpperCase().startsWith('S');
        const num = parseInt(trimmed.replace(/\D/g, ''), 10);
        if (!isNaN(num)) {
          const id = `${isSuppl ? 'S' : ''}${num}`;
          if (isTab) uniqueTabs.add(id);
          else uniqueFigs.add(id);
        }
      }
    }
  }
  const figuresDetected = uniqueFigs.size;
  const tablesDetected = uniqueTabs.size;
  
  // 2. Separate body and bibliography cleanly
  const { bodyText, bibText } = splitBodyAndBibliography(text);

  // Count in-text citations robustly
  let inTextCitationsCount = 0;
  const numBrackets = bodyText.match(/\[([\d\s,–—\-]+)\]/g) || [];
  for (const b of numBrackets) {
    const raw = b.replace(/[\[\]]/g, '').trim();
    const parts = raw.split(/,/);
    for (const p of parts) {
      if (p.includes('-') || p.includes('–') || p.includes('—')) {
        const [sStr, eStr] = p.split(/[-–—]/).map((n: string) => n.trim());
        const s = parseInt(sStr, 10);
        const e = parseInt(eStr, 10);
        if (!isNaN(s) && !isNaN(e) && e >= s && e - s <= 100) {
          inTextCitationsCount += (e - s + 1);
        }
      } else if (!isNaN(parseInt(p.trim(), 10))) {
        inTextCitationsCount++;
      }
    }
  }

  // Bibliography entries count
  let bibEntriesCount = 0;
  if (bibText) {
    const bibNumberedRegex = /(?:^|\n)\s*(?:\[(\d+)\]|(\d+)\.|\((\d+)\)|(\d+)\))\s+([^\n]+)/g;
    let bMatch;
    const bibSet = new Set<number>();
    while ((bMatch = bibNumberedRegex.exec(bibText)) !== null) {
      const num = parseInt(bMatch[1] || bMatch[2] || bMatch[3] || bMatch[4], 10);
      if (!isNaN(num)) bibSet.add(num);
    }
    
    if (bibSet.size > 0) {
      bibEntriesCount = bibSet.size;
    } else {
      const lines = bibText.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
      const entryStartRegex = /^[A-Z][a-zA-Z'’\-]+(?:\s*,\s*[A-Z]\.|\s+[A-Z]\.|\s+et\s+al|\s+and\s+[A-Z]|\s*\(?\d{4}\)?)/;
      let entryCount = 0;
      for (const line of lines) {
        if (/^(?:#*\s*)?(?:References|Bibliography|Literature Cited|Works Cited|Reference List)/i.test(line)) continue;
        if (entryStartRegex.test(line)) entryCount++;
      }
      bibEntriesCount = entryCount > 0 ? entryCount : (bibText.split(/\n\s*\n/).filter((p: string) => p.trim().length > 30).length || lines.length);
    }
  }

  // If no numbered citations found, check author-date
  if (inTextCitationsCount === 0) {
    const authorDateMatches = bodyText.match(/\([A-Z][a-zA-Z'’\-]+(?:\s+et\s+al\.?)?,\s*(?:19|20)\d{2}[a-z]?\)/g) || [];
    inTextCitationsCount = authorDateMatches.length;
  }
  
  const anonymityLeaksCount = issues.filter(i => i.category === 'anonymity').length;
  const statDiscrepanciesCount = issues.filter(i => i.category === 'statistics').length;
  const spinClaimsCount = issues.filter(i => i.category === 'claim_scope').length;

  // Calculate overall integrity score (100 minus weighted penalties)
  let penalty = 0;
  for (const issue of issues) {
    if (issue.severity === 'critical') penalty += 15;
    else if (issue.severity === 'warning') penalty += 8;
    else penalty += 3;
  }
  const overallScore = Math.max(0, 100 - penalty);

  const categories = new Set(issues.map(i => i.category));
  const totalChecksCount = 5;
  const passedChecksCount = Math.max(0, totalChecksCount - categories.size);

  return {
    overallScore,
    passedChecksCount,
    totalChecksCount,
    issues,
    summary: {
      figuresDetected,
      tablesDetected,
      inTextCitationsCount,
      bibEntriesCount,
      anonymityLeaksCount,
      statDiscrepanciesCount,
      spinClaimsCount,
    }
  };
};
