export interface Movie {
  id: number;
  title: string;
  overview: string;
  posterUrl: string | null;
  year: number | null;
  genres: string[];
}

export interface Room {
  code: string;
  participants: { name: string; isMe: boolean }[];
}

export interface RoomSession {
  token: string;
  room: Room;
}

export interface VoteResult {
  movieId: number;
  liked: boolean;
  match: boolean;
}
