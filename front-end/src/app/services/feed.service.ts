import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Post } from '../model/post';
import { Comment } from '../model/comment';
import { lightPost } from '../shared/light';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FeedService {

  constructor(private http: HttpClient) {}

  addPost(formWrapper: FormData,userId: number): Observable<HttpResponse<string>>{
    return this.http.post<string>(environment.apiUrl + '/in/' + userId.toString() + '/feed/new-post', formWrapper, {observe : 'response'});
  }

  getFeedPosts(userId: number): Observable<Post[]>{
    return this.http.get<Post[]>(environment.apiUrl + '/in/' + userId.toString() + '/feed-posts')
      .pipe(map((posts) => posts.map(lightPost)));
  }

  getRecommendedPosts(userId: number): Observable <Post[]>{
    return this.http.get<Post[]>(environment.apiUrl + '/in/' + userId.toString() + '/recommended-posts')
      .pipe(map((posts) => posts.map(lightPost)));
  }

  addPostReaction(postId: number,userId: number): Observable<HttpResponse<any>>{
    return this.http.put<any>(environment.apiUrl + '/in/' + userId.toString() + '/feed/post-interested/'+ postId.toString(), {observe : 'response'});
  }

  addNewComment(userId: number,postId: number, comment: Comment): Observable<HttpResponse<any>>{
    return this.http.put<any>(environment.apiUrl + '/in/' + userId.toString() + '/feed/new-comment/'+ postId.toString(), comment, {observe : 'response'});
  }
}
