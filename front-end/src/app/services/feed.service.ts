import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Comment } from '../model/comment';
import { Likes, Post } from '../model/post';
import { formWith } from '../shared/pictures';

/** How many of the latest posts the server sends at a time. */
export const POSTS_AT_ONCE = 30;

@Injectable({ providedIn: 'root' })
export class FeedService {
  constructor(private http: HttpClient) {}

  /** The latest posts, and one that has to be there even when it is older. */
  getFeedPosts(userId: number, wanted = 0): Observable<Post[]> {
    return this.http.get<Post[]>(`${environment.apiUrl}/in/${userId}/feed-posts${wanted ? `?with=${wanted}` : ''}`);
  }

  /** Page 1 has the posts before the latest ones. */
  getOlderPosts(userId: number, page: number): Observable<Post[]> {
    return this.http.get<Post[]>(`${environment.apiUrl}/in/${userId}/feed-posts?page=${page}`);
  }

  getRecommendedPosts(userId: number): Observable<Post[]> {
    return this.http.get<Post[]>(`${environment.apiUrl}/in/${userId}/recommended-posts`);
  }

  addPost(userId: number, content: string, photos: File[]): Observable<Post> {
    return formWith(photos, { content }).pipe(switchMap((form) => this.http.post<Post>(`${environment.apiUrl}/in/${userId}/feed/new-post`, form)));
  }

  /** Likes a post, or takes the like back. */
  like(userId: number, postId: number): Observable<Likes> {
    return this.http.put<Likes>(`${environment.apiUrl}/in/${userId}/feed/post-interested/${postId}`, {});
  }

  /** All comments on a post, not only the last few that it comes with. */
  getComments(userId: number, postId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${environment.apiUrl}/in/${userId}/feed/comments/${postId}`);
  }

  addComment(userId: number, postId: number, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${environment.apiUrl}/in/${userId}/feed/new-comment/${postId}`, { content });
  }
}
