export interface Note {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteInput {
  title: string;
  content: string;
  category: string;
}

export type NoteFilter = 'all' | 'pinned' | 'recent';
