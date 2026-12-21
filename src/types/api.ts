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
  tagList?: string[];
}

/** The fields `PUT /api/articles/:slug` accepts; send only those being changed. */
export interface ArticleUpdate {
  title?: string;
  description?: string;
  body?: string;
  /** Replaces the article's tags. */
  tagList?: string[];
}

export interface Profile {
  username: string;
  bio: string | null;
  image: string | null;
  following: boolean;
}

export interface ProfileEnvelope {
  profile: Profile;
}

export interface Article {
  slug: string;
  title: string;
  description: string;
  body: string;
  tagList: string[];
  createdAt: string;
  updatedAt: string;
  favorited: boolean;
  favoritesCount: number;
  author: Profile;
}

export interface ArticleEnvelope {
  article: Article;
}

/** An article as article lists return it: everything but the body. */
export type ArticlePreview = Omit<Article, 'body'>;

export interface ArticlesEnvelope {
  articles: ArticlePreview[];
  articlesCount: number;
}

/** Filters and paging for `GET /api/articles`; the API lists newest first. */
export interface ArticleListQuery {
  tag?: string;
  author?: string;
  /** The username whose favorited articles to list. */
  favorited?: string;
  limit?: number;
  offset?: number;
}

/** The fields `PUT /api/user` accepts; send only those being changed. */
export interface UserUpdate {
  username?: string;
  email?: string;
  password?: string;
  bio?: string;
  image?: string;
}

/** The API's validation and error body, for example `{ errors: { email: ['has already been taken'] } }`. */
export interface ErrorsEnvelope {
  errors: Record<string, string[]>;
}

export interface Comment {
  id: number;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: Profile;
}

export interface CommentEnvelope {
  comment: Comment;
}

export interface CommentsEnvelope {
  comments: Comment[];
}
