export type CollaboratorRole = "EDITOR" | "VIEWER";
export type ProjectRole = "OWNER" | CollaboratorRole;

export interface CollaboratorItem {
  id: string;
  email: string;
  role: CollaboratorRole;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ProjectOwnerItem {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
}

export interface CollaboratorsApiResponse {
  isOwner: boolean;
  currentRole: ProjectRole;
  owner: ProjectOwnerItem | null;
  collaborators: CollaboratorItem[];
}
