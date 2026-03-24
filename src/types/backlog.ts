export type BacklogItemType = 'Feature' | 'Bug' | 'Enhancement' | 'Research';
export type BacklogPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type StoryPoints = 1 | 2 | 3 | 5 | 8 | 13;

export interface BacklogItem {
  id: string;
  title: string;
  type: BacklogItemType;
  priority: BacklogPriority;
  userStory: string;
  acceptanceCriteria: string[];
  storyPoints: StoryPoints;
  tags: string[];
  sourceQuote: string;
}

export interface GenerateResponse {
  backlogItems: BacklogItem[];
  summary: string;
}

export interface GenerateRequest {
  feedback: string;
}
