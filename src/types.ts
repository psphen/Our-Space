export interface Song {
  id: number;
  text: string;
}

export interface DateItem {
  id: number;
  place: string;
  datetime: string;
}

export interface Photo {
  id: number;
  path: string;
  uploadedBy: Role;
}

export interface RoomData {
  metDate: string;
  anniversaryDate: string;
  songsForHer: Song[];
  songsForHim: Song[];
  dates: DateItem[];
  photos: Photo[];
}

export interface RoomRow {
  code: string;
  data: RoomData;
  linked: boolean;
  created_at: string;
}

export type Role = 'a' | 'b';

export type View = 'link' | 'waiting' | 'home';
