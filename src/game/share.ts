// "Share your score": a link to the same course (its seed in the URL), so a friend flies the exact
// same rings and targets. Uses the phone's share sheet where there is one, else copies the text.

export type ShareResult = 'shared' | 'copied' | 'failed';

export function courseLink(seed: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', seed);
  return url.toString();
}

export async function shareScore(score: number, seed: string): Promise<ShareResult> {
  const text = `I scored ${score.toLocaleString()} on Airplane Game (course ${seed}). Can you beat it?`;
  const url = courseLink(seed);
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Airplane Game', text, url });
      return 'shared';
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return 'copied';
  } catch (error) {
    // Closing the share sheet without sharing isn't a failure worth reporting.
    if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    return 'failed';
  }
}
