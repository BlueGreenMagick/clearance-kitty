export interface Logger {
  warn: (message: string) => void;
}

let current: Logger = console;

export function setLogger(logger: Logger): void {
  current = logger;
}

export const logger: Logger = {
  warn: (message) => current.warn(message),
};
