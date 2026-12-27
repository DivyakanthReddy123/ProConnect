/** What the browser keeps about the member who is signed in. */
export interface UserDetails {
  id: number;
  token: string;
  roles: string[];
}
