// Hand-written shapes for the Conduit API resources used so far.

export interface NewUser {
  username: string;
  email: string;
  password: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface User {
  username: string;
  email: string;
  bio: string | null;
  image: string | null;
  token: string;
}

export interface UserEnvelope {
  user: User;
}

export interface TagsEnvelope {
  tags: string[];
}

export interface NewArticle {
  title: string;
  description: string;
  body: string;
}
