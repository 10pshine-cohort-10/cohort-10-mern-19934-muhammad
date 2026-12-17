export interface User { id: string; name: string; email: string; }
export interface Note { _id: string; title: string; content: string; tags: string[]; pinned: boolean; archived: boolean; createdAt: string; updatedAt: string; }
export interface NotePage { items: Note[]; pagination: { page: number; limit: number; total: number; pages: number }; }
