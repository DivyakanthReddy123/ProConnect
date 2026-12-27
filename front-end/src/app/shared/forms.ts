/** Takes someone to the first field that needs attention in the form they tried to send. */
export function focusFirstProblem(submit: Event): void {
  const form = submit.target as HTMLElement;
  setTimeout(() => {
    const field = form.querySelector<HTMLElement>('[aria-invalid=true], input:invalid');
    if (field) {
      field.focus();
    }
  });
}

/**
 * What to tell someone when a request fails: the server's own words when it has some, never an address or a code.
 * 503 is how the server says that its settings lack something.
 */
export function problemWith(error: any, fallback: string): string {
  if (!error || !error.status) {
    return 'ProConnect can’t be reached right now. Please try again in a moment.';
  }
  const said = error.error && error.error.message;
  return (error.status < 500 || error.status === 503) && typeof said === 'string' && said ? said : fallback;
}
