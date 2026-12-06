export interface ServerRecord {
  id: string;
  name: string;
  description: string;
  iconUrl?: string;
  bannerUrl?: string;
  inviteUrl: string;
  category: string;
  tags: string[];
  language: string;
  region: string;
  website?: string;
  submittedAt: string;
  updatedAt: string;
  featured: boolean;
}
