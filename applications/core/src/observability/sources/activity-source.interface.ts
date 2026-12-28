export interface ActivityEntry {
  id: string;
  type: string;
  entity: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface ActivitySource {
  collect(limit: number): Promise<ActivityEntry[]>;
}
