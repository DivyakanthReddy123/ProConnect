/** On a phone a list and what you chose from it take turns on the screen. Keeps your place in both. */
export class Turns {
  private listTop = 0;
  private openedHere = false;

  constructor(private page: HTMLElement) {}

  get onPhone(): boolean {
    return window.matchMedia('(max-width: 860px)').matches;
  }

  /** To call before something from the list opens. */
  leaveList(): void {
    this.listTop = window.scrollY;
    this.openedHere = this.onPhone;
  }

  /** Goes back when the list is the page before this one. Says false when it is not, so the page can open it. */
  goBack(): boolean {
    if (this.openedHere) {
      history.back();
    }
    return this.openedHere;
  }

  /** To call after the address changed: starts at the top of what opened, or returns to where you were in the list. */
  arrive(opened: boolean, focusOn: string): void {
    if (!this.onPhone) {
      return;
    }
    setTimeout(() => {
      window.scrollTo(0, opened ? 0 : this.listTop);
      const next = this.page.querySelector<HTMLElement>(focusOn);
      if (next) {
        next.focus({ preventScroll: true });
      }
    });
  }
}
