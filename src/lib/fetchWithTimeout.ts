// Abort requests that hang instead of leaving the UI stuck on a spinner.
export class TimeoutError extends Error {
  constructor() {
    super('request timed out');
  }
}

export async function withTimeout<T>(promise: PromiseLike<T>, ms = 12000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError()), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
