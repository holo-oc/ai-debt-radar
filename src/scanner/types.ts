export type Finding = {
  kind:
    | 'todo'
    | 'suspicious'
    | 'security'
    | 'complexity'
    | 'missing-tests'
    | 'footgun';
  severity: 'low' | 'medium' | 'high';
  file: string;
  line?: number;
  message: string;
  hint?: string;
};

export type FileSummary = {
  file: string;
  loc: number;
  approxComplexity: number;
  todos: number;
  suspicious: number;
};

export type Analysis = {
  meta: {
    repoRoot: string;
    scannedFiles: number;
  };
  score: {
    total: number; // 0-100
    level: 'low' | 'medium' | 'high';
    components: Record<string, number>;
  };
  files: FileSummary[];
  findings: Finding[];
  nextActions: string[];
};
