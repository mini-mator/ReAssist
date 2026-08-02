export interface VerifiedPaper {
  title: string;
  authorString: string;
  pubYear: string;
  doi?: string;
  abstractText?: string;
  pmid?: string;
  journalTitle?: string;
}

export const fetchVerifiedLiterature = async (query: string): Promise<VerifiedPaper[]> => {
  try {
    const response = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&resultType=core&pageSize=2`);
    if (!response.ok) {
      throw new Error("Europe PMC API error");
    }
    const data = await response.json();
    if (data.resultList && data.resultList.result) {
      return data.resultList.result.map((r: any) => ({
        title: r.title,
        authorString: r.authorString,
        pubYear: r.pubYear,
        doi: r.doi,
        abstractText: r.abstractText,
        pmid: r.pmid,
        journalTitle: r.journalTitle || r.journalInfo?.journal?.title
      }));
    }
    return [];
  } catch (err) {
    console.error("Failed to fetch literature:", err);
    return [];
  }
};
